$name = 'com.deka.filter_mover'
foreach ($k in @(
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name",
    "HKCU:\Software\Chromium\NativeMessagingHosts\$name",
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\$name"
)) { Remove-Item -Path $k -Force -ErrorAction SilentlyContinue }
Write-Host "Usunięto rejestrację $name"
