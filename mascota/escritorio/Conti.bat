@echo off
rem Conti - mascota de escritorio CGO (no instala nada)
start "" powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0Conti.ps1"
