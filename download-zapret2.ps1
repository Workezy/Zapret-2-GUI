# Download zapret2 for Windows
# This script downloads the zapret2 repository and extracts Windows-specific files

$ErrorActionPreference = "Stop"

$binDir = Join-Path $PSScriptRoot "bin"
$tempDir = Join-Path $PSScriptRoot "bin\temp"
$targetDir = Join-Path $binDir "zapret2-win64"
$zipUrl = "https://github.com/bol-van/zapret2/archive/refs/heads/master.zip"
$zipFile = Join-Path $tempDir "zapret2.zip"

Write-Host "=== Zapret2 Downloader ===" -ForegroundColor Cyan

# Create directories
if (-not (Test-Path $binDir)) { New-Item -ItemType Directory -Path $binDir -Force | Out-Null }
if (-not (Test-Path $tempDir)) { New-Item -ItemType Directory -Path $tempDir -Force | Out-Null }
if (-not (Test-Path $targetDir)) { New-Item -ItemType Directory -Path $targetDir -Force | Out-Null }

# Download repository
Write-Host "Downloading zapret2 repository..." -ForegroundColor Yellow
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Invoke-WebRequest -Uri $zipUrl -OutFile $zipFile -UseBasicParsing

# Extract
Write-Host "Extracting..." -ForegroundColor Yellow
Expand-Archive -Path $zipFile -DestinationPath $tempDir -Force

# Find extracted directory
$extractedDir = Get-ChildItem -Path $tempDir -Directory | Where-Object { $_.Name -like "zapret2*" } | Select-Object -First 1

if (-not $extractedDir) {
    Write-Error "Could not find extracted zapret2 directory"
    exit 1
}

$srcDir = $extractedDir.FullName

# Copy Lua files
Write-Host "Copying Lua libraries..." -ForegroundColor Yellow
$luaFiles = @(
    "zapret-lib.lua",
    "zapret-antidpi.lua",
    "zapret-auto.lua",
    "zapret-tests.lua"
)

foreach ($file in $luaFiles) {
    $srcFile = Join-Path $srcDir $file
    if (Test-Path $srcFile) {
        Copy-Item $srcFile -Destination $targetDir -Force
        Write-Host "  Copied: $file" -ForegroundColor Green
    } else {
        Write-Host "  Not found: $file" -ForegroundColor Yellow
    }
}

# Copy files directory if exists
$filesDir = Join-Path $srcDir "files"
if (Test-Path $filesDir) {
    Copy-Item $filesDir -Destination $targetDir -Recurse -Force
    Write-Host "  Copied: files/" -ForegroundColor Green
}

# Copy docs
$docsDir = Join-Path $srcDir "docs"
if (Test-Path $docsDir) {
    $targetDocs = Join-Path $targetDir "docs"
    if (-not (Test-Path $targetDocs)) { New-Item -ItemType Directory -Path $targetDocs -Force | Out-Null }
    Copy-Item (Join-Path $docsDir "*") -Destination $targetDocs -Recurse -Force
    Write-Host "  Copied: docs/" -ForegroundColor Green
}

# Create a placeholder for winws2.exe (needs to be built or downloaded separately)
$readmePath = Join-Path $targetDir "README.txt"
@"
Zapret2 Windows Files
=====================

The Lua libraries have been downloaded from the zapret2 repository.

IMPORTANT: winws2.exe and WinDivert files need to be placed here manually.

You need:
1. winws2.exe (or build from source - see docs/compile)
2. WinDivert.dll
3. WinDivert64.sys

Download the latest release with pre-built binaries from:
https://github.com/bol-van/zapret2/releases

Or build from source following instructions in docs/compile.
"@ | Set-Content $readmePath

# Clean up
Write-Host "Cleaning up..." -ForegroundColor Yellow
Remove-Item $zipFile -Force -ErrorAction SilentlyContinue
Remove-Item $tempDir -Recurse -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "=== Done! ===" -ForegroundColor Green
Write-Host "Lua files extracted to: $targetDir" -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: winws2.exe and WinDivert binaries need to be obtained separately." -ForegroundColor Yellow
Write-Host "Download from: https://github.com/bol-van/zapret2/releases" -ForegroundColor Yellow
