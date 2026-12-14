# ===================================================================
#  Conti v3 · mascota de escritorio de CGO Distancia (tigre vivo: habla, parpadea, gesto y fuegos)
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
$IMG3 = $GH + 'mascota/v3/png/'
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
            <TextBlock Text='Te aviso aquí, junto al reloj, cuando tengas clientes esperando, seguimientos o un logro. 🐯' FontFamily='Segoe UI' FontSize='12.5' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,4,0,0'/>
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
  $hyo = $w.FindName('Hyo'); $mir = $w.FindName('Mir'); $p2 = $w.FindName('Paso2'); $ele = $w.FindName('Elegido'); $ok = $w.FindName('Ok')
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
    $w.Tag = [pscustomobject]@{ slug = $script:selSlug; k = '' }; $w.Close() })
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
function Mis-Alertas($al) { if (-not $al) { return $null }; if ($cfg.k -and $al.a -and $al.a.($cfg.k)) { return $al.a.($cfg.k) }; if ($al.s) { return $al.s.($cfg.slug) }; return $null }
function Get-Avisos {
  $sim = Get-Json 'sim/datos.json'; $sem = Get-Json 'juego/semanas.json'; $idx = Get-Json 'fichas/index.json'
  $m = New-Object System.Collections.ArrayList
  if (-not $sim) { return ,$m }
  $yo = $idx.asesores | Where-Object { $_.s -eq $cfg.slug } | Select-Object -First 1
  $nombre = if ($yo) { $yo.d } else { $cfg.slug }
  $script:miNombre = ([string]$nombre -split ' ')[0]
  $a = $sim.a.($cfg.slug); $meta = 130; if ($sem -and $sem.reglas -and $sem.reglas.ll) { $meta = [int]$sem.reglas.ll }
  $ll = @{}; if ($a -and $a.ll) { $a.ll.PSObject.Properties | ForEach-Object { $ll[$_.Name] = [int]$_.Value } }
  $pre = 0; if ($a -and $a.pre) { $a.pre.PSObject.Properties | ForEach-Object { $pre += [int]$_.Value } }
  $dias = @($ll.Keys | Sort-Object); $ult = $null; if ($dias.Count) { $ult = $dias[-1] }
  $racha = 0; for ($i = $dias.Count - 1; $i -ge 0 -and $ll[$dias[$i]] -ge $meta; $i--) { $racha++ }
  $verdes = @($dias | Where-Object { $ll[$_] -ge $meta }).Count; $debe = $dias.Count * 2
  # Alertas de Sheets/Chattigo publicadas por código (rama «datos»; sin nombres)
  if ($true) {
    try {
      $al = Get-Alertas
      $mios = Mis-Alertas $al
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
      <Grid Name='GloboCaja' VerticalAlignment='Bottom' Margin='0,0,2,0'>
      <Polygon Name='Cola' Points='0,0 11,8 0,16' HorizontalAlignment='Right' VerticalAlignment='Center' Margin='0,0,-9,0'
               Fill='White' Stroke='#5B2A86' StrokeThickness='2' Visibility='{Binding Visibility, ElementName=Globo}' Opacity='{Binding Opacity, ElementName=Globo}'/>
      <Border Name='Globo' Visibility='Collapsed' Background='White' BorderBrush='#5B2A86' BorderThickness='3' CornerRadius='18'
              Padding='16,12,12,12' Width='360' VerticalAlignment='Center' Margin='34,34,0,34' Cursor='Hand' Opacity='0'>
        <Border.Effect><DropShadowEffect BlurRadius='14' ShadowDepth='2' Opacity='0.3'/></Border.Effect>
        <StackPanel>
          <Border Name='Chip' HorizontalAlignment='Left' CornerRadius='11' Padding='10,3,10,3' Margin='0,0,0,8' Background='#F3E8FF'>
            <TextBlock Name='ChipTxt' FontFamily='Segoe UI' FontSize='11' FontWeight='Bold' Foreground='#5B2A86'/>
          </Border>
          <DockPanel>
            <TextBlock Name='Cerrar' DockPanel.Dock='Right' Text='✕' Foreground='#9CA3AF' FontSize='12' Margin='6,0,0,0' Cursor='Hand' VerticalAlignment='Top'/>
            <Image Name='Sticker' DockPanel.Dock='Right' Width='88' Height='88' Margin='8,-18,0,0' RenderTransformOrigin='0.5,1'/>
            <TextBlock Name='Texto' TextWrapping='Wrap' FontFamily='Segoe UI' FontSize='15' FontWeight='SemiBold' LineHeight='21' Foreground='#1F2937'/>
          </DockPanel>
          <TextBlock Name='Cnt' FontFamily='Segoe UI' FontSize='10.5' Foreground='#6B7280' Margin='0,6,0,0'/>
        </StackPanel>
      </Border>
      </Grid>
      <Grid Width='156' Height='176' Margin='6,0,0,0'>
        <Border Name='Dice' Visibility='Collapsed' Background='White' CornerRadius='12,12,12,3' Padding='9,4,9,4' HorizontalAlignment='Left' VerticalAlignment='Top' Margin='0,2,0,0'>
          <Border.Effect><DropShadowEffect BlurRadius='8' ShadowDepth='1' Opacity='0.3'/></Border.Effect>
          <TextBlock Name='DiceTxt' FontFamily='Segoe UI' FontSize='12' FontWeight='Bold' Foreground='#2A1B45' TextWrapping='Wrap' MaxWidth='136'/>
        </Border>
        <Image Name='Bola' Width='64' Height='64' HorizontalAlignment='Right' VerticalAlignment='Bottom' Margin='0,0,4,4' Cursor='Hand' Opacity='0.95'/>
        <Image Name='Tigre' Visibility='Collapsed' Width='150' Height='150' Margin='0,0,0,0' VerticalAlignment='Bottom' Cursor='Hand' RenderTransformOrigin='0.5,1' Opacity='0.9'/>
        <Border Name='Badge' Visibility='Collapsed' Background='#DC2626' CornerRadius='9' MinWidth='18' Height='18'
                HorizontalAlignment='Right' VerticalAlignment='Bottom' Margin='0,0,0,54' Padding='5,0'>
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
$dice = $win.FindName('Dice'); $diceTxt = $win.FindName('DiceTxt'); $sombra = $globo.Effect
$bola = $win.FindName('Bola'); $sticker = $win.FindName('Sticker')

# Transformaciones: respirar (escala) + girar + saltar
$tg = New-Object System.Windows.Media.TransformGroup
$esc = New-Object System.Windows.Media.ScaleTransform(1, 1); $rot = New-Object System.Windows.Media.RotateTransform(0); $mov = New-Object System.Windows.Media.TranslateTransform(0, 0)
$tg.Children.Add($esc); $tg.Children.Add($rot); $tg.Children.Add($mov); $tigre.RenderTransform = $tg
function Anim($desde, $hasta, $ms, $rep, $auto) {
  $a = New-Object System.Windows.Media.Animation.DoubleAnimation([double]$desde, [double]$hasta, [System.Windows.Duration][TimeSpan]::FromMilliseconds($ms))
  $a.AutoReverse = $auto
  if ($rep -eq 0) { $a.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever } else { $a.RepeatBehavior = New-Object System.Windows.Media.Animation.RepeatBehavior([double]$rep) }
  $a.EasingFunction = New-Object System.Windows.Media.Animation.SineEase
  if ($rep -ne 0) { $a.FillBehavior = [System.Windows.Media.Animation.FillBehavior]::Stop }   # al terminar vuelve derecho (no queda inclinado)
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

# ---------- Tigre vivo (v3): cuadros base / parpadeo / habla + gesto por tipo ----------
$V3 = @{ feliz='base'; urgente='alerta'; alerta='alerta'; cola='alerta'; esfuerzo='animo'; really='animo'; ayuda='piensa'; bases='saludo'
         celebra='celebra'; listo='celebra'; golpe='apenado'; noche='cierre'; triste='apenado' }
$DICEN = @{ alerta='¡Ojo aquí!'; aviso='¡Tú puedes!'; fiesta='¡Bravo!'; noche='¡Descansa!'; nave='¡Buen vuelo!'; clasico='¡Hola!' }
$imgs = @{}
function Cuadro($n) {
  if (-not $imgs[$n]) {
    try {
      $bi = New-Object System.Windows.Media.Imaging.BitmapImage
      $bi.BeginInit(); $bi.UriSource = [Uri]($IMG3 + $n + '.png'); $bi.CacheOption = 'OnLoad'; $bi.EndInit()
      $imgs[$n] = $bi
    } catch { Log ('imagen ' + $n + ': ' + $_.Exception.Message); return $null }
  }
  return $imgs[$n]
}
$script:cara = 'base'; $script:pose = 'base'; $script:ocupado = $false; $script:tic = 0
function Ver($n) { $b = Cuadro $n; if ($b) { $tigre.Source = $b; $script:cara = $n } }
foreach ($n in 'base','parpadeo','habla','habla2') { [void](Cuadro $n) }

# parpadeo: cada ~3,4 s, solo si está en reposo
$abre = New-Object System.Windows.Threading.DispatcherTimer; $abre.Interval = [TimeSpan]::FromMilliseconds(150)
$abre.add_Tick({ $abre.Stop(); if (-not $script:ocupado -and $script:cara -eq 'parpadeo') { Ver 'base' } })
$parpa = New-Object System.Windows.Threading.DispatcherTimer; $parpa.Interval = [TimeSpan]::FromMilliseconds(3400)
$parpa.add_Tick({ if (-not $script:ocupado -and $script:cara -eq 'base') { Ver 'parpadeo'; $abre.Start() } }); $parpa.Start()

# hablar (1,3 s) -> gesto (3 s) -> reposo
$reposo = New-Object System.Windows.Threading.DispatcherTimer; $reposo.Interval = [TimeSpan]::FromMilliseconds(3000)
$reposo.add_Tick({ $reposo.Stop(); $script:ocupado = $false; if (-not $script:animo) { $dice.Visibility = 'Collapsed' }; Ver 'base' })
function Gesto {
  $e = $script:pose; Ver $e
  if ($e -eq 'celebra') { $mov.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, (Anim 0 -18 220 3 $true)) }
  elseif ($e -in 'alerta','apenado') { $rot.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, (Anim -5 5 120 3 $true)) }
  elseif ($e -eq 'animo') { $rot.BeginAnimation([System.Windows.Media.RotateTransform]::AngleProperty, (Anim -4 4 260 2 $true)) }
  $reposo.Stop(); $reposo.Start()
}
$boca = New-Object System.Windows.Threading.DispatcherTimer; $boca.Interval = [TimeSpan]::FromMilliseconds(110)
$boca.add_Tick({
  $script:tic++
  if ($script:tic -ge 12) { $boca.Stop(); Gesto; return }
  Ver (@('habla2','habla','habla2','base')[$script:tic % 4])
})
function Set-Estado($e, $hablar) {
  $f = $V3[$e]; if (-not $f) { $f = 'base' }; $script:pose = $f
  $boca.Stop(); $reposo.Stop()
  if ($hablar) { $script:ocupado = $true; $script:tic = 0; $boca.Start() }
  else { $script:ocupado = $false; $dice.Visibility = 'Collapsed'; Ver 'base' }
}

# bolita en reposo / avatar grande solo en momentos especiales
$script:animo = $false; $pegs = @{}
function Modo($avatar) { if ($avatar) { $tigre.Visibility = 'Visible'; $bola.Visibility = 'Collapsed' } else { $tigre.Visibility = 'Collapsed'; $bola.Visibility = 'Visible'; $dice.Visibility = 'Collapsed' } }
function Pegatina($p) {
  if (-not $pegs[$p]) {
    try { $bi = New-Object System.Windows.Media.Imaging.BitmapImage; $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + $p + '.png'); $bi.CacheOption = 'OnLoad'; $bi.EndInit(); $pegs[$p] = $bi } catch { Log ('pegatina ' + $p + ': ' + $_.Exception.Message); return }
  }
  $sticker.Source = $pegs[$p]
}
try { $bb = New-Object System.Windows.Media.Imaging.BitmapImage; $bb.BeginInit(); $bb.UriSource = [Uri]($GH + 'mascota/escritorio/conti.png'); $bb.CacheOption = 'OnLoad'; $bb.EndInit(); $bola.Source = $bb } catch { $bola.Source = (Cuadro 'base') }
$stT = New-Object System.Windows.Media.TranslateTransform(0, 0); $sticker.RenderTransform = $stT

# ánimo en momentos muertos: el avatar sale, habla y suelta una frase (7 s)
$FRASES = '¡Tú puedes! Una llamada más.', '¡Vamos! El próximo PRE está cerca.', 'Respira, sonríe y marca.', '¿Un vaso de agua y seguimos?', 'Cada llamada cuenta. ¡Dale!', 'Hoy puede ser tu mejor día.'
$finAnimo = New-Object System.Windows.Threading.DispatcherTimer; $finAnimo.Interval = [TimeSpan]::FromSeconds(7)
$finAnimo.add_Tick({ $finAnimo.Stop(); $script:animo = $false; if ($globo.Visibility -ne 'Visible') { Modo $false; Anclar } })
function Animar {
  if ($globo.Visibility -eq 'Visible') { return }
  $script:animo = $true; Modo $true
  $diceTxt.Text = $FRASES[(Get-Random -Maximum $FRASES.Count)]; $dice.Visibility = 'Visible'; Anclar
  Set-Estado (@('esfuerzo','bases','celebra')[(Get-Random -Maximum 3)]) $true
  $finAnimo.Stop(); $finAnimo.Start()
}
$cadaAnimo = New-Object System.Windows.Threading.DispatcherTimer; $cadaAnimo.Interval = [TimeSpan]::FromMinutes(40)
$cadaAnimo.add_Tick({ $hh = (Get-Date).Hour; if ($hh -ge 9 -and $hh -lt 19 -and -not (Silenciado)) { Animar } }); $cadaAnimo.Start()

# fuegos artificiales sobre toda la pantalla (~5 s); no bloquea clics
$script:fw = $null
$apagaFw = New-Object System.Windows.Threading.DispatcherTimer; $apagaFw.Interval = [TimeSpan]::FromMilliseconds(5600)
$apagaFw.add_Tick({ $apagaFw.Stop(); try { if ($script:fw) { $script:fw.Close(); $script:fw = $null } } catch {} })
function Es-Noticia($t) {
  if ($t -cmatch '([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+) (lidera|abrió|logró|cierra|lleva|puso|alcanzó|ganó)') { return ($Matches[1] -ne $script:miNombre) }
  return $false
}
function Fuegos($n) {
  try {
    if ($script:fw) { return }
    if (-not $n) { $n = 18 }
    $wa = [System.Windows.SystemParameters]::WorkArea
    $fw = New-Object System.Windows.Window
    $fw.WindowStyle = 'None'; $fw.AllowsTransparency = $true; $fw.Background = [System.Windows.Media.Brushes]::Transparent
    $fw.Topmost = $true; $fw.ShowInTaskbar = $false; $fw.ShowActivated = $false; $fw.IsHitTestVisible = $false; $fw.Focusable = $false
    $fw.Left = $wa.Left; $fw.Top = $wa.Top; $fw.Width = $wa.Width; $fw.Height = $wa.Height
    $cv = New-Object System.Windows.Controls.Canvas; $cv.IsHitTestVisible = $false; $fw.Content = $cv
    $rnd = New-Object System.Random; $cols = '#FFC21A','#FF5A5F','#A46BFF','#27B4E8','#3CCB6B','#FF8A00'
    $LP = [System.Windows.Controls.Canvas]::LeftProperty; $TP = [System.Windows.Controls.Canvas]::TopProperty; $OP = [System.Windows.UIElement]::OpacityProperty
    for ($b = 0; $b -lt $n; $b++) {
      $cx = $wa.Width * (0.12 + 0.76 * $rnd.NextDouble()); $cy = $wa.Height * (0.10 + 0.42 * $rnd.NextDouble())
      $t0 = [TimeSpan]::FromMilliseconds($b * 330); $br = $bc.ConvertFromString($cols[$b % 6])
      for ($k = 0; $k -lt 44; $k++) {
        $ang = 2 * [math]::PI * $k / 44; $dist = 110 + 230 * $rnd.NextDouble(); $sz = 7 + 7 * $rnd.NextDouble()
        $el = New-Object System.Windows.Shapes.Ellipse; $el.Width = $sz; $el.Height = $sz; $el.Fill = $br; $el.Opacity = 0
        [System.Windows.Controls.Canvas]::SetLeft($el, $cx); [System.Windows.Controls.Canvas]::SetTop($el, $cy); [void]$cv.Children.Add($el)
        $dur = [System.Windows.Duration][TimeSpan]::FromMilliseconds(1500 + 500 * $rnd.NextDouble())
        $ax = New-Object System.Windows.Media.Animation.DoubleAnimation([double]$cx, [double]($cx + [math]::Cos($ang) * $dist), $dur)
        $ay = New-Object System.Windows.Media.Animation.DoubleAnimation([double]$cy, [double]($cy + [math]::Sin($ang) * $dist + 70), $dur)
        $ao = New-Object System.Windows.Media.Animation.DoubleAnimation([double]1, [double]0, $dur)
        $ease = New-Object System.Windows.Media.Animation.QuadraticEase; $ax.EasingFunction = $ease; $ay.EasingFunction = $ease
        $ax.BeginTime = $t0; $ay.BeginTime = $t0; $ao.BeginTime = $t0
        $el.BeginAnimation($LP, $ax); $el.BeginAnimation($TP, $ay); $el.BeginAnimation($OP, $ao)
      }
    }
    $script:fw = $fw; $fw.Show(); $apagaFw.Stop(); $apagaFw.Interval = [TimeSpan]::FromMilliseconds($n * 330 + 2600); $apagaFw.Start()
  } catch { Log ('fuegos: ' + $_.Exception.Message) }
}

# Mantener fija la esquina inferior derecha aunque el globo cambie el tamaño
function Anclar {
  $win.UpdateLayout()
  if ($cfg.x -ge 0 -and $cfg.y -ge 0) { $der = [double]$cfg.x; $abj = [double]$cfg.y }
  else { $wa = [System.Windows.SystemParameters]::WorkArea; $der = $wa.Right - 12; $abj = $wa.Bottom - 6 }
  $win.Left = $der - $win.ActualWidth; $win.Top = $abj - $win.ActualHeight
}

# Globo: aparece con fundido y se esconde solo a los 12 s
$script:avisos = New-Object System.Collections.ArrayList; $script:i = 0; $script:fiestas = @{}
$ocultar = New-Object System.Windows.Threading.DispatcherTimer; $ocultar.Interval = [TimeSpan]::FromSeconds(14)
function Esconder-Globo {
  $ocultar.Stop()
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, $null)
  $globo.Opacity = 0; $globo.Visibility = 'Collapsed'; Set-Estado 'feliz' $false; if (-not $script:animo) { Modo $false }; Anclar
}
$ocultar.add_Tick({ Esconder-Globo })
function Mostrar {
  if ($script:avisos.Count -eq 0) { return }
  $n = $script:avisos.Count; $a = $script:avisos[$script:i % $n]
  $texto.Text = $a.t
  $kc = Get-Caso $a.t $a.e; $pose = Pintar-Globo $kc; $est = $CASOS[$kc][0]
  Pegatina $pose; $stT.BeginAnimation([System.Windows.Media.TranslateTransform]::YProperty, (Anim 0 -10 220 2 $true))
  $noticia = ($est -eq 'fiesta') -and (Es-Noticia $a.t)
  $script:animo = $false; $finAnimo.Stop(); $esFiesta = ($est -eq 'fiesta') -and -not $noticia; Modo $esFiesta
  $sticker.Visibility = $(if ($esFiesta) { 'Collapsed' } else { 'Visible' })
  if ($esFiesta) { $diceTxt.Text = $DICEN[$est]; $dice.Visibility = 'Visible' }
  if ($noticia) {
    $chipTxt.Text = '📣 NOTICIA DEL EQUIPO'; $azul = $bc.ConvertFromString('#0B7FB8'); $cla = $bc.ConvertFromString('#EFF8FF')
    $globo.Background = $cla; $globo.BorderBrush = $azul; $cola.Fill = $cla; $cola.Stroke = $azul; $chip.Background = $azul; $chipTxt.Foreground = [System.Windows.Media.Brushes]::White
    $sombra.Color = [System.Windows.Media.Colors]::Black; $sombra.BlurRadius = 14; $sombra.ShadowDepth = 2; $sombra.Opacity = 0.3
    $hoyF = (Get-Date).ToString('yyyy-MM-dd') + $a.t
    if (-not $script:fiestas[$hoyF]) { $script:fiestas[$hoyF] = 1; Fuegos 4 }
  } elseif ($est -eq 'fiesta') {
    $sombra.Color = [System.Windows.Media.Colors]::Gold; $sombra.BlurRadius = 26; $sombra.ShadowDepth = 0; $sombra.Opacity = 0.9
    $hoyF = (Get-Date).ToString('yyyy-MM-dd') + $a.t
    if (-not $script:fiestas[$hoyF]) { $script:fiestas[$hoyF] = 1; Fuegos 18 }
  } else { $sombra.Color = [System.Windows.Media.Colors]::Black; $sombra.BlurRadius = 14; $sombra.ShadowDepth = 2; $sombra.Opacity = 0.3 }
  $cnt.Text = $(if ($n -gt 1) { "$(($script:i % $n) + 1) de $n · clic = siguiente" } else { '' })
  $globo.Visibility = 'Visible'; Anclar
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, (Anim 0 1 250 1 $false))
  Set-Estado $pose $esFiesta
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
[void]$menu.Items.Add('🚀 Ver mi ficha', $null, { Start-Process ($GH + '?ficha=' + $cfg.slug + '#cabina') })
[void]$menu.Items.Add('💬 Biblioteca de mensajes', $null, { Start-Process 'https://chriscgodistancianacional.github.io/Biblioteca-de-Mensajes/' })
[void]$menu.Items.Add('🎓 Propuesta de valor', $null, { Start-Process 'https://chriscgodistancianacional.github.io/Propuesta-de-Valor/' })
[void]$menu.Items.Add('💪 Anímame ahora', $null, { $win.Show(); Animar })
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
$script:pz = $null; $script:arr = $false
$baja = { param($o, $ev)
  $script:pz = [System.Windows.Forms.Cursor]::Position; $script:arr = $false
  try { [void]$o.CaptureMouse() } catch {}
}
$mueve = { param($o, $ev)
  if (-not $script:pz -or $script:arr) { return }
  $p1 = [System.Windows.Forms.Cursor]::Position
  if ([math]::Abs($p1.X - $script:pz.X) + [math]::Abs($p1.Y - $script:pz.Y) -gt 6) {
    $script:arr = $true; try { $o.ReleaseMouseCapture() } catch {}
    try { $win.DragMove() } catch {}
    $cfg.x = $win.Left + $win.ActualWidth; $cfg.y = $win.Top + $win.ActualHeight; Save-Cfg; $script:pz = $null
  }
}
$sube = { param($o, $ev)
  try { $o.ReleaseMouseCapture() } catch {}
  if ($script:pz -and -not $script:arr) {
    try { if ($globo.Visibility -eq 'Visible') { Esconder-Globo } else { $script:animo = $false; Mostrar } } catch { Log ('clic: ' + $_.Exception.Message) }
  }
  $script:pz = $null
}
foreach ($el in $tigre, $bola) { $el.add_MouseLeftButtonDown($baja); $el.add_MouseMove($mueve); $el.add_MouseLeftButtonUp($sube) }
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
  $hh = (Get-Date).Hour; if ($hh -lt 7 -or $hh -ge 21) { return }
  $al = Get-Alertas; if (-not $al) { return }
  $firma = ((Mis-Alertas $al) | ConvertTo-Json -Compress -Depth 4)
  if ($firma -and $firma -ne $script:ultHora) { $primera = ($script:ultHora -eq ''); $script:ultHora = $firma; if (-not $primera) { Log 'alerta nueva publicada'; Actualizar $false } }
}); $rapido.Start()

Set-Estado 'feliz' $false; Pegatina 'feliz'
$texto.Text = '¡Hola! Soy Conti. Te aviso aquí cuando haya algo nuevo.'; $cnt.Text = ''
$globo.Visibility = 'Visible'; $globo.Opacity = 1
$win.Show(); Anclar; $ocultar.Start()
Actualizar $false
$app = New-Object System.Windows.Application
[void]$app.Run($win)
$ni.Dispose()
