fn main() {
    if let Ok(path) = std::env::var("PATH")
        && !path.contains("msys64")
        && std::path::Path::new(r"C:\msys64\mingw64\bin").exists()
    {
        // SAFETY: In single-threaded build script execution before tauri_build invokes external windres tool
        unsafe {
            std::env::set_var("PATH", format!(r"C:\msys64\mingw64\bin;{}", path));
        }
    }
    tauri_build::build();

    if let Ok(out_dir) = std::env::var("OUT_DIR") {
        let out_path = std::path::Path::new(&out_dir);
        for candidate in ["libresource.a", "resource.lib"] {
            let resource_path = out_path.join(candidate);
            if resource_path.exists() {
                println!("cargo:rustc-link-arg-tests={}", resource_path.display());
            }
        }
    }
}
