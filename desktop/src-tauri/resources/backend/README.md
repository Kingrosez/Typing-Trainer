# Bundled Backend Staging Directory (T4)

This directory is mapped in `desktop/src-tauri/tauri.conf.json` (`bundle.resources`).

During release packaging (`scripts/windows/package-backend-jre.ps1`), the following
gitignored runtime artifacts are staged here before `tauri build`:

- `typing-trainer-backend.jar`
- `jre/` (stripped Java 21 `jlink` runtime image)
