# Instalador del Asistente Conti (CGO Distancia)
# Sin permisos de administrador: copia Conti en tu usuario, lo deja arrancando solo al prender la PC y lo abre.
param([string]$Asesor = '', [string]$Codigo = '', [switch]$Elegir)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/escritorio/'
$APP = Join-Path $env:LOCALAPPDATA 'ContiCGO'
$CFG = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $APP, $CFG | Out-Null
Write-Host ''
Write-Host '  Instalando tu Asistente Conti...' -ForegroundColor Magenta
Write-Host '  Tarda unos segundos. No cierres esta ventana.'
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
  # instalar a mano = empezar de cero: vuelve a elegir su nombre y Conti se presenta de nuevo (las actualizaciones automáticas no pasan por aquí y conservan el nombre)
  if (-not $Asesor) { foreach ($viejo in 'config.json', 'config.json.nombre', 'bienvenida.txt') { Remove-Item (Join-Path $CFG $viejo) -ErrorAction SilentlyContinue } }
  if ($Asesor) {
    $c = [ordered]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }
    $c | ConvertTo-Json | Set-Content (Join-Path $CFG 'config.json') -Encoding UTF8
  }
  $ps  = Join-Path $env:WINDIR 'System32\wscript.exe'
  $arg = '"' + (Join-Path $APP 'Conti.vbs') + '"'
  $sh  = New-Object -ComObject WScript.Shell
  foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Asistente Conti.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Asistente Conti.lnk'))) {
    $s = $sh.CreateShortcut($lnk); $s.TargetPath = $ps; $s.Arguments = $arg; $s.WorkingDirectory = $APP
    $s.IconLocation = (Join-Path $APP 'conti.ico') + ',0'; $s.Description = 'Asistente Conti · CGO Distancia'; $s.Save()
  }
  foreach ($viejo in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti.lnk'), (Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti CGO.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Conti CGO.lnk'))) { Remove-Item $viejo -ErrorAction SilentlyContinue }
  Start-Process -FilePath $ps -ArgumentList $arg
  Write-Host '  Listo: tu Asistente Conti aparece abajo a la derecha y se abrirá solo cada vez que prendas la PC.' -ForegroundColor Green
  Write-Host '  (También quedó el acceso directo "Asistente Conti" en tu escritorio.)'
} catch {
  Write-Host ('  No se pudo instalar: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host '  Toma una foto de esta ventana y envíasela a tu supervisor.'
}
Start-Sleep -Seconds 6
