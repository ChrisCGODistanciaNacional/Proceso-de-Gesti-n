# ===================================================================
#  Conti v2 · mascota de escritorio de CGO Distancia
#  No instala nada: PowerShell + WPF (vienen con Windows).
#  - Tigre pequeño abajo a la derecha, respira y se mueve suave.
#  - El globo sale solo cuando hay algo nuevo (o al tocar el tigre) y se esconde a los 12 s.
#  - Contador rojo = avisos sin leer. Clic en el tigre = ver avisos. Clic en el globo = siguiente.
#  - Arrástralo a donde quieras: recuerda el lugar.
#  - Errores en %APPDATA%\ContiCGO\log.txt (mándamelo si algo falla).
# ===================================================================
param([string]$Asesor = '', [string]$Codigo = '')
$ErrorActionPreference = 'Continue'
# una sola copia abierta (si ya corre, no abre otra)
$script:mtx = New-Object System.Threading.Mutex($false, 'Local\ContiCGO')
if (-not $script:mtx.WaitOne(0)) { exit }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms, System.Drawing

$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/'
$IMG = $GH + 'mascota/png/'
$DIR = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $DIR | Out-Null
$CFG = Join-Path $DIR 'config.json'
$LOG = Join-Path $DIR 'log.txt'
function Log($t) { try { Add-Content -Path $LOG -Value ((Get-Date).ToString('dd/MM HH:mm:ss') + '  ' + $t) -Encoding UTF8 } catch {} }
trap { Log ('ERROR: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber); continue }

function Get-Json($ruta) {
  try { return Invoke-RestMethod -Uri ($GH + $ruta + '?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds()) -TimeoutSec 20 }
  catch { Log ('sin datos ' + $ruta + ': ' + $_.Exception.Message); return $null }
}
function Save-Cfg { $script:cfg | ConvertTo-Json | Set-Content $CFG -Encoding UTF8 }

# ---------- 1) Quién soy (una sola vez) ----------
$cfg = $null
if (Test-Path $CFG) { try { $cfg = Get-Content $CFG -Raw | ConvertFrom-Json } catch { $cfg = $null } }
if ($Asesor) { $cfg = [pscustomobject]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }; $cfg | ConvertTo-Json | Set-Content $CFG -Encoding UTF8 }
# Selector amable: tarjeta con el tigre, nombres por sede y código opcional (se puede pegar el enlace completo)
function Elegir-Asesor($actual) {
  $idx = Get-Json 'fichas/index.json'
  if (-not $idx) { [System.Windows.MessageBox]::Show('No hay internet para leer la lista de asesores. Inténtalo en un momento.', 'Conti') | Out-Null; return $null }
  [xml]$xs = @"
<Window xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' Title='Conti' Width='460' SizeToContent='Height'
        WindowStyle='None' AllowsTransparency='True' Background='Transparent' WindowStartupLocation='CenterScreen' Topmost='True' ResizeMode='NoResize'>
  <Border Background='White' CornerRadius='18' Margin='12'>
    <Border.Effect><DropShadowEffect BlurRadius='18' ShadowDepth='3' Opacity='0.3'/></Border.Effect>
    <StackPanel>
      <Border Name='Cab' CornerRadius='18,18,0,0' Padding='22,18,22,16' Cursor='SizeAll'>
        <Border.Background><LinearGradientBrush StartPoint='0,0' EndPoint='1,1'><GradientStop Color='#5B2A86' Offset='0'/><GradientStop Color='#3B1A5A' Offset='1'/></LinearGradientBrush></Border.Background>
        <DockPanel>
          <Image Name='Foto' DockPanel.Dock='Right' Width='86' Height='86' Margin='8,-6,0,-10'/>
          <StackPanel VerticalAlignment='Center'>
            <TextBlock Text='¡Hola! Soy Conti 🐯' FontFamily='Segoe UI' FontSize='21' FontWeight='Bold' Foreground='White'/>
            <TextBlock Text='Tu asistente de gestión. Toca tu nombre para empezar.' FontFamily='Segoe UI' FontSize='13' Foreground='#DDD6FE' TextWrapping='Wrap' Margin='0,4,0,0'/>
          </StackPanel>
        </DockPanel>
      </Border>
      <StackPanel Margin='22,14,22,18'>
        <TextBlock Text='HUANCAYO' FontFamily='Segoe UI' FontSize='11' FontWeight='Bold' Foreground='#B45309' Margin='0,0,0,6'/>
        <WrapPanel Name='Hyo'/>
        <TextBlock Text='MIRAFLORES' FontFamily='Segoe UI' FontSize='11' FontWeight='Bold' Foreground='#2563EB' Margin='0,12,0,6'/>
        <WrapPanel Name='Mir'/>
        <Border Name='Paso2' Visibility='Collapsed' Background='#F6F5FA' CornerRadius='12' Padding='14,12' Margin='0,14,0,0'>
          <StackPanel>
            <TextBlock Name='Elegido' FontFamily='Segoe UI' FontSize='14' FontWeight='Bold' Foreground='#1F2937'/>
            <TextBlock Text='Si tienes tu enlace o código Conti, pégalo aquí para recibir tus avisos al momento (si no, déjalo vacío):' FontFamily='Segoe UI' FontSize='12' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,4,0,6'/>
            <TextBox Name='Cod' FontFamily='Segoe UI' FontSize='13' Padding='8,6' BorderBrush='#D1D5DB'/>
          </StackPanel>
        </Border>
        <DockPanel Margin='0,16,0,0'>
          <Button Name='Ok' DockPanel.Dock='Right' Content='¡Listo!' IsEnabled='False' Padding='22,8' FontFamily='Segoe UI' FontSize='14' FontWeight='Bold' Foreground='White' Background='#5B2A86' BorderThickness='0' Cursor='Hand'/>
          <Button Name='No' DockPanel.Dock='Right' Content='Cancelar' Padding='16,8' Margin='0,0,8,0' FontFamily='Segoe UI' FontSize='13' Foreground='#5B2A86' Background='White' BorderBrush='#E5E7EB' Cursor='Hand'/>
          <TextBlock/>
        </DockPanel>
      </StackPanel>
    </StackPanel>
  </Border>
</Window>
"@
  $w = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xs))
  $hyo = $w.FindName('Hyo'); $mir = $w.FindName('Mir'); $p2 = $w.FindName('Paso2'); $ele = $w.FindName('Elegido'); $cod = $w.FindName('Cod'); $ok = $w.FindName('Ok')
  try { $bi = New-Object System.Windows.Media.Imaging.BitmapImage; $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + 'feliz.png'); $bi.EndInit(); $w.FindName('Foto').Source = $bi } catch {}
  $w.FindName('Cab').add_MouseLeftButtonDown({ try { $w.DragMove() } catch {} })
  $w.FindName('No').add_Click({ $w.Tag = $null; $w.Close() })
  $bc2 = New-Object System.Windows.Media.BrushConverter
  $script:selSlug = ''; $botones = @()
  foreach ($a in ($idx.asesores | Sort-Object d)) {
    $bt = New-Object System.Windows.Controls.Button
    $bt.Content = $a.d; $bt.Tag = $a.s; $bt.Margin = '0,0,6,6'; $bt.Padding = '12,6'; $bt.Cursor = 'Hand'
    $bt.FontFamily = 'Segoe UI'; $bt.FontSize = 13; $bt.FontWeight = 'SemiBold'
    $bt.Background = $bc2.ConvertFromString('#F3E8FF'); $bt.Foreground = $bc2.ConvertFromString('#5B2A86'); $bt.BorderThickness = 0
    $bt.add_Click({ param($sd, $ev)
      foreach ($o in $script:todosBt) { $o.Background = $bc2.ConvertFromString('#F3E8FF'); $o.Foreground = $bc2.ConvertFromString('#5B2A86') }
      $sd.Background = $bc2.ConvertFromString('#5B2A86'); $sd.Foreground = $bc2.ConvertFromString('#FFFFFF')
      $script:selSlug = $sd.Tag; $ele.Text = '¡Hola, ' + $sd.Content + '! 👋'; $p2.Visibility = 'Visible'; $ok.IsEnabled = $true })
    if ($a.sede -match 'MIR|Miraflores') { [void]$mir.Children.Add($bt) } else { [void]$hyo.Children.Add($bt) }
    $botones += $bt
  }
  $script:todosBt = $botones
  $ok.add_Click({
    $t = $cod.Text.Trim(); $m = [regex]::Match($t, 'cgo-[0-9a-f]{12}')
    $w.Tag = [pscustomobject]@{ slug = $script:selSlug; k = $(if ($m.Success) { $m.Value } else { '' }) }; $w.Close() })
  [void]$w.ShowDialog()
  return $w.Tag
}
if (-not $cfg -or -not $cfg.slug) {
  $r = Elegir-Asesor $null
  if (-not $r) { exit }
  $cfg = [pscustomobject]@{ slug = $r.slug; k = $r.k; x = -1; y = -1; silencio = '' }
  Save-Cfg
}
foreach ($p in 'x','y','silencio','k') { if (-not ($cfg.PSObject.Properties.Name -contains $p)) { $cfg | Add-Member -NotePropertyName $p -NotePropertyValue $(if ($p -in 'x','y') { -1 } else { '' }) } }
Log ('inicio · ' + $cfg.slug)

# ---------- 2) Avisos desde la ficha publicada ----------
$RAW = 'https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Proceso-de-Gesti-n/datos/conti/alertas.json'
function Get-Alertas {
  # archivo chico y sin nombres; el ?t= evita la copia guardada del servidor
  try { return Invoke-RestMethod -Uri ($RAW + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' } }
  catch { Log ('alertas: ' + $_.Exception.Message); return $null }
}
function Get-Avisos {
  $sim = Get-Json 'sim/datos.json'; $sem = Get-Json 'juego/semanas.json'; $idx = Get-Json 'fichas/index.json'
  $m = New-Object System.Collections.ArrayList
  if (-not $sim) { return ,$m }
  $yo = $idx.asesores | Where-Object { $_.s -eq $cfg.slug } | Select-Object -First 1
  $nombre = if ($yo) { $yo.d } else { $cfg.slug }
  $a = $sim.a.($cfg.slug); $meta = 130; if ($sem -and $sem.reglas -and $sem.reglas.ll) { $meta = [int]$sem.reglas.ll }
  $ll = @{}; if ($a -and $a.ll) { $a.ll.PSObject.Properties | ForEach-Object { $ll[$_.Name] = [int]$_.Value } }
  $pre = 0; if ($a -and $a.pre) { $a.pre.PSObject.Properties | ForEach-Object { $pre += [int]$_.Value } }
  $dias = @($ll.Keys | Sort-Object); $ult = $null; if ($dias.Count) { $ult = $dias[-1] }
  $racha = 0; for ($i = $dias.Count - 1; $i -ge 0 -and $ll[$dias[$i]] -ge $meta; $i--) { $racha++ }
  $verdes = @($dias | Where-Object { $ll[$_] -ge $meta }).Count; $debe = $dias.Count * 2
  # Alertas de Sheets/Chattigo publicadas por código (rama «datos»; sin nombres)
  if ($cfg.k) {
    try {
      $al = Get-Alertas
      $mios = $al.a.($cfg.k)
      if ($mios) { foreach ($x in @($mios | Sort-Object p)) { if ($x.t -notmatch 'preinscritos en el mes|días seguidos|Nave impecable|rasguños') { [void]$m.Add(@{ t = $x.t; e = $x.e }) } } }
    } catch { Log ('alertas: ' + $_.Exception.Message) }
  }
  $h = (Get-Date).ToString('HH:mm')
  foreach ($cc in '08:18','09:18','11:18','12:18','15:10','17:10','19:10') {
    $fin = ([datetime]::ParseExact($cc, 'HH:mm', $null)).AddMinutes(20).ToString('HH:mm')
    if ($h -ge $cc -and $h -lt $fin) { [void]$m.Add(@{ t = '¡Bases actualizadas! Revisa tu New Lead y tu SOS 🔥'; e = 'bases' }) }
  }
  if ($racha -ge 3) { [void]$m.Add(@{ t = "¡$racha días seguidos con $meta+ llamadas, $nombre! Esa racha construye la matrícula 🔥"; e = 'celebra' }) }
  if ($ult) {
    if ($ll[$ult] -lt $meta) { [void]$m.Add(@{ t = "El día $ult cerraste con $($ll[$ult]) llamadas: faltaron $($meta - $ll[$ult]) para la meta."; e = 'alerta' }) }
    else { [void]$m.Add(@{ t = "El día $ult hiciste $($ll[$ult]) llamadas ✅"; e = 'listo' }) }
  }
  if ($pre -ge $debe) { [void]$m.Add(@{ t = "Llevas $pre preinscritos en el mes: vas al día 💪"; e = 'celebra' }) }
  else { [void]$m.Add(@{ t = "Llevas $pre preinscritos; a tu ritmo deberías llevar $debe. Te faltan $($debe - $pre)."; e = 'esfuerzo' }) }
  $w = $null; if ($sem) { $w = $sem.sem | Where-Object { $_.a.($cfg.slug) } | Select-Object -Last 1 }
  if ($w) {
    $q = $w.a.($cfg.slug); $malos = @()
    if ($q.VOL -and -not $q.VOL[0]) { $malos += "llamadas ($($q.VOL[1])/día)" }
    if ($q.DIS -and -not $q.DIS[0]) { $malos += "time out ($($q.DIS[1])%)" }
    if ($q.FDC -and -not $q.FDC[0]) { $malos += "fuera de cola ($($q.FDC[1])%)" }
    if ($malos.Count) { [void]$m.Add(@{ t = 'Tu nave tiene rasguños en: ' + ($malos -join ', ') + '.'; e = 'golpe' }) }
    else { [void]$m.Add(@{ t = 'Nave impecable esta semana ✨'; e = 'celebra' }) }
  }
  [void]$m.Add(@{ t = "Este mes: $verdes de $($dias.Count) días con $meta+ llamadas."; e = 'ayuda' })
  return ,$m
}

# ---------- 3) Ventana ----------
[xml]$xaml = @"
<Window xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' WindowStyle='None' AllowsTransparency='True'
        Background='Transparent' Topmost='True' ShowInTaskbar='False' SizeToContent='WidthAndHeight' ResizeMode='NoResize'>
  <Grid>
    <StackPanel Orientation='Horizontal' VerticalAlignment='Bottom'>
      <Grid Name='GloboCaja' VerticalAlignment='Center' Margin='0,32,2,0'>
      <Polygon Name='Cola' Points='0,0 11,8 0,16' HorizontalAlignment='Right' VerticalAlignment='Center' Margin='0,0,-9,0'
               Fill='White' Stroke='#5B2A86' StrokeThickness='2' Visibility='{Binding Visibility, ElementName=Globo}' Opacity='{Binding Opacity, ElementName=Globo}'/>
      <Border Name='Globo' Visibility='Collapsed' Background='White' BorderBrush='#5B2A86' BorderThickness='2' CornerRadius='14'
              Padding='12,9,12,9' Width='240' VerticalAlignment='Center' Margin='0,0,0,0' Cursor='Hand' Opacity='0'>
        <Border.Effect><DropShadowEffect BlurRadius='10' ShadowDepth='2' Opacity='0.25'/></Border.Effect>
        <StackPanel>
          <Border Name='Chip' HorizontalAlignment='Left' CornerRadius='9' Padding='7,2,7,2' Margin='0,0,0,5' Background='#F3E8FF'>
            <TextBlock Name='ChipTxt' FontFamily='Segoe UI' FontSize='9.5' FontWeight='Bold' Foreground='#5B2A86'/>
          </Border>
          <DockPanel>
            <TextBlock Name='Cerrar' DockPanel.Dock='Right' Text='✕' Foreground='#9CA3AF' FontSize='12' Margin='6,0,0,0' Cursor='Hand'/>
            <TextBlock Name='Texto' TextWrapping='Wrap' FontFamily='Segoe UI' FontSize='12.5' Foreground='#1F2937'/>
          </DockPanel>
          <TextBlock Name='Cnt' FontFamily='Segoe UI' FontSize='10.5' Foreground='#6B7280' Margin='0,6,0,0'/>
        </StackPanel>
      </Border>
      </Grid>
      <Grid Width='100' Height='132' Margin='6,0,0,0'>
        <Image Name='Tigre' Width='96' Height='96' Margin='0,0,0,4' VerticalAlignment='Bottom' Cursor='Hand' RenderTransformOrigin='0.5,1' Opacity='0.9'/>
        <Border Name='Badge' Visibility='Collapsed' Background='#DC2626' CornerRadius='9' MinWidth='18' Height='18'
                HorizontalAlignment='Right' VerticalAlignment='Top' Margin='0,28,0,0' Padding='5,0'>
          <TextBlock Name='BadgeTxt' Foreground='White' FontSize='11' FontWeight='Bold' HorizontalAlignment='Center' VerticalAlignment='Center'/>
        </Border>
      </Grid>
    </StackPanel>
  </Grid>
</Window>
"@
$win = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xaml))
$globo = $win.FindName('Globo'); $texto = $win.FindName('Texto'); $cnt = $win.FindName('Cnt'); $tigre = $win.FindName('Tigre')
$cola = $win.FindName('Cola'); $chip = $win.FindName('Chip'); $chipTxt = $win.FindName('ChipTxt')
$cerrar = $win.FindName('Cerrar'); $badge = $win.FindName('Badge'); $badgeTxt = $win.FindName('BadgeTxt')

# Transformaciones: respirar (escala) + girar + saltar
$tg = New-Object System.Windows.Media.TransformGroup
$esc = New-Object System.Windows.Media.ScaleTransform(1, 1); $rot = New-Object System.Windows.Media.RotateTransform(0); $mov = New-Object System.Windows.Media.TranslateTransform(0, 0)
$tg.Children.Add($esc); $tg.Children.Add($rot); $tg.Children.Add($mov); $tigre.RenderTransform = $tg
function Anim($desde, $hasta, $ms, $rep, $auto) {
  $a = New-Object System.Windows.Media.Animation.DoubleAnimation([double]$desde, [double]$hasta, [System.Windows.Duration][TimeSpan]::FromMilliseconds($ms))
  $a.AutoReverse = $auto
  if ($rep -eq 0) { $a.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever } else { $a.RepeatBehavior = New-Object System.Windows.Media.Animation.RepeatBehavior([double]$rep) }
  $a.EasingFunction = New-Object System.Windows.Media.Animation.SineEase
  return $a
}
$esc.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, (Anim 1 1.03 1600 0 $true))   # respira siempre

# ---------- Casos: mismo catálogo que mascota/casos.js (páginas, app, Sheets y correo) ----------
$CASOS = @{
  chats=@('alerta','ATIENDE PRIMERO','urgente'); to=@('alerta','CUIDA EL TIMBRE','alerta'); fdc=@('alerta','VUELVE A LA COLA','cola')
  ritmo=@('aviso','SUBE EL RITMO','esfuerzo'); cero=@('aviso','ARRANCA LA SEMANA','really')
  seguimiento=@('clasico','TUS SEGUIMIENTOS','ayuda'); bases=@('clasico','BASES NUEVAS','bases'); mes=@('clasico','TU MES','esfuerzo')
  topdia=@('fiesta','TOP DEL DÍA','celebra'); topsemana=@('fiesta','TOP DE LA SEMANA','celebra'); primerpre=@('fiesta','¡PRIMER PRE!','listo')
  racha=@('fiesta','RACHA','celebra'); logro=@('fiesta','LOGRO','celebra'); nave=@('nave','TU NAVE','listo'); naveroja=@('nave','NAVE EN REVISIÓN','golpe')
  noche=@('noche','BUEN CIERRE','noche'); info=@('clasico','PARA TI','feliz') }
# fondo, borde, chip fondo, chip texto, texto
$ESTILOS = @{ alerta=@('#FFF5F5','#DC2626','#FEE2E2','#DC2626','#1F2937'); aviso=@('#FFFBEB','#F59E0B','#FEF3C7','#B45309','#1F2937')
  clasico=@('#FFFFFF','#5B2A86','#F3E8FF','#5B2A86','#1F2937'); fiesta=@('#FEF3C7','#F59E0B','#F59E0B','#FFFFFF','#1F2937')
  nave=@('#0F172A','#38BDF8','#0C4A6E','#7DD3FC','#E5E7EB'); noche=@('#EEF2FF','#6366F1','#E0E7FF','#4338CA','#1F2937') }
function Get-Caso($t, $e) {
  $tipo = if ($e -in 'celebra','listo') { 'logro' } elseif ($e -in 'alerta','urgente','golpe','cola') { 'alerta' } else { 'tarea' }
  if ($t -match '(?i)nave') { if ($t -match '(?i)rasgu|revisi|rojo') { return 'naveroja' } else { return 'nave' } }
  if ($t -match '(?i)chat') { return 'chats' }
  if ($t -match '(?i)time ?out') { return 'to' }
  if ($t -match '(?i)fuera de cola') { return 'fdc' }
  if ($t -match '(?i)primer (pre|preinscrito)') { return 'primerpre' }
  if ($t -match '(?i)top|lidera') { if ($t -match '(?i)semana') { return 'topsemana' } else { return 'topdia' } }
  if ($t -match '(?i)racha|seguidos') { return 'racha' }
  if ($t -match '(?i)0 pre|ning[uú]n pre|sin pre') { return 'cero' }
  if ($t -match '(?i)bases?|new lead') { return 'bases' }
  if ($t -match '(?i)seguimiento') { return 'seguimiento' }
  if ($t -match '(?i)llamadas' -and $tipo -ne 'logro') { return 'ritmo' }
  if ($t -match '(?i)preinscrit|matr[ií]cul|ritmo') { if ($tipo -eq 'logro') { return 'logro' } else { return 'mes' } }
  if ($tipo -eq 'logro') { return 'logro' } elseif ($tipo -eq 'alerta') { return 'ritmo' } else { return 'info' }
}
$bc = New-Object System.Windows.Media.BrushConverter
function Pintar-Globo($k) {
  $c = $CASOS[$k]; if (-not $c) { $c = $CASOS['info'] }; $st = $ESTILOS[$c[0]]
  $globo.Background = $bc.ConvertFromString($st[0]); $globo.BorderBrush = $bc.ConvertFromString($st[1]); $cola.Fill = $bc.ConvertFromString($st[0]); $cola.Stroke = $bc.ConvertFromString($st[1])
  $chip.Background = $bc.ConvertFromString($st[2]); $chipTxt.Foreground = $bc.ConvertFromString($st[3]); $texto.Foreground = $bc.ConvertFromString($st[4])
  $chipTxt.Text = $c[1]; return $c[2]
}

$imgs = @{}
function Set-Estado($e) {
  if (-not $imgs[$e]) {
    try {
      $bi = New-Object System.Windows.Media.Imaging.BitmapImage
      $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + $e + '.png'); $bi.CacheOption = 'OnLoad'; $bi.EndInit()
      $imgs[$e] = $bi
    } catch { Log ('imagen ' + $e + ': ' + $_.Exception.Message); return }
  }
  $tigre.Source = $imgs[$e]
  if ($e -in 'celebra','listo','bases') { $mov.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, (Anim 0 -16 200 2 $true)) }
  elseif ($e -in 'alerta','urgente','golpe') { $rot.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, (Anim -6 6 120 3 $true)) }
  elseif ($e -eq 'esfuerzo') { $mov.BeginAnimation([System.Windows.Media.TranslateTransform]::XProperty, (Anim -3 3 80 4 $true)) }
}

# Mantener fija la esquina inferior derecha aunque el globo cambie el tamaño
function Anclar {
  $win.UpdateLayout()
  if ($cfg.x -ge 0 -and $cfg.y -ge 0) { $der = [double]$cfg.x; $abj = [double]$cfg.y }
  else { $wa = [System.Windows.SystemParameters]::WorkArea; $der = $wa.Right - 12; $abj = $wa.Bottom - 6 }
  $win.Left = $der - $win.ActualWidth; $win.Top = $abj - $win.ActualHeight
}

# Globo: aparece con fundido y se esconde solo a los 12 s
$script:avisos = New-Object System.Collections.ArrayList; $script:i = 0
$ocultar = New-Object System.Windows.Threading.DispatcherTimer; $ocultar.Interval = [TimeSpan]::FromSeconds(12)
function Esconder-Globo {
  $ocultar.Stop()
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, $null)
  $globo.Opacity = 0; $globo.Visibility = 'Collapsed'; Anclar; Set-Estado 'feliz'
}
$ocultar.add_Tick({ Esconder-Globo })
function Mostrar {
  if ($script:avisos.Count -eq 0) { return }
  $n = $script:avisos.Count; $a = $script:avisos[$script:i % $n]
  $texto.Text = $a.t
  $pose = Pintar-Globo (Get-Caso $a.t $a.e)
  $cnt.Text = $(if ($n -gt 1) { "$(($script:i % $n) + 1) de $n · clic = siguiente" } else { '' })
  $globo.Visibility = 'Visible'; Anclar
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, (Anim 0 1 250 1 $false))
  Set-Estado $pose
  $badge.Visibility = 'Collapsed'
  $ocultar.Stop(); $ocultar.Start()
}

# ---------- 4) Bandeja de Windows ----------
$ni = New-Object System.Windows.Forms.NotifyIcon
$icoLocal = Join-Path $PSScriptRoot 'conti.ico'
if (Test-Path $icoLocal) { try { $ni.Icon = New-Object System.Drawing.Icon($icoLocal, 32, 32); $win.Icon = [System.Windows.Media.Imaging.BitmapFrame]::Create([Uri]$icoLocal) } catch {} }
if (-not $ni.Icon) { try {
  $ico = (New-Object System.Net.WebClient).DownloadData($GH + 'mascota/app/icono-192.png')
  $bmp = New-Object System.Drawing.Bitmap((New-Object System.IO.MemoryStream(,$ico)))
  $ni.Icon = [System.Drawing.Icon]::FromHandle((New-Object System.Drawing.Bitmap($bmp, 32, 32)).GetHicon())
} catch { $ni.Icon = [System.Drawing.SystemIcons]::Information } }
$ni.Text = 'Conti · CGO'; $ni.Visible = $true
$menu = New-Object System.Windows.Forms.ContextMenuStrip
[void]$menu.Items.Add('Ver mis avisos', $null, { $win.Show(); Mostrar })
[void]$menu.Items.Add('Abrir mis avisos completos (navegador)', $null, { if ($cfg.k) { Start-Process ($GH + '?k=' + $cfg.k) } else { Start-Process ($GH + '?ficha=' + $cfg.slug + '#cabina') } })
[void]$menu.Items.Add('Silenciar 1 hora', $null, { $cfg.silencio = (Get-Date).AddHours(1).ToString('o'); Save-Cfg; Esconder-Globo })
[void]$menu.Items.Add('Mostrar / ocultar el tigre', $null, { if ($win.IsVisible) { $win.Hide() } else { $win.Show(); Anclar } })
[void]$menu.Items.Add('Volver a la esquina', $null, { $cfg.x = -1; $cfg.y = -1; Save-Cfg; Anclar })
[void]$menu.Items.Add('Actualizar ahora', $null, { Actualizar $true })
[void]$menu.Items.Add('Cambiar de asesor', $null, { $r = Elegir-Asesor $cfg; if ($r) { $cfg.slug = $r.slug; $cfg.k = $r.k; Save-Cfg; $script:vistos = @{}; $script:ultHora = ''; Log ('cambio de asesor · ' + $r.slug); Actualizar $true } })
[void]$menu.Items.Add('Salir', $null, { $ni.Visible = $false; $win.Close() })
$ni.ContextMenuStrip = $menu
$ni.add_DoubleClick({ $win.Show(); Mostrar })

$script:vistos = @{}
function Silenciado { if (-not $cfg.silencio) { return $false }; try { return (Get-Date) -lt [datetime]::Parse($cfg.silencio) } catch { return $false } }
function Actualizar($forzar) {
  $nuevos = Get-Avisos
  if ($nuevos.Count -eq 0) { Log 'sin avisos (¿sin internet?)'; return }
  $hoy = (Get-Date).ToString('yyyy-MM-dd')
  $pend = @($nuevos | Where-Object { -not $script:vistos[$hoy + $_.t] })
  $script:avisos = $nuevos; $script:i = 0
  foreach ($p in $pend) { $script:vistos[$hoy + $p.t] = 1 }
  if ($pend.Count -gt 0 -and -not (Silenciado)) {
    $badgeTxt.Text = [string]$pend.Count; $badge.Visibility = 'Visible'
    $ni.ShowBalloonTip(7000, ('Conti · ' + $CASOS[(Get-Caso $pend[0].t $pend[0].e)][1]), $pend[0].t, [System.Windows.Forms.ToolTipIcon]::Info)
    for ($j = 0; $j -lt $nuevos.Count; $j++) { if ($nuevos[$j].t -eq $pend[0].t) { $script:i = $j; break } }
    Mostrar
  } elseif ($forzar) { Mostrar }
  Log ('avisos: ' + $nuevos.Count + ' · nuevos: ' + $pend.Count)
}

# ---------- 5) Interacción ----------
$tigre.add_MouseLeftButtonDown({
  $p0 = [System.Windows.Forms.Cursor]::Position
  try { $win.DragMove() } catch {}
  $p1 = [System.Windows.Forms.Cursor]::Position
  if ([math]::Abs($p1.X - $p0.X) + [math]::Abs($p1.Y - $p0.Y) -gt 6) { $cfg.x = $win.Left + $win.ActualWidth; $cfg.y = $win.Top + $win.ActualHeight; Save-Cfg }
  elseif ($globo.Visibility -eq 'Visible') { Esconder-Globo } else { Mostrar }
})
$tigre.add_MouseEnter({ $tigre.Opacity = 1 }); $tigre.add_MouseLeave({ $tigre.Opacity = 0.9 })
$globo.add_MouseEnter({ $ocultar.Stop() }); $globo.add_MouseLeave({ $ocultar.Start() })
$cerrar.add_MouseLeftButtonUp({ param($s, $ev) $ev.Handled = $true; Esconder-Globo })
$texto.add_MouseLeftButtonUp({ $script:i++; Mostrar })
$cnt.add_MouseLeftButtonUp({ $script:i++; Mostrar })

$timer = New-Object System.Windows.Threading.DispatcherTimer; $timer.Interval = [TimeSpan]::FromMinutes(10)
$timer.add_Tick({ Actualizar $false }); $timer.Start()

# Revisión rápida cada 45 s (7:00–21:00): si Sheets publicó alertas nuevas, avisa al toque
$script:ultHora = ''
$rapido = New-Object System.Windows.Threading.DispatcherTimer; $rapido.Interval = [TimeSpan]::FromSeconds(45)
$rapido.add_Tick({
  if (-not $cfg.k) { return }
  $hh = (Get-Date).Hour; if ($hh -lt 7 -or $hh -ge 21) { return }
  $al = Get-Alertas; if (-not $al) { return }
  $firma = ($al.a.($cfg.k) | ConvertTo-Json -Compress -Depth 4)
  if ($firma -and $firma -ne $script:ultHora) { $primera = ($script:ultHora -eq ''); $script:ultHora = $firma; if (-not $primera) { Log 'alerta nueva publicada'; Actualizar $false } }
}); $rapido.Start()

Set-Estado 'feliz'
$texto.Text = '¡Hola! Soy Conti. Te aviso aquí cuando haya algo nuevo.'; $cnt.Text = ''
$globo.Visibility = 'Visible'; $globo.Opacity = 1
$win.Show(); Anclar; $ocultar.Start()
Actualizar $false
$app = New-Object System.Windows.Application
[void]$app.Run($win)
$ni.Dispose()
