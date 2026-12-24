# Instalador del Asistente Conti (CGO Distancia) · v2 (23/12/2026) · ventana propia con el tigre y los pasos
# Sin permisos de administrador: copia Conti en tu usuario, lo deja arrancando solo al prender la PC y lo abre.
# Si la ventana nueva no carga en una PC, instala igual y avisa con un mensaje simple.
param([string]$Asesor = '', [string]$Codigo = '')
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/escritorio/'
$APP = Join-Path $env:LOCALAPPDATA 'ContiCGO'
$CFG = Join-Path $env:APPDATA 'ContiCGO'
$script:ver = ''; $script:paso = 0; $script:falla = $false

# ---------- los 3 pasos de la instalación (sin nada de pantalla) ----------
function Paso-Descargar {
  New-Item -ItemType Directory -Force -Path $APP, $CFG | Out-Null
  # cerrar una copia anterior si estaba abierta
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match '\\Conti\.ps1' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $t = [DateTimeOffset]::Now.ToUnixTimeSeconds()
  $nuevo = Join-Path $APP 'Conti-nuevo.ps1'
  Invoke-WebRequest -Uri ($GH + 'Conti3.ps1?t=' + $t) -OutFile $nuevo -UseBasicParsing -TimeoutSec 40
  $txt = Get-Content $nuevo -Raw -Encoding UTF8
  if (-not $txt -or $txt.Length -lt 15000 -or $txt -notmatch 'app\.Run') { throw 'La descarga llegó incompleta. Revisa el internet e inténtalo otra vez.' }
  if ($txt -match "\`$VER = '([0-9.]+)'") { $script:ver = $Matches[1] }
  if (Test-Path (Join-Path $APP 'Conti.ps1')) { Copy-Item (Join-Path $APP 'Conti.ps1') (Join-Path $APP 'Conti-anterior.ps1') -Force }
  Move-Item $nuevo (Join-Path $APP 'Conti.ps1') -Force
  foreach ($f in 'conti.ico', 'conti.png') { Invoke-WebRequest -Uri ($GH + $f + '?t=' + $t) -OutFile (Join-Path $APP $f) -UseBasicParsing -TimeoutSec 40 }
}
function Paso-Accesos {
  # lanzador sin ventana: así no aparece el ícono azul de PowerShell en la barra
  $q = [char]34
  $vbs = 'CreateObject(' + $q + 'WScript.Shell' + $q + ').Run ' + $q + 'conhost.exe --headless powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File ' + $q + $q + (Join-Path $APP 'Conti.ps1') + $q + $q + $q + ', 0, False'
  Set-Content -Path (Join-Path $APP 'Conti.vbs') -Value $vbs -Encoding ASCII
  # instalar a mano = empezar de cero: elige su nombre, Conti se presenta y vuelve a avisar que está activo
  foreach ($viejo in 'config.json', 'config.json.nombre', 'bienvenida.txt', 'actualizado.txt', 'latido.txt', 'latido2.txt', 'latido3.txt', 'vista.txt') { Remove-Item (Join-Path $CFG $viejo) -ErrorAction SilentlyContinue }
  if ($Asesor) {
    $c = [ordered]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }
    $c | ConvertTo-Json | Set-Content (Join-Path $CFG 'config.json') -Encoding UTF8
  }
  $ws  = Join-Path $env:WINDIR 'System32\wscript.exe'
  $arg = '"' + (Join-Path $APP 'Conti.vbs') + '"'
  $sh  = New-Object -ComObject WScript.Shell
  foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Asistente Conti.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Asistente Conti.lnk'))) {
    $s = $sh.CreateShortcut($lnk); $s.TargetPath = $ws; $s.Arguments = $arg; $s.WorkingDirectory = $APP
    $s.IconLocation = (Join-Path $APP 'conti.ico') + ',0'; $s.Description = 'Asistente Conti · CGO Distancia'; $s.Save()
  }
  foreach ($viejo in @((Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti.lnk'), (Join-Path ([Environment]::GetFolderPath('Startup')) 'Conti CGO.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Conti CGO.lnk'))) { Remove-Item $viejo -ErrorAction SilentlyContinue }
}
function Paso-Abrir {
  Start-Process -FilePath (Join-Path $env:WINDIR 'System32\wscript.exe') -ArgumentList ('"' + (Join-Path $APP 'Conti.vbs') + '"')
}
$PASOS = @('Paso-Descargar', 'Paso-Accesos', 'Paso-Abrir')

# ---------- instalación sin ventana (respaldo) ----------
function Instalar-Simple {
  Add-Type -AssemblyName System.Windows.Forms
  try {
    foreach ($p in $PASOS) { & $p }
    [System.Windows.Forms.MessageBox]::Show("Listo: tu Asistente Conti ya está instalado (versión $($script:ver)).`n`nMira abajo a la derecha de tu pantalla y elige tu nombre para empezar.", 'Asistente Conti') | Out-Null
  } catch {
    [System.Windows.Forms.MessageBox]::Show("No se pudo instalar:`n" + $_.Exception.Message + "`n`nToma una foto de este mensaje y envíasela a tu supervisor.", 'Asistente Conti') | Out-Null
  }
}

# ---------- instalación con ventana ----------
function Instalar-Con-Ventana {
  Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase
  [xml]$x = @"
<Window xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' Title='Asistente Conti' Width='500' SizeToContent='Height'
        WindowStyle='None' AllowsTransparency='True' Background='Transparent' WindowStartupLocation='CenterScreen' Topmost='True' ResizeMode='NoResize'>
  <Window.Resources>
    <Style TargetType='Button'>
      <Setter Property='Template'>
        <Setter.Value>
          <ControlTemplate TargetType='Button'>
            <Border Background='{TemplateBinding Background}' BorderBrush='{TemplateBinding BorderBrush}' BorderThickness='{TemplateBinding BorderThickness}' CornerRadius='15' Padding='{TemplateBinding Padding}'>
              <ContentPresenter HorizontalAlignment='Center' VerticalAlignment='Center'/>
            </Border>
            <ControlTemplate.Triggers>
              <Trigger Property='IsMouseOver' Value='True'><Setter Property='Opacity' Value='0.86'/></Trigger>
            </ControlTemplate.Triggers>
          </ControlTemplate>
        </Setter.Value>
      </Setter>
    </Style>
  </Window.Resources>
  <Border Background='White' CornerRadius='22' Margin='14'>
    <Border.Effect><DropShadowEffect BlurRadius='22' ShadowDepth='3' Opacity='0.32'/></Border.Effect>
    <StackPanel>
      <Border Name='Cab' CornerRadius='22,22,0,0' Padding='26,22,20,20' Cursor='SizeAll'>
        <Border.Background><LinearGradientBrush StartPoint='0,0' EndPoint='1,1'><GradientStop Color='#6B3FA0' Offset='0'/><GradientStop Color='#3B1A5A' Offset='1'/></LinearGradientBrush></Border.Background>
        <DockPanel>
          <Grid DockPanel.Dock='Right' Width='104' Height='104' Margin='10,-8,0,-12'>
            <Ellipse Fill='#FFFFFF' Opacity='0.14'/>
            <Image Name='Foto' Width='96' Height='96'/>
          </Grid>
          <StackPanel VerticalAlignment='Center'>
            <TextBlock Text='ASISTENTE' FontFamily='Segoe UI' FontSize='11' FontWeight='Bold' Foreground='#E9D5FF'/>
            <TextBlock Text='Conti' FontFamily='Segoe UI' FontSize='34' FontWeight='Black' Foreground='White' Margin='0,-4,0,0'/>
            <TextBlock Text='Tu compañero de gestión en CGO Distancia.' FontFamily='Segoe UI' FontSize='13' Foreground='#E9D5FF' TextWrapping='Wrap' Margin='0,2,0,0'/>
          </StackPanel>
        </DockPanel>
      </Border>
      <StackPanel Margin='26,20,26,22'>
        <TextBlock Name='Titulo' Text='Instalando tu asistente' FontFamily='Segoe UI' FontSize='18' FontWeight='Bold' Foreground='#1F2937'/>
        <TextBlock Name='Sub' Text='Tarda unos segundos. No cierres esta ventana.' FontFamily='Segoe UI' FontSize='13' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,3,0,14'/>
        <Border Background='#F6F5FA' CornerRadius='14' Padding='16,6'>
          <StackPanel>
            <DockPanel Margin='0,8'>
              <Border Name='C1' DockPanel.Dock='Left' Width='28' Height='28' CornerRadius='14' Background='#E9D5FF' Margin='0,0,12,0'><TextBlock Name='N1' Text='1' FontFamily='Segoe UI' FontSize='13' FontWeight='Bold' Foreground='#5B2A86' HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
              <TextBlock Name='T1' Text='Descargar el asistente' FontFamily='Segoe UI' FontSize='14' Foreground='#1F2937' VerticalAlignment='Center'/>
            </DockPanel>
            <DockPanel Margin='0,8'>
              <Border Name='C2' DockPanel.Dock='Left' Width='28' Height='28' CornerRadius='14' Background='#E5E7EB' Margin='0,0,12,0'><TextBlock Name='N2' Text='2' FontFamily='Segoe UI' FontSize='13' FontWeight='Bold' Foreground='#6B7280' HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
              <TextBlock Name='T2' Text='Dejarlo listo para abrirse solo con tu PC' FontFamily='Segoe UI' FontSize='14' Foreground='#6B7280' VerticalAlignment='Center'/>
            </DockPanel>
            <DockPanel Margin='0,8'>
              <Border Name='C3' DockPanel.Dock='Left' Width='28' Height='28' CornerRadius='14' Background='#E5E7EB' Margin='0,0,12,0'><TextBlock Name='N3' Text='3' FontFamily='Segoe UI' FontSize='13' FontWeight='Bold' Foreground='#6B7280' HorizontalAlignment='Center' VerticalAlignment='Center'/></Border>
              <TextBlock Name='T3' Text='Abrir a Conti' FontFamily='Segoe UI' FontSize='14' Foreground='#6B7280' VerticalAlignment='Center'/>
            </DockPanel>
          </StackPanel>
        </Border>
        <Border Name='Aviso' Visibility='Collapsed' CornerRadius='14' Padding='16,12' Margin='0,14,0,0' Background='#ECFDF5'>
          <StackPanel>
            <TextBlock Name='AvisoT' FontFamily='Segoe UI' FontSize='15' FontWeight='Bold' Foreground='#166534' TextWrapping='Wrap'/>
            <TextBlock Name='AvisoD' FontFamily='Segoe UI' FontSize='13' Foreground='#374151' TextWrapping='Wrap' Margin='0,4,0,0'/>
          </StackPanel>
        </Border>
        <DockPanel Margin='0,16,0,0'>
          <Button Name='Ok' DockPanel.Dock='Right' Content='Entendido' Visibility='Collapsed' Padding='24,8' FontFamily='Segoe UI' FontSize='14' FontWeight='Bold' Foreground='White' Background='#5B2A86' BorderThickness='0' Cursor='Hand'/>
          <TextBlock Name='Pie' Text='CGO Distancia' FontFamily='Segoe UI' FontSize='11.5' Foreground='#9CA3AF' VerticalAlignment='Center'/>
        </DockPanel>
      </StackPanel>
    </StackPanel>
  </Border>
</Window>
"@
  $w = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $x))
  $script:w = $w
  try { $bi = New-Object System.Windows.Media.Imaging.BitmapImage; $bi.BeginInit(); $bi.UriSource = [Uri]($GH + 'conti.png'); $bi.EndInit(); $w.FindName('Foto').Source = $bi } catch {}
  $w.FindName('Cab').add_MouseLeftButtonDown({ try { $script:w.DragMove() } catch {} })
  $w.FindName('Ok').add_Click({ $script:w.Close() })
  $bc = New-Object System.Windows.Media.BrushConverter
  $script:col = @{ hecho = $bc.ConvertFromString('#16A34A'); ahora = $bc.ConvertFromString('#E9D5FF'); morado = $bc.ConvertFromString('#5B2A86'); blanco = $bc.ConvertFromString('#FFFFFF'); texto = $bc.ConvertFromString('#1F2937'); rojoF = $bc.ConvertFromString('#FEF2F2'); rojoT = $bc.ConvertFromString('#B91C1C') }
  $script:paso = 0; $script:falla = $false
  $script:cerrar = New-Object System.Windows.Threading.DispatcherTimer; $script:cerrar.Interval = [TimeSpan]::FromSeconds(7)
  $script:cerrar.add_Tick({ $script:cerrar.Stop(); try { $script:w.Close() } catch {} })
  $script:reloj = New-Object System.Windows.Threading.DispatcherTimer; $script:reloj.Interval = [TimeSpan]::FromMilliseconds(450)
  $script:reloj.add_Tick({
    $script:reloj.Stop()
    $n = $script:paso + 1
    # 1) el paso de verdad: si falla, se detiene y lo dice
    try { & $PASOS[$script:paso] } catch {
      $script:falla = $true; $msj = [string]$_.Exception.Message
      try {
        $script:w.FindName('Titulo').Text = 'No se pudo terminar la instalación'
        $script:w.FindName('Sub').Text = 'Falló el paso ' + $n + '.'
        $script:w.FindName('Aviso').Background = $script:col.rojoF
        $at = $script:w.FindName('AvisoT'); $at.Foreground = $script:col.rojoT; $at.Text = $msj
        $script:w.FindName('AvisoD').Text = 'Toma una foto de esta ventana y envíasela a tu supervisor.'
        $script:w.FindName('Aviso').Visibility = 'Visible'; $script:w.FindName('Ok').Content = 'Cerrar'; $script:w.FindName('Ok').Visibility = 'Visible'
      } catch { try { $script:w.Close() } catch {}; Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show("No se pudo instalar:`n" + $msj, 'Asistente Conti') | Out-Null }
      return
    }
    # 2) la pantalla: un detalle visual que falle nunca detiene la instalación
    try {
      $script:w.FindName('C' + $n).Background = $script:col.hecho
      $nt = $script:w.FindName('N' + $n); $nt.Text = [string][char]0x2713; $nt.Foreground = $script:col.blanco
      $script:w.FindName('T' + $n).Foreground = $script:col.texto
    } catch {}
    $script:paso++
    if ($script:paso -lt $PASOS.Count) {
      try { $m = $script:paso + 1; $script:w.FindName('C' + $m).Background = $script:col.ahora; $script:w.FindName('N' + $m).Foreground = $script:col.morado; $script:w.FindName('T' + $m).Foreground = $script:col.texto } catch {}
      $script:reloj.Start()
    } else {
      try {
        $script:w.FindName('Titulo').Text = '¡Listo! Conti ya está contigo'
        $script:w.FindName('Sub').Text = $(if ($script:ver) { 'Versión ' + $script:ver + ' instalada. Se abrirá sola cada vez que prendas la PC.' } else { 'Se abrirá sola cada vez que prendas la PC.' })
        $script:w.FindName('AvisoT').Text = 'Ahora elige tu nombre'
        $script:w.FindName('AvisoD').Text = 'En unos segundos Conti te pregunta quién eres. Después lo verás abajo a la derecha de tu pantalla, junto al reloj.'
        $script:w.FindName('Aviso').Visibility = 'Visible'; $script:w.FindName('Ok').Visibility = 'Visible'
      } catch {}
      $script:cerrar.Start()
    }
  })
  $w.add_ContentRendered({ $script:reloj.Start() })
  [void]$w.ShowDialog()
}

try { Instalar-Con-Ventana } catch { if ($script:paso -lt $PASOS.Count -and -not $script:falla) { $script:paso = 0; Instalar-Simple } }
