# Rejestruje hosta native messaging dla Opery / Chrome / Edge (tylko bieżący użytkownik).
# Użycie:  powershell -ExecutionPolicy Bypass -File install.ps1 -ExtensionId <ID z opera://extensions>
param([Parameter(Mandatory = $true)][string]$ExtensionId)

$name = 'com.deka.filter_mover'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$manifestPath = Join-Path $dir "$name.json"

$manifest = [ordered]@{
    name            = $name
    description     = 'Filter Mover native host'
    path            = (Join-Path $dir 'filter_mover.bat')
    type            = 'stdio'
    allowed_origins = @("chrome-extension://$ExtensionId/")
} | ConvertTo-Json

# UTF-8 bez BOM – przeglądarka nie lubi BOM w manifeście
[IO.File]::WriteAllText($manifestPath, $manifest, (New-Object Text.UTF8Encoding $false))

# Opera korzysta z klucza Chrome; Edge i Chromium dla pewności
$keys = @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
    "HKCU:\Software\Chromium\NativeMessagingHosts\$name",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name"
)
foreach ($k in $keys) { New-Item -Path $k -Force -Value $manifestPath | Out-Null }

Write-Host "Zarejestrowano $name -> $manifestPath"
Write-Host "Zrestartuj przeglądarkę i kliknij 'Test połączenia z hostem' w ustawieniach rozszerzenia."
