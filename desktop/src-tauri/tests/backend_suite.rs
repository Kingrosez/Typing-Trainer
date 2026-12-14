use std::collections::VecDeque;
use std::io::Read;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Barrier, Condvar, Mutex};
use std::time::{Duration, Instant};

use serde_json::json;
use uuid::Uuid;

use app_lib::backend::manager::{
    BackendConnectionInfo, BackendManager, BackendSpawner, LegacyDbMigrationStatus, ManagedChild,
    SpawnedBackend, canonical_app_data_dir, locate_backend_runtime_with_exe,
    prepare_database_path_with_roots, sanitize_diagnostic_line,
};
use app_lib::backend::outbox::{OutboxEnqueueRequest, OutboxEntryKind, OutboxStore};
use app_lib::single_instance::SingleInstanceGuard;
use app_lib::{LOG_MAX_FILE_SIZE_BYTES, LOG_RETENTION_FILES};

struct PipeBuffer {
    chunks: VecDeque<u8>,
    closed: bool,
}

#[derive(Clone)]
struct MockPipeWriter {
    inner: Arc<(Mutex<PipeBuffer>, Condvar)>,
}

impl MockPipeWriter {
    fn push_line(&self, line: &str) {
        let mut guard = self.inner.0.lock().unwrap();
        guard.chunks.extend(line.as_bytes());
        guard.chunks.push_back(b'\n');
        self.inner.1.notify_all();
    }

    fn close(&self) {
        let mut guard = self.inner.0.lock().unwrap();
        guard.closed = true;
        self.inner.1.notify_all();
    }
}

struct MockPipeReader {
    inner: Arc<(Mutex<PipeBuffer>, Condvar)>,
}

impl Read for MockPipeReader {
    fn read(&mut self, buf: &mut [u8]) -> std::io::Result<usize> {
        let mut guard = self.inner.0.lock().unwrap();
        loop {
            if !guard.chunks.is_empty() {
                let mut count = 0;
                while count < buf.len() {
                    if let Some(b) = guard.chunks.pop_front() {
                        buf[count] = b;
                        count += 1;
                    } else {
                        break;
                    }
                }
                return Ok(count);
            }
            if guard.closed {
                return Ok(0);
            }
            guard = self.inner.1.wait(guard).unwrap();
        }
    }
}

fn mock_pipe() -> (MockPipeWriter, MockPipeReader) {
    let shared = Arc::new((
        Mutex::new(PipeBuffer {
            chunks: VecDeque::new(),
            closed: false,
        }),
        Condvar::new(),
    ));
    (
        MockPipeWriter {
            inner: shared.clone(),
        },
        MockPipeReader { inner: shared },
    )
}

struct FakeChild {
    pid: u32,
    exit_status: Arc<Mutex<Option<String>>>,
    killed: Arc<AtomicBool>,
    waited: Arc<AtomicBool>,
    stdout_writer: MockPipeWriter,
    stderr_writer: MockPipeWriter,
}

impl ManagedChild for FakeChild {
    fn pid(&self) -> u32 {
        self.pid
    }

    fn try_poll(&mut self) -> std::io::Result<Option<String>> {
        Ok(self.exit_status.lock().unwrap().clone())
    }

    fn kill_and_wait(&mut self) {
        self.killed.store(true, Ordering::SeqCst);
        self.waited.store(true, Ordering::SeqCst);
        *self.exit_status.lock().unwrap() = Some("killed".to_string());
        self.stdout_writer.close();
        self.stderr_writer.close();
    }
}

struct TempDirGuard(PathBuf);

impl TempDirGuard {
    fn new(label: &str) -> Self {
        let dir = std::env::temp_dir().join(format!("tt_{}_{}", label, Uuid::new_v4().simple()));
        std::fs::create_dir_all(&dir).expect("create isolated temp dir");
        Self(dir)
    }
}

impl Drop for TempDirGuard {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.0);
    }
}

#[test]
fn app_data_dir_resolves_typing_trainer_folder() {
    let dir = canonical_app_data_dir().expect("app data directory should resolve on host OS");
    assert_eq!(
        dir.file_name().and_then(|s| s.to_str()),
        Some("TypingTrainer")
    );
    if let Some(expected_local_base) = dirs::data_local_dir() {
        assert_eq!(dir, expected_local_base.join("TypingTrainer"));
    }
}

#[test]
fn concurrent_startup_serializes_to_single_jvm_spawn_and_recovers_after_failure() {
    let spawn_count = Arc::new(AtomicUsize::new(0));
    let fail_first = Arc::new(AtomicBool::new(true));
    let killed_count = Arc::new(AtomicUsize::new(0));
    let waited_count = Arc::new(AtomicUsize::new(0));

    let spawn_count_c = spawn_count.clone();
    let fail_first_c = fail_first.clone();
    let killed_count_c = killed_count.clone();
    let waited_count_c = waited_count.clone();

    let spawner: BackendSpawner = Arc::new(move |_token| {
        let attempt_num = spawn_count_c.fetch_add(1, Ordering::SeqCst) + 1;
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        let exit_status = Arc::new(Mutex::new(None));
        let killed = Arc::new(AtomicBool::new(false));
        let waited = Arc::new(AtomicBool::new(false));

        struct DropTracker {
            killed: Arc<AtomicBool>,
            waited: Arc<AtomicBool>,
            killed_count: Arc<AtomicUsize>,
            waited_count: Arc<AtomicUsize>,
        }
        impl Drop for DropTracker {
            fn drop(&mut self) {
                if self.killed.load(Ordering::SeqCst) {
                    self.killed_count.fetch_add(1, Ordering::SeqCst);
                }
                if self.waited.load(Ordering::SeqCst) {
                    self.waited_count.fetch_add(1, Ordering::SeqCst);
                }
            }
        }

        let out_w_bg = out_w.clone();
        let err_w_bg = err_w.clone();
        let exit_bg = exit_status.clone();
        let fail_now = fail_first_c.load(Ordering::SeqCst);
        std::thread::spawn(move || {
            std::thread::sleep(Duration::from_millis(60));
            if fail_now {
                err_w_bg.push_line("fatal startup failure");
                *exit_bg.lock().unwrap() = Some("exit status 1".to_string());
                out_w_bg.close();
                err_w_bg.close();
            } else {
                out_w_bg.push_line("[TYPING_TRAINER_BACKEND_PORT] port=54321");
            }
        });

        struct TrackedFakeChild {
            inner: FakeChild,
            _tracker: DropTracker,
        }
        impl ManagedChild for TrackedFakeChild {
            fn pid(&self) -> u32 {
                self.inner.pid()
            }
            fn try_poll(&mut self) -> std::io::Result<Option<String>> {
                self.inner.try_poll()
            }
            fn kill_and_wait(&mut self) {
                self.inner.kill_and_wait();
            }
        }

        Ok(SpawnedBackend {
            child: Box::new(TrackedFakeChild {
                inner: FakeChild {
                    pid: 1000 + attempt_num as u32,
                    exit_status,
                    killed: killed.clone(),
                    waited: waited.clone(),
                    stdout_writer: out_w,
                    stderr_writer: err_w,
                },
                _tracker: DropTracker {
                    killed,
                    waited,
                    killed_count: killed_count_c.clone(),
                    waited_count: waited_count_c.clone(),
                },
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = Arc::new(BackendManager::with_spawner_and_timeout(
        spawner,
        Duration::from_secs(2),
    ));
    assert_eq!(manager.lifecycle_state(), "Idle");

    let barrier1 = Arc::new(Barrier::new(3));
    let mut handles = Vec::new();
    for _ in 0..3 {
        let mgr = manager.clone();
        let b = barrier1.clone();
        handles.push(std::thread::spawn(move || {
            b.wait();
            mgr.start()
        }));
    }
    let results1: Vec<_> = handles.into_iter().map(|h| h.join().unwrap()).collect();
    assert_eq!(spawn_count.load(Ordering::SeqCst), 1);
    assert!(results1.iter().all(|r| r.is_err()));
    assert_eq!(manager.lifecycle_state(), "Idle");
    assert_eq!(killed_count.load(Ordering::SeqCst), 1);
    assert_eq!(waited_count.load(Ordering::SeqCst), 1);

    fail_first.store(false, Ordering::SeqCst);
    let barrier2 = Arc::new(Barrier::new(4));
    let mut handles2 = Vec::new();
    for _ in 0..4 {
        let mgr = manager.clone();
        let b = barrier2.clone();
        handles2.push(std::thread::spawn(move || {
            b.wait();
            mgr.start()
        }));
    }
    let results2: Vec<_> = handles2.into_iter().map(|h| h.join().unwrap()).collect();
    assert_eq!(spawn_count.load(Ordering::SeqCst), 2);
    let first_info = results2[0].as_ref().expect("retry should succeed").clone();
    assert_eq!(first_info.port, 54321);
    assert!(results2.iter().all(|r| r.as_ref() == Ok(&first_info)));
    assert_eq!(manager.lifecycle_state(), "Running");

    manager.shutdown();
    assert_eq!(manager.lifecycle_state(), "Stopped");
    assert_eq!(killed_count.load(Ordering::SeqCst), 2);
    assert_eq!(waited_count.load(Ordering::SeqCst), 2);
}

#[test]
fn shutdown_during_spawn_prevents_running_state_kills_child_and_aborts_waiters() {
    let entered_spawn = Arc::new(Barrier::new(2));
    let release_spawn = Arc::new(Barrier::new(2));
    let killed = Arc::new(AtomicBool::new(false));
    let waited = Arc::new(AtomicBool::new(false));

    let entered_c = entered_spawn.clone();
    let release_c = release_spawn.clone();
    let killed_c = killed.clone();
    let waited_c = waited.clone();

    let spawner: BackendSpawner = Arc::new(move |_token| {
        entered_c.wait();
        release_c.wait();
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        out_w.push_line("[TYPING_TRAINER_BACKEND_PORT] port=59999");

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 2001,
                exit_status: Arc::new(Mutex::new(None)),
                killed: killed_c.clone(),
                waited: waited_c.clone(),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = Arc::new(BackendManager::with_spawner_and_timeout(
        spawner,
        Duration::from_secs(2),
    ));

    let mgr_leader = manager.clone();
    let leader_handle = std::thread::spawn(move || mgr_leader.start());

    entered_spawn.wait();

    let active_attempt = manager
        .active_attempt_for_test()
        .expect("manager should be in Starting state");
    let mgr_waiter = manager.clone();
    let waiter_handle = std::thread::spawn(move || mgr_waiter.start());
    active_attempt.wait_until_waiters_queued(1);

    let mgr_shutdown = manager.clone();
    let shutdown_handle = std::thread::spawn(move || mgr_shutdown.shutdown());
    while manager.lifecycle_state() != "Stopping" {
        std::thread::sleep(Duration::from_millis(1));
    }

    release_spawn.wait();

    let leader_res = leader_handle.join().unwrap();
    let waiter_res = waiter_handle.join().unwrap();
    shutdown_handle.join().unwrap();

    assert!(leader_res.is_err());
    assert!(waiter_res.is_err());
    assert!(killed.load(Ordering::SeqCst));
    assert!(waited.load(Ordering::SeqCst));
    assert_eq!(manager.lifecycle_state(), "Stopped");
    assert!(manager.get_connection().is_err());
    assert!(manager.start().is_err());
}

#[test]
fn shutdown_during_handshake_aborts_cleanly_and_terminates_child() {
    let entered_handshake = Arc::new(Barrier::new(2));
    let killed = Arc::new(AtomicBool::new(false));
    let waited = Arc::new(AtomicBool::new(false));

    let entered_c = entered_handshake.clone();
    let killed_c = killed.clone();
    let waited_c = waited.clone();

    let spawner: BackendSpawner = Arc::new(move |_token| {
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        entered_c.wait();

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 3001,
                exit_status: Arc::new(Mutex::new(None)),
                killed: killed_c.clone(),
                waited: waited_c.clone(),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = Arc::new(BackendManager::with_spawner_and_timeout(
        spawner,
        Duration::from_secs(5),
    ));

    let mgr_leader = manager.clone();
    let leader_handle = std::thread::spawn(move || mgr_leader.start());
    entered_handshake.wait();
    std::thread::sleep(Duration::from_millis(30));

    manager.shutdown();
    let res = leader_handle.join().unwrap();

    assert!(res.is_err());
    assert!(killed.load(Ordering::SeqCst));
    assert!(waited.load(Ordering::SeqCst));
    assert_eq!(manager.lifecycle_state(), "Stopped");
}

#[test]
fn early_child_exit_is_detected_without_waiting_full_timeout() {
    let spawner: BackendSpawner = Arc::new(move |_token| {
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        err_w.push_line("database file failure");
        let exit_status = Arc::new(Mutex::new(Some("exit status 1".to_string())));

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 4001,
                exit_status,
                killed: Arc::new(AtomicBool::new(false)),
                waited: Arc::new(AtomicBool::new(false)),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = BackendManager::with_spawner_and_timeout(spawner, Duration::from_secs(10));
    let started_at = Instant::now();
    let res = manager.start();
    let elapsed = started_at.elapsed();

    assert!(res.is_err());
    let msg = res.unwrap_err();
    assert!(msg.contains("exited early") || msg.contains("closed before port handshake"));
    assert!(elapsed < Duration::from_secs(2));
    assert_eq!(manager.lifecycle_state(), "Idle");
}

#[test]
fn handshake_timeout_kills_waits_and_resets_to_idle() {
    let killed = Arc::new(AtomicBool::new(false));
    let waited = Arc::new(AtomicBool::new(false));
    let killed_c = killed.clone();
    let waited_c = waited.clone();

    let spawner: BackendSpawner = Arc::new(move |_token| {
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 5001,
                exit_status: Arc::new(Mutex::new(None)),
                killed: killed_c.clone(),
                waited: waited_c.clone(),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = BackendManager::with_spawner_and_timeout(spawner, Duration::from_millis(120));
    let res = manager.start();

    assert!(res.is_err());
    assert!(res.unwrap_err().contains("Timed out"));
    assert!(killed.load(Ordering::SeqCst));
    assert!(waited.load(Ordering::SeqCst));
    assert_eq!(manager.lifecycle_state(), "Idle");
}

#[test]
fn stderr_burst_drains_cleanly_and_redacts_secrets_and_paths() {
    let spawner: BackendSpawner = Arc::new(move |_token| {
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        let out_w_bg = out_w.clone();
        let err_w_bg = err_w.clone();

        std::thread::spawn(move || {
            for i in 0..2000 {
                err_w_bg.push_line(&format!(
                    "WARN [{}] --TYPING_TRAINER_AUTH_TOKEN=secret-abc-123 C:\\Users\\tester\\AppData\\Roaming\\TypingTrainer\\typing-trainer.db",
                    i
                ));
            }
            err_w_bg.close();
            out_w_bg.push_line("[TYPING_TRAINER_BACKEND_PORT] port=51234");
        });

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 6001,
                exit_status: Arc::new(Mutex::new(None)),
                killed: Arc::new(AtomicBool::new(false)),
                waited: Arc::new(AtomicBool::new(false)),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let manager = BackendManager::with_spawner_and_timeout(spawner, Duration::from_secs(3));
    let info = manager
        .start()
        .expect("stderr burst should not deadlock startup");
    assert_eq!(info.port, 51234);

    let sanitized = sanitize_diagnostic_line(
        "Error --TYPING_TRAINER_AUTH_TOKEN=tok-999 --TYPING_TRAINER_DB_PATH=C:\\Users\\alice\\db.sqlite",
    );
    assert!(!sanitized.contains("tok-999"));
    assert!(!sanitized.contains("alice"));
    assert!(sanitized.contains("[REDACTED]"));

    manager.shutdown();
}

#[test]
fn shutdown_after_handshake_before_running_prevents_late_running_state() {
    let reached_publish = Arc::new(Barrier::new(2));
    let release_publish = Arc::new(Barrier::new(2));
    let killed = Arc::new(AtomicBool::new(false));
    let waited = Arc::new(AtomicBool::new(false));

    let killed_c = killed.clone();
    let waited_c = waited.clone();

    let spawner: BackendSpawner = Arc::new(move |_token| {
        let (out_w, out_r) = mock_pipe();
        let (err_w, err_r) = mock_pipe();
        out_w.push_line("[TYPING_TRAINER_BACKEND_PORT] port=56789");

        Ok(SpawnedBackend {
            child: Box::new(FakeChild {
                pid: 7001,
                exit_status: Arc::new(Mutex::new(None)),
                killed: killed_c.clone(),
                waited: waited_c.clone(),
                stdout_writer: out_w,
                stderr_writer: err_w,
            }),
            job_object: None,
            stdout: Box::new(out_r),
            stderr: Box::new(err_r),
        })
    });

    let hook_fired = Arc::new(AtomicBool::new(false));
    let hook_fired_c = hook_fired.clone();
    let reached_c = reached_publish.clone();
    let release_c = release_publish.clone();

    let mut mgr = BackendManager::with_spawner_and_timeout(spawner, Duration::from_secs(3));
    mgr.set_before_publish_hook(Arc::new(move || {
        if !hook_fired_c.swap(true, Ordering::SeqCst) {
            reached_c.wait();
            release_c.wait();
        }
    }));
    let manager = Arc::new(mgr);

    let mgr_leader = manager.clone();
    let leader_handle = std::thread::spawn(move || mgr_leader.start());

    reached_publish.wait();

    let mgr_shutdown = manager.clone();
    let shutdown_handle = std::thread::spawn(move || mgr_shutdown.shutdown());
    while manager.lifecycle_state() != "Stopping" {
        std::thread::sleep(Duration::from_millis(1));
    }

    release_publish.wait();

    let leader_res = leader_handle.join().unwrap();
    shutdown_handle.join().unwrap();

    assert!(leader_res.is_err());
    assert!(killed.load(Ordering::SeqCst));
    assert!(waited.load(Ordering::SeqCst));
    assert_eq!(manager.lifecycle_state(), "Stopped");
    assert!(manager.get_connection().is_err());
}

#[test]
fn backend_connection_info_serializes_camel_case_base_url() {
    let info = BackendConnectionInfo {
        port: 54321,
        token: "test-token".to_string(),
        base_url: "http://127.0.0.1:54321".to_string(),
    };

    let serialized = serde_json::to_value(&info).expect("serialization should succeed");
    assert_eq!(serialized.get("port").and_then(|v| v.as_u64()), Some(54321));
    assert_eq!(
        serialized.get("token").and_then(|v| v.as_str()),
        Some("test-token")
    );
    assert_eq!(
        serialized.get("baseUrl").and_then(|v| v.as_str()),
        Some("http://127.0.0.1:54321")
    );
    assert!(serialized.get("base_url").is_none());
}

#[test]
fn prepare_db_migrates_legacy_roaming_db_and_wal_non_destructively_and_clears_stale_shm() {
    let temp = TempDirGuard::new("roaming_to_local");
    let roaming_root = temp.0.join("roaming");
    let local_root = temp.0.join("local");
    let legacy_dir = roaming_root.join("TypingTrainer").join("data");
    let local_dir = local_root.join("TypingTrainer").join("data");
    std::fs::create_dir_all(&legacy_dir).unwrap();
    std::fs::create_dir_all(&local_dir).unwrap();

    let legacy_db = legacy_dir.join("typing-trainer.db");
    let legacy_wal = legacy_dir.join("typing-trainer.db-wal");
    let stale_local_shm = local_dir.join("typing-trainer.db-shm");
    std::fs::write(&legacy_db, b"SQLite format 3 legacy bytes").unwrap();
    std::fs::write(&legacy_wal, b"wal-frame-data").unwrap();
    std::fs::write(&stale_local_shm, b"stale-shm-bytes").unwrap();

    let (resolved, status) = prepare_database_path_with_roots(Some(&roaming_root), &local_root)
        .expect("migration should succeed cleanly");

    assert_eq!(status, LegacyDbMigrationStatus::MigratedFromRoaming);
    assert_eq!(resolved, local_dir.join("typing-trainer.db"));
    assert_eq!(
        std::fs::read(&resolved).unwrap(),
        b"SQLite format 3 legacy bytes"
    );
    assert_eq!(
        std::fs::read(resolved.with_file_name("typing-trainer.db-wal")).unwrap(),
        b"wal-frame-data"
    );
    assert!(!stale_local_shm.exists());
    assert!(legacy_db.exists());
}

#[test]
fn prepare_db_preserves_existing_local_db_without_overwriting() {
    let temp = TempDirGuard::new("local_precedence");
    let roaming_root = temp.0.join("roaming");
    let local_root = temp.0.join("local");
    let legacy_dir = roaming_root.join("TypingTrainer").join("data");
    let local_dir = local_root.join("TypingTrainer").join("data");
    std::fs::create_dir_all(&legacy_dir).unwrap();
    std::fs::create_dir_all(&local_dir).unwrap();

    std::fs::write(legacy_dir.join("typing-trainer.db"), b"older-roaming-data").unwrap();
    std::fs::write(local_dir.join("typing-trainer.db"), b"newer-local-data").unwrap();

    let (resolved, status) = prepare_database_path_with_roots(Some(&roaming_root), &local_root)
        .expect("resolution should preserve local db");

    assert_eq!(status, LegacyDbMigrationStatus::AlreadyInLocal);
    assert_eq!(std::fs::read(&resolved).unwrap(), b"newer-local-data");
}

#[test]
fn prepare_db_resolves_clean_local_path_when_fresh() {
    let temp = TempDirGuard::new("fresh_local");
    let roaming_root = temp.0.join("roaming");
    let local_root = temp.0.join("local");

    let (resolved, status) = prepare_database_path_with_roots(Some(&roaming_root), &local_root)
        .expect("fresh path resolution should succeed");

    assert_eq!(status, LegacyDbMigrationStatus::FreshLocal);
    assert_eq!(
        resolved,
        local_root
            .join("TypingTrainer")
            .join("data")
            .join("typing-trainer.db")
    );
    assert!(!resolved.exists());
}

#[test]
fn t3_single_instance_mutex_blocks_duplicate_and_releases_on_drop() {
    let mutex_name = format!(r"Local\TypingTrainer_Test_{}", Uuid::new_v4().simple());
    let first = SingleInstanceGuard::acquire_named(&mutex_name).expect("first lock should succeed");
    assert!(!first.is_secondary_instance());

    let second =
        SingleInstanceGuard::acquire_named(&mutex_name).expect("second probe should not error");
    assert!(second.is_secondary_instance());

    drop(second);
    drop(first);

    let reacquired =
        SingleInstanceGuard::acquire_named(&mutex_name).expect("reacquire after drop succeeds");
    assert!(!reacquired.is_secondary_instance());
}

#[test]
fn t3_log_rotation_bounds_configured() {
    assert_eq!(LOG_MAX_FILE_SIZE_BYTES, 2 * 1024 * 1024);
    assert_eq!(LOG_RETENTION_FILES, 5);
}

#[test]
fn t4_runtime_lookup_prefers_nested_bundled_jre_and_jar() {
    let temp = TempDirGuard::new("t4_runtime");
    let exe_dir = temp.0.join("install");
    let nested_dir = exe_dir.join("resources").join("backend");
    let jre_bin = nested_dir.join("jre").join("bin");
    std::fs::create_dir_all(&jre_bin).unwrap();

    let exe_path = exe_dir.join("Typing Trainer.exe");
    let bundled_jar = nested_dir.join("typing-trainer-backend.jar");
    let bundled_java = jre_bin.join("java.exe");
    std::fs::write(&exe_path, b"exe").unwrap();
    std::fs::write(&bundled_jar, b"jar").unwrap();
    std::fs::write(&bundled_java, b"java").unwrap();

    let runtime = locate_backend_runtime_with_exe(Some(&exe_path), &temp.0);
    assert_eq!(runtime.jar_path, Some(bundled_jar));
    assert_eq!(runtime.java_executable, bundled_java);
    assert_eq!(runtime.backend_work_dir, None);
}

#[test]
fn t4_runtime_lookup_falls_back_to_dev_target_jar_and_mvnw() {
    let temp = TempDirGuard::new("t4_dev_fallback");
    let backend_dir = temp.0.join("backend");
    let target_dir = backend_dir.join("target");
    std::fs::create_dir_all(&target_dir).unwrap();
    std::fs::write(backend_dir.join("mvnw.cmd"), b"mvnw").unwrap();

    // First verify mvnw fallback when target jar is absent
    let mvn_runtime = locate_backend_runtime_with_exe(None, &temp.0);
    assert_eq!(mvn_runtime.jar_path, None);
    assert_eq!(mvn_runtime.backend_work_dir, Some(backend_dir.clone()));

    // Then verify dev target jar wins over mvnw once packaged
    let dev_jar = target_dir.join("typing-trainer-backend-0.1.0-SNAPSHOT.jar");
    std::fs::write(&dev_jar, b"jar").unwrap();
    let jar_runtime = locate_backend_runtime_with_exe(None, &temp.0);
    assert_eq!(jar_runtime.jar_path, Some(dev_jar));
}

#[test]
fn gap08_outbox_enqueues_sanitizes_quarantines_corrupt_and_acks_safely() {
    let temp = TempDirGuard::new("gap08_outbox");
    let store = OutboxStore::with_root(temp.0.join("outbox"));

    let sid = Uuid::new_v4().to_string();
    let entry = store
        .enqueue(OutboxEnqueueRequest {
            kind: OutboxEntryKind::TypingSession,
            session_id: sid.clone(),
            lesson_id: None,
            timezone: Some("UTC".to_string()),
            payload: json!({
                "sessionId": sid,
                "netWpm": 62.5,
                "token": "should-never-be-stored",
                "x-request-token": "secret",
                "dbPath": "C:\\Users\\secret\\db.sqlite"
            }),
        })
        .expect("enqueue should succeed");

    // Duplicate enqueue for same session + kind returns idempotent entry
    let dup = store
        .enqueue(OutboxEnqueueRequest {
            kind: OutboxEntryKind::TypingSession,
            session_id: sid.clone(),
            lesson_id: None,
            timezone: Some("UTC".to_string()),
            payload: json!({ "netWpm": 62.5 }),
        })
        .expect("duplicate enqueue should be idempotent");
    assert_eq!(dup.entry_id, entry.entry_id);

    // Reject path traversal & invalid UUID
    assert!(store.ack("../outside").is_err());
    assert!(
        store
            .enqueue(OutboxEnqueueRequest {
                kind: OutboxEntryKind::TypingSession,
                session_id: "not-a-uuid".to_string(),
                lesson_id: None,
                timezone: None,
                payload: json!({}),
            })
            .is_err()
    );

    // Place a corrupted JSON file to verify quarantine isolation
    std::fs::write(temp.0.join("outbox").join("9999_broken.json"), b"{bad json").unwrap();

    let listed = store
        .list()
        .expect("list should recover from corrupt files");
    assert_eq!(listed.quarantined_count, 1);
    assert_eq!(listed.entries.len(), 1);
    let loaded = &listed.entries[0];
    assert!(loaded.payload.get("token").is_none());
    assert!(loaded.payload.get("x-request-token").is_none());
    assert!(loaded.payload.get("dbPath").is_none());
    assert_eq!(
        loaded.payload.get("netWpm").and_then(|v| v.as_f64()),
        Some(62.5)
    );

    assert!(store.ack(&entry.entry_id).expect("ack should succeed"));
    assert!(
        !store
            .ack(&entry.entry_id)
            .expect("second ack returns false")
    );
    assert!(store.list().unwrap().entries.is_empty());
}
