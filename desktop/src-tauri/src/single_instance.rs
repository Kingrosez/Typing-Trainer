use std::ffi::c_void;
use std::ptr::null_mut;

const ERROR_ALREADY_EXISTS: u32 = 183;
const SW_RESTORE: i32 = 9;

#[cfg(target_os = "windows")]
unsafe extern "system" {
    fn CreateMutexW(
        lp_mutex_attributes: *mut c_void,
        b_initial_owner: i32,
        lp_name: *const u16,
    ) -> *mut c_void;
    fn GetLastError() -> u32;
    fn CloseHandle(h_object: *mut c_void) -> i32;
    fn FindWindowW(lp_class_name: *const u16, lp_window_name: *const u16) -> *mut c_void;
    fn ShowWindow(h_wnd: *mut c_void, n_cmd_show: i32) -> i32;
    fn SetForegroundWindow(h_wnd: *mut c_void) -> i32;
    fn IsIconic(h_wnd: *mut c_void) -> i32;
}

/// Process-lifetime Win32 named mutex guard enforcing single-instance execution
/// per SECURITY.md §17.1 / T3 without introducing unpinned external crates.
pub struct SingleInstanceGuard {
    #[cfg(target_os = "windows")]
    handle: *mut c_void,
    already_running: bool,
}

#[cfg(target_os = "windows")]
unsafe impl Send for SingleInstanceGuard {}
#[cfg(target_os = "windows")]
unsafe impl Sync for SingleInstanceGuard {}

impl SingleInstanceGuard {
    pub const DEFAULT_MUTEX_NAME: &'static str = r"Local\TypingTrainer_SingleInstance_Mutex";

    pub fn acquire_default() -> Result<Self, String> {
        Self::acquire_named(Self::DEFAULT_MUTEX_NAME)
    }

    pub fn acquire_named(mutex_name: &str) -> Result<Self, String> {
        if mutex_name.trim().is_empty() || mutex_name.contains('\0') {
            return Err("Invalid single-instance mutex name".to_string());
        }

        #[cfg(target_os = "windows")]
        {
            let wide_name: Vec<u16> = mutex_name
                .encode_utf16()
                .chain(std::iter::once(0))
                .collect();

            // Clear any pre-existing thread last-error by checking immediately after CreateMutexW
            let handle = unsafe { CreateMutexW(null_mut(), 0, wide_name.as_ptr()) };
            if handle.is_null() {
                return Err("Failed to create Win32 single-instance mutex".to_string());
            }

            let last_error = unsafe { GetLastError() };
            if last_error == ERROR_ALREADY_EXISTS {
                unsafe {
                    CloseHandle(handle);
                }
                return Ok(Self {
                    handle: null_mut(),
                    already_running: true,
                });
            }

            Ok(Self {
                handle,
                already_running: false,
            })
        }

        #[cfg(not(target_os = "windows"))]
        {
            Ok(Self {
                already_running: false,
            })
        }
    }

    pub fn is_secondary_instance(&self) -> bool {
        self.already_running
    }

    /// Best-effort attempt to restore and bring an already-running Typing Trainer window forward.
    pub fn focus_existing_window(title: &str) {
        #[cfg(target_os = "windows")]
        {
            if title.is_empty() || title.contains('\0') {
                return;
            }
            let wide_title: Vec<u16> = title.encode_utf16().chain(std::iter::once(0)).collect();
            unsafe {
                let hwnd = FindWindowW(std::ptr::null(), wide_title.as_ptr());
                if !hwnd.is_null() {
                    if IsIconic(hwnd) != 0 {
                        ShowWindow(hwnd, SW_RESTORE);
                    }
                    SetForegroundWindow(hwnd);
                }
            }
        }
        #[cfg(not(target_os = "windows"))]
        {
            let _ = title;
        }
    }
}

impl Drop for SingleInstanceGuard {
    fn drop(&mut self) {
        #[cfg(target_os = "windows")]
        if !self.handle.is_null() {
            unsafe {
                CloseHandle(self.handle);
            }
            self.handle = null_mut();
        }
    }
}
