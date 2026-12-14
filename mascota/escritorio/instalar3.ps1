# Instalador de Conti (mascota de escritorio CGO Distancia)
# Sin permisos de administrador: copia Conti en tu usuario, lo deja arrancando solo al prender la PC y lo abre.
param([string]$Asesor = '', [string]$Codigo = '', [switch]$Elegir)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/escritorio/'
$APP = Join-Path $env:LOCALAPPDATA 'ContiCGO'
$CFG = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $APP, $CFG | Out-Null
Write-Host ''
Write-Host '  Instalando Conti 3 (tigre animado), tu asistente CGO...' -ForegroundColor Magenta
try {
  # cerrar una copia anterior si estaba abierta
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -match 'Conti\.ps1' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $t = [DateTimeOffset]::Now.ToUnixTimeSeconds()
  if (Test-Path (Join-Path $APP 'Conti.ps1')) { Copy-Item (Join-Path $APP 'Conti.ps1') (Join-Path $APP 'Conti-v2.ps1') -Force }   # copia de la version anterior
  Invoke-WebRequest -Uri ($GH + 'Conti3.ps1?t=' + $t) -OutFile (Join-Path $APP 'Conti.ps1') -UseBasicParsing
  foreach ($f in 'conti.ico', 'conti.png') { Invoke-WebRequest -Uri ($GH + $f + '?t=' + $t) -OutFile (Join-Path $APP $f) -UseBasicParsing }
  # lanzador sin ventana: así no aparece el ícono azul de PowerShell en la barra
  $q = [char]34
  $vbs = 'CreateObject(' + $q + 'WScript.Shell' + $q + ').Run ' + $q + 'conhost.exe --headless powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File ' + $q + $q + (Join-Path $APP 'Conti.ps1') + $q + $q + $q + ', 0, False'
  Set-Content -Path (Join-Path $APP 'Conti.vbs') -Value $vbs -Encoding ASCII
  if ($Elegir -and -not $Asesor) { Remove-Item (Join-Path $CFG 'config.json') -ErrorAction SilentlyContinue }   # instalador general: que elija su nombre al abrir
  if ($Asesor) {
    $c = [ordered]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }
    $c | ConvertTo-Json | Set-Content (Join-Path $CFG 'config.json') -Encoding UTF8
  }
  $ps  = Join-Path $env:WINDIR 'System32\wscript.exe'
  $arg = '"' + (Join-Path $APP 'Conti.vbs') + '"'
  $sh  = New-Object -ComObject WScript.Shell
  foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti CGO.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Conti CGO.lnk'))) {
    $s = $sh.CreateShortcut($lnk); $s.TargetPath = $ps; $s.Arguments = $arg; $s.WorkingDirectory = $APP
    $s.IconLocation = (Join-Path $APP 'conti.ico') + ',0'; $s.Description = 'Conti · asistente CGO Distancia'; $s.Save()
  }
  Remove-Item (Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti.lnk') -ErrorAction SilentlyContinue
  Start-Process -FilePath $ps -ArgumentList $arg
  Write-Host '  Listo: Conti aparece abajo a la derecha y arrancará solo cada vez que prendas la PC.' -ForegroundColor Green
  Write-Host '  (También quedó un acceso directo "Conti CGO" en tu escritorio.)'
} catch {
  Write-Host ('  No se pudo instalar: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host '  Toma una foto de esta ventana y envíasela a tu supervisor.'
}
Start-Sleep -Seconds 6
