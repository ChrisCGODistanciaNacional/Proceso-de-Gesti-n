@echo off
title Asistente Conti - instalador
echo.
echo   Abriendo el instalador del Asistente Conti...
echo   Espera unos segundos. Esta ventana se cierra sola.
powershell -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -Command "try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; $f = Join-Path $env:TEMP 'asistente-instalador.ps1'; (New-Object Net.WebClient).DownloadFile('https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/escritorio/instalador.ps1?t=' + [DateTime]::Now.Ticks, $f); & $f } catch { Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show('No se pudo abrir el instalador: ' + $_.Exception.Message + '. Revisa el internet e intentalo otra vez.', 'Asistente Conti') | Out-Null }"
