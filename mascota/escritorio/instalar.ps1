# Instalador de Conti (mascota de escritorio CGO Distancia)
# Sin permisos de administrador: copia Conti en tu usuario, lo deja arrancando solo al prender la PC y lo abre.
param([string]$Asesor = '', [string]$Codigo = '')
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/escritorio/'
$APP = Join-Path $env:LOCALAPPDATA 'ContiCGO'
$CFG = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $APP, $CFG | Out-Null
Write-Host ''
Write-Host '  Instalando Conti, tu asistente CGO...' -ForegroundColor Magenta
try {
  # cerrar una copia anterior si estaba abierta
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match 'Conti\.ps1' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Invoke-WebRequest -Uri ($GH + 'Conti.ps1?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds()) -OutFile (Join-Path $APP 'Conti.ps1') -UseBasicParsing
  if ($Asesor) {
    $c = [ordered]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }
    $c | ConvertTo-Json | Set-Content (Join-Path $CFG 'config.json') -Encoding UTF8
  }
  $ps  = Join-Path $env:WINDIR 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $arg = '-NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + (Join-Path $APP 'Conti.ps1') + '"'
  $sh  = New-Object -ComObject WScript.Shell
  foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti CGO.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Conti CGO.lnk'))) {
    $s = $sh.CreateShortcut($lnk); $s.TargetPath = $ps; $s.Arguments = $arg; $s.WorkingDirectory = $APP
    $s.IconLocation = "$env:WINDIR\System32\shell32.dll,43"; $s.Description = 'Conti · asistente CGO Distancia'; $s.Save()
  }
  Start-Process -FilePath $ps -ArgumentList $arg -WindowStyle Hidden
  Write-Host '  Listo: Conti aparece abajo a la derecha y arrancará solo cada vez que prendas la PC.' -ForegroundColor Green
  Write-Host '  (También quedó un acceso directo "Conti CGO" en tu escritorio.)'
} catch {
  Write-Host ('  No se pudo instalar: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host '  Toma una foto de esta ventana y envíasela a tu supervisor.'
}
Start-Sleep -Seconds 6
