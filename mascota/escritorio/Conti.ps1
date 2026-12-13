# ===================================================================
#  Conti · mascota de escritorio de CGO Distancia (prueba)
#  No instala nada: usa PowerShell y WPF que ya vienen con Windows.
#  - El tigre flota sobre el escritorio (abajo a la derecha) y se puede arrastrar.
#  - Lee los datos publicados de la ficha cada 10 min y avisa con notificación de Windows.
#  - Clic en el globo: siguiente aviso. Clic derecho en el ícono de la bandeja: menú.
# ===================================================================
param([string]$Asesor = '')
$ErrorActionPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing

$GH   = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/'
$IMG  = $GH + 'mascota/png/'
$DIR  = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $DIR | Out-Null
$CFG  = Join-Path $DIR 'config.json'

function Get-Json($ruta) {
  try { return Invoke-RestMethod -Uri ($GH + $ruta + '?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds()) -TimeoutSec 20 } catch { return $null }
}

# ---------- 1) Quién soy (se pregunta una sola vez) ----------
$cfg = $null
if (Test-Path $CFG) { $cfg = Get-Content $CFG -Raw | ConvertFrom-Json }
if ($Asesor) { $cfg = [pscustomobject]@{ slug = $Asesor; k = '' } }
if (-not $cfg -or -not $cfg.slug) {
  $idx = Get-Json 'fichas/index.json'
  if (-not $idx) { [System.Windows.MessageBox]::Show('No hay internet para leer la lista de asesores.', 'Conti') | Out-Null; exit }
  $f = New-Object System.Windows.Forms.Form
  $f.Text = 'Conti · ¿quién eres?'; $f.Width = 360; $f.Height = 210; $f.StartPosition = 'CenterScreen'; $f.TopMost = $true
  $l = New-Object System.Windows.Forms.Label; $l.Text = 'Elige tu nombre:'; $l.Left = 16; $l.Top = 16; $l.Width = 300; $f.Controls.Add($l)
  $c = New-Object System.Windows.Forms.ComboBox; $c.Left = 16; $c.Top = 40; $c.Width = 310; $c.DropDownStyle = 'DropDownList'
  $idx.asesores | Sort-Object d | ForEach-Object { [void]$c.Items.Add($_.d + '  ·  ' + $_.s) }
  $f.Controls.Add($c)
  $l2 = New-Object System.Windows.Forms.Label; $l2.Text = 'Tu código de avisos (opcional, de QUIÉN ES QUIÉN):'; $l2.Left = 16; $l2.Top = 74; $l2.Width = 320; $f.Controls.Add($l2)
  $t = New-Object System.Windows.Forms.TextBox; $t.Left = 16; $t.Top = 96; $t.Width = 310; $f.Controls.Add($t)
  $b = New-Object System.Windows.Forms.Button; $b.Text = 'Listo'; $b.Left = 236; $b.Top = 128; $b.DialogResult = 'OK'; $f.AcceptButton = $b; $f.Controls.Add($b)
  if ($f.ShowDialog() -ne 'OK' -or -not $c.SelectedItem) { exit }
  $cfg = [pscustomobject]@{ slug = ($c.SelectedItem -split '  ·  ')[1]; k = $t.Text.Trim() }
  $cfg | ConvertTo-Json | Set-Content $CFG -Encoding UTF8
}

# ---------- 2) Mensajes desde la ficha publicada ----------
function Get-Avisos {
  $sim = Get-Json 'sim/datos.json'; $sem = Get-Json 'juego/semanas.json'; $idx = Get-Json 'fichas/index.json'
  $m = New-Object System.Collections.ArrayList
  if (-not $sim) { [void]$m.Add(@{ t = 'No pude leer tus datos (¿sin internet?). Reintento en 10 min.'; e = 'really' }); return ,$m }
  $yo = $idx.asesores | Where-Object { $_.s -eq $cfg.slug } | Select-Object -First 1
  $nombre = if ($yo) { $yo.d } else { $cfg.slug }
  $a = $sim.a.($cfg.slug); $meta = if ($sem.reglas.ll) { [int]$sem.reglas.ll } else { 130 }
  $ll = @{}; if ($a.ll) { $a.ll.PSObject.Properties | ForEach-Object { $ll[$_.Name] = [int]$_.Value } }
  $pre = 0; if ($a.pre) { $a.pre.PSObject.Properties | ForEach-Object { $pre += [int]$_.Value } }
  $dias = @($ll.Keys | Sort-Object); $ult = if ($dias.Count) { $dias[-1] } else { $null }
  $racha = 0; for ($i = $dias.Count - 1; $i -ge 0 -and $ll[$dias[$i]] -ge $meta; $i--) { $racha++ }
  $verdes = @($dias | Where-Object { $ll[$_] -ge $meta }).Count; $debe = $dias.Count * 2
  if ($racha -ge 3) { [void]$m.Add(@{ t = "¡$racha días seguidos con $meta+ llamadas, $nombre! Esa racha construye la matrícula 🔥"; e = 'celebra' }) }
  if ($ult) {
    if ($ll[$ult] -lt $meta) { [void]$m.Add(@{ t = "El día $ult cerraste con $($ll[$ult]) llamadas: faltaron $($meta - $ll[$ult]) para la meta."; e = 'alerta' }) }
    else { [void]$m.Add(@{ t = "El día $ult hiciste $($ll[$ult]) llamadas ✅"; e = 'listo' }) }
  }
  if ($pre -ge $debe) { [void]$m.Add(@{ t = "Llevas $pre preinscritos en el mes: vas al día con tu ritmo 💪"; e = 'celebra' }) }
  else { [void]$m.Add(@{ t = "Llevas $pre preinscritos; a tu ritmo deberías llevar $debe. Te faltan $($debe - $pre)."; e = 'esfuerzo' }) }
  $w = $sem.sem | Where-Object { $_.a.($cfg.slug) } | Select-Object -Last 1
  if ($w) {
    $q = $w.a.($cfg.slug); $malos = @()
    if ($q.VOL -and -not $q.VOL[0]) { $malos += "llamadas ($($q.VOL[1])/día)" }
    if ($q.DIS -and -not $q.DIS[0]) { $malos += "time out ($($q.DIS[1])%)" }
    if ($q.FDC -and -not $q.FDC[0]) { $malos += "fuera de cola ($($q.FDC[1])%)" }
    if ($malos.Count) { [void]$m.Add(@{ t = 'Tu nave tiene rasguños en: ' + ($malos -join ', ') + '.'; e = 'golpe' }) }
    else { [void]$m.Add(@{ t = 'Nave impecable esta semana ✨'; e = 'celebra' }) }
  }
  [void]$m.Add(@{ t = "Este mes: $verdes de $($dias.Count) días con $meta+ llamadas."; e = 'ayuda' })
  # recordatorio de corte (10 min después de cada corte de bases)
  $h = (Get-Date).ToString('HH:mm')
  foreach ($c in '08:18','09:18','11:18','12:18','15:10','17:10','19:10') { if ($h -ge $c -and $h -lt ([datetime]$c).AddMinutes(15).ToString('HH:mm')) { [void]$m.Insert(0, @{ t = '¡Bases actualizadas! Revisa tu New Lead y SOS 🔥'; e = 'bases' }) } }
  return ,$m
}

# ---------- 3) Ventana del tigre ----------
[xml]$xaml = @"
<Window xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' WindowStyle='None' AllowsTransparency='True'
        Background='Transparent' Topmost='True' ShowInTaskbar='False' SizeToContent='WidthAndHeight' ResizeMode='NoResize'>
  <StackPanel Orientation='Horizontal' VerticalAlignment='Bottom'>
    <Border Name='Globo' Background='White' BorderBrush='#5B2A86' BorderThickness='2' CornerRadius='14,14,4,14' Padding='10,8'
            MaxWidth='250' VerticalAlignment='Bottom' Margin='0,0,6,30' Cursor='Hand'>
      <StackPanel>
        <TextBlock Name='Texto' TextWrapping='Wrap' FontFamily='Segoe UI' FontSize='13' Foreground='#1F2937'/>
        <TextBlock Name='Cnt' FontFamily='Segoe UI' FontSize='11' Foreground='#6B7280' Margin='0,6,0,0'/>
      </StackPanel>
    </Border>
    <Image Name='Tigre' Width='110' Height='110' Cursor='SizeAll'/>
  </StackPanel>
</Window>
"@
$win = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xaml))
$globo = $win.FindName('Globo'); $texto = $win.FindName('Texto'); $cnt = $win.FindName('Cnt'); $tigre = $win.FindName('Tigre')

$cache = @{}
function Set-Estado($e) {
  if (-not $cache[$e]) {
    $bi = New-Object System.Windows.Media.Imaging.BitmapImage
    $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + $e + '.png'); $bi.CacheOption = 'OnLoad'; $bi.EndInit()
    $cache[$e] = $bi
  }
  $tigre.Source = $cache[$e]
  # pequeño salto
  $tt = New-Object System.Windows.Media.TranslateTransform; $tigre.RenderTransform = $tt
  $an = New-Object System.Windows.Media.Animation.DoubleAnimation(0, -14, [TimeSpan]::FromMilliseconds(220)); $an.AutoReverse = $true; $an.RepeatBehavior = New-Object System.Windows.Media.Animation.RepeatBehavior(2)
  $tt.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, $an)
}

$script:avisos = New-Object System.Collections.ArrayList; $script:i = 0; $script:vistos = @{}
function Mostrar {
  if ($script:avisos.Count -eq 0) { return }
  $a = $script:avisos[$script:i % $script:avisos.Count]
  $texto.Text = $a.t; $cnt.Text = if ($script:avisos.Count -gt 1) { "$(($script:i % $script:avisos.Count) + 1) de $($script:avisos.Count) · clic para el siguiente" } else { '' }
  $globo.Visibility = 'Visible'; Set-Estado $a.e
}

# ---------- 4) Bandeja y notificaciones de Windows ----------
$ni = New-Object System.Windows.Forms.NotifyIcon
try { $ico = (New-Object System.Net.WebClient).DownloadData($GH + 'mascota/app/icono-192.png'); $bmp = [System.Drawing.Bitmap]::FromStream((New-Object IO.MemoryStream(,$ico))); $ni.Icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon()) } catch { $ni.Icon = [System.Drawing.SystemIcons]::Information }
$ni.Text = 'Conti · CGO'; $ni.Visible = $true
$menu = New-Object System.Windows.Forms.ContextMenuStrip
[void]$menu.Items.Add('Abrir mis avisos completos', $null, { $u = $GH + '?k=' + $cfg.k; if (-not $cfg.k) { $u = $GH + 'fichas/' + $cfg.slug + '.html' }; Start-Process $u })
[void]$menu.Items.Add('Mostrar / ocultar el tigre', $null, { if ($win.Visibility -eq 'Visible') { $win.Hide() } else { $win.Show() } })
[void]$menu.Items.Add('Actualizar ahora', $null, { Actualizar })
[void]$menu.Items.Add('Cambiar de asesor', $null, { Remove-Item $CFG; $ni.Visible = $false; Start-Process powershell.exe -ArgumentList ('-NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -File "' + $PSCommandPath + '"'); $win.Close() })
[void]$menu.Items.Add('Salir', $null, { $ni.Visible = $false; $win.Close() })
$ni.ContextMenuStrip = $menu
$ni.add_DoubleClick({ $win.Show(); Mostrar })

function Actualizar {
  $nuevos = Get-Avisos
  $hoy = (Get-Date).ToString('yyyy-MM-dd')
  $script:avisos = $nuevos; $script:i = 0; Mostrar
  $pend = @($nuevos | Where-Object { -not $script:vistos[$hoy + $_.t] }) | Select-Object -First 1
  foreach ($p in $pend) {
    $ni.ShowBalloonTip(8000, '🐯 Conti', $p.t, [System.Windows.Forms.ToolTipIcon]::None)
    $script:vistos[$hoy + $p.t] = 1
  }
}

# ---------- 5) Interacción ----------
$globo.add_MouseLeftButtonUp({ $script:i++; Mostrar })
$tigre.add_MouseLeftButtonDown({ $win.DragMove() })
$tigre.add_MouseRightButtonUp({ $globo.Visibility = if ($globo.Visibility -eq 'Visible') { 'Collapsed' } else { 'Visible' } })

$win.add_Loaded({
  $wa = [System.Windows.SystemParameters]::WorkArea
  $win.Left = $wa.Right - $win.ActualWidth - 16; $win.Top = $wa.Bottom - $win.ActualHeight - 8
})
$timer = New-Object System.Windows.Threading.DispatcherTimer; $timer.Interval = [TimeSpan]::FromMinutes(10)
$timer.add_Tick({ Actualizar }); $timer.Start()

Set-Estado 'feliz'; $texto.Text = '¡Hola! Soy Conti, tu asistente CGO. Estoy revisando tus datos…'
$win.Show(); Actualizar
$app = New-Object System.Windows.Application
[void]$app.Run($win)
$ni.Dispose()
