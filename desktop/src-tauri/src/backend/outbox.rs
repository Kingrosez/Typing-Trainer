use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::fs::OpenOptions;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use uuid::Uuid;

use super::manager::canonical_app_data_dir;

pub const MAX_OUTBOX_ENTRIES: usize = 200;
pub const MAX_PAYLOAD_BYTES: usize = 512 * 1024;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum OutboxEntryKind {
    TypingSession,
    LessonCompletion,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OutboxEntry {
    pub entry_id: String,
    pub kind: OutboxEntryKind,
    pub session_id: String,
    pub lesson_id: Option<String>,
    pub timezone: Option<String>,
    pub queued_at_ms: u64,
    pub retry_count: u32,
    pub payload: Value,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OutboxEnqueueRequest {
    pub kind: OutboxEntryKind,
    pub session_id: String,
    pub lesson_id: Option<String>,
    pub timezone: Option<String>,
    pub payload: Value,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OutboxListResult {
    pub entries: Vec<OutboxEntry>,
    pub quarantined_count: usize,
}

/// Manages CL-04 Option 2 persistent JSON outbox stored in `%LOCALAPPDATA%\TypingTrainer\outbox\`.
/// Uses atomic temp-file + fsync + rename and quarantines corrupted JSON entries rather than dropping queue progress.
pub struct OutboxStore {
    root_dir: PathBuf,
}

impl OutboxStore {
    pub fn default_store() -> Result<Self, String> {
        let base = canonical_app_data_dir()?;
        Ok(Self {
            root_dir: base.join("outbox"),
        })
    }

    pub fn with_root(root_dir: PathBuf) -> Self {
        Self { root_dir }
    }

    pub fn enqueue(&self, req: OutboxEnqueueRequest) -> Result<OutboxEntry, String> {
        let session_uuid = Uuid::parse_str(req.session_id.trim())
            .map_err(|_| "Invalid sessionId UUID in outbox request".to_string())?;
        let canonical_session_id = session_uuid.to_string();

        if req.kind == OutboxEntryKind::LessonCompletion {
            let lesson_id = req.lesson_id.as_deref().map(str::trim).unwrap_or("");
            if !is_safe_identifier(lesson_id) {
                return Err("Invalid lessonId in lesson_completion outbox entry".to_string());
            }
        }

        let sanitized_payload = sanitize_payload_value(req.payload)?;
        let serialized_payload_check = serde_json::to_vec(&sanitized_payload)
            .map_err(|e| format!("Failed serializing outbox payload: {}", e))?;
        if serialized_payload_check.len() > MAX_PAYLOAD_BYTES {
            return Err("Outbox payload exceeds 512KB limit".to_string());
        }

        std::fs::create_dir_all(&self.root_dir)
            .map_err(|e| format!("Failed creating outbox directory: {}", e))?;

        let existing = self.list_pending_filenames()?;
        if existing.len() >= MAX_OUTBOX_ENTRIES {
            return Err(format!(
                "Outbox queue capacity ({}) reached; drain pending entries first",
                MAX_OUTBOX_ENTRIES
            ));
        }

        // Preserve existing queued item if this sessionId is already queued (idempotent enqueue).
        for file_name in &existing {
            if let Ok(entry) = self.read_entry_file(file_name)
                && entry.session_id == canonical_session_id
                && entry.kind == req.kind
            {
                return Ok(entry);
            }
        }

        let now_ms = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;
        let entry_id = format!("{:016}_{}", now_ms, canonical_session_id);
        let file_name = format!("{}.json", entry_id);

        let entry = OutboxEntry {
            entry_id: entry_id.clone(),
            kind: req.kind,
            session_id: canonical_session_id,
            lesson_id: req.lesson_id.map(|s| s.trim().to_string()),
            timezone: req
                .timezone
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty()),
            queued_at_ms: now_ms,
            retry_count: 0,
            payload: sanitized_payload,
        };

        let bytes = serde_json::to_vec_pretty(&entry)
            .map_err(|e| format!("Failed encoding outbox entry: {}", e))?;
        if bytes.len() > MAX_PAYLOAD_BYTES {
            return Err("Encoded outbox entry exceeds size limit".to_string());
        }

        let dst_path = self.root_dir.join(&file_name);
        atomic_write_bytes(&dst_path, &bytes)?;

        Ok(entry)
    }

    pub fn list(&self) -> Result<OutboxListResult, String> {
        if !self.root_dir.exists() {
            return Ok(OutboxListResult {
                entries: Vec::new(),
                quarantined_count: 0,
            });
        }

        let file_names = self.list_pending_filenames()?;
        let mut entries = Vec::with_capacity(file_names.len());
        let mut quarantined_count = 0;

        for file_name in file_names {
            match self.read_entry_file(&file_name) {
                Ok(entry) => entries.push(entry),
                Err(_) => {
                    if self.quarantine_corrupt_file(&file_name).is_ok() {
                        quarantined_count += 1;
                    }
                }
            }
        }

        Ok(OutboxListResult {
            entries,
            quarantined_count,
        })
    }

    pub fn ack(&self, entry_id: &str) -> Result<bool, String> {
        let valid_id = validate_entry_id(entry_id)?;
        let path = self.root_dir.join(format!("{}.json", valid_id));
        if !path.exists() {
            return Ok(false);
        }
        std::fs::remove_file(&path)
            .map_err(|e| format!("Failed removing acknowledged outbox entry: {}", e))?;
        Ok(true)
    }

    fn list_pending_filenames(&self) -> Result<Vec<String>, String> {
        if !self.root_dir.exists() {
            return Ok(Vec::new());
        }
        let mut names = Vec::new();
        let read_dir = std::fs::read_dir(&self.root_dir)
            .map_err(|e| format!("Failed reading outbox directory: {}", e))?;
        for entry_res in read_dir {
            let entry = entry_res.map_err(|e| format!("Outbox dir read error: {}", e))?;
            let path = entry.path();
            if !path.is_file() {
                continue;
            }
            if let Some(name) = path.file_name().and_then(|s| s.to_str())
                && name.ends_with(".json")
                && !name.contains(".tmp.")
            {
                names.push(name.to_string());
            }
        }
        names.sort();
        Ok(names)
    }

    fn read_entry_file(&self, file_name: &str) -> Result<OutboxEntry, String> {
        let path = self.root_dir.join(file_name);
        let metadata = std::fs::metadata(&path)
            .map_err(|e| format!("Failed reading outbox file metadata: {}", e))?;
        if metadata.len() as usize > MAX_PAYLOAD_BYTES {
            return Err("Outbox file exceeds max payload size".to_string());
        }
        let content = std::fs::read_to_string(&path)
            .map_err(|e| format!("Failed reading outbox file: {}", e))?;
        let parsed: OutboxEntry =
            serde_json::from_str(&content).map_err(|e| format!("Corrupt outbox JSON: {}", e))?;
        Uuid::parse_str(&parsed.session_id)
            .map_err(|_| "Corrupt outbox entry: invalid sessionId".to_string())?;
        validate_entry_id(&parsed.entry_id)?;
        Ok(parsed)
    }

    fn quarantine_corrupt_file(&self, file_name: &str) -> Result<(), String> {
        let quarantine_dir = self.root_dir.join("quarantine");
        std::fs::create_dir_all(&quarantine_dir)
            .map_err(|e| format!("Failed creating outbox quarantine directory: {}", e))?;
        let src = self.root_dir.join(file_name);
        let dst = quarantine_dir.join(format!("{}.{}.corrupt", file_name, Uuid::new_v4()));
        std::fs::rename(&src, &dst)
            .map_err(|e| format!("Failed quarantining corrupt outbox entry: {}", e))?;
        Ok(())
    }
}

fn validate_entry_id(entry_id: &str) -> Result<String, String> {
    let trimmed = entry_id.trim();
    if trimmed.is_empty()
        || trimmed.len() > 80
        || !trimmed
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
    {
        return Err("Invalid outbox entryId format".to_string());
    }
    Ok(trimmed.to_string())
}

fn is_safe_identifier(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= 64
        && value
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-')
}

fn sanitize_payload_value(value: Value) -> Result<Value, String> {
    match value {
        Value::Object(map) => {
            let mut clean = Map::new();
            for (k, v) in map {
                let lower = k.to_ascii_lowercase();
                // Defense-in-depth: never persist tokens, authorization headers, or machine DB paths in outbox.
                if lower.contains("token")
                    || lower.contains("authorization")
                    || lower == "dbpath"
                    || lower == "db_path"
                    || lower == "rawkeystrokes"
                    || lower == "raw_keystrokes"
                {
                    continue;
                }
                clean.insert(k, sanitize_payload_value(v)?);
            }
            Ok(Value::Object(clean))
        }
        Value::Array(items) => {
            let mut clean = Vec::with_capacity(items.len());
            for item in items {
                clean.push(sanitize_payload_value(item)?);
            }
            Ok(Value::Array(clean))
        }
        other => Ok(other),
    }
}

fn atomic_write_bytes(dst: &Path, bytes: &[u8]) -> Result<(), String> {
    let parent = dst
        .parent()
        .ok_or_else(|| "Missing outbox parent directory".to_string())?;
    let tmp_name = format!(
        "{}.tmp.{}",
        dst.file_name()
            .and_then(|s| s.to_str())
            .unwrap_or("entry.json"),
        Uuid::new_v4()
    );
    let tmp_path = parent.join(tmp_name);

    let write_res = (|| -> Result<(), String> {
        let mut file = OpenOptions::new()
            .create_new(true)
            .read(true)
            .write(true)
            .open(&tmp_path)
            .map_err(|e| format!("Failed creating temp outbox file: {}", e))?;
        file.write_all(bytes)
            .map_err(|e| format!("Failed writing temp outbox file: {}", e))?;
        file.sync_all()
            .map_err(|e| format!("Failed flushing temp outbox file: {}", e))?;
        drop(file);
        std::fs::rename(&tmp_path, dst)
            .map_err(|e| format!("Failed renaming temp outbox file: {}", e))?;
        Ok(())
    })();

    if write_res.is_err() {
        let _ = std::fs::remove_file(&tmp_path);
    }
    write_res
}
