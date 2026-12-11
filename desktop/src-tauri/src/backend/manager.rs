use std::collections::VecDeque;
use std::io::{BufRead, BufReader, Read};
use std::os::windows::io::AsRawHandle;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Condvar, Mutex};
use std::time::{Duration, Instant};

use log::{info, warn};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use super::job_object::JobObject;

const DEFAULT_HANDSHAKE_TIMEOUT: Duration = Duration::from_secs(90);
const HANDSHAKE_POLL_INTERVAL: Duration = Duration::from_millis(50);
const MAX_STDERR_TAIL_LINES: usize = 16;
const MAX_DIAG_LINE_CHARS: usize = 240;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct BackendConnectionInfo {
    pub port: u16,
    pub token: String,
    pub base_url: String,
}

pub trait ManagedChild: Send {
    fn pid(&self) -> u32;
    fn try_poll(&mut self) -> std::io::Result<Option<String>>;
    fn kill_and_wait(&mut self);
}

struct RealChild {
    child: Child,
}

impl ManagedChild for RealChild {
    fn pid(&self) -> u32 {
        self.child.id()
    }

    fn try_poll(&mut self) -> std::io::Result<Option<String>> {
        self.child
            .try_wait()
            .map(|opt| opt.map(|status| format!("exit status {}", status)))
    }

    fn kill_and_wait(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

pub struct SpawnedBackend {
    pub child: Box<dyn ManagedChild>,
    pub job_object: Option<JobObject>,
    pub stdout: Box<dyn Read + Send>,
    pub stderr: Box<dyn Read + Send>,
}

pub type BackendSpawner = Arc<dyn Fn(&str) -> Result<SpawnedBackend, String> + Send + Sync>;

struct AttemptInner {
    handshake_result: Option<Result<u16, String>>,
    cancel_requested: bool,
    final_outcome: Option<Result<BackendConnectionInfo, String>>,
    waiter_count: usize,
}

pub struct AttemptSlot {
    inner: Mutex<AttemptInner>,
    cv: Condvar,
}

impl AttemptSlot {
    fn new() -> Self {
        Self {
            inner: Mutex::new(AttemptInner {
                handshake_result: None,
                cancel_requested: false,
                final_outcome: None,
                waiter_count: 0,
            }),
            cv: Condvar::new(),
        }
    }

    fn record_handshake(&self, res: Result<u16, String>) {
        let mut guard = self.inner.lock().unwrap();
        if guard.handshake_result.is_none() {
            guard.handshake_result = Some(res);
            self.cv.notify_all();
        }
    }

    fn request_cancel(&self, abort_reason: &str) {
        let mut guard = self.inner.lock().unwrap();
        guard.cancel_requested = true;
        if guard.final_outcome.is_none() {
            guard.final_outcome = Some(Err(abort_reason.to_string()));
        }
        self.cv.notify_all();
    }

    fn resolve(&self, outcome: Result<BackendConnectionInfo, String>) {
        let mut guard = self.inner.lock().unwrap();
        if guard.final_outcome.is_none() {
            guard.final_outcome = Some(outcome);
        }
        self.cv.notify_all();
    }

    fn snapshot(&self) -> (bool, Option<Result<u16, String>>) {
        let guard = self.inner.lock().unwrap();
        (guard.cancel_requested, guard.handshake_result.clone())
    }

    fn wait_tick(&self, timeout: Duration) {
        let guard = self.inner.lock().unwrap();
        if guard.cancel_requested
            || guard.handshake_result.is_some()
            || guard.final_outcome.is_some()
        {
            return;
        }
        let _ = self.cv.wait_timeout(guard, timeout);
    }

    fn wait_for_outcome(&self) -> Result<BackendConnectionInfo, String> {
        let mut guard = self.inner.lock().unwrap();
        guard.waiter_count += 1;
        self.cv.notify_all();
        loop {
            if let Some(outcome) = &guard.final_outcome {
                return outcome.clone();
            }
            guard = self.cv.wait(guard).unwrap();
        }
    }

    #[doc(hidden)]
    pub fn wait_until_waiters_queued(&self, expected: usize) {
        let mut guard = self.inner.lock().unwrap();
        while guard.waiter_count < expected && guard.final_outcome.is_none() {
            guard = self.cv.wait(guard).unwrap();
        }
    }
}

struct StartingState {
    attempt: Arc<AttemptSlot>,
    cancel_requested: bool,
    leader_active: bool,
    child: Option<Box<dyn ManagedChild>>,
    job_object: Option<JobObject>,
}

enum LifecyclePhase {
    Idle,
    Starting(StartingState),
    Running {
        child: Box<dyn ManagedChild>,
        job_object: Option<JobObject>,
        info: BackendConnectionInfo,
    },
    Stopping {
        leader_active: bool,
    },
    Stopped,
}

struct CoordinatorInner {
    phase: LifecyclePhase,
    shutdown_requested: bool,
}

enum StartRole {
    Leader(Arc<AttemptSlot>),
    Waiter(Arc<AttemptSlot>),
    AlreadyRunning(BackendConnectionInfo),
}

enum HandshakeDecision {
    Aborted,
    Failed(String),
    EarlyExit(String),
    TimedOut,
}

struct LeaderCleanupGuard {
    state: Arc<(Mutex<CoordinatorInner>, Condvar)>,
    attempt: Arc<AttemptSlot>,
    armed: bool,
}

impl LeaderCleanupGuard {
    fn disarm(&mut self) {
        self.armed = false;
    }
}

impl Drop for LeaderCleanupGuard {
    fn drop(&mut self) {
        if !self.armed {
            return;
        }

        let mut remaining_child: Option<Box<dyn ManagedChild>> = None;
        let mut remaining_job: Option<JobObject> = None;

        {
            let mut inner = self.state.0.lock().unwrap();
            let shutdown_req = inner.shutdown_requested;
            match &mut inner.phase {
                LifecyclePhase::Starting(ctx) => {
                    remaining_child = ctx.child.take();
                    remaining_job = ctx.job_object.take();
                    if shutdown_req || ctx.cancel_requested {
                        inner.phase = LifecyclePhase::Stopping {
                            leader_active: false,
                        };
                    } else {
                        inner.phase = LifecyclePhase::Idle;
                    }
                    self.state.1.notify_all();
                }
                LifecyclePhase::Stopping { leader_active } => {
                    *leader_active = false;
                    self.state.1.notify_all();
                }
                LifecyclePhase::Idle | LifecyclePhase::Running { .. } | LifecyclePhase::Stopped => {
                }
            }
        }

        if let Some(mut child) = remaining_child {
            child.kill_and_wait();
        }
        drop(remaining_job);
        self.attempt.resolve(Err(
            "Backend startup terminated before completion".to_string()
        ));
    }
}

pub struct BackendManager {
    state: Arc<(Mutex<CoordinatorInner>, Condvar)>,
    spawner: BackendSpawner,
    handshake_timeout: Duration,
    before_publish_hook: Option<Arc<dyn Fn() + Send + Sync>>,
}

impl Default for BackendManager {
    fn default() -> Self {
        Self::new()
    }
}

impl BackendManager {
    pub fn new() -> Self {
        Self::with_spawner_and_timeout(Arc::new(default_spawn_backend), DEFAULT_HANDSHAKE_TIMEOUT)
    }

    pub fn with_spawner_and_timeout(spawner: BackendSpawner, handshake_timeout: Duration) -> Self {
        Self {
            state: Arc::new((
                Mutex::new(CoordinatorInner {
                    phase: LifecyclePhase::Idle,
                    shutdown_requested: false,
                }),
                Condvar::new(),
            )),
            spawner,
            handshake_timeout,
            before_publish_hook: None,
        }
    }

    #[doc(hidden)]
    pub fn set_before_publish_hook(&mut self, hook: Arc<dyn Fn() + Send + Sync>) {
        self.before_publish_hook = Some(hook);
    }

    #[doc(hidden)]
    pub fn active_attempt_for_test(&self) -> Option<Arc<AttemptSlot>> {
        let inner = self.state.0.lock().unwrap();
        match &inner.phase {
            LifecyclePhase::Starting(ctx) => Some(ctx.attempt.clone()),
            _ => None,
        }
    }

    pub fn lifecycle_state(&self) -> &'static str {
        let inner = self.state.0.lock().unwrap();
        match &inner.phase {
            LifecyclePhase::Idle => "Idle",
            LifecyclePhase::Starting(_) => "Starting",
            LifecyclePhase::Running { .. } => "Running",
            LifecyclePhase::Stopping { .. } => "Stopping",
            LifecyclePhase::Stopped => "Stopped",
        }
    }

    pub fn start(&self) -> Result<BackendConnectionInfo, String> {
        let role = self.acquire_start_role()?;
        match role {
            StartRole::AlreadyRunning(info) => Ok(info),
            StartRole::Waiter(attempt) => attempt.wait_for_outcome(),
            StartRole::Leader(attempt) => self.run_leader_startup(attempt),
        }
    }

    fn acquire_start_role(&self) -> Result<StartRole, String> {
        loop {
            let mut stale_child: Option<Box<dyn ManagedChild>> = None;
            let mut stale_job: Option<JobObject> = None;

            {
                let mut inner = self.state.0.lock().unwrap();
                if inner.shutdown_requested {
                    return Err("Backend manager is shutting down or stopped".to_string());
                }

                match &mut inner.phase {
                    LifecyclePhase::Idle => {
                        let attempt = Arc::new(AttemptSlot::new());
                        inner.phase = LifecyclePhase::Starting(StartingState {
                            attempt: attempt.clone(),
                            cancel_requested: false,
                            leader_active: true,
                            child: None,
                            job_object: None,
                        });
                        return Ok(StartRole::Leader(attempt));
                    }
                    LifecyclePhase::Starting(ctx) => {
                        if ctx.cancel_requested {
                            return Err("Backend startup aborted by shutdown".to_string());
                        }
                        return Ok(StartRole::Waiter(ctx.attempt.clone()));
                    }
                    LifecyclePhase::Running { child, info, .. } => match child.try_poll() {
                        Ok(None) => return Ok(StartRole::AlreadyRunning(info.clone())),
                        Ok(Some(status_desc)) => {
                            warn!(
                                "Detected stale backend child process ({}); transitioning to Idle before restart",
                                status_desc
                            );
                        }
                        Err(e) => {
                            warn!(
                                "Failed polling backend process ({}); resetting lifecycle state to Idle",
                                e
                            );
                        }
                    },
                    LifecyclePhase::Stopping { .. } | LifecyclePhase::Stopped => {
                        return Err("Backend manager has been shut down".to_string());
                    }
                }

                let old_phase = std::mem::replace(&mut inner.phase, LifecyclePhase::Idle);
                if let LifecyclePhase::Running {
                    child, job_object, ..
                } = old_phase
                {
                    stale_child = Some(child);
                    stale_job = job_object;
                }
                self.state.1.notify_all();
            }

            if let Some(mut ch) = stale_child {
                ch.kill_and_wait();
            }
            drop(stale_job);
        }
    }

    fn run_leader_startup(
        &self,
        attempt: Arc<AttemptSlot>,
    ) -> Result<BackendConnectionInfo, String> {
        let mut guard = LeaderCleanupGuard {
            state: self.state.clone(),
            attempt: attempt.clone(),
            armed: true,
        };

        let token = Uuid::new_v4().to_string();
        let spawned = match (self.spawner)(&token) {
            Ok(s) => s,
            Err(err) => {
                let err_msg = format!("Failed to spawn backend process: {}", err);
                self.finish_failed_leader(&attempt, err_msg.clone(), None, None);
                guard.disarm();
                return Err(err_msg);
            }
        };

        let SpawnedBackend {
            mut child,
            job_object,
            stdout,
            stderr,
        } = spawned;

        {
            let mut inner = self.state.0.lock().unwrap();
            let cancelled = inner.shutdown_requested
                || match &inner.phase {
                    LifecyclePhase::Starting(ctx) => ctx.cancel_requested,
                    _ => true,
                };

            if cancelled {
                drop(inner);
                drop(stdout);
                drop(stderr);
                child.kill_and_wait();
                drop(job_object);
                let err_msg = "Backend startup aborted by shutdown".to_string();
                attempt.resolve(Err(err_msg.clone()));
                self.clear_stopping_leader();
                guard.disarm();
                return Err(err_msg);
            }

            if let LifecyclePhase::Starting(ctx) = &mut inner.phase {
                ctx.child = Some(child);
                ctx.job_object = job_object;
            }
        }

        let stderr_tail = Arc::new(Mutex::new(VecDeque::with_capacity(MAX_STDERR_TAIL_LINES)));
        let stderr_handle = spawn_stderr_drain_thread(stderr, stderr_tail.clone());
        let stdout_handle = spawn_stdout_reader_thread(stdout, attempt.clone());

        let deadline = Instant::now() + self.handshake_timeout;
        let decision = loop {
            let (cancelled, handshake) = attempt.snapshot();
            if cancelled {
                break HandshakeDecision::Aborted;
            }
            if let Some(Err(msg)) = handshake {
                break HandshakeDecision::Failed(msg);
            }

            if let Some(port) = match &handshake {
                Some(Ok(p)) => Some(*p),
                _ => None,
            } {
                let _ = port;
                if let Some(hook) = &self.before_publish_hook {
                    hook();
                }
            }

            {
                let mut inner = self.state.0.lock().unwrap();
                if inner.shutdown_requested {
                    break HandshakeDecision::Aborted;
                }
                match &mut inner.phase {
                    LifecyclePhase::Starting(ctx) => {
                        if ctx.cancel_requested {
                            break HandshakeDecision::Aborted;
                        }
                        if let Some(ch) = ctx.child.as_mut() {
                            match ch.try_poll() {
                                Ok(Some(exit_desc)) => {
                                    break HandshakeDecision::EarlyExit(exit_desc);
                                }
                                Err(err) => {
                                    break HandshakeDecision::Failed(format!(
                                        "Backend process poll error: {}",
                                        err
                                    ));
                                }
                                Ok(None) => {}
                            }
                        } else {
                            break HandshakeDecision::Aborted;
                        }

                        if let Some(Ok(port)) = handshake {
                            let info = BackendConnectionInfo {
                                port,
                                token: token.clone(),
                                base_url: format!("http://127.0.0.1:{}", port),
                            };
                            let live_child = ctx.child.take().unwrap();
                            let live_pid = live_child.pid();
                            let live_job = ctx.job_object.take();
                            inner.phase = LifecyclePhase::Running {
                                child: live_child,
                                job_object: live_job,
                                info: info.clone(),
                            };
                            self.state.1.notify_all();
                            drop(inner);

                            info!(
                                "Backend startup handshake received: PID {} Port {}",
                                live_pid, port
                            );
                            attempt.resolve(Ok(info.clone()));
                            guard.disarm();
                            return Ok(info);
                        }
                    }
                    LifecyclePhase::Stopping { .. } | LifecyclePhase::Stopped => {
                        break HandshakeDecision::Aborted;
                    }
                    LifecyclePhase::Idle | LifecyclePhase::Running { .. } => {
                        break HandshakeDecision::Failed(
                            "Unexpected backend lifecycle state transition during startup"
                                .to_string(),
                        );
                    }
                }
            }

            let now = Instant::now();
            if now >= deadline {
                break HandshakeDecision::TimedOut;
            }
            let wait_for = (deadline - now).min(HANDSHAKE_POLL_INTERVAL);
            attempt.wait_tick(wait_for);
        };

        let mut cleanup_child: Option<Box<dyn ManagedChild>> = None;
        let mut cleanup_job: Option<JobObject> = None;

        {
            let mut inner = self.state.0.lock().unwrap();
            if let LifecyclePhase::Starting(ctx) = &mut inner.phase {
                cleanup_child = ctx.child.take();
                cleanup_job = ctx.job_object.take();
            }
        }

        if let Some(mut ch) = cleanup_child {
            ch.kill_and_wait();
        }
        drop(cleanup_job);

        if let Some(handle) = stderr_handle {
            let _ = handle.join();
        }
        if let Some(handle) = stdout_handle {
            let _ = handle.join();
        }

        let err_msg = match decision {
            HandshakeDecision::Aborted => "Backend startup aborted by shutdown".to_string(),
            HandshakeDecision::TimedOut => format_diagnostic_error(
                &format!(
                    "Backend startup failed: Timed out after {}s waiting for backend port handshake",
                    self.handshake_timeout.as_secs()
                ),
                &stderr_tail,
            ),
            HandshakeDecision::EarlyExit(exit_desc) => format_diagnostic_error(
                &format!(
                    "Backend startup failed: Backend process exited early with {}",
                    exit_desc
                ),
                &stderr_tail,
            ),
            HandshakeDecision::Failed(msg) => {
                format_diagnostic_error(&format!("Backend startup failed: {}", msg), &stderr_tail)
            }
        };

        self.finish_failed_leader(&attempt, err_msg.clone(), None, None);
        guard.disarm();
        Err(err_msg)
    }

    fn finish_failed_leader(
        &self,
        attempt: &Arc<AttemptSlot>,
        err_msg: String,
        mut child_opt: Option<Box<dyn ManagedChild>>,
        mut job_opt: Option<JobObject>,
    ) {
        let mut transition_child: Option<Box<dyn ManagedChild>> = None;
        let mut transition_job: Option<JobObject> = None;

        {
            let mut inner = self.state.0.lock().unwrap();
            let shutdown_req = inner.shutdown_requested;
            match &mut inner.phase {
                LifecyclePhase::Starting(ctx) => {
                    transition_child = ctx.child.take();
                    transition_job = ctx.job_object.take();
                    if shutdown_req || ctx.cancel_requested {
                        inner.phase = LifecyclePhase::Stopping {
                            leader_active: false,
                        };
                    } else {
                        inner.phase = LifecyclePhase::Idle;
                    }
                    self.state.1.notify_all();
                }
                LifecyclePhase::Stopping { leader_active } => {
                    *leader_active = false;
                    self.state.1.notify_all();
                }
                LifecyclePhase::Idle | LifecyclePhase::Running { .. } | LifecyclePhase::Stopped => {
                }
            }
        }

        if let Some(mut ch) = child_opt.take().or(transition_child) {
            ch.kill_and_wait();
        }
        drop(job_opt.take().or(transition_job));
        attempt.resolve(Err(err_msg));
    }

    fn clear_stopping_leader(&self) {
        let mut inner = self.state.0.lock().unwrap();
        let shutdown_req = inner.shutdown_requested;
        match &mut inner.phase {
            LifecyclePhase::Stopping { leader_active } => {
                *leader_active = false;
                self.state.1.notify_all();
            }
            LifecyclePhase::Starting(ctx) => {
                ctx.leader_active = false;
                if shutdown_req || ctx.cancel_requested {
                    inner.phase = LifecyclePhase::Stopping {
                        leader_active: false,
                    };
                } else {
                    inner.phase = LifecyclePhase::Idle;
                }
                self.state.1.notify_all();
            }
            LifecyclePhase::Idle | LifecyclePhase::Running { .. } | LifecyclePhase::Stopped => {}
        }
    }

    pub fn get_connection(&self) -> Result<BackendConnectionInfo, String> {
        let inner = self.state.0.lock().unwrap();
        match &inner.phase {
            LifecyclePhase::Running { info, .. } => Ok(info.clone()),
            _ => Err("Backend is not currently running or initialized".to_string()),
        }
    }

    pub fn shutdown(&self) {
        info!("Shutting down backend manager and child processes...");

        let mut taken_child: Option<Box<dyn ManagedChild>> = None;
        let mut taken_job: Option<JobObject> = None;
        let mut cancel_attempt: Option<Arc<AttemptSlot>> = None;

        {
            let mut inner = self.state.0.lock().unwrap();
            inner.shutdown_requested = true;

            match &mut inner.phase {
                LifecyclePhase::Stopped => return,
                LifecyclePhase::Stopping { .. } => {
                    while !matches!(inner.phase, LifecyclePhase::Stopped) {
                        inner = self.state.1.wait(inner).unwrap();
                    }
                    return;
                }
                LifecyclePhase::Idle => {
                    inner.phase = LifecyclePhase::Stopped;
                    self.state.1.notify_all();
                    info!("Backend shutdown complete.");
                    return;
                }
                LifecyclePhase::Running { .. } => {
                    let prev = std::mem::replace(
                        &mut inner.phase,
                        LifecyclePhase::Stopping {
                            leader_active: false,
                        },
                    );
                    if let LifecyclePhase::Running {
                        child, job_object, ..
                    } = prev
                    {
                        taken_child = Some(child);
                        taken_job = job_object;
                    }
                    self.state.1.notify_all();
                }
                LifecyclePhase::Starting(ctx) => {
                    ctx.cancel_requested = true;
                    taken_child = ctx.child.take();
                    taken_job = ctx.job_object.take();
                    cancel_attempt = Some(ctx.attempt.clone());
                    let leader_active = ctx.leader_active;
                    inner.phase = LifecyclePhase::Stopping { leader_active };
                    self.state.1.notify_all();
                }
            }
        }

        if let Some(attempt) = cancel_attempt {
            attempt.request_cancel("Backend startup aborted by shutdown");
        }
        if let Some(mut ch) = taken_child {
            ch.kill_and_wait();
        }
        drop(taken_job);

        let mut inner = self.state.0.lock().unwrap();
        while let LifecyclePhase::Stopping {
            leader_active: true,
        } = inner.phase
        {
            inner = self.state.1.wait(inner).unwrap();
        }
        inner.phase = LifecyclePhase::Stopped;
        self.state.1.notify_all();
        info!("Backend shutdown complete.");
    }
}

fn spawn_stdout_reader_thread(
    reader: Box<dyn Read + Send>,
    attempt: Arc<AttemptSlot>,
) -> Option<std::thread::JoinHandle<()>> {
    std::thread::Builder::new()
        .name("backend-stdout-drain".to_string())
        .spawn(move || {
            let buf_reader = BufReader::new(reader);
            let mut handshake_published = false;
            for line in buf_reader.lines() {
                match line {
                    Ok(text) => {
                        if !handshake_published
                            && let Some(pos) = text.find("[TYPING_TRAINER_BACKEND_PORT] port=")
                        {
                            let port_str =
                                text[pos + "[TYPING_TRAINER_BACKEND_PORT] port=".len()..].trim();
                            if let Ok(port) = port_str.parse::<u16>() {
                                handshake_published = true;
                                attempt.record_handshake(Ok(port));
                            }
                        }
                    }
                    Err(_) => break,
                }
            }
            if !handshake_published {
                attempt.record_handshake(Err(
                    "Backend stdout stream closed before port handshake".to_string()
                ));
            }
        })
        .ok()
}

fn spawn_stderr_drain_thread(
    reader: Box<dyn Read + Send>,
    stderr_tail: Arc<Mutex<VecDeque<String>>>,
) -> Option<std::thread::JoinHandle<()>> {
    std::thread::Builder::new()
        .name("backend-stderr-drain".to_string())
        .spawn(move || {
            let buf_reader = BufReader::new(reader);
            for line in buf_reader.lines() {
                match line {
                    Ok(text) => {
                        let sanitized = sanitize_diagnostic_line(&text);
                        if !sanitized.is_empty() {
                            warn!("[backend stderr] {}", sanitized);
                            let mut tail = stderr_tail.lock().unwrap();
                            if tail.len() >= MAX_STDERR_TAIL_LINES {
                                tail.pop_front();
                            }
                            tail.push_back(sanitized);
                        }
                    }
                    Err(_) => break,
                }
            }
        })
        .ok()
}

fn format_diagnostic_error(base: &str, stderr_tail: &Arc<Mutex<VecDeque<String>>>) -> String {
    let tail = stderr_tail.lock().unwrap();
    if tail.is_empty() {
        return base.to_string();
    }
    let summary: Vec<String> = tail.iter().cloned().collect();
    format!("{} | recent stderr: {}", base, summary.join(" ; "))
}

pub fn sanitize_diagnostic_line(line: &str) -> String {
    let mut sanitized = line.trim().to_string();
    if sanitized.is_empty() {
        return String::new();
    }

    for key in [
        "--TYPING_TRAINER_AUTH_TOKEN=",
        "TYPING_TRAINER_AUTH_TOKEN=",
        "--TYPING_TRAINER_DB_PATH=",
        "TYPING_TRAINER_DB_PATH=",
        "X-Request-Token:",
        "X-Request-Token=",
    ] {
        sanitized = redact_key_value(&sanitized, key);
    }

    sanitized = redact_windows_paths(&sanitized);

    if sanitized.chars().count() > MAX_DIAG_LINE_CHARS {
        let mut truncated: String = sanitized.chars().take(MAX_DIAG_LINE_CHARS).collect();
        truncated.push_str("...");
        truncated
    } else {
        sanitized
    }
}

fn redact_key_value(input: &str, key: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut rest = input;
    while let Some(idx) = rest.find(key) {
        out.push_str(&rest[..idx]);
        out.push_str(key);
        out.push_str("[REDACTED]");
        let after_key = &rest[idx + key.len()..];
        let trimmed = after_key.trim_start_matches([' ', '"', '\'']);
        let skip = if after_key.starts_with('"') {
            trimmed
                .find('"')
                .map(|end| (after_key.len() - trimmed.len()) + end + 1)
                .unwrap_or(after_key.len())
        } else {
            after_key
                .find(|c: char| c.is_whitespace() || c == ',' || c == ';' || c == ')')
                .unwrap_or(after_key.len())
        };
        rest = &after_key[skip..];
    }
    out.push_str(rest);
    out
}

fn redact_windows_paths(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = String::with_capacity(input.len());
    let mut i = 0;
    while i < bytes.len() {
        if i + 2 < bytes.len()
            && bytes[i].is_ascii_alphabetic()
            && bytes[i + 1] == b':'
            && (bytes[i + 2] == b'\\' || bytes[i + 2] == b'/')
        {
            out.push_str("[REDACTED_PATH]");
            i += 3;
            while i < bytes.len()
                && !bytes[i].is_ascii_whitespace()
                && bytes[i] != b'"'
                && bytes[i] != b'\''
                && bytes[i] != b';'
                && bytes[i] != b','
                && bytes[i] != b')'
            {
                i += 1;
            }
        } else if let Some(ch) = input[i..].chars().next() {
            out.push(ch);
            i += ch.len_utf8();
        } else {
            break;
        }
    }
    out
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BackendRuntimePaths {
    pub java_executable: PathBuf,
    pub jar_path: Option<PathBuf>,
    pub backend_work_dir: Option<PathBuf>,
}

fn default_spawn_backend(token: &str) -> Result<SpawnedBackend, String> {
    info!("Initializing Windows Job Object for backend child process supervision...");
    let job = JobObject::create()?;

    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    let runtime = locate_backend_runtime_with_exe(std::env::current_exe().ok().as_deref(), &cwd);
    let db_path = prepare_database_path()?;
    let log_file = canonical_app_data_dir().ok().and_then(|dir| {
        let log_dir = dir.join("logs");
        std::fs::create_dir_all(&log_dir)
            .ok()
            .map(|()| log_dir.join("backend.log"))
    });

    info!(
        "Starting Spring Boot backend (bundled_jar={}) with database path: {:?}",
        runtime.jar_path.is_some(),
        db_path
    );

    let mut cmd = if let Some(jar_path) = &runtime.jar_path {
        let mut c = Command::new(&runtime.java_executable);
        c.arg("-jar")
            .arg(jar_path)
            .arg(format!("--TYPING_TRAINER_AUTH_TOKEN={}", token))
            .arg(format!("--TYPING_TRAINER_DB_PATH={}", db_path.display()))
            .arg("--server.port=0")
            .arg("--server.address=127.0.0.1")
            .arg("--logging.logback.rollingpolicy.max-file-size=5MB")
            .arg("--logging.logback.rollingpolicy.max-history=5")
            .arg("--logging.logback.rollingpolicy.total-size-cap=25MB");
        if let Some(log_path) = &log_file {
            c.arg(format!("--logging.file.name={}", log_path.display()));
        }
        c
    } else {
        let work_dir = runtime
            .backend_work_dir
            .unwrap_or_else(|| PathBuf::from("..").join("backend"));
        let log_arg = log_file
            .as_ref()
            .map(|p| format!(" --logging.file.name='{}'", p.display()))
            .unwrap_or_default();
        let mut c = Command::new("cmd");
        c.current_dir(work_dir)
            .arg("/c")
            .arg(format!(
                "mvnw.cmd spring-boot:run -Dspring-boot.run.arguments=\"--TYPING_TRAINER_AUTH_TOKEN={} --TYPING_TRAINER_DB_PATH='{}' --server.port=0 --server.address=127.0.0.1 --logging.logback.rollingpolicy.max-file-size=5MB --logging.logback.rollingpolicy.max-history=5 --logging.logback.rollingpolicy.total-size-cap=25MB{}\"",
                token,
                db_path.display(),
                log_arg
            ));
        c
    };

    cmd.stdout(Stdio::piped());
    cmd.stderr(Stdio::piped());

    let mut child_proc = cmd.spawn().map_err(|e| format!("{}", e))?;

    job.assign_process(child_proc.as_raw_handle())?;
    info!(
        "Assigned child process (PID: {:?}) to Win32 Job Object",
        child_proc.id()
    );

    let stdout = child_proc
        .stdout
        .take()
        .ok_or_else(|| "Failed to capture backend stdout".to_string())?;
    let stderr = child_proc
        .stderr
        .take()
        .ok_or_else(|| "Failed to capture backend stderr".to_string())?;

    Ok(SpawnedBackend {
        child: Box::new(RealChild { child: child_proc }),
        job_object: Some(job),
        stdout: Box::new(stdout),
        stderr: Box::new(stderr),
    })
}

fn resolve_system_java_binary() -> PathBuf {
    if let Ok(java_home) = std::env::var("JAVA_HOME") {
        let candidate = PathBuf::from(java_home).join("bin").join("java.exe");
        if candidate.exists() {
            return candidate;
        }
    }
    PathBuf::from("java")
}

pub fn locate_backend_runtime_with_exe(exe_path: Option<&Path>, cwd: &Path) -> BackendRuntimePaths {
    if let Some(exe) = exe_path {
        let exe_dir = exe.parent().unwrap_or(exe);

        // 1. Approved T4 nested production bundle layout:
        //    <EXE_DIR>/resources/backend/typing-trainer-backend.jar
        //    <EXE_DIR>/resources/backend/jre/bin/java.exe
        let nested_jar = exe_dir
            .join("resources")
            .join("backend")
            .join("typing-trainer-backend.jar");
        if nested_jar.exists() {
            let bundled_java = exe_dir
                .join("resources")
                .join("backend")
                .join("jre")
                .join("bin")
                .join("java.exe");
            let java_executable = if bundled_java.exists() {
                bundled_java
            } else {
                resolve_system_java_binary()
            };
            return BackendRuntimePaths {
                java_executable,
                jar_path: Some(nested_jar),
                backend_work_dir: None,
            };
        }

        // 2. Legacy flat bundle layout fallback:
        //    <EXE_DIR>/resources/typing-trainer-backend.jar
        let flat_jar = exe_dir.join("resources").join("typing-trainer-backend.jar");
        if flat_jar.exists() {
            let bundled_java = exe_dir
                .join("resources")
                .join("jre")
                .join("bin")
                .join("java.exe");
            let java_executable = if bundled_java.exists() {
                bundled_java
            } else {
                resolve_system_java_binary()
            };
            return BackendRuntimePaths {
                java_executable,
                jar_path: Some(flat_jar),
                backend_work_dir: None,
            };
        }
    }

    // 3. Development packaged JAR fallback
    for dev_jar in [
        cwd.join("backend")
            .join("target")
            .join("typing-trainer-backend-0.1.0-SNAPSHOT.jar"),
        cwd.join("..")
            .join("backend")
            .join("target")
            .join("typing-trainer-backend-0.1.0-SNAPSHOT.jar"),
    ] {
        if dev_jar.exists() {
            return BackendRuntimePaths {
                java_executable: resolve_system_java_binary(),
                jar_path: Some(dev_jar),
                backend_work_dir: None,
            };
        }
    }

    // 4. Development Maven Wrapper fallback
    let work_dir = [cwd.join("backend"), cwd.join("..").join("backend")]
        .into_iter()
        .find(|dir| dir.join("mvnw.cmd").exists());

    BackendRuntimePaths {
        java_executable: resolve_system_java_binary(),
        jar_path: None,
        backend_work_dir: work_dir,
    }
}

pub fn canonical_app_data_dir() -> Result<PathBuf, String> {
    dirs::data_local_dir()
        .ok_or_else(|| "Could not find local application data directory".to_string())
        .map(|base| base.join("TypingTrainer"))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LegacyDbMigrationStatus {
    FreshLocal,
    AlreadyInLocal,
    MigratedFromRoaming,
}

fn copy_file_atomically(src: &Path, dst: &Path) -> Result<(), String> {
    let parent = dst
        .parent()
        .ok_or_else(|| "Missing target parent directory during database migration".to_string())?;
    std::fs::create_dir_all(parent)
        .map_err(|e| format!("Failed to create local database directory: {}", e))?;

    let tmp_name = format!(
        "{}.migrating.{}.tmp",
        dst.file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("typing-trainer.db"),
        Uuid::new_v4()
    );
    let tmp_path = parent.join(tmp_name);

    let copy_res = (|| -> Result<(), String> {
        let copied = std::fs::copy(src, &tmp_path)
            .map_err(|e| format!("Failed copying legacy database file: {}", e))?;
        let src_len = std::fs::metadata(src)
            .map_err(|e| format!("Failed reading legacy database metadata: {}", e))?
            .len();
        if copied != src_len {
            return Err(format!(
                "Incomplete legacy database copy ({} of {} bytes)",
                copied, src_len
            ));
        }
        let file = std::fs::OpenOptions::new()
            .read(true)
            .write(true)
            .open(&tmp_path)
            .map_err(|e| format!("Failed opening staged database copy: {}", e))?;
        file.sync_all()
            .map_err(|e| format!("Failed flushing staged database copy: {}", e))?;
        drop(file);
        std::fs::rename(&tmp_path, dst)
            .map_err(|e| format!("Failed activating local database copy: {}", e))?;
        Ok(())
    })();

    if copy_res.is_err() {
        let _ = std::fs::remove_file(&tmp_path);
    }
    copy_res
}

pub fn prepare_database_path_with_roots(
    roaming_base: Option<&Path>,
    local_base: &Path,
) -> Result<(PathBuf, LegacyDbMigrationStatus), String> {
    let local_app_dir = local_base.join("TypingTrainer");
    let local_db = local_app_dir.join("data").join("typing-trainer.db");

    let legacy_db = roaming_base
        .map(|base| {
            base.join("TypingTrainer")
                .join("data")
                .join("typing-trainer.db")
        })
        .filter(|path| path != &local_db);

    if local_db.exists() {
        if legacy_db.as_ref().is_some_and(|p| p.exists()) {
            warn!(
                "Canonical LocalAppData database already exists; leaving legacy Roaming database untouched."
            );
        }
        return Ok((local_db, LegacyDbMigrationStatus::AlreadyInLocal));
    }

    if let Some(roaming_db) = legacy_db
        && roaming_db.exists()
    {
        // Clear any stale shared-memory index before copying WAL/DB into a fresh Local path.
        let mut local_shm_os = local_db.as_os_str().to_os_string();
        local_shm_os.push("-shm");
        let _ = std::fs::remove_file(PathBuf::from(local_shm_os));

        // Copy non-empty companion WAL first so SQLite recovers any committed WAL frames safely.
        let mut roaming_wal_os = roaming_db.as_os_str().to_os_string();
        roaming_wal_os.push("-wal");
        let roaming_wal = PathBuf::from(roaming_wal_os);

        if roaming_wal.exists()
            && std::fs::metadata(&roaming_wal)
                .map(|m| m.len() > 0)
                .unwrap_or(false)
        {
            let mut local_wal_os = local_db.as_os_str().to_os_string();
            local_wal_os.push("-wal");
            copy_file_atomically(&roaming_wal, &PathBuf::from(local_wal_os))?;
        }

        copy_file_atomically(&roaming_db, &local_db)?;
        info!(
            "Non-destructively copied legacy Roaming SQLite database to canonical LocalAppData path."
        );
        return Ok((local_db, LegacyDbMigrationStatus::MigratedFromRoaming));
    }

    Ok((local_db, LegacyDbMigrationStatus::FreshLocal))
}

fn prepare_database_path() -> Result<PathBuf, String> {
    let local_base = dirs::data_local_dir()
        .ok_or_else(|| "Could not find local application data directory".to_string())?;
    let roaming_base = dirs::data_dir();
    let (db_path, _) = prepare_database_path_with_roots(roaming_base.as_deref(), &local_base)?;
    Ok(db_path)
}
