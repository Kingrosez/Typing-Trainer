param(
    [switch]$SkipMavenBuild
)

$ErrorActionPreference = "Stop"

$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$BackendDir = Join-Path $RepoRoot "backend"
$ResourcesBackendDir = Join-Path $RepoRoot "desktop\src-tauri\resources\backend"
$TargetJreDir = Join-Path $ResourcesBackendDir "jre"
$TargetJarPath = Join-Path $ResourcesBackendDir "typing-trainer-backend.jar"

$RequiredModules = @(
    "java.base",
    "java.desktop",
    "java.instrument",
    "java.management",
    "java.naming",
    "java.net.http",
    "java.prefs",
    "java.rmi",
    "java.scripting",
    "java.security.jgss",
    "java.security.sasl",
    "java.sql",
    "java.sql.rowset",
    "java.transaction.xa",
    "java.xml",
    "jdk.crypto.ec",
    "jdk.management",
    "jdk.unsupported"
) -join ","

New-Item -ItemType Directory -Force -Path $ResourcesBackendDir | Out-Null

if (-not $SkipMavenBuild) {
    Write-Host "[T4] Building Spring Boot backend executable JAR..."
    Push-Location $BackendDir
    try {
        & .\mvnw.cmd -B package -DskipTests
        if ($LASTEXITCODE -ne 0) {
            throw "Backend Maven package failed with exit code $LASTEXITCODE"
        }
    }
    finally {
        Pop-Location
    }
}

$SourceJar = Join-Path $BackendDir "target\typing-trainer-backend-0.1.0-SNAPSHOT.jar"
if (-not (Test-Path $SourceJar)) {
    throw "Expected Spring Boot JAR not found at $SourceJar"
}

Copy-Item -Force -Path $SourceJar -Destination $TargetJarPath
Write-Host "[T4] Staged backend JAR at $TargetJarPath ($((Get-Item $TargetJarPath).Length) bytes)"

$JlinkCmd = Get-Command "jlink" -ErrorAction SilentlyContinue
if (-not $JlinkCmd) {
    if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME "bin\jlink.exe"))) {
        $JlinkExe = Join-Path $env:JAVA_HOME "bin\jlink.exe"
    } else {
        throw "jlink executable not found on PATH or in JAVA_HOME"
    }
} else {
    $JlinkExe = $JlinkCmd.Source
}

if (Test-Path $TargetJreDir) {
    Remove-Item -Recurse -Force -Path $TargetJreDir
}

Write-Host "[T4] Building minimal Java 21 jlink runtime image..."
& $JlinkExe `
    --add-modules $RequiredModules `
    --strip-debug `
    --no-man-pages `
    --no-header-files `
    --compress zip-6 `
    --output $TargetJreDir

if ($LASTEXITCODE -ne 0) {
    throw "jlink failed with exit code $LASTEXITCODE"
}

$JavaExe = Join-Path $TargetJreDir "bin\java.exe"
if (-not (Test-Path $JavaExe)) {
    throw "Bundled java.exe missing at $JavaExe"
}

& $JavaExe -version
if ($LASTEXITCODE -ne 0) {
    throw "Bundled jlink java.exe verification failed"
}

$JreBytes = (Get-ChildItem -Recurse -File $TargetJreDir | Measure-Object -Property Length -Sum).Sum
$JarBytes = (Get-Item $TargetJarPath).Length
Write-Host "[T4] Bundled runtime ready: JRE=$([math]::Round($JreBytes / 1MB, 2)) MB, JAR=$([math]::Round($JarBytes / 1MB, 2)) MB"
