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

$VER = '3.63'
$GH  = 'https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/'
$IMG = $GH + 'mascota/png/n/'
# 20/12 v3.38: supervisores en el selector (k = código de aviso de QUIÉN ES QUIÉN, si tienen)
$SUPS = @( @{ s = 'christopher-jordy-huaman-luna'; d = 'Christopher'; k = 'cgo-b1fceca355f1' }, @{ s = 'luis-carranza'; d = 'Luis Carranza'; k = '' } )
# 01/01/2027 v3.62 (pedido de Christopher): perfil «Prueba» junto a los supervisores. Recibe solo los avisos de prueba (conti/prueba.json) y se comporta como un asesor
$PRUEBA = @{ s = 'prueba'; d = 'Prueba'; k = '' }
$IMG3 = $GH + 'mascota/v3/png/'
$DIR = Join-Path $env:APPDATA 'ContiCGO'
New-Item -ItemType Directory -Force -Path $DIR | Out-Null
$RUTACFG = Join-Path $DIR 'config.json'
$LOG = Join-Path $DIR 'log.txt'
function Log($t) { try { Add-Content -Path $LOG -Value ((Get-Date).ToString('dd/MM HH:mm:ss') + '  ' + $t) -Encoding UTF8 } catch {} }
try { if ((Test-Path $LOG) -and (Get-Item $LOG).Length -gt 300KB) { $lg = Get-Content $LOG -Encoding UTF8 -Tail 1500; Set-Content -Path $LOG -Value $lg -Encoding UTF8 } } catch {}   # 23/12 v3.52: el registro no crece sin fin
trap { Log ('ERROR: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber); continue }

function Get-Json($ruta) {
  try { return Invoke-RestMethod -Uri ($GH + $ruta + '?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds()) -TimeoutSec 20 }
  catch { Log ('sin datos ' + $ruta + ': ' + $_.Exception.Message); return $null }
}
function Save-Cfg {
  foreach ($q in 'x','y') { $v = 0.0; if (-not [double]::TryParse([string]$script:cfg.$q, [ref]$v) -or [double]::IsNaN($v) -or [double]::IsInfinity($v)) { $script:cfg.$q = -1 } }
  $script:cfg | ConvertTo-Json | Set-Content $RUTACFG -Encoding UTF8
  if ($script:cfg.slug) { Set-Content -Path ($RUTACFG + '.nombre') -Value ([string]$script:cfg.slug + '|' + [string]$script:cfg.k) -Encoding UTF8 }   # copia simple del asesor
}

# ---------- 1) Quién soy (una sola vez) ----------
$cfg = $null
if (Test-Path $RUTACFG) { try { $cfg = Get-Content $RUTACFG -Raw -Encoding UTF8 | ConvertFrom-Json } catch { Log ('config ilegible: ' + $_.Exception.Message); $cfg = $null } }
if ((-not $cfg -or -not $cfg.slug) -and (Test-Path ($RUTACFG + '.nombre'))) {   # si el archivo se dañó, recupera el asesor de la copia
  try { $nn = ((Get-Content ($RUTACFG + '.nombre') -Raw -Encoding UTF8).Trim() -split '\|'); if ($nn[0]) { $cfg = [pscustomobject]@{ slug = $nn[0]; k = [string]$nn[1]; x = -1; y = -1; silencio = '' }; Log ('asesor recuperado de la copia · ' + $nn[0]) } } catch {}
}
if ($Asesor) { $cfg = [pscustomobject]@{ slug = $Asesor; k = $Codigo; x = -1; y = -1; silencio = '' }; $cfg | ConvertTo-Json | Set-Content $RUTACFG -Encoding UTF8 }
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
        <TextBlock Text='SUPERVISORES' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='#0F766E' Margin='0,10,0,6'/>
        <WrapPanel Name='Sup'/>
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
  [xml]$xsN = @"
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
              <Trigger Property='IsEnabled' Value='False'><Setter Property='Opacity' Value='0.4'/></Trigger>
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
      <StackPanel Margin='24,16,24,20'>
        <UniformGrid Columns='3' Margin='-4,0,-4,0'>
          <Border Background='#F6F5FA' CornerRadius='12' Padding='11,9' Margin='4,0'>
            <StackPanel><TextBlock Text='Te aviso' FontFamily='Segoe UI' FontSize='12.5' FontWeight='Bold' Foreground='#5B2A86'/>
              <TextBlock Text='Clientes esperando, seguimientos y tus llamadas.' FontFamily='Segoe UI' FontSize='11' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,2,0,0'/></StackPanel>
          </Border>
          <Border Background='#F6F5FA' CornerRadius='12' Padding='11,9' Margin='4,0'>
            <StackPanel><TextBlock Text='Te animo' FontFamily='Segoe UI' FontSize='12.5' FontWeight='Bold' Foreground='#5B2A86'/>
              <TextBlock Text='Un mensaje corto para seguir con fuerza.' FontFamily='Segoe UI' FontSize='11' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,2,0,0'/></StackPanel>
          </Border>
          <Border Background='#F6F5FA' CornerRadius='12' Padding='11,9' Margin='4,0'>
            <StackPanel><TextBlock Text='Celebro contigo' FontFamily='Segoe UI' FontSize='12.5' FontWeight='Bold' Foreground='#5B2A86'/>
              <TextBlock Text='Cada preinscrito, matrícula y logro.' FontFamily='Segoe UI' FontSize='11' Foreground='#6B7280' TextWrapping='Wrap' Margin='0,2,0,0'/></StackPanel>
          </Border>
        </UniformGrid>
        <TextBlock Text='Elige tu nombre para empezar' FontFamily='Segoe UI' FontSize='15' FontWeight='Bold' Foreground='#1F2937' Margin='0,18,0,10'/>
        <TextBlock Text='HUANCAYO' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='#B45309' Margin='0,0,0,6'/>
        <WrapPanel Name='Hyo'/>
        <TextBlock Text='MIRAFLORES' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='#2563EB' Margin='0,10,0,6'/>
        <WrapPanel Name='Mir'/>
        <TextBlock Text='SUPERVISORES' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='#0F766E' Margin='0,10,0,6'/>
        <WrapPanel Name='Sup'/>
        <Border Name='Paso2' Visibility='Collapsed' Background='#F3E8FF' CornerRadius='12' Padding='14,10' Margin='0,14,0,0'>
          <StackPanel>
            <TextBlock Name='Elegido' FontFamily='Segoe UI' FontSize='14' FontWeight='Bold' Foreground='#3B1A5A'/>
            <TextBlock Text='Estaré abajo a la derecha, junto al reloj. Toca Empezar.' FontFamily='Segoe UI' FontSize='12' Foreground='#5B2A86' TextWrapping='Wrap' Margin='0,3,0,0'/>
          </StackPanel>
        </Border>
        <DockPanel Margin='0,18,0,0'>
          <Button Name='Ok' DockPanel.Dock='Right' Content='Empezar' IsEnabled='False' Padding='28,9' FontFamily='Segoe UI' FontSize='14' FontWeight='Bold' Foreground='White' Background='#5B2A86' BorderThickness='0' Cursor='Hand'/>
          <Button Name='No' DockPanel.Dock='Right' Content='Ahora no' Padding='16,9' Margin='0,0,8,0' FontFamily='Segoe UI' FontSize='13' Foreground='#6B7280' Background='#F3F4F6' BorderThickness='0' Cursor='Hand'/>
          <TextBlock/>
        </DockPanel>
      </StackPanel>
    </StackPanel>
  </Border>
</Window>
"@
  $w = $null
  try { $w = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xsN)) } catch { Log ('selector nuevo: ' + $_.Exception.Message); $w = $null }
  if (-not $w) { $w = [Windows.Markup.XamlReader]::Load((New-Object System.Xml.XmlNodeReader $xs)) }
  $hyo = $w.FindName('Hyo'); $mir = $w.FindName('Mir'); $p2 = $w.FindName('Paso2'); $ele = $w.FindName('Elegido'); $ok = $w.FindName('Ok')
  try { $bi = New-Object System.Windows.Media.Imaging.BitmapImage; $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + 'feliz.png'); $bi.EndInit(); $w.FindName('Foto').Source = $bi } catch {}
  $w.FindName('Cab').add_MouseLeftButtonDown({ try { $w.DragMove() } catch {} })
  $w.FindName('No').add_Click({ $w.Tag = $null; $w.Close() })
  $bc2 = New-Object System.Windows.Media.BrushConverter
  $script:selSlug = ''; $botones = @()
  # 20/12 v3.38: supervisores al final (prueban los avisos y reciben los suyos)
  $sup = $w.FindName('Sup')
  $lista = @($idx.asesores | Sort-Object d) + @($SUPS | ForEach-Object { [pscustomobject]@{ s = $_.s; d = $_.d; sede = 'SUP'; k = $_.k } }) + @([pscustomobject]@{ s = $PRUEBA.s; d = $PRUEBA.d; sede = 'SUP'; k = '' })
  foreach ($a in $lista) {
    $bt = New-Object System.Windows.Controls.Button
    $bt.Content = $a.d; $bt.Tag = $a.s; $bt.Margin = '0,0,6,6'; $bt.Padding = '13,6'; $bt.Cursor = 'Hand'
    $bt.FontFamily = 'Segoe UI'; $bt.FontSize = 13; $bt.FontWeight = 'SemiBold'
    $bt.Background = $bc2.ConvertFromString('#F3E8FF'); $bt.Foreground = $bc2.ConvertFromString('#5B2A86'); $bt.BorderThickness = 0
    $bt.add_Click({ param($sd, $ev)
      foreach ($o in $script:todosBt) { $o.Background = $bc2.ConvertFromString('#F3E8FF'); $o.Foreground = $bc2.ConvertFromString('#5B2A86') }
      $sd.Background = $bc2.ConvertFromString('#5B2A86'); $sd.Foreground = $bc2.ConvertFromString('#FFFFFF')
      $script:selSlug = $sd.Tag; $ele.Text = '¡Hola, ' + $sd.Content + '! 👋'; $p2.Visibility = 'Visible'; $ok.IsEnabled = $true })
    if ($a.sede -eq 'SUP') { if (-not $sup) { continue }; [void]$sup.Children.Add($bt) } elseif ($a.sede -match 'MIR|Miraflores') { [void]$mir.Children.Add($bt) } else { [void]$hyo.Children.Add($bt) }
    $botones += $bt
  }
  $script:todosBt = $botones
  $ok.add_Click({
    $kSel = ''; $su = $SUPS | Where-Object { $_.s -eq $script:selSlug } | Select-Object -First 1; if ($su) { $kSel = $su.k }
    $w.Tag = [pscustomobject]@{ slug = $script:selSlug; k = $kSel }; $w.Close() })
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
Save-Cfg
# 23/12 v3.52 (pedido de Christopher): un supervisor puede mirar la vista de un asesor sin perder la suya. Se guarda en cfg.sup y vuelve sola al día siguiente.
function Guarda-Sup($antes, $kAntes, $nuevo) { $ss = @($SUPS | ForEach-Object { $_.s }); if (($ss -contains $antes) -and -not ($ss -contains $nuevo)) { $script:cfg | Add-Member -NotePropertyName sup -NotePropertyValue ([string]$antes + '|' + [string]$kAntes) -Force; $script:cfg | Add-Member -NotePropertyName supDia -NotePropertyValue ((Get-Date).ToString('yyyyMMdd')) -Force } elseif ($ss -contains $nuevo) { $script:cfg | Add-Member -NotePropertyName sup -NotePropertyValue '' -Force } }
function Vuelve-Sup { if (-not $script:cfg.sup) { return $false }; $ps = ([string]$script:cfg.sup -split '\|'); if (-not $ps[0]) { return $false }; $script:cfg.slug = $ps[0]; $script:cfg.k = [string]$ps[1]; $script:cfg.sup = ''; Save-Cfg; Log ('vuelve a supervisor · ' + $ps[0]); return $true }
# 23/12 v3.55 (pedido de Christopher): cambiar a distancia la vista de una PC. conti/vista.json (rama datos) = { id, pc: { <huella del equipo>: slug } }. Se aplica una sola vez por id.
$VISF = Join-Path $DIR 'vista.txt'
function Huella-PC { try { $sha = [System.Security.Cryptography.SHA256]::Create(); $hb = $sha.ComputeHash([Text.Encoding]::UTF8.GetBytes(([string]$env:COMPUTERNAME).ToUpper())); return (-join ($hb[0..5] | ForEach-Object { $_.ToString('x2') })) } catch { return '' } }
function Vista-Remota {
  try {
    $vj = Invoke-RestMethod -Uri ('https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Proceso-de-Gesti-n/datos/conti/vista.json?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if (-not $vj -or -not $vj.id -or -not $vj.pc) { return $false }
    if ((Test-Path $VISF) -and ((Get-Content $VISF -Raw).Trim() -eq [string]$vj.id)) { return $false }
    $hp = Huella-PC; if (-not $hp) { return $false }; $ns = [string]$vj.pc.$hp
    Set-Content -Path $VISF -Value ([string]$vj.id) -Encoding ASCII
    if (-not $ns -or $ns -notmatch '^[a-z0-9\-]{3,60}$' -or $ns -eq [string]$script:cfg.slug) { return $false }
    $kk = ''; foreach ($su in $SUPS) { if ($su.s -eq $ns) { $kk = [string]$su.k } }
    $script:cfg.slug = $ns; $script:cfg.k = $kk; if ($script:cfg.PSObject.Properties.Name -contains 'sup') { $script:cfg.sup = '' }
    Save-Cfg; Log ('vista remota · ' + $ns); return $true
  } catch { Log ('vista: ' + $_.Exception.Message); return $false }
}
if ($cfg.sup -and [string]$cfg.supDia -ne (Get-Date).ToString('yyyyMMdd')) { [void](Vuelve-Sup) }
[void](Vista-Remota)
Log ('inicio · ' + $cfg.slug + ' · v' + $VER)

# ---------- 2) Avisos desde la ficha publicada ----------
$RAW = 'https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Proceso-de-Gesti-n/datos/conti/alertas.json'
function Get-Alertas {
  # archivo chico y sin nombres; el ?t= evita la copia guardada del servidor
  # 23/12 v3.59: si el dato publicado no es de hoy (feriado, PC del supervisor apagada), no se muestran alertas de «hoy» con números de otro día
  try {
    $o = Invoke-RestMethod -Uri ($RAW + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if ($o -and [string]$o.hora -match '^(\d\d)/(\d\d)' -and ($Matches[1] + '/' + $Matches[2]) -ne (Get-Date).ToString('dd/MM')) {
      if ($script:datoViejo -ne [string]$o.hora) { $script:datoViejo = [string]$o.hora; Log ('alertas de otro día (' + [string]$o.hora + '): no se muestran') }
      return [pscustomobject]@{ hora = [string]$o.hora; a = [pscustomobject]@{}; s = [pscustomobject]@{} }
    }
    return $o
  } catch { Log ('alertas: ' + $_.Exception.Message); return $null }
}
function Mis-Alertas($al) { if (-not $al) { return $null }; if ($cfg.k -and $al.a -and $al.a.($cfg.k)) { return $al.a.($cfg.k) }; if ($al.s) { return $al.s.($cfg.slug) }; return $null }
# 22/12 v3.45 (pedido de Christopher): resúmenes del equipo para supervisores, armados con las alertas ya publicadas de cada asesor.
# Formato del texto: número ¦ título ¦ fila ¦ fila… (Formato lo separa). supapoyo = a quién apoyar (cada ronda) · supganan = quién va ganando (solo Christopher, tras cada Avance)
# 22/12 v3.50 (pedido de Christopher): ▲ subió / ▼ bajó frente a la ronda anterior. Se guardan la última ronda (act) y la previa (ant)
$RONF = Join-Path $DIR 'ronda-sup.json'
function Leer-Rondas { try { if (Test-Path $RONF) { return (Get-Content $RONF -Raw -Encoding UTF8 | ConvertFrom-Json) } } catch {}; return $null }
function Ronda-Previa {   # valores de la ronda anterior, solo si fue hoy y hace 2 h o menos
  $j = Leer-Rondas; if (-not $j) { return $null }
  $ah = Get-Date; $q = $j.act; if ($q -and $q.k -eq $ah.ToString('yyyyMMddHH')) { $q = $j.ant }
  if (-not $q -or -not $q.k) { return $null }
  $kq = [datetime]::ParseExact([string]$q.k, 'yyyyMMddHH', $null); if ($kq.Date -ne $ah.Date -or $ah.Hour - $kq.Hour -gt 2) { return $null }
  return $q.v
}
function Guardar-Ronda($k) {
  try {
    if (-not $script:valSup) { return }
    $j = Leer-Rondas; $an = $null; if ($j) { if ($j.act -and $j.act.k -ne $k) { $an = $j.act } else { $an = $j.ant } }
    Set-Content -Path $RONF -Value (@{ act = @{ k = $k; v = $script:valSup }; ant = $an } | ConvertTo-Json -Depth 6) -Encoding UTF8
  } catch { Log ('ronda-sup: ' + $_.Exception.Message) }
}
function Flecha($nom, $val, $pv) {   # sin datos antes de ese tipo de alerta: sin flecha; si la persona no estaba en alerta, subió
  if (-not $pv -or -not @($pv.PSObject.Properties).Count) { return '' }
  $x = $pv.$nom; if ($null -eq $x) { return ' ▲' }; if ([double]$val -gt [double]$x) { return ' ▲' }; if ([double]$val -lt [double]$x) { return ' ▼' }; return ''
}
function Punteros($h, $suf, $pv) {   # @{nombre=valor} → «Ana 19¬Isai 18 · Luis 16  +4» (primero ¬ siguientes)
  $o = @($h.GetEnumerator() | Sort-Object @{ Expression = { [double]$_.Value }; Descending = $true }, @{ Expression = { $_.Key } })
  $tx = $o[0].Key + ' ' + $o[0].Value + $suf + (Flecha $o[0].Key $o[0].Value $pv) + '¬' + (@($o | Select-Object -Skip 1 -First 2 | ForEach-Object { $_.Key + ' ' + $_.Value + $suf + (Flecha $_.Key $_.Value $pv) }) -join ' · ')
  if ($o.Count -gt 3) { $tx += '  +' + ($o.Count - 3) }
  return $tx
}
function Resumen-Equipo($al, $idx, $sim, $pd) {
  $out = @(); if (-not $al -or -not $al.s) { return $out }
  $nu = @{}; $es = @{}; $to = @{}; $fc = @{}; $ve = @{}; $ph = @{}; $ps = @{}; $po = @{}; $pr = @{}; $ll = @{}; $nom = @{}
  foreach ($a in @($idx.asesores)) { $nom[[string]$a.s] = ([string]$a.d -split ' ')[0] }
  foreach ($q in $al.s.PSObject.Properties) {
    $nb = $nom[$q.Name]; if (-not $nb) { continue }
    foreach ($x in @($q.Value)) {
      $t = [string]$x.t
      if ($t -match '(\d+) chat\S* nuevo\S* sin responder') { $nu[$nb] = [int]$Matches[1] }
      elseif ($t -match '(\d+) cliente\S* esperando') { if ($ESPERANDO) { $es[$nb] = [int]$Matches[1] } }
      elseif ($t -match '(\d+) de (\d+) llamadas' -and [int]$Matches[2] -gt 0) { $to[$nb] = [int][math]::Round(100 * [int]$Matches[1] / [int]$Matches[2]) }
      elseif ($t -match '(\d+)\s?% de tiempo fuera de cola') { $fc[$nb] = [int]$Matches[1] }
      elseif ($t -match '^(\d+) seguimientos? vencidos?') { if ([int]$Matches[1] -ge 20) { $ve[$nb] = [int]$Matches[1] } }
      elseif ($t -match '^(\d+) positivos? hoy' -and $x.e -eq 'celebra') { if ($t -match '^(\d+)') { $ph[$nb] = [int]$Matches[1] } }
      elseif ($t -match '^(\d+) positivos? esta semana' -and $x.e -eq 'celebra') { if ($t -match '^(\d+)') { $ps[$nb] = [int]$Matches[1] } }
      elseif ($t -match '^(\d+) postulantes en el mes') { $po[$nb] = [int]$Matches[1] }
    }
  }
  foreach ($k in @($nu.Keys)) { if ($es[$k]) { $q = $es[$k] - $nu[$k]; if ($q -gt 0) { $es[$k] = $q } else { $es.Remove($k) } } }
  $f = @(); $quien = @{}; $prev = Ronda-Previa; $script:valSup = @{}
  foreach ($g in @(@('Sin saludar', $nu, ''), @('Chats esperando', $es, ''), @('Time out', $to, ' %'), @('Fuera de cola', $fc, ' %'), @('Vencidos', $ve, ''))) {
    $script:valSup[$g[0]] = $g[1]
    if ($g[1].Count) { $pv = $null; if ($prev) { $pv = $prev.($g[0]) }; if ($prev -and -not @($pv.PSObject.Properties).Count -and $g[0] -in 'Sin saludar', 'Chats esperando') { $pv = [pscustomobject]@{ _ = 0 } }
      $f += ($g[0] + '¬' + (Punteros $g[1] $g[2] $pv)); foreach ($k in $g[1].Keys) { $quien[$k] = 1 } }
  }
  # 22/12 v3.48 (pedido de Christopher): primero quien se repite en 2 o más de: chats (nuevos o esperando), time out y fuera de cola
  $rep = @{}; foreach ($k in $quien.Keys) { $q = @(); if ($nu[$k] -or $es[$k]) { $q += $(if ($nu[$k]) { 'chats sin saludar' } else { 'chats esperando' }) }; if ($to[$k]) { $q += 'time out' }; if ($fc[$k]) { $q += 'fuera de cola' }; if ($q.Count -ge 2) { $rep[$k] = $q } }
  if ($rep.Count) {
    $o = @($rep.GetEnumerator() | Sort-Object @{ Expression = { $_.Value.Count }; Descending = $true }, @{ Expression = { [int]$nu[$_.Key] + [int]$es[$_.Key] }; Descending = $true }, @{ Expression = { [int]$fc[$_.Key] + [int]$to[$_.Key] }; Descending = $true }, @{ Expression = { $_.Key } })
    $f = @('§' + (@($o | Select-Object -First 2 | ForEach-Object { '¬' + $_.Key + '¬' + ((($_.Value -join ', ') -replace ', ([^,]+)$', ' y $1')) }) -join '')) + $f
  }
  # 24/12 v3.61: quién tiene alertas hoy y no las está viendo porque su Conti no se registró (solo si ya hay lista de activos de hoy)
  try { $ac = Activos-Hoy; if ($ac -and $quien.Count) { $an = @{}; foreach ($k in $ac.Keys) { if ($nom[$k]) { $an[$nom[$k]] = 1 } }; $sc = @($quien.Keys | Where-Object { -not $an[$_] } | Sort-Object)
    if ($sc.Count) { $resto = @($sc | Select-Object -Skip 1 -First 2) -join ' · '; if ($sc.Count -gt 3) { $resto += ' +' + ($sc.Count - 3) }; $f += ('Sin Conti hoy¬' + $sc[0] + '¬' + $resto) } } } catch {}
  if (-not $to.Count -and -not $fc.Count -and (Get-Date).Hour -ge 10) { $f += 'Genesys sin alertas en las últimas horas, revisa que esté leyendo.' }
  if ($f.Count) { $n = $quien.Count; $out += @{ c = 'supapoyo'; e = 'alerta'; t = (@([string]$n, $(if ($n -eq 1) { 'asesor necesita tu apoyo' } else { 'asesores necesitan tu apoyo' })) + $f) -join ' ¦ ' } }
  if ($cfg.slug -ne $SUPS[0].s) { return $out }
  # quién va ganando
  $hoyD = (Get-Date).Date; $lun = $hoyD.AddDays(-(([int]$hoyD.DayOfWeek + 6) % 7)); $ayer = $hoyD.AddDays(-1)
  if ($pd -and $pd.a) {   # PRE de la semana, solo si el archivo trae datos de ayer u hoy
    if (Pre-Fresco $pd) {
      foreach ($q in $pd.a.PSObject.Properties) { $nb = $nom[$q.Name]; if (-not $nb) { continue }; $sm = 0; foreach ($z in $q.Value.PSObject.Properties) { if ($z.Name -ge $lun.ToString('yyyy-MM-dd')) { $sm += [int]$z.Value } }; if ($sm) { $pr[$nb] = $sm } }
    }
  }
  if ($sim -and $sim.a -and $sim.mes -eq $ayer.ToString('yyyy-MM')) { foreach ($q in $sim.a.PSObject.Properties) { $nb = $nom[$q.Name]; $v = $null; if ($q.Value.ll) { $v = $q.Value.ll.($ayer.ToString('dd')) }; if ($nb -and $v) { $ll[$nb] = [int]$v } } }
  $f = @(); $prim = @{}; $ni = 0
  foreach ($g in @(@('PRE semana', $pr), @('Positivos hoy', $ph), @('Positivos semana', $ps), @('Postulantes mes', $po), @('Llamadas ayer', $ll))) {
    if (-not $g[1].Count) { continue }
    $ni++; $tp = @($g[1].GetEnumerator() | Sort-Object @{ Expression = { [double]$_.Value }; Descending = $true }, @{ Expression = { $_.Key } } | Select-Object -First 3)
    $f += ($g[0] + '¬' + $tp[0].Key + ' ' + $tp[0].Value + '¬' + (@($tp | Select-Object -Skip 1 | ForEach-Object { $_.Key + ' ' + $_.Value }) -join ' · '))
    foreach ($k in $tp) { if ($k.Value -eq $tp[0].Value) { $prim[$k.Key] = 1 + [int]$prim[$k.Key] } }
  }
  if ($ni) {
    $mj = @($prim.GetEnumerator() | Sort-Object Value -Descending); $ti = 'Así van los punteros de tu equipo'
    if ($mj.Count -eq 1 -or [int]$mj[0].Value -gt [int]$mj[1].Value) { $ti = $mj[0].Key + ' va adelante en ' + $mj[0].Value + ' de ' + $ni + ' indicadores' }
    $out += @{ c = 'supganan'; e = 'celebra'; t = (@('', $ti) + $f) -join ' ¦ ' }
  }
  return $out
}
# 22/12 v3.46 (pedido de Christopher): arriba a la derecha, de qué hora y día es el dato de cada aviso
# Orden: «Dato: hh:mm» escrito en el texto (Genesys) > hora del corte (bases) > hora propia del aviso (h) > hora en que se publicó
function Hora-Dato($a, $k) {
  $t = [string]$a.t; $hoyS = (Get-Date).ToString('dd/MM')
  if ($a.prueba) { return ($hoyS + ' ' + (Get-Date).ToString('HH:mm')) }
  if ($t -match 'Dato:? (\d{1,2}:\d{2})') { return ($hoyS + ' ' + $Matches[1]) }
  if ($k -in 'bases', 'sinbase') { if ($t -match '(?:corte de|a las) (\d{1,2}:\d{2})') { return ($hoyS + ' ' + $Matches[1]) }; if ($script:horaBase) { return ($hoyS + ' ' + $script:horaBase) } }
  if ($k -in 'to', 'fdc' -and $script:histV -and $script:histV[$t]) { return $script:histV[$t].ToString('dd/MM HH:mm') }   # sin hora de Genesys en el texto: cuándo llegó ese dato
  if ($a.h) { return [string]$a.h }
  return ''
}
# un chat nuevo sin saludar también cuenta como «esperando»: se deja un solo aviso por chat
# 22/12 v3.51 (pedido de Christopher): sin «chats esperando» hasta tener la regla que reconozca despedidas («gracias», «ya me inscribí»…). Para volver a usarlos: $true
$ESPERANDO = $true    # 23/12 v3.54: repuesto, la regla de despedidas (CHT_DESPEDIDA) ya filtra en el reloj de Chattigo
function Sin-Doble($mios) {
  $nv = 0; foreach ($x in @($mios)) { if ([string]$x.t -match '(\d+) chat\S* nuevo\S* sin responder') { $nv = [int]$Matches[1] } }
  foreach ($x in @($mios)) {
    if (-not $ESPERANDO -and [string]$x.t -match '\d+ cliente\S* esperando') { continue }
    if ($nv -and [string]$x.t -match '(\d+) cliente\S* esperando') { $q = [int]$Matches[1] - $nv; if ($q -le 0) { continue }; $x.t = 'Tienes ' + $q + ' cliente(s) esperando respuesta en Chattigo. Respóndeles primero.' }
    $x
  }
}
# 22/12 v3.47: los PRE de la semana salen de juego/predia.json (CRM). El texto que publica la hoja usa un archivo detenido el 08/12 y decía «0 PRE» a todos
function Pre-Fresco($pd) { if (-not $pd -or -not $pd.a) { return $false }; $u = ([string]$pd.upd).Substring(0, [math]::Min(5, ([string]$pd.upd).Length)); return ($u -eq (Get-Date).ToString('dd/MM') -or $u -eq (Get-Date).AddDays(-1).ToString('dd/MM')) }
function Corrige-Pre($x, $pd) {   # devuelve el aviso corregido, o nada si no hay dato confiable o la persona no preinscribe (DIV-POS / DIV-ING)
  if ([string]$x.t -notmatch '^\d+ PRE esta semana') { return $x }
  if (-not (Pre-Fresco $pd)) { return }
  $yo0 = $pd.a.($cfg.slug); if (-not $yo0) { return }
  $hoyD = (Get-Date).Date; $lun = $hoyD.AddDays(-(([int]$hoyD.DayOfWeek + 6) % 7)).ToString('yyyy-MM-dd'); $h14 = $hoyD.AddDays(-14).ToString('yyyy-MM-dd'); $n = 0; $act = $false
  foreach ($z in $yo0.PSObject.Properties) { if ($z.Name -ge $h14) { $act = $true }; if ($z.Name -ge $lun) { $n += [int]$z.Value } }
  if (-not $act) { return }   # sin PRE en 14 días: no es su tarea
  $mt = 12; if ([string]$x.t -match 'meta semanal de (\d+)') { $mt = [int]$Matches[1] }
  $x.t = "$n PRE esta semana: avance de tu semana. Vas $([int][math]::Round(100 * $n / $mt)) % de tu meta semanal de $mt." + $(if ($n -lt $mt) { " Te faltan $($mt - $n) para cerrar la semana." } else { '' })
  $x | Add-Member -NotePropertyName h -NotePropertyValue ([string]$pd.upd) -Force
  return $x
}
function Get-Avisos {
  $sim = Get-Json 'sim/datos.json'; $sem = Get-Json 'juego/semanas.json'; $idx = Get-Json 'fichas/index.json'
  $m = New-Object System.Collections.ArrayList
  if (-not $sim) { return ,$m }
  $yo = $idx.asesores | Where-Object { $_.s -eq $cfg.slug } | Select-Object -First 1
  $nombre = if ($yo) { $yo.d } else { $su0 = $SUPS | Where-Object { $_.s -eq $cfg.slug } | Select-Object -First 1; if ($su0) { $su0.d } elseif ($cfg.slug -eq $PRUEBA.s) { $PRUEBA.d } else { $cfg.slug } }
  $script:miNombre = ([string]$nombre -split ' ')[0]; $esSup = @($SUPS | ForEach-Object { $_.s }) -contains $cfg.slug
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
      $mios = @(Sin-Doble (Mis-Alertas $al)); $script:horaAl = [string]$al.hora; $pdj = Get-Json 'juego/predia.json'; $mios = @($mios | ForEach-Object { if ($_) { Corrige-Pre $_ $pdj } })
      if ($mios) { foreach ($x in @($mios | Sort-Object p)) { if ($x.t -notmatch 'preinscritos en el mes|días seguidos con \d+\+ llamadas|Nave impecable|rasguños' -and -not ($esSup -and $x.t -match '^\d+ (positivos?|PRE esta semana|postulantes)')) { [void]$m.Add(@{ t = $x.t; e = $x.e; h = $(if ($x.h) { [string]$x.h } else { $script:horaAl }) }) } } }
      if ($esSup) { foreach ($x in @(Resumen-Equipo $al $idx $sim $pdj)) { if ($x) { $x.h = $script:horaAl; [void]$m.Add($x) } } }
    } catch { Log ('alertas: ' + $_.Exception.Message) }
  }
  # 20/12 v3.38: avisos de prueba (conti/prueba.json, rama datos) para revisar el diseño sin tocar a los asesores
  try {
    $pr = Invoke-RestMethod -Uri (($RAW -replace 'alertas\.json$', 'prueba.json') + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if ($pr -and $pr.avisos -and (@($pr.para) -contains $cfg.slug) -and (Get-Date) -lt [datetime]$pr.hasta) {
      foreach ($x in @($pr.avisos)) { [void]$m.Add(@{ t = [string]$x.t; e = [string]$x.e; c = [string]$x.c; prueba = $true }) }
    }
  } catch {}
  $h = (Get-Date).ToString('HH:mm')
  foreach ($cc in '08:12','09:12','11:12','12:12','15:04','17:04','19:04') {
    $fin = ([datetime]::ParseExact($cc, 'HH:mm', $null)).AddMinutes(20).ToString('HH:mm')
    if ($h -ge $cc -and $h -lt $fin) { $script:horaBase = ([datetime]::ParseExact($cc, 'HH:mm', $null)).AddMinutes(-4).ToString('HH:mm') }
    # 20/12 v3.41: un solo aviso de base: si ya llegó el detallado (New Lead, Asignación, SOS), no sale el genérico
    if ($h -ge $cc -and $h -lt $fin -and -not (@($m | Where-Object { [string]$_.t -match 'New Lead.*SOS|Recibiste \d' }).Count)) { [void]$m.Add(@{ t = ('¡Bases actualizadas a las ' + ([datetime]::ParseExact($cc, 'HH:mm', $null)).AddMinutes(-4).ToString('HH:mm') + '! Revisa tu New Lead y tu SOS.'); e = 'bases' }) }
  }
  if ($false -and $racha -ge 3) { [void]$m.Add(@{ t = "¡$racha días seguidos con $meta+ llamadas, $nombre! Esa racha construye la matrícula 🔥"; e = 'celebra' }) }
  # 14/12: el aviso del mes ahora es de postulantes y lo calcula el script (Mascota.gs)
  # Una sola línea base: cómo va la SEMANA en llamadas, time out y fuera de cola (última semana con datos)
  $w = $null; if ($sem) { $w = $sem.sem | Where-Object { $_.a.($cfg.slug) } | Select-Object -Last 1 }
  if ($w) {
    $q = $w.a.($cfg.slug); $mTo = 5; $mFc = 20; if ($sem.reglas) { if ($sem.reglas.to) { $mTo = $sem.reglas.to }; if ($sem.reglas.fc) { $mFc = $sem.reglas.fc } }
    $f1 = ''; try { $f1 = ([datetime]$w.ini).ToString('dd/MM') + ' al ' + ([datetime]$w.fin).ToString('dd/MM') } catch {}
    $cuando = 'Resultado de esta semana'; try { if (([datetime]$w.fin).Date -lt (Get-Date).Date) { $cuando = 'Resultado de la semana pasada' } } catch {}
    $tx = $cuando + '.'; $bien = 0; $tot = 0
    if ($q.VOL) { $tot++; if ($q.VOL[0]) { $bien++ }; $tx += ' Llamadas por día ' + $q.VOL[1] + ', meta ' + $meta + '.' }
    if ($q.DIS) { $tot++; if ($q.DIS[0]) { $bien++ }; $tx += ' Time out ' + $q.DIS[1] + ' %, máximo ' + $mTo + ' %.' }
    if ($q.FDC) { $tot++; if ($q.FDC[0]) { $bien++ }; $tx += ' Fuera de cola ' + $q.FDC[1] + ' %, máximo ' + $mFc + ' %.' }
    if ($tot) { [void]$m.Add(@{ h = [string]$sem.upd; t = $tx; e = $(if ($bien -eq $tot) { 'listo' } else { 'esfuerzo' }); c = $(if ($bien -eq $tot) { 'semanaok' } else { 'semana' }) }) }
  }
  return ,$m
}

# ---------- 3) Ventana ----------
[xml]$xaml = @"
<Window xmlns='http://schemas.microsoft.com/winfx/2006/xaml/presentation' WindowStyle='None' AllowsTransparency='True'
        Background='Transparent' Topmost='True' ShowInTaskbar='False' SizeToContent='WidthAndHeight' ResizeMode='NoResize'>
  <Grid>
    <StackPanel Orientation='Horizontal' VerticalAlignment='Bottom'>
      <Grid Name='GloboCaja' VerticalAlignment='Bottom' Margin='0,0,2,0'>
      <Polygon Name='Cola' Points='0,0 11,8 0,16' Visibility='Collapsed'/>
      <Border Name='Burbuja' Visibility='Collapsed' Width='262' Background='White' CornerRadius='18,18,5,18' Padding='14,10,14,12' VerticalAlignment='Center' Margin='34,34,2,46' Cursor='Hand'>
        <Border.Effect><DropShadowEffect BlurRadius='16' ShadowDepth='2' Opacity='0.32'/></Border.Effect>
        <StackPanel>
          <TextBlock Name='BurbTit' Text='CONTI · PARA TI' FontFamily='Segoe UI' FontSize='10' FontWeight='Bold' Foreground='#6B3FA0'/>
          <TextBlock Name='BurbTxt' TextWrapping='Wrap' FontFamily='Segoe UI' FontSize='13.5' LineHeight='19' Foreground='#2A1B45' Margin='0,5,0,0'/>
        </StackPanel>
      </Border>
      <Grid Name='Globo' Visibility='Collapsed' Width='470' MinHeight='128' VerticalAlignment='Center' Margin='34,34,10,34' Cursor='Hand' Opacity='0'>
        <Grid.Effect><DropShadowEffect BlurRadius='14' ShadowDepth='2' Opacity='0.3'/></Grid.Effect>
        <Grid Name='Dentro'>
          <Border Name='Fondo' Background='White'/>
          <Grid Name='Arte' Width='174' HorizontalAlignment='Right'>
            <Ellipse Name='Halo1' Width='194' Height='194' HorizontalAlignment='Center' VerticalAlignment='Center' Margin='-10,-26,-10,-26' Fill='#F3E8FF'/>
            <Ellipse Name='Halo2' Width='158' Height='158' HorizontalAlignment='Center' VerticalAlignment='Center' Fill='#E9D5FF' Opacity='0.8'/>
            <Image Name='Sticker' Margin='0,22,0,0' Width='152' Height='152' HorizontalAlignment='Center' VerticalAlignment='Center' Stretch='Uniform' RenderTransformOrigin='0.5,1'/>
          </Grid>
          <Rectangle Name='Franja' Height='5' VerticalAlignment='Top' Fill='#6B3FA0' Opacity='0.55'/>
          <Rectangle Name='Barra' Width='7' HorizontalAlignment='Left' Fill='#6B3FA0'/>
          <Border Name='DiceG' Visibility='Collapsed' Background='White' CornerRadius='12,12,3,12' Padding='9,4,9,4' HorizontalAlignment='Right' VerticalAlignment='Center' Margin='0,0,86,72'>
            <Border.Effect><DropShadowEffect BlurRadius='8' ShadowDepth='1' Opacity='0.3'/></Border.Effect>
            <TextBlock Name='DiceGTxt' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='#2A1B45'/>
          </Border>
          <Border Name='HoraCaja' Visibility='Collapsed' Background='#D9FFFFFF' CornerRadius='8' Padding='7,1,7,2' Margin='0,9,32,0' HorizontalAlignment='Right' VerticalAlignment='Top'>
            <TextBlock Name='HoraTxt' FontFamily='Segoe UI' FontSize='11' Foreground='#3D3350'/>
          </Border>
          <TextBlock Name='Cerrar' Text='✕' Foreground='#9CA3AF' FontSize='13' Margin='0,10,12,0' Cursor='Hand' HorizontalAlignment='Right' VerticalAlignment='Top'/>
          <StackPanel Margin='22,14,178,12' VerticalAlignment='Center'>
            <Border Name='Chip' HorizontalAlignment='Left' CornerRadius='12' Padding='11,3,11,4' Background='#6B3FA0'>
              <TextBlock Name='ChipTxt' FontFamily='Segoe UI' FontSize='10.5' FontWeight='Bold' Foreground='White'/>
            </Border>
            <Border Name='DatoCaja' HorizontalAlignment='Left' BorderThickness='0,0,0,3' BorderBrush='#E9D5FF' Margin='0,8,0,0' Padding='0,0,0,2'>
              <StackPanel Orientation='Horizontal'>
                <TextBlock Name='Dato' FontFamily='Segoe UI' FontSize='30' FontWeight='Black' Foreground='#6B3FA0' LineHeight='32' LineStackingStrategy='BlockLineHeight'/>
                <TextBlock Name='Unidad' FontFamily='Segoe UI' FontSize='13' FontWeight='Bold' Foreground='#6B6478' VerticalAlignment='Bottom' Margin='7,0,0,5' TextWrapping='NoWrap' TextTrimming='CharacterEllipsis' MaxWidth='205'/>
              </StackPanel>
            </Border>
            <TextBlock Name='Texto' TextWrapping='Wrap' FontFamily='Segoe UI' FontSize='15' FontWeight='Bold' LineHeight='20' Foreground='#1F1530' Margin='0,7,0,0'/>
            <StackPanel Name='Parr' Margin='0,6,0,0'/>
            <TextBlock Name='Pie' Text='CONTI · CGO DISTANCIA' FontFamily='Segoe UI' FontSize='10' FontWeight='Bold' Foreground='#6B3FA0' Margin='0,10,0,0'/>
            <TextBlock Name='Cnt' FontFamily='Segoe UI' FontSize='10.5' Foreground='#6B7280' Margin='0,3,0,0'/>
          </StackPanel>
        </Grid>
      </Grid>
      </Grid>
      <Grid Name='Zona' Width='126' Height='140' Margin='4,0,0,0'>
        <Border Name='Dice' Visibility='Collapsed' Background='White' CornerRadius='12,12,12,3' Padding='9,4,9,4' HorizontalAlignment='Left' VerticalAlignment='Top' Margin='0,2,0,0'>
          <Border.Effect><DropShadowEffect BlurRadius='8' ShadowDepth='1' Opacity='0.3'/></Border.Effect>
          <TextBlock Name='DiceTxt' FontFamily='Segoe UI' FontSize='12' FontWeight='Bold' Foreground='#2A1B45' TextWrapping='Wrap' MaxWidth='150'/>
        </Border>
        <Image Name='Bola' Width='46' Height='46' HorizontalAlignment='Right' VerticalAlignment='Bottom' Margin='0,0,4,4' Cursor='Hand' Opacity='0.55'/>
        <Image Name='Tigre' Visibility='Collapsed' Width='120' Height='120' Margin='0,0,0,0' VerticalAlignment='Bottom' Cursor='Hand' RenderTransformOrigin='0.5,1' Opacity='0.9'/>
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
$cerrar = $win.FindName('Cerrar'); $horaCaja = $win.FindName('HoraCaja'); $horaTxt = $win.FindName('HoraTxt'); $badge = $win.FindName('Badge'); $badgeTxt = $win.FindName('BadgeTxt')
$dice = $win.FindName('Dice'); $diceTxt = $win.FindName('DiceTxt'); $sombra = $globo.Effect
$bola = $win.FindName('Bola'); $sticker = $win.FindName('Sticker')
$burbuja = $win.FindName('Burbuja'); $burbTxt = $win.FindName('BurbTxt'); $burbTit = $win.FindName('BurbTit'); $zona = $win.FindName('Zona'); $dentro = $win.FindName('Dentro')
$dentro.add_SizeChanged({ $dentro.Clip = New-Object System.Windows.Media.RectangleGeometry((New-Object System.Windows.Rect(0, 0, $dentro.ActualWidth, $dentro.ActualHeight)), 20, 20) })
$fondo = $win.FindName('Fondo'); $halo1 = $win.FindName('Halo1'); $halo2 = $win.FindName('Halo2'); $barra = $win.FindName('Barra'); $franja = $win.FindName('Franja')
$datoCaja = $win.FindName('DatoCaja'); $dato = $win.FindName('Dato'); $unidad = $win.FindName('Unidad'); $parr = $win.FindName('Parr'); $pie = $win.FindName('Pie'); $diceG = $win.FindName('DiceG'); $diceGTxt = $win.FindName('DiceGTxt')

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
# respira solo cuando el tigre grande está visible (ver Modo)

# ---------- Casos: mismo catálogo que mascota/casos.js (páginas, app, Sheets y correo) ----------
$CASOS = @{
  chats=@('alerta','ATIENDE PRIMERO','chat'); to=@('alerta','TIPIFICA A TIEMPO','tipifica'); fdc=@('alerta','VUELVE A LA COLA','regreso')
  supapoyo=@('aviso','TU EQUIPO AHORA','animo'); supganan=@('fiesta','QUIÉN VA GANANDO','trofeo')
  ritmo=@('aviso','SUBE EL RITMO','llamando'); cero=@('aviso','ARRANCA LA SEMANA','animo')
  seguimiento=@('clasico','TUS SEGUIMIENTOS','seguimiento'); bases=@('clasico','BASE ACTUALIZADA','bases2'); mes=@('clasico','TUS POSTULANTES','bases2'); positivos=@('fiesta','TUS POSITIVOS','trofeo'); pocospos=@('aviso','TUS POSITIVOS','animo'); possemana=@('fiesta','POSITIVOS DE LA SEMANA','trofeo'); possemanabaja=@('aviso','POSITIVOS DE LA SEMANA','animo'); rachalogro=@('fiesta','RACHA DE LOGRO','racha'); avsemana=@('clasico','AVANCE DE LA SEMANA','bases2'); tardanza=@('aviso','CUIDA TU HORA','puntual')
  topdia=@('fiesta','TOP DEL DÍA','trofeo'); topsemana=@('fiesta','TOP DE LA SEMANA','trofeo'); primerpre=@('fiesta','¡PRIMER PRE!','listo')
  racha=@('fiesta','RACHA','racha'); logro=@('fiesta','LOGRO','trofeo'); nave=@('nave','TU NAVE','listo'); naveroja=@('nave','NAVE EN REVISIÓN','golpe')
  noche=@('noche','BUEN CIERRE','noche'); info=@('clasico','PARA TI','feliz'); sinbase=@('alerta','SIN BASE','puntual'); semana=@('aviso','TU SEMANA','semana'); semanaok=@('clasico','TU SEMANA','semana-ok') }
# color, fondo claro, halo 1, halo 2, oscuro
$ESTILOS = @{ alerta=@('#D92D20','#FDE3E1','#FEE2E2','#FECACA',0); aviso=@('#D97706','#FBEBD0','#FEF3C7','#FDE68A',0)
  clasico=@('#6B3FA0','#EDE4F7','#F3E8FF','#E9D5FF',0); fiesta=@('#B8860B','#FCE9A8','#FDE68A','#FCD34D',0)
  nave=@('#0B7FB8','#CDEBFA','#CDEBFA','#BAE6FD',0); noticia=@('#0B7FB8','#CDEBFA','#CDEBFA','#BAE6FD',0); noche=@('#6366F1','#3730A3','#4338CA','#6366F1',1) }
function Get-Caso($t, $e) {
  if ($t -match '^(Semana del |Resultado de (esta semana|la semana pasada))') { if ($e -eq 'listo') { return 'semanaok' } else { return 'semana' } }
  $tipo = if ($e -in 'celebra','listo') { 'logro' } elseif ($e -in 'alerta','urgente','golpe','cola') { 'alerta' } else { 'tarea' }
  if ($t -match '(?i)nave') { if ($t -match '(?i)rasgu|revisi|rojo') { return 'naveroja' } else { return 'nave' } }
  if ($t -match '(?i)positivos') { $sem = ($t -match '(?i)semana'); if ($tipo -eq 'logro' -or $t -match '(?i)^\D*tienes \d') { if ($t -notmatch '(?i)pocos|no tenemos muchos') { if ($sem) { return 'possemana' } else { return 'positivos' } } }; if ($sem) { return 'possemanabaja' } else { return 'pocospos' } }
  if ($t -match '(?i)tardanzas') { return 'tardanza' }
  if ($t -match '(?i)racha de logro|logro del d[ií]a.*seguidos') { return 'rachalogro' }
  if ($t -match '(?i)avance de (tu|la) semana') { return 'avsemana' }
  if ($t -match '(?i)postulantes') { return 'mes' }
  if ($t -match '(?i)chat') { return 'chats' }
  if ($t -match '(?i)time ?out') { return 'to' }
  if ($t -match '(?i)fuera de cola') { return 'fdc' }
  if ($t -match '(?i)primer (pre|preinscrito)') { return 'primerpre' }
  if ($t -match '(?i)top|lidera') { if ($t -match '(?i)semana') { return 'topsemana' } else { return 'topdia' } }
  if ($t -match '(?i)racha|seguidos') { return 'racha' }
  if ($t -match '(?i)0 pre|ning[uú]n pre|sin pre') { return 'cero' }
  if ($t -match '(?i)no recibiste base') { return 'sinbase' }
  if ($t -match '(?i)bases?|new lead') { return 'bases' }
  if ($t -match '(?i)seguimiento') { return 'seguimiento' }
  if ($t -match '(?i)llamadas' -and $tipo -ne 'logro') { return 'ritmo' }
  if ($t -match '(?i)preinscrit|matr[ií]cul|ritmo') { if ($tipo -eq 'logro') { return 'logro' } else { return 'mes' } }
  if ($tipo -eq 'logro') { return 'logro' } elseif ($tipo -eq 'alerta') { return 'ritmo' } else { return 'info' }
}
$bc = New-Object System.Windows.Media.BrushConverter
function Tono($h) { return [System.Windows.Media.ColorConverter]::ConvertFromString($h) }
function Pintar-Globo($k, $noticia) {
  $c = $CASOS[$k]; if (-not $c) { $c = $CASOS['info'] }; $en = $c[0]; if ($noticia) { $en = 'noticia' }; $st = $ESTILOS[$en]
  $col = $bc.ConvertFromString($st[0]); $osc = [bool]$st[4]
  $g = New-Object System.Windows.Media.LinearGradientBrush; $g.StartPoint = New-Object System.Windows.Point(0, 0.3); $g.EndPoint = New-Object System.Windows.Point(1, 0.7)
  if ($osc) { [void]$g.GradientStops.Add((New-Object System.Windows.Media.GradientStop((Tono '#1E1B4B'), 0))); [void]$g.GradientStops.Add((New-Object System.Windows.Media.GradientStop((Tono $st[1]), 1))) }
  else { [void]$g.GradientStops.Add((New-Object System.Windows.Media.GradientStop((Tono $(if ($en -eq 'fiesta') { '#FFFDF3' } else { '#FFFFFF' })), 0.5))); [void]$g.GradientStops.Add((New-Object System.Windows.Media.GradientStop((Tono $st[1]), 1))) }
  $fondo.Background = $g; $halo1.Fill = $bc.ConvertFromString($st[2]); $halo2.Fill = $bc.ConvertFromString($st[3])
  $barra.Fill = $col; $franja.Fill = $col; $chip.Background = $col; $datoCaja.BorderBrush = $bc.ConvertFromString($st[3])
  $claro = [System.Windows.Media.Brushes]::White
  $dato.Foreground = $(if ($osc) { $bc.ConvertFromString('#C7D2FE') } else { $col }); $pie.Foreground = $(if ($osc) { $bc.ConvertFromString('#A5B4FC') } else { $col })
  $texto.Foreground = $(if ($osc) { $claro } else { $bc.ConvertFromString('#1F1530') }); $script:colFila = $(if ($osc) { $bc.ConvertFromString('#DAD8FF') } else { $bc.ConvertFromString('#3D3350') })
  $unidad.Foreground = $(if ($osc) { $bc.ConvertFromString('#C7D2FE') } else { $bc.ConvertFromString('#6B6478') }); $cnt.Foreground = $unidad.Foreground
  $chipTxt.Text = $(if ($noticia) { 'NOTICIA DEL EQUIPO' } else { $c[1] })
  $diceGTxt.Text = $DICEN[$en]
  return $c[2]
}
# número grande + título + detalle a partir de la frase del aviso
function Partir($t) {
  $t = [regex]::Replace([string]$t, '[\uD800-\uDFFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]', '')
  $uno = ($t -match '^\D*1(\D|$)'); $t = $t -replace '\(s\)', $(if ($uno) { '' } else { 's' }); $t = ($t -replace '\s{2,}', ' ').Trim()
  # tiempo relativo: nunca «el día 12»; ayer, hoy o tu último día
  if ($t -match '(?i)\bel d[ií]a (\d{1,2})\b') {
    $dn = [int]$Matches[1]; $rel = 'Tu último día'
    if ($dn -eq (Get-Date).Day) { $rel = 'Hoy' } elseif ($dn -eq (Get-Date).AddDays(-1).Day) { $rel = 'Ayer' }
    $t = [regex]::Replace($t, '(?i)\bel d[ií]a \d{1,2}\b', $rel)
  }
  $t = $t -replace 'máx\.', 'máximo'
  $t = [regex]::Replace($t, '\),\s+', '); ')                                  # lista «a (x), b (y)» = una fila por elemento
  $t = [regex]::Replace($t, '^([^:(]*?)\s*\(([^()]{4,})\)', '$1; $2')          # un solo paréntesis = su propia fila
  $r = @{ d = ''; u = ''; h = ''; f = @() }
  if ($t -match '^\D{0,3}?(\d+(?:[.,]\d+)?\s?%?)\s+([^.!?:]{3,40})[.!?:]\s*(.*)$') { $r.d = $Matches[1]; $r.u = $Matches[2]; $resto = $Matches[3] } else { $resto = $t }
  # una idea por fila: corta en cada oración, en «: » y en « y » cuando lo que sigue empieza con número
  $partes = New-Object System.Collections.ArrayList
  foreach ($o in [regex]::Split([string]$resto, '(?<=[.!?])\s+')) {
    foreach ($q in [regex]::Split($o, '(?::\s+)|(?:\s+y\s+(?=\d))|(?:;\s+)')) {
      $q = $q.Trim(); if ($q -match '[\p{L}\d]') { [void]$partes.Add($q) } elseif ($q -and $partes.Count) { $partes[$partes.Count - 1] = $partes[$partes.Count - 1] + ' ' + $q }
    }
  }
  for ($z = 0; $z -lt $partes.Count - 1; $z++) { if (([string]$partes[$z]).Length -lt 10) { $partes[$z + 1] = [string]$partes[$z] + ' ' + [string]$partes[$z + 1]; $partes.RemoveAt($z); $z-- } }
  if ($partes.Count) { $r.h = $partes[0]; if ($partes.Count -gt 1) { $r.f = @($partes[1..([math]::Min(4, $partes.Count - 1))]) } }
  if (-not $r.h -and $r.d) { $r.h = $r.u; $r.u = '' }
  return $r
}
function Poner-Runs($tb, $txt, $col) {
  foreach ($parte in [regex]::Split([string]$txt, '(\d[\d.,]*\s?%?\+?)')) {
    if (-not $parte) { continue }
    $run = New-Object System.Windows.Documents.Run($parte)
    if ($parte -match '^\d') { $run.FontWeight = [System.Windows.FontWeights]::Bold; $run.Foreground = $col }
    [void]$tb.Inlines.Add($run)
  }
}
$TITULOS = @{ chats='Clientes esperando en Chattigo'; to='Se nos pasan tipificaciones'; fdc='Vuelve a la cola'; ritmo='Sube el ritmo de llamadas'; cero='Arranquemos la semana'
  seguimiento='Tus seguimientos de PROG y BIDI'; positivos='¡Buen día de positivos!'; pocospos='No tenemos muchos positivos'; possemana='Buena semana de positivos'; possemanabaja='Semana con pocos positivos'; rachalogro='¡Racha de logro del día!'; avsemana='Avance de tu semana'; tardanza='Cuida tus tardanzas'; bases='Llegaron bases nuevas'; mes='Así van tus postulantes'; topdia='¡Felicitaciones! Lideras el día'; topsemana='¡Felicitaciones! Lideras la semana'
  primerpre='¡Felicitaciones! Primer preinscrito'; racha='¡Felicitaciones! Estás en racha'; logro='¡Felicitaciones!'; nave='Tu nave está impecable'; naveroja='Tu nave necesita ajustes'
  noche='Buen cierre de día'; info='Para ti'; sinbase='Hoy no recibiste base'; noticia='Así va el equipo'; semana='Así va tu semana: hay algo por ajustar'; semanaok='Así va tu semana: todo en meta' }
# ---------- 20/12 v3.38: formato nuevo · número + título en una sola línea y una sola oración debajo ----------
function Dos($n) { $n = [string]$n; if ($n -match '^\d$') { return '0' + $n }; return $n }
function Una-Oracion($partes) {
  $out = @()
  foreach ($p in @($partes)) {
    $p = (([string]$p).Trim() -replace '[.!]+$', '') -replace '^¡', ''
    if (-not $p) { continue }
    if ($out.Count -gt 0 -and $p.Length -gt 1 -and $p.Substring(1, 1) -cmatch '[a-záéíóúñ]' -and $p -notmatch '^(Chattigo|CRM|New|Base|SOS|PROG|BIDI)\b') { $p = $p.Substring(0, 1).ToLower() + $p.Substring(1) }
    $out += $p
  }
  if (-not $out.Count) { return '' }
  $o = ($out -join ', ')
  $o = [regex]::Replace($o, '\.\s+(\p{Lu})(?=\p{Ll})', { param($mm) ', ' + $mm.Groups[1].Value.ToLower() })   # una sola oración
  return ($o.Substring(0, 1).ToUpper() + $o.Substring(1) + '.')
}
function Formato($t, $caso) {
  $t = [regex]::Replace([string]$t, '[\uD800-\uDFFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]', '')
  $uno = ($t -match '^\D*1(\D|$)'); $t = $t -replace '\(s\)', $(if ($uno) { '' } else { 's' })
  $t = (($t -replace '\s{2,}', ' ').Trim()) -replace 'máx\.', 'máximo'
  $r = @{ n = ''; ti = ''; d = '' }
  switch ($caso) {
    { $_ -in 'supapoyo', 'supganan' } { $pz = @($t -split '\s*¦\s*'); $r.n = $pz[0]; $r.ti = [string]$pz[1]; $r.d = @($pz | Select-Object -Skip 2) }
    'chats' {
      if ($t -match '(\d+) chats? nuevos? sin responder') { $r.n = $Matches[1]; $r.ti = $(if ($Matches[1] -eq '1') { 'chat nuevo sin saludar en Chattigo' } else { 'chats nuevos sin saludar en Chattigo' }); $r.d = 'Salúdalos ya, el primer minuto decide la conversación.'; break }
      if ($t -match '(\d+) clientes? esperando') {
        $nn = $Matches[1]; $mx = ''; if ($t -match 'máximo ([^)]+)\)') { $mx = $Matches[1].Trim() }
        $r.n = $nn; $r.ti = $(if ($nn -eq '1') { 'chat esperando en tu Chattigo' } else { 'chats esperando en tu Chattigo' })
        $r.d = $(if ($mx) { 'El que más espera lleva ' + $mx + ', atiéndelo primero porque se enfría.' } else { 'Respóndeles primero, un cliente que espera se enfría.' })
      }
    }
    'to' {
      if ($t -match '(\d+) de (\d+) llamadas') { $ta = [int]$Matches[1]; $tb2 = [int]$Matches[2]; if ($tb2 -gt 0) { $r.n = ([string][math]::Round(100 * $ta / $tb2)) + ' %'; $r.ti = 'de time out hoy'; $r.d = 'Se te pasaron ' + $ta + ' de ' + $tb2 + ' tipificaciones, regístralas apenas cuelgues y lo bajamos juntos.' } }
      elseif ($t -match '(\d+(?:[.,]\d+)?)\s?%') { $r.n = $Matches[1] + ' %'; $r.ti = 'de time out hoy'; $r.d = 'Tipifica apenas cuelgues cada llamada y lo bajamos juntos.' }
    }
    'fdc' { if ($t -match '(\d+(?:[.,]\d+)?)\s?%') { $r.n = $Matches[1] + ' %'; $r.ti = 'fuera de cola hoy'; $r.d = 'Cada minuto en cola es una venta posible, vuelve ahora que están entrando leads.' } }
    'ritmo' {
      if ($t -match '^(\d+) llamadas hoy') {
        $r.n = $Matches[1]; $r.ti = 'llamadas hoy'; $pc = ''; $ph = ''; $mt = '130'
        if ($t -match 'Vas (\d+)\s?% de la meta del d[ií]a de (\d+)') { $pc = $Matches[1]; $mt = $Matches[2] }
        if ($t -match 'necesitas (\d+) por hora') { $ph = $Matches[1] }
        if ($pc -and $ph) { $r.d = "Vas $pc % de la meta del día de $mt llamadas, necesitas $ph por hora para llegar." } elseif ($pc) { $r.d = "Vas $pc % de la meta del día de $mt llamadas." }
      }
    }
    'seguimiento' {
      if ($t -match '^(\d+) seguimientos? vencidos?') {
        $nn = $Matches[1]; $r.n = $nn; $r.ti = $(if ($nn -eq '1') { 'programado vencido' } else { 'programados vencidos' }); $hoyP = ''
        if ($t -match '(\d+) pendientes? para hoy') { $hoyP = $Matches[1] }
        $r.d = 'Tienes en la Base Manual programados que no llamaste en la fecha registrada, retómalos' + $(if ($hoyP) { ' junto a los ' + $hoyP + ' que tocan hoy.' } else { ' hoy.' })
      }
    }
    'primerpre' { if (-not (Es-Noticia $t)) { $r.n = '1.º'; $r.ti = 'PRE del día es tuyo'; $r.d = 'Abriste el marcador, vamos por el segundo.' } }
    'noche' {
      if ($t -match '(\d+) PRE') {
        $r.n = $Matches[1]; $ti0 = 'PRE'; $po = ''; $ma = ''; $ll0 = ''
        if ($t -match '(\d+) POS') { $po = Dos $Matches[1] }; if ($t -match '(\d+) MAT') { $ma = Dos $Matches[1] }; if ($t -match '(\d+) llamadas') { $ll0 = $Matches[1] }
        if ($po -and $ma) { $ti0 += ', ' + $po + ' POS y ' + $ma + ' MAT' } elseif ($po) { $ti0 += ' y ' + $po + ' POS' } elseif ($ma) { $ti0 += ' y ' + $ma + ' MAT' }
        $r.ti = $ti0 + ' hoy'
        $r.d = $(if ($ll0) { 'Hoy realizaste ' + $ll0 + ' llamadas, buen cierre y mañana arrancamos mejor.' } else { 'Buen cierre de día, mañana arrancamos mejor.' })
      }
    }
    'pocospos' { if ($t -match '^(\d+) positivos? hoy') { $r.n = $Matches[1]; $r.ti = 'positivos hoy'; $r.d = 'Aún son pocos, asegura interesados hoy para cerrarlos en los próximos días.' } }
    'possemanabaja' { if ($t -match '^(\d+) positivos? esta semana') { $r.n = $Matches[1]; $r.ti = 'positivos esta semana'; $r.d = 'Son menos de 3 por día, asegura interesados y agéndales su fecha de seguimiento.' } }
    'cero' { if ($t -match '^(\d+) PRE esta semana') { $r.n = $Matches[1]; $r.ti = 'PRE esta semana'; $r.d = 'Aún no estrenas la semana, tus seguimientos de hoy son el camino al primero.' } }
    'rachalogro' {
      if ($t -match '(\d+) d[ií]as seguidos') { $nr = [int]$Matches[1]; $r.n = [string]$nr; $r.ti = 'días seguidos cumpliendo el logro del día'; $r.d = 'Vas en racha, cierra hoy tu logro y mañana sumas ' + ($nr + 1) + ' días seguidos.' }
    }
    'sinbase' {
      $r.ti = 'Hoy no recibiste base'; $hc = ''; $mo = ''
      if ($t -match 'corte de (\d{1,2}:\d{2})') { $hc = ' de ' + $Matches[1] }; if ($t -match '\(([^)]+)\)') { $mo = $Matches[1].ToLower() }
      $r.d = 'En el corte' + $hc + ' quedaste fuera' + $(if ($mo) { ' por ' + $mo } else { '' }) + ', conéctate a tiempo para el próximo.'
    }
    'naveroja' {
      $it = @([regex]::Matches($t, '([\p{L} ]+?)\s*\(([^)]+)\)'))
      if ($it.Count) {
        $r.n = [string]$it.Count; $r.ti = $(if ($it.Count -eq 1) { 'rasguño en tu nave' } else { 'rasguños en tu nave' })
        $r.d = @($it | ForEach-Object {
          $nm = $_.Groups[1].Value.Trim(' ', ',', ':').ToLower(); if ($nm -eq 'llamadas') { $nm = 'cantidad de llamadas' }
          'Cuida tu ' + $nm + ' (' + ($_.Groups[2].Value -replace '(\d)%', '$1 %') + ').' })   # una fila por indicador
      }
    }
    'info' { $x0 = Partir $t; if (-not $x0.d -and $x0.h) { $r.ti = [string]$x0.h; $r.d = Una-Oracion @($x0.f) } }
    'tardanza' { if ($t -match '(\d+) tardanzas') { $r.n = $Matches[1]; $r.ti = 'tardanzas este mes'; $r.d = 'Si llegas tarde ya no recibes base, cuida tu hora de entrada y aprovecha el día.' } }
    { $_ -in 'positivos', 'possemana' } {
      if ($t -match '^(\d+) positivos (hoy|esta semana)') {
        $r.n = $Matches[1]; $r.ti = 'positivos ' + $Matches[2]; $pc = ''; if ($t -match '(\d+)\s?% tiene fecha') { $pc = $Matches[1] }
        $r.d = $(if ($pc) { 'El ' + $pc + ' % ya tiene fecha de seguimiento, agenda en el CRM a los que faltan.' } else { 'Buen trabajo, agenda su fecha de seguimiento en el CRM.' })
      }
    }
    'mes' {
      if ($t -match '^(\d+) postulantes') {
        $r.n = $Matches[1]; $r.ti = 'postulantes en el mes'
        if ($t -match 'Tienes (\d+) preinscritos? abiertos?') { $pa = $Matches[1]; $r.d = $(if ($pa -eq '1') { 'Tienes 1 preinscrito abierto por convertir, llámalo hoy y llévalo a postular.' } else { "Tienes $pa preinscritos abiertos por convertir, llámalos hoy y llévalos a postular." }) }
        else { $r.d = 'Cada postulante es una matrícula en camino, sigue así.' }
      }
    }
    'avsemana' {
      if ($t -match '^(\d+) PRE esta semana') {
        $r.n = $Matches[1]; $r.ti = 'PRE esta semana'; $pc = ''; $mt = ''; $fl = ''
        if ($t -match 'Vas (\d+)\s?% de tu meta semanal de (\d+)') { $pc = $Matches[1]; $mt = $Matches[2] }
        if ($t -match 'Te faltan (\d+)') { $fl = $Matches[1] }
        if ($pc) { $r.d = "Vas $pc % de tu meta semanal de $mt" + $(if ($fl) { ", te faltan $fl para cerrarla." } else { '.' }) }
      }
    }
    'racha' { if ($t -match '(\d+) d[ií]as seguidos con ([^!.]+)') { $r.n = $Matches[1]; $r.ti = 'días seguidos con ' + $Matches[2].Trim(); $r.d = 'Esa racha construye la matrícula, no la cortes hoy.' } }
    'bases' {
      $nums = @([regex]::Matches($t, '(\d+) (New Lead|Asignaci[oó]n|SOS)'))
      if ($nums.Count) {
        $tot = 0; $det = @(); foreach ($q in $nums) { $tot += [int]$q.Groups[1].Value; $det += ($q.Groups[1].Value + ' ' + $q.Groups[2].Value) }
        $r.n = [string]$tot; $r.ti = 'leads nuevos para ti'
        $lst = $(if ($det.Count -gt 1) { ($det[0..($det.Count - 2)] -join ', ') + ' y ' + $det[-1] } else { $det[0] })
        $hb = $script:horaBase; if ($t -match '(?:corte de|a las) (\d{1,2}:\d{2})') { $hb = $Matches[1] }
        $r.d = $(if ($hb) { @(('Llegaron ' + $lst + '.'), ('Tu base se actualizó a las ' + $hb + ', empieza por New Lead.')) } else { 'Llegaron ' + $lst + ', empieza por New Lead.' })
      } else {
        $r.ti = 'Bases actualizadas'; $hh = ''; if ($t -match 'a las (\d{1,2}:\d{2})') { $hh = ' a las ' + $Matches[1] }
        $r.d = 'Llegaron bases nuevas' + $hh + ', revisa tu New Lead y tu SOS.'
      }
    }
    { $_ -in 'semana', 'semanaok' } {
      if ($t -match 'Llamadas por d[ií]a (\d+)') {
        $r.n = $Matches[1]; $r.ti = $(if ($t -match 'semana pasada') { 'llamadas en promedio por día la semana pasada' } else { 'llamadas en promedio por día esta semana' }); $pp = @()
        if ($t -match 'Time out (\d+(?:[.,]\d+)?)\s?%') { $pp += ('Tu time out va en ' + $Matches[1] + ' %.') }
        if ($t -match 'Fuera de cola (\d+(?:[.,]\d+)?)\s?%') { $pp += ('Tu fuera de cola va en ' + $Matches[1] + ' %.') }
        if ($pp.Count) { $r.d = @($pp) }   # una fila por indicador
      }
    }
  }
  if (-not $r.ti) {
    $x = Partir $t
    if ($x.d) { $r.n = $x.d; $r.ti = $x.u; $r.d = Una-Oracion (@($x.h) + @($x.f)) }
    elseif ($caso -and $TITULOS[$caso]) { $r.ti = $TITULOS[$caso]; $r.d = Una-Oracion (@($x.h) + @($x.f)) }
    else { $r.ti = [string]$x.h; $r.d = Una-Oracion @($x.f) }
  }
  $r.n = Dos (([string]$r.n) -replace '\s?%', ' %')
  return $r
}
# 22/12 v3.49 (pedido de Christopher): los resúmenes del supervisor van en tabla: etiqueta | quién va primero (grande) | los que siguen (gris)
function Celda($txt, $tam, $peso, $color, $col) {
  $c = New-Object System.Windows.Controls.TextBlock; $c.FontFamily = 'Segoe UI'; $c.FontSize = $tam; $c.FontWeight = $peso; $c.Foreground = $color; $c.TextWrapping = 'Wrap'; $c.VerticalAlignment = 'Center'
  foreach ($pt in [regex]::Split([string]$txt, '([▲▼])')) {
    if (-not $pt) { continue }; $rr = New-Object System.Windows.Documents.Run($pt)
    if ($pt -eq '▲') { $rr.Foreground = $bc.ConvertFromString('#D92D20'); $rr.FontSize = $tam - 2 } elseif ($pt -eq '▼') { $rr.Foreground = $bc.ConvertFromString('#15803D'); $rr.FontSize = $tam - 2 }
    [void]$c.Inlines.Add($rr)
  }
  [System.Windows.Controls.Grid]::SetColumn($c, $col); return $c
}
function Tabla-Sup($filas, $caso) {
  $gris = $bc.ConvertFromString('#6B7280'); $osc = $bc.ConvertFromString('#1F1530'); $acc = $dato.Foreground; $linea = $bc.ConvertFromString('#1A1F1530'); $claro0 = $bc.ConvertFromString('#CCFFFFFF')
  $cab = $(if ($caso -eq 'supganan') { @('INDICADOR', 'VA PRIMERO', 'LE SIGUEN') } else { @('ALERTA', 'EL MÁS ALTO', 'LE SIGUEN') }); $puso = $false; $n = 0
  $hayF = (@($filas) -join '') -match '[▲▼]'
  foreach ($fi in $filas) {
    $pz = @([string]$fi -split '¬')
    if ($pz[0] -eq '§') {   # con quién conversar primero: recuadro aparte
      $bx = New-Object System.Windows.Controls.Border; $bx.CornerRadius = '10'; $bx.Background = $claro0; $bx.BorderBrush = $acc; $bx.BorderThickness = '1.5'; $bx.Padding = '11,6,11,8'; $bx.Margin = '0,4,0,8'
      $sp = New-Object System.Windows.Controls.StackPanel; [void]$sp.Children.Add((Celda 'HABLA PRIMERO CON' 10.5 'Bold' $acc 0))
      for ($k = 1; $k -lt $pz.Count; $k += 2) {
        $q = Celda '' 14 'Normal' $osc 0; $q.Margin = '0,3,0,0'
        $r1 = New-Object System.Windows.Documents.Run($pz[$k]); $r1.FontWeight = [System.Windows.FontWeights]::Bold; [void]$q.Inlines.Add($r1)
        $r2 = New-Object System.Windows.Documents.Run('   ' + $pz[$k + 1]); $r2.FontSize = 12.5; $r2.Foreground = $gris; [void]$q.Inlines.Add($r2); [void]$sp.Children.Add($q)
      }
      $bx.Child = $sp; [void]$parr.Children.Add($bx); continue
    }
    if ($pz.Count -lt 2) { $q = Celda $pz[0] 12 'Normal' $gris 0; $q.Margin = '0,7,0,0'; [void]$parr.Children.Add($q); continue }
    $lotes = @(); if (-not $puso) { $lotes += ,@($cab[0], $cab[1], $cab[2], 'cab'); $puso = $true }; $lotes += ,@($pz[0], $pz[1], $pz[2], '')
    foreach ($l in $lotes) {
      $gr = New-Object System.Windows.Controls.Grid
      foreach ($an in 120, 140) { $cd = New-Object System.Windows.Controls.ColumnDefinition; $cd.Width = New-Object System.Windows.GridLength($an); [void]$gr.ColumnDefinitions.Add($cd) }
      [void]$gr.ColumnDefinitions.Add((New-Object System.Windows.Controls.ColumnDefinition))
      if ($l[3]) { foreach ($k in 0, 1, 2) { [void]$gr.Children.Add((Celda $l[$k] 10 'SemiBold' $gris $k)) } }
      else { [void]$gr.Children.Add((Celda $l[0] 13 'Normal' $osc 0)); [void]$gr.Children.Add((Celda $l[1] 14 'Bold' $acc 1)); [void]$gr.Children.Add((Celda $l[2] 12 'Normal' $gris 2)) }
      $fb = New-Object System.Windows.Controls.Border; $fb.BorderBrush = $linea; $fb.BorderThickness = '0,0,0,1'; $fb.Padding = $(if ($l[3]) { '0,2,0,4' } else { '0,6,0,6' }); $fb.Child = $gr; [void]$parr.Children.Add($fb)
    }
  }
  if ($hayF) { $q = Celda '▲ subió   ▼ bajó desde la ronda anterior' 11 'Normal' $gris 0; $q.Margin = '0,7,0,0'; [void]$parr.Children.Add($q) }
}
function Poner-Texto($t, $caso) {
  $globo.Width = $(if ($caso -like 'sup*') { 690 } else { 470 })
  $x = Formato $t $caso
  $datoCaja.Visibility = 'Collapsed'
  $texto.Inlines.Clear(); $texto.LineHeight = [double]::NaN; $texto.FontSize = 16.5
  if ($x.n) {
    $rn = New-Object System.Windows.Documents.Run(([string]$x.n + ' ')); $rn.FontSize = 30; $rn.FontWeight = [System.Windows.FontWeights]::Black; $rn.Foreground = $dato.Foreground
    [void]$texto.Inlines.Add($rn)
  }
  $ti = ([string]$x.ti -replace '[.]$', '').Trim(); if (-not $x.n -and $ti) { $ti = $ti.Substring(0, 1).ToUpper() + $ti.Substring(1) }
  [void]$texto.Inlines.Add((New-Object System.Windows.Documents.Run($ti)))
  $parr.Children.Clear()
  $filas = @(@($x.d) | Where-Object { $_ })
  if ($caso -like 'sup*') { try { Tabla-Sup $filas $caso; $parr.Visibility = 'Visible'; return } catch { Log ('tabla: ' + $_.Exception.Message); $parr.Children.Clear(); $filas = @($filas | ForEach-Object { ([string]$_ -replace '§¬', 'Habla primero con ' -replace '¬', '  ') }) } }
  foreach ($fi in $filas) {
    $dp = New-Object System.Windows.Controls.DockPanel; $dp.Margin = '0,1,0,3'
    if ($filas.Count -gt 1) {   # varias filas: un punto por indicador
      $pt = New-Object System.Windows.Controls.TextBlock; $pt.Text = [string][char]0x25CF; $pt.FontSize = 7; $pt.Foreground = $dato.Foreground; $pt.Margin = '1,7,8,0'; $pt.VerticalAlignment = 'Top'
      [System.Windows.Controls.DockPanel]::SetDock($pt, [System.Windows.Controls.Dock]::Left); [void]$dp.Children.Add($pt)
    }
    $tb = New-Object System.Windows.Controls.TextBlock; $tb.TextWrapping = 'Wrap'; $tb.FontFamily = 'Segoe UI'; $tb.FontSize = 13.5; $tb.LineHeight = 19.5
    if ($script:colFila) { $tb.Foreground = $script:colFila }
    Poner-Runs $tb ([string]$fi) $dato.Foreground; [void]$dp.Children.Add($tb); [void]$parr.Children.Add($dp)
  }
  $parr.Visibility = $(if ($filas.Count) { 'Visible' } else { 'Collapsed' })
}

# ---------- Tigre vivo (v3): cuadros base / parpadeo / habla + gesto por tipo ----------
$V3 = @{ feliz='base'; urgente='alerta'; alerta='alerta'; cola='alerta'; esfuerzo='animo'; really='animo'; ayuda='piensa'; bases='saludo'
         celebra='celebra'; listo='celebra'; golpe='apenado'; noche='cierre'; triste='apenado' }
$DICEN = @{ alerta='¡Ojo aquí!'; aviso='¡Tú puedes!'; fiesta='¡Bravo!'; noche='¡Descansa!'; nave='¡Buen vuelo!'; clasico='¡Hola!'; noticia='¡Bien ahí!' }
$imgs = @{}
function Cuadro($n) {
  if (-not $imgs[$n]) {
    try {
      $bi = New-Object System.Windows.Media.Imaging.BitmapImage
      $bi.BeginInit(); $bi.UriSource = [Uri]($IMG3 + $n + '.png'); $bi.DecodePixelWidth = 300; $bi.CacheOption = 'OnLoad'; $bi.EndInit()
      $imgs[$n] = $bi
    } catch { Log ('imagen ' + $n + ': ' + $_.Exception.Message); return $null }
  }
  return $imgs[$n]
}
$script:cara = 'base'; $script:pose = 'base'; $script:ocupado = $false; $script:tic = 0
function Ver($n) { $b = Cuadro $n; if ($b) { $tigre.Source = $b; $script:cara = $n } }
[void](Cuadro 'base')   # los demás cuadros se cargan cuando hacen falta

# parpadeo: cada ~3,4 s, solo si está en reposo
$abre = New-Object System.Windows.Threading.DispatcherTimer; $abre.Interval = [TimeSpan]::FromMilliseconds(150)
$abre.add_Tick({ $abre.Stop(); if (-not $script:ocupado -and $script:cara -eq 'parpadeo') { Ver 'base' } })
$parpa = New-Object System.Windows.Threading.DispatcherTimer; $parpa.Interval = [TimeSpan]::FromMilliseconds(3400)
$parpa.add_Tick({ if (-not $script:ocupado -and $script:cara -eq 'base') { Ver 'parpadeo'; $abre.Start() } })

# hablar (1,3 s) -> gesto (3 s) -> reposo
$reposo = New-Object System.Windows.Threading.DispatcherTimer; $reposo.Interval = [TimeSpan]::FromMilliseconds(3000)
$reposo.add_Tick({ $reposo.Stop(); $script:ocupado = $false; $dice.Visibility = 'Collapsed'; Ver 'base' })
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
function Modo($avatar) {
  if ($avatar) { $tigre.Visibility = 'Visible'; $bola.Visibility = 'Collapsed'; $parpa.Start(); $esc.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, (Anim 1 1.03 1600 0 $true)) }
  else { $tigre.Visibility = 'Collapsed'; $bola.Visibility = 'Visible'; $dice.Visibility = 'Collapsed'; $parpa.Stop(); $esc.BeginAnimation([System.Windows.Media.ScaleTransform]::ScaleYProperty, $null) }
}
function Pegatina($p) {
  if (-not $pegs[$p]) {
    try { $bi = New-Object System.Windows.Media.Imaging.BitmapImage; $bi.BeginInit(); $bi.UriSource = [Uri]($IMG + $p + '.png'); $bi.CacheOption = 'OnLoad'; $bi.EndInit(); $pegs[$p] = $bi } catch { Log ('pegatina ' + $p + ': ' + $_.Exception.Message); return }
  }
  $sticker.Source = $pegs[$p]
}
try { $bb = New-Object System.Windows.Media.Imaging.BitmapImage; $bb.BeginInit(); $bb.UriSource = [Uri]($GH + 'mascota/escritorio/conti.png'); $bb.CacheOption = 'OnLoad'; $bb.EndInit(); $bola.Source = $bb } catch { $bola.Source = (Cuadro 'base') }
$stT = New-Object System.Windows.Media.TranslateTransform(0, 0)
# 20/12 v3.39: animación como en la página de prueba: el tigre entra desde abajo, hace su gesto por tipo y queda flotando
try {
$stS = New-Object System.Windows.Media.ScaleTransform(1, 1); $stR0 = New-Object System.Windows.Media.RotateTransform(0); $stR1 = New-Object System.Windows.Media.RotateTransform(0)
$stJ = New-Object System.Windows.Media.TranslateTransform(0, 0); $stF = New-Object System.Windows.Media.TranslateTransform(0, 0)
$stG = New-Object System.Windows.Media.TransformGroup; foreach ($q in $stS, $stR0, $stR1, $stT, $stJ, $stF) { [void]$stG.Children.Add($q) }; $sticker.RenderTransform = $stG
$gS = New-Object System.Windows.Media.ScaleTransform(1, 1); $gT = New-Object System.Windows.Media.TranslateTransform(0, 0)
$gG = New-Object System.Windows.Media.TransformGroup; [void]$gG.Children.Add($gS); [void]$gG.Children.Add($gT); $globo.RenderTransform = $gG; $globo.RenderTransformOrigin = New-Object System.Windows.Point(0.5, 0.5)
} catch { Log ('transformaciones: ' + $_.Exception.Message) }
function KF($vals, $ms, $rep, $ini) {
  $an = New-Object System.Windows.Media.Animation.DoubleAnimationUsingKeyFrames; $nv = @($vals).Count
  for ($iv = 0; $iv -lt $nv; $iv++) {
    $kt = [System.Windows.Media.Animation.KeyTime]::FromTimeSpan([TimeSpan]::FromMilliseconds([double]$ms * $iv / ($nv - 1)))
    $kf = New-Object System.Windows.Media.Animation.EasingDoubleKeyFrame([double]$vals[$iv], $kt); $kf.EasingFunction = New-Object System.Windows.Media.Animation.SineEase; [void]$an.KeyFrames.Add($kf)
  }
  $an.BeginTime = [TimeSpan]::FromMilliseconds([double]$ini)
  if ($rep -eq 0) { $an.RepeatBehavior = [System.Windows.Media.Animation.RepeatBehavior]::Forever } else { $an.RepeatBehavior = New-Object System.Windows.Media.Animation.RepeatBehavior([double]$rep) }
  return $an
}
function Animar-Pegatina($est) {
  try {
    $SP = [System.Windows.Media.ScaleTransform]; $RP = [System.Windows.Media.RotateTransform]; $TP = [System.Windows.Media.TranslateTransform]
    foreach ($q in @(@($stS, $SP::ScaleXProperty), @($stS, $SP::ScaleYProperty), @($stR1, $RP::AngleProperty), @($stT, $TP::XProperty), @($stJ, $TP::YProperty), @($stF, $TP::YProperty))) { $q[0].BeginAnimation($q[1], $null) }
    # tarjeta: aparece con un pequeño salto (escala 0,86 → 1 y sube 16 px)
    $gS.BeginAnimation($SP::ScaleXProperty, (KF @(0.86, 1.02, 1) 500 1 0)); $gS.BeginAnimation($SP::ScaleYProperty, (KF @(0.86, 1.02, 1) 500 1 0)); $gT.BeginAnimation($TP::YProperty, (KF @(16, -2, 0) 500 1 0))
    # entrada del tigre desde abajo
    $stT.BeginAnimation($TP::YProperty, (KF @(120, -8, 0) 700 1 0)); $stR0.BeginAnimation($RP::AngleProperty, (KF @(-6, 2, 0) 700 1 0))
    switch ($est) {
      'alerta' { $stT.BeginAnimation($TP::XProperty, (KF @(0, -3, 3, -2, 2, 0) 700 3 700)); $stR1.BeginAnimation($RP::AngleProperty, (KF @(0, -2.5, 2.5, -1.5, 1, 0) 700 3 700)) }
      'aviso' { $stR1.BeginAnimation($RP::AngleProperty, (KF @(0, -4, 4, 0) 1100 2 700)) }
      'fiesta' { $stJ.BeginAnimation($TP::YProperty, (KF @(0, -14, 0, -5, 0) 900 3 700)); $stS.BeginAnimation($SP::ScaleXProperty, (KF @(1, 1.04, 0.97, 1, 1) 900 3 700)); $stS.BeginAnimation($SP::ScaleYProperty, (KF @(1, 0.97, 1.04, 1, 1) 900 3 700)) }
      'noche' { $stR1.BeginAnimation($RP::AngleProperty, (KF @(0, 2.5, 0) 4000 0 700)) }
      default { $stR1.BeginAnimation($RP::AngleProperty, (KF @(0, -3, 3, 0) 1100 1 700)) }
    }
    $stF.BeginAnimation($TP::YProperty, (KF @(0, -4, 0) 3200 0 1400))   # flota mientras el aviso está abierto
  } catch { Log ('animar pegatina: ' + $_.Exception.Message) }
}

# ánimo en momentos muertos: el avatar sale, habla y suelta una frase (7 s)
$FRASES = @(
  'Detrás de cada llamada hay alguien que quiere estudiar y no sabe cómo empezar. Pregúntale qué lo frena y ayúdalo a dar el primer paso.',
  'Alguien va a ser el primer profesional de su familia porque hoy le contestaste con paciencia. Esa llamada puede ser la siguiente.',
  'Para quien trabaja o cuida a su familia, estudiar a distancia es su oportunidad. Muéstrale cómo encaja en su semana.',
  'Recuerda a alguien a quien ayudaste a matricularse: hoy está estudiando. Hay otra persona esperando esa misma ayuda en tu lista.',
  'Un «no» habla del momento de esa persona, no de ti. Anota cuándo volver a llamar y pasa a la siguiente con la misma energía.',
  'La próxima persona no sabe cómo te fue en la llamada anterior. Sonríe antes de marcar: se nota en la voz.',
  'Quienes más logran no reciben menos rechazos: hacen más intentos. El siguiente puede ser el «sí».',
  'Piensa en por quién haces esto. Dedícale la próxima hora: una conversación bien hecha a la vez.',
  'Tus metas de este mes empiezan en la llamada que viene. Hazla como si fuera la que define tu día.',
  'Hoy escuchas y preguntas mejor que hace un mes. Prueba una pregunta nueva en tu próxima llamada y mira qué pasa.',
  'Los mejores no nacieron sabiendo: repitieron hasta hacerlo bien. Elige una cosa para mejorar hoy y practícala.',
  'Escuchar de verdad es poco común. Deja que termine de hablar, repite lo que entendiste y verás cómo confía en ti.',
  'Los días grandes se hacen con bloques cortos bien enfocados. Pon toda tu atención en los próximos 30 minutos.',
  'Exígete con atención: ritmo firme, voz clara y una meta pequeña para esta hora. ¿Cuántas conversaciones buenas vas a lograr?',
  'Tu energía se contagia al cliente y al equipo. Párate un momento, respira y vuelve a marcar con ganas.')
# las frases se leen de un archivo publicado (se pueden renovar sin instalar nada) y salen sin repetirse hasta agotar todas
function Cargar-Frases { try { $j = Get-Json 'mascota/escritorio/frases.json'; if ($j -and @($j.frases).Count -ge 5) { $script:FRASES = @($j.frases | ForEach-Object { [string]$_ }); $script:TIPOSF = @(); if ($j.tipos) { $script:TIPOSF = @($j.tipos | ForEach-Object { [string]$_ }) } } } catch {} }
# Ajustes que el supervisor cambia desde el Tablero (conti/ajustes.json, rama datos): avisos apagados, ánimo apagado por tipo, cada cuántos minutos
$script:AJ = @{ off = @(); animoOff = @(); cada = 15 }
function Cargar-Ajustes {
  try {
    $r = Invoke-RestMethod -Uri ('https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Proceso-de-Gesti-n/datos/conti/ajustes.json?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if ($r) { $c = 15; if ($null -ne $r.cada) { $c = [int]$r.cada }; $script:AJ = @{ off = @($r.off | Where-Object { $_ }); animoOff = @($r.animoOff | Where-Object { $_ }); cada = $c } }
  } catch {}
}
$script:FRASES = $FRASES; Cargar-Frases
$MAZO = Join-Path $DIR 'frases-vistas.txt'
function Otra-Frase {
  $n = $script:FRASES.Count; $vistas = @()
  try { if (Test-Path $MAZO) { $vistas = @((Get-Content $MAZO -Raw) -split ',' | Where-Object { $_ -match '^\d+$' } | ForEach-Object { [int]$_ } | Where-Object { $_ -lt $n }) } } catch {}
  $permitidas = @(0..($n - 1) | Where-Object { -not ($script:TIPOSF.Count -gt $_ -and $script:AJ.animoOff -contains $script:TIPOSF[$_]) })
  if ($permitidas.Count -eq 0) { return $null }
  $libres = @($permitidas | Where-Object { $vistas -notcontains $_ })
  if ($libres.Count -eq 0) { $vistas = @(); $libres = $permitidas }
  $i = $libres[(Get-Random -Maximum $libres.Count)]
  try { Set-Content -Path $MAZO -Value ((@($vistas) + $i) -join ',') -Encoding ASCII } catch {}
  return $script:FRASES[$i]
}
$cadaFrases = New-Object System.Windows.Threading.DispatcherTimer; $cadaFrases.Interval = [TimeSpan]::FromHours(4)
$cadaFrases.add_Tick({ Cargar-Frases }); $cadaFrases.Start()
$script:posesA = 'esfuerzo','ayuda','celebra','bases'; $script:pa = 0
$bailaT = New-Object System.Windows.Threading.DispatcherTimer; $bailaT.Interval = [TimeSpan]::FromMilliseconds(4200)
$bailaT.add_Tick({ if (-not $script:animo) { $bailaT.Stop(); return }; Set-Estado $script:posesA[$script:pa % 4] $true; $script:pa++ })
$finAnimo = New-Object System.Windows.Threading.DispatcherTimer; $finAnimo.Interval = [TimeSpan]::FromSeconds(9)
$finAnimo.add_Tick({ Fin-Animo })
function Fin-Animo {
  $finAnimo.Stop(); $bailaT.Stop(); $script:animo = $false; $burbuja.Visibility = 'Collapsed'; if ($globo.Visibility -ne 'Visible') { Modo $false; Anclar }
  if ($script:tras -and $script:serie.Count -gt 0) { $serieT.Stop(); $serieT.Interval = [TimeSpan]::FromSeconds($script:tras); $serieT.Start() }
  elseif ($script:serie.Count -eq 0) { $script:etiqueta = '' }
}
function Animar($frase) {
  if ($globo.Visibility -eq 'Visible') { if ($frase) { Esconder-Globo } else { return } }
  $msj = $(if ($frase) { [string]$frase } else { Otra-Frase })
  if (-not $msj) { return }
  $script:animo = $true; Modo $true
  $burbTit.Text = $(if ($script:etiqueta) { $script:etiqueta } else { 'CONTI · PARA TI' })
  $conFuegos = $false; if ($msj -match '^\[fuegos\]\s*') { $msj = $msj -replace '^\[fuegos\]\s*', ''; $conFuegos = $true }
  $nm = [string]$script:miNombre; $msj = $msj -replace ',?\s*\{nombre\}', $(if ($nm) { ', ' + $nm } else { '' })
  $burbTxt.Text = $msj; $burbuja.Visibility = 'Visible'; $dice.Visibility = 'Collapsed'; Anclar
  $burbuja.BeginAnimation([System.Windows.UIElement]::OpacityProperty, (Anim 0 1 350 1 $false))
  Set-Estado 'bases' $true; $script:pa = Get-Random -Maximum 4; $bailaT.Stop(); $bailaT.Start()
  $finAnimo.Interval = [TimeSpan]::FromSeconds($(if ($script:etiqueta) { [math]::Min(22, 8 + [int]($msj.Length / 14)) } else { [math]::Min(15, 6 + [int]($msj.Length / 18)) }))
  $finAnimo.Stop(); $finAnimo.Start()
  if ($conFuegos) { Fuegos 10 } elseif ((Get-Random -Maximum 100) -lt 55) { $chispaT.Stop(); $chispaT.Start() }   # 3.35: chispas en algunos mensajes de ánimo
}
$ARCHANIMO = Join-Path $DIR 'ultimo-animo.txt'
$script:ultAnimo = $null; try { if (Test-Path $ARCHANIMO) { $script:ultAnimo = [datetime]::Parse((Get-Content $ARCHANIMO -Raw).Trim()) } } catch {}
$script:esperaAnimo = 8   # primera vez: el primer ánimo llega a los ~10 min
$script:tickAj = 0; $script:arranque = Get-Date; Cargar-Ajustes
$cadaAnimo = New-Object System.Windows.Threading.DispatcherTimer; $cadaAnimo.Interval = [TimeSpan]::FromMinutes(1)
$cadaAnimo.add_Tick({
  $script:tickAj++; if ($script:tickAj % 10 -eq 0) { Cargar-Ajustes }
  $cada = [int]$script:AJ.cada; if ($cada -le 0) { return }
  $hh = (Get-Date).Hour; if ($hh -lt 9 -or $hh -ge 19 -or (Silenciado) -or $script:animo -or $script:serie.Count -gt 0 -or $globo.Visibility -eq 'Visible') { return }
  if ($script:ultAnimo -and ((Get-Date) - $script:ultAnimo).TotalMinutes -lt $script:esperaAnimo) { return }
  if (-not $script:ultAnimo -and ((Get-Date) - $script:arranque).TotalMinutes -lt 5) { return }
  $script:esperaAnimo = Get-Random -Minimum ([int][math]::Max(3, $cada * 0.5)) -Maximum ([int]($cada * 1.35) + 1)   # con 15: entre 7 y 20 min
  $script:ultAnimo = Get-Date; try { Set-Content -Path $ARCHANIMO -Value ($script:ultAnimo.ToString('s')) -Encoding ASCII } catch {}
  Log 'ánimo automático'; Animar
}); $cadaAnimo.Start()

# fuegos artificiales sobre toda la pantalla (~5 s); no bloquea clics
$script:fw = $null
$apagaFw = New-Object System.Windows.Threading.DispatcherTimer; $apagaFw.Interval = [TimeSpan]::FromMilliseconds(5600)
$apagaFw.add_Tick({ $apagaFw.Stop(); try { if ($script:fw) { $script:fw.Content = $null; $script:fw.Close(); $script:fw = $null } } catch {}; [GC]::Collect() })
function Es-Noticia($t) {
  if ($t -cmatch '([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+) (lidera|abrió|logró|cierra|lleva|puso|alcanzó|ganó)') { return ($Matches[1] -ne $script:miNombre) }
  return $false
}
function Fuegos($n) {
  try {
    if ($script:fw) { return }
    if (-not $n) { $n = 16 }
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
      for ($k = 0; $k -lt 24; $k++) {
        $ang = 2 * [math]::PI * $k / 24; $dist = 110 + 230 * $rnd.NextDouble(); $sz = 7 + 7 * $rnd.NextDouble()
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

# 20/12 v3.41: los fuegos se arman después de mostrar la tarjeta (antes la tarjeta esperaba y se sentía pegada)
$script:fwN = 0
$fwLuego = New-Object System.Windows.Threading.DispatcherTimer; $fwLuego.Interval = [TimeSpan]::FromMilliseconds(450)
$fwLuego.add_Tick({ $fwLuego.Stop(); Fuegos $script:fwN })
function Fuegos-Luego($n) { $script:fwN = $n; $fwLuego.Stop(); $fwLuego.Start() }

# 3.35 · chispas: fuegos pequeños alrededor del globo de ánimo (~2 s); no bloquea clics
$script:cw = $null
$apagaCw = New-Object System.Windows.Threading.DispatcherTimer; $apagaCw.Interval = [TimeSpan]::FromMilliseconds(2600)
$apagaCw.add_Tick({ $apagaCw.Stop(); try { if ($script:cw) { $script:cw.Content = $null; $script:cw.Close(); $script:cw = $null } } catch {} })
function Chispas {
  try {
    if ($script:cw -or $script:fw) { return }
    $win.UpdateLayout(); $m = 150
    $cw = New-Object System.Windows.Window
    $cw.WindowStyle = 'None'; $cw.AllowsTransparency = $true; $cw.Background = [System.Windows.Media.Brushes]::Transparent
    $cw.Topmost = $true; $cw.ShowInTaskbar = $false; $cw.ShowActivated = $false; $cw.IsHitTestVisible = $false; $cw.Focusable = $false
    $cw.Left = $win.Left - $m; $cw.Top = $win.Top - $m; $cw.Width = $win.ActualWidth + 2 * $m; $cw.Height = $win.ActualHeight + 2 * $m
    $cv = New-Object System.Windows.Controls.Canvas; $cv.IsHitTestVisible = $false; $cw.Content = $cv
    $rnd = New-Object System.Random; $cols = '#FFC21A','#FF5A5F','#A46BFF','#27B4E8','#3CCB6B','#FF8A00'
    $LP = [System.Windows.Controls.Canvas]::LeftProperty; $TP = [System.Windows.Controls.Canvas]::TopProperty; $OP = [System.Windows.UIElement]::OpacityProperty
    $W = $win.ActualWidth; $H = $win.ActualHeight
    $pts = @(@(($m + 10), ($m + 10)), @(($m + $W - 10), ($m + 6)), @(($m + $W * 0.5), ($m - 20)), @(($m - 15), ($m + $H * 0.5)))
    for ($b = 0; $b -lt $pts.Count; $b++) {
      $cx = [double]$pts[$b][0]; $cy = [double]$pts[$b][1]; $t0 = [TimeSpan]::FromMilliseconds($b * 260); $br = $bc.ConvertFromString($cols[($b + $rnd.Next(6)) % 6])
      for ($k = 0; $k -lt 14; $k++) {
        $ang = 2 * [math]::PI * $k / 14; $dist = 28 + 46 * $rnd.NextDouble(); $sz = 4 + 4 * $rnd.NextDouble()
        $el = New-Object System.Windows.Shapes.Ellipse; $el.Width = $sz; $el.Height = $sz; $el.Fill = $br; $el.Opacity = 0
        [System.Windows.Controls.Canvas]::SetLeft($el, $cx); [System.Windows.Controls.Canvas]::SetTop($el, $cy); [void]$cv.Children.Add($el)
        $dur = [System.Windows.Duration][TimeSpan]::FromMilliseconds(900 + 400 * $rnd.NextDouble())
        $ax = New-Object System.Windows.Media.Animation.DoubleAnimation($cx, [double]($cx + [math]::Cos($ang) * $dist), $dur)
        $ay = New-Object System.Windows.Media.Animation.DoubleAnimation($cy, [double]($cy + [math]::Sin($ang) * $dist + 18), $dur)
        $ao = New-Object System.Windows.Media.Animation.DoubleAnimation([double]1, [double]0, $dur)
        $ease = New-Object System.Windows.Media.Animation.QuadraticEase; $ax.EasingFunction = $ease; $ay.EasingFunction = $ease
        $ax.BeginTime = $t0; $ay.BeginTime = $t0; $ao.BeginTime = $t0
        $el.BeginAnimation($LP, $ax); $el.BeginAnimation($TP, $ay); $el.BeginAnimation($OP, $ao)
      }
    }
    $script:cw = $cw; $cw.Show(); $apagaCw.Stop(); $apagaCw.Start()
  } catch { Log ('chispas: ' + $_.Exception.Message) }
}
$chispaT = New-Object System.Windows.Threading.DispatcherTimer; $chispaT.Interval = [TimeSpan]::FromMilliseconds(450)
$chispaT.add_Tick({ $chispaT.Stop(); if ($script:animo) { Chispas } })

# Mantener fija la esquina inferior derecha aunque el globo cambie el tamaño
function Dentro-Pantalla($x, $y) {
  # 16/12 v3.36: ¿ese punto se ve en alguna pantalla? (tras dormir la PC o cambiar de monitor puede quedar fuera)
  $vl = [System.Windows.SystemParameters]::VirtualScreenLeft; $vt = [System.Windows.SystemParameters]::VirtualScreenTop
  $vw = [System.Windows.SystemParameters]::VirtualScreenWidth; $vh = [System.Windows.SystemParameters]::VirtualScreenHeight
  return ($x -ge ($vl + 40) -and $x -le ($vl + $vw + 2) -and $y -ge ($vt + 40) -and $y -le ($vt + $vh + 2))
}
function Anclar {
  $win.UpdateLayout()
  if ($cfg.x -ge 0 -and $cfg.y -ge 0 -and (Dentro-Pantalla ([double]$cfg.x) ([double]$cfg.y))) { $der = [double]$cfg.x; $abj = [double]$cfg.y }
  else {
    if ($cfg.x -ge 0) { Log ('fuera de pantalla (' + [int]$cfg.x + ',' + [int]$cfg.y + '): vuelvo a la esquina'); $cfg.x = -1; $cfg.y = -1; try { Save-Cfg } catch {} }
    $wa = [System.Windows.SystemParameters]::WorkArea; $der = $wa.Right - 12; $abj = $wa.Bottom - 6
  }
  $win.Left = $der - $win.ActualWidth; $win.Top = $abj - $win.ActualHeight
}

# Globo: aparece con fundido y se esconde solo a los 12 s
$script:avisos = New-Object System.Collections.ArrayList; $script:i = 0; $script:fiestas = @{}
$ocultar = New-Object System.Windows.Threading.DispatcherTimer; $ocultar.Interval = [TimeSpan]::FromSeconds(14)
# 22/12 v3.44: al terminar una tarjeta de la ronda sale la siguiente; si no queda ninguna, se oculta
function Siguiente-Ronda {
  while ($script:colaR.Count) {
    $tq = [string]$script:colaR[0]; $script:colaR.RemoveAt(0)
    for ($j = 0; $j -lt $script:avisos.Count; $j++) { if ([string]$script:avisos[$j].t -eq $tq) { $script:i = $j; Mostrar; return $true } }
  }
  return $false
}
function Esconder-Globo {
  $ocultar.Stop()
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, $null)
  $globo.Opacity = 0; $globo.Visibility = 'Collapsed'; $zona.Visibility = 'Visible'; Set-Estado 'feliz' $false; if (-not $script:animo) { Modo $false }; Anclar
}
$ocultar.add_Tick({ if (-not (Siguiente-Ronda)) { Esconder-Globo } })
function Mostrar {
  if ($script:avisos.Count -eq 0) { return }
  $n = $script:avisos.Count; $a = $script:avisos[$script:i % $n]
  $kc = $(if ($a.c -and $CASOS[$a.c]) { $a.c } else { Get-Caso $a.t $a.e }); $est = $CASOS[$kc][0]
  $noticia = ($est -eq 'fiesta') -and (Es-Noticia $a.t)
  $hd0 = Hora-Dato $a $kc; if ($hd0) { $horaTxt.Text = 'Dato: ' + $hd0; $horaCaja.Visibility = 'Visible' } else { $horaCaja.Visibility = 'Collapsed' }
  $pose = Pintar-Globo $kc $noticia; Poner-Texto $a.t $(if ($noticia) { 'noticia' } else { $kc })
  Pegatina $pose; Animar-Pegatina $(if ($noticia) { 'noticia' } else { $est })
  if ($script:animo) { Fin-Animo }; $esFiesta = ($est -eq 'fiesta') -and -not $noticia; Modo $false; $diceG.Visibility = 'Collapsed'; $zona.Visibility = 'Collapsed'
  $hoyF = (Get-Date).ToString('yyyy-MM-dd') + $a.t
  if ($esFiesta) {
    $sombra.Color = [System.Windows.Media.Colors]::Gold; $sombra.BlurRadius = 26; $sombra.ShadowDepth = 0; $sombra.Opacity = 0.9
    if ($a.prueba -or -not $script:fiestas[$hoyF]) { $script:fiestas[$hoyF] = 1; Fuegos-Luego 10 }   # 20/12: en pruebas, fuegos cada vez; salen después de pintar la tarjeta
  } else {
    $sombra.Color = [System.Windows.Media.Colors]::Black; $sombra.BlurRadius = 14; $sombra.ShadowDepth = 2; $sombra.Opacity = 0.3
    if ($noticia -and -not $script:fiestas[$hoyF]) { $script:fiestas[$hoyF] = 1; Fuegos-Luego 4 }
    elseif ($kc -eq 'bases' -and -not $script:fiestas[$hoyF + (Get-Date).ToString('HH')]) { $script:fiestas[$hoyF + (Get-Date).ToString('HH')] = 1; Fuegos-Luego 3 }   # bases nuevas: 3 fuegos cortos para jalar la vista
  }
  $cnt.Text = $(if ($n -gt 1) { "$(($script:i % $n) + 1) de $n · clic = siguiente" } else { '' })
  $script:globoDesde = Get-Date
  $globo.Visibility = 'Visible'; $globo.Opacity = 1; Anclar     # opacidad base 1: así no desaparece al terminar el fundido
  $globo.BeginAnimation([System.Windows.UIElement]::OpacityProperty, (Anim 0 1 250 1 $false))
  Set-Estado 'feliz' $false
  $badge.Visibility = 'Collapsed'
  $ocultar.Stop(); $ocultar.Interval = [TimeSpan]::FromSeconds($(if ($kc -like 'sup*') { 28 } else { 14 })); $ocultar.Start()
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
[void]$menu.Items.Add('Anímame ahora', $null, { $win.Show(); Animar })
[void]$menu.Items.Add('-')
[void]$menu.Items.Add('Silenciar 1 hora', $null, { $cfg.silencio = (Get-Date).AddHours(1).ToString('o'); Save-Cfg; $script:colaR.Clear(); Esconder-Globo })
[void]$menu.Items.Add('Mostrar / ocultar el tigre', $null, { if ($win.IsVisible) { $script:ocultoAsesor = $true; $win.Hide() } else { $script:ocultoAsesor = $false; $win.Show(); Anclar } })
[void]$menu.Items.Add('Volver a la esquina', $null, { $cfg.x = -1; $cfg.y = -1; Save-Cfg; Anclar })
[void]$menu.Items.Add('-')
[void]$menu.Items.Add('Actualizar ahora', $null, { Auto-Actualizar; Actualizar $true })
[void]$menu.Items.Add(('Versión ' + $VER), $null, { })
$miSup = $menu.Items.Add('Volver a mi vista de supervisor', $null, { if (Vuelve-Sup) { $miSup.Visible = $false; $script:vistos = @{}; $script:ultHora = ''; Actualizar $true } }); $miSup.Visible = [bool]$cfg.sup
[void]$menu.Items.Add('Cambiar de asesor', $null, { $r = Elegir-Asesor $cfg; if ($r) { Guarda-Sup $cfg.slug $cfg.k $r.slug; $miSup.Visible = [bool]$cfg.sup; $cfg.slug = $r.slug; $cfg.k = $r.k; Save-Cfg; $script:vistos = @{}; $script:ultHora = ''; Log ('cambio de asesor · ' + $r.slug); Actualizar $true } })
[void]$menu.Items.Add('Salir', $null, { $script:salir = $true; Log 'salir (pedido del asesor)'; $ni.Visible = $false; $win.Close() })
$ni.ContextMenuStrip = $menu
$ni.add_DoubleClick({ $script:ocultoAsesor = $false; $win.Show(); Mostrar })

$script:vistos = @{}
function Silenciado { if (-not $cfg.silencio) { return $false }; try { return (Get-Date) -lt [datetime]::Parse($cfg.silencio) } catch { return $false } }
# Bandeja limpia: solo avisos de las últimas 5 horas y uno por tipo (el más nuevo reemplaza al anterior del mismo tipo)
$HIST = Join-Path $DIR 'avisos-vistos.txt'
$CADF = Join-Path $DIR 'cadencia.txt'
# minutos mínimos entre dos avisos del mismo tipo · hora desde la que puede salir (datos frescos)
$COOL = @{ sinbase=0; chats=15; to=0; fdc=0; ritmo=240; seguimiento=240; positivos=240; pocospos=240; topdia=240; logro=240; noticia=240; info=240; bases=0
  cero=1440; mes=1440; avsemana=1440; possemana=1440; possemanabaja=1440; topsemana=1440; primerpre=1440; racha=1440; rachalogro=1440; tardanza=1440; nave=1440; naveroja=1440; semana=1440; semanaok=1440; noche=1440 }
# 20/12 v3.42: avisos atados al Avance (datos frescos). Avance del día (ritmo): tras el Avance de 10:08 (~10:25) y el de 16:22 (~16:40).
# Semana: con los datos del Avance de 13:22, a las 15:00 (vuelta del almuerzo). Una vez al día.
$DESDE = @{ seguimiento=8.5; mes=9.5; avsemana=15; possemana=15; possemanabaja=15; topsemana=15; cero=15; racha=9; rachalogro=9; semana=15; semanaok=15; nave=9; naveroja=9; ritmo=10.4; positivos=12; pocospos=12; tardanza=12; noche=18.5 }
# 22/12 v3.44 (pedido de Christopher): ronda única cada hora con los tres: chats, time out y fuera de cola, a los :45 de 8:45 a 19:45
# (Genesys se lee a los :35 y Chattigo cada 3 min, así los tres datos están frescos). Las tarjetas salen seguidas, primero los chats nuevos sin respuesta.
# Entre rondas solo interrumpe un chat NUEVO sin respuesta (cuando aumentan), con 15 min como mínimo entre avisos.
$CADAHORA = @('chats', 'to', 'fdc', 'supapoyo', 'supganan')
$HGANAN = @(10, 13, 16, 19)   # «quién va ganando»: rondas después de cada Avance
$RONDAMIN = 45
$script:colaR = New-Object System.Collections.ArrayList
$script:nuevosAntes = 0
function Num-Nuevos($t) { if ([string]$t -match '(\d+) chat\S* nuevo\S* sin responder') { return [int]$Matches[1] }; return 0 }
function Orden-Ronda($a) { $kr = Caso-De $a; if ($kr -eq 'chats') { if (Num-Nuevos $a.t) { return 0 } else { return 1 } }; if ($kr -eq 'to') { return 2 }; if ($kr -eq 'supapoyo') { return 4 }; if ($kr -eq 'supganan') { return 5 }; return 3 }
function Toca-Ronda { $ar = Get-Date; if ($ar.Hour -lt 8 -or $ar.Hour -ge 20 -or $ar.Minute -lt $RONDAMIN) { return '' }; $kr = $ar.ToString('yyyyMMddHH'); if ($script:rondaHecha -eq $kr) { return '' }; return $kr }
function Caso-De($a) { if ($a.c -and $CASOS[$a.c]) { return $a.c } else { return (Get-Caso $a.t $a.e) } }
function Clave-Aviso($t) { $cl = ([string]$t -replace '[\d.,%]+', '#'); if ($cl.Length -gt 30) { $cl = $cl.Substring(0, 30) }; return $cl }
$script:recien = @{}
function Limpiar-Avisos($lista) {
  $out = New-Object System.Collections.ArrayList
  try {
    $ahora = Get-Date; $h = @{}
    if (Test-Path $HIST) {
      foreach ($ln in @(Get-Content $HIST -Encoding UTF8)) {
        $k = ([string]$ln).IndexOf('|')
        if ($k -gt 0) { try { $f = [datetime]::Parse(([string]$ln).Substring(0, $k)); if (($ahora - $f).TotalHours -lt 24) { $h[([string]$ln).Substring($k + 1)] = $f } } catch {} }
      }
    }
    $ult = @{}; $n = 0
    foreach ($a in @($lista)) {
      $t = [string]$a.t; if (-not $h.ContainsKey($t)) { $h[$t] = $ahora; $script:recien[$t] = 1 }
      if (($ahora - $h[$t]).TotalHours -gt 5 -and $CADAHORA -contains (Caso-De $a)) { $h[$t] = $ahora }   # mismo % que ayer o la mañana: sigue vigente
      if (($ahora - $h[$t]).TotalHours -le 5) { $ult[(Clave-Aviso $t)] = $n }
      $n++
    }
    $script:histV = $h; $n = 0
    foreach ($a in @($lista)) { $cl = Clave-Aviso $a.t; if ($a.prueba -or ($ult.ContainsKey($cl) -and $ult[$cl] -eq $n)) { [void]$out.Add($a) }; $n++ }   # 20/12: los de prueba salen todos
    $lineas = @($h.Keys | ForEach-Object { $h[$_].ToString('s') + '|' + $_ })
    Set-Content -Path $HIST -Value $lineas -Encoding UTF8
  } catch { Log ('limpiar avisos: ' + $_.Exception.Message); return ,$lista }
  return ,$out
}
function Actualizar($forzar) { try { Actualizar0 $forzar } catch { Log ('actualizar: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber) } }
$otraVez = New-Object System.Windows.Threading.DispatcherTimer; $otraVez.Interval = [TimeSpan]::FromSeconds(60)
$otraVez.add_Tick({ $otraVez.Stop(); if ($cfg.slug -eq $PRUEBA.s) { Actualizar $false } })
function Actualizar0($forzar) {
  $crudos = Get-Avisos
  # 02/01/2027 v3.63: el servidor guarda la copia anterior hasta 5 min; en el perfil Prueba se vuelve a intentar cada minuto en vez de esperar 10
  if ($crudos.Count -eq 0 -and $cfg.slug -eq $PRUEBA.s) { Log 'prueba: todavía sin avisos, reintenta en 1 min'; if ($otraVez) { $otraVez.Stop(); $otraVez.Start() }; return }
  if ($crudos.Count -eq 0) { Log 'sin avisos (¿sin internet?)'; return }
  if ($script:AJ.off.Count) { $crudos = @($crudos | Where-Object { $kc0 = $(if ($_.c) { $_.c } else { Get-Caso $_.t $_.e }); $_.prueba -or $script:AJ.off -notcontains $kc0 }) }
  if ($crudos.Count -eq 0) { $script:avisos = @(); $badge.Visibility = 'Collapsed'; return }
  $nuevos = Limpiar-Avisos $crudos
  if ($nuevos.Count -eq 0) { $script:avisos = $nuevos; $badge.Visibility = 'Collapsed'; Log ('sin avisos vigentes (de ' + $crudos.Count + ')'); return }
  $hoy = (Get-Date).ToString('yyyy-MM-dd')
  $pend = @($nuevos | Where-Object { ($script:recien[[string]$_.t] -or $_.prueba) -and -not $script:vistos[$hoy + $_.t] }); $script:recien = @{}
  # 14/12 cadencia: cada tipo sale a su hora y con un mínimo entre repeticiones (las alertas urgentes, más seguido); lo demás queda en la bandeja
  $cad = @{}; try { if (Test-Path $CADF) { foreach ($ln in @(Get-Content $CADF -Encoding UTF8)) { $k = ([string]$ln).IndexOf('|'); if ($k -gt 0) { $cad[([string]$ln).Substring(0, $k)] = [datetime]::Parse(([string]$ln).Substring($k + 1)) } } } } catch {}
  $ahoraC = Get-Date; $hd = $ahoraC.Hour + $ahoraC.Minute / 60; $usados = @{}
  if (-not $script:dif) { $script:dif = @{} }
  $ya = @{}; foreach ($q in @($pend)) { $ya[[string]$q.t] = 1 }
  foreach ($q in @($nuevos)) { if ($script:dif[[string]$q.t] -and -not $ya[[string]$q.t]) { $pend += ,$q; $ya[[string]$q.t] = 1 } }
  $difN = @{}
  $pend = @($pend | Where-Object {
    # 16/12 v3.37: nombres propios ($minCool, $horaDesde): en PowerShell $cool = $COOL y $desde = $DESDE (no distingue mayúsculas) y pisaban las tablas
    if ($_.prueba) { return $true }   # 20/12: los avisos de prueba salen todos, sin cadencia
    $kc = Caso-De $_; if ($CADAHORA -contains $kc) { return $false }   # estos tres van en la ronda de cada hora
    $minCool = $COOL[$kc]; if ($null -eq $minCool) { $minCool = 240 }
    $horaDesde = $DESDE[$kc]; if ($horaDesde -and $hd -lt $horaDesde) { $difN[[string]$_.t] = 1; return $false }
    if ($kc -eq 'ritmo' -and -not (($hd -ge 10.4 -and $hd -lt 12.5) -or ($hd -ge 16.65 -and $hd -lt 18.5))) { $difN[[string]$_.t] = 1; return $false }   # avance del día: tras los Avance de 10:08 y 16:22
    if ($usados[$kc]) { return $false }
    if ($cad.ContainsKey($kc) -and ($ahoraC - $cad[$kc]).TotalMinutes -lt $minCool) { return $false }
    $usados[$kc] = 1; $cad[$kc] = $ahoraC; return $true })
  $script:dif = $difN
  # ronda de cada hora
  $ronda = @(); $kRonda = Toca-Ronda; $calla = Silenciado
  $tres = @($nuevos | Where-Object { -not $_.prueba -and $CADAHORA -contains (Caso-De $_) -and ((Caso-De $_) -ne 'supganan' -or $HGANAN -contains $ahoraC.Hour) } | Sort-Object { Orden-Ronda $_ })
  $nn = 0; foreach ($q in $tres) { $x = Num-Nuevos $q.t; if ($x -gt $nn) { $nn = $x } }
  if ($kRonda -and $tres.Count -and -not $calla) {
    $ronda = $tres; $script:rondaHecha = $kRonda; if (@($tres | Where-Object { (Caso-De $_) -eq 'supapoyo' }).Count) { Guardar-Ronda $kRonda }; if ($nn) { $cad['chats'] = $ahoraC }; $script:nuevosAntes = $nn
    Log ('ronda de cada hora: ' + (@($tres | ForEach-Object { Caso-De $_ }) -join ', '))
  } elseif ($nn -gt $script:nuevosAntes -and $hd -ge 8 -and $hd -lt 20 -and -not $calla) {
    if (-not $cad.ContainsKey('chats') -or ($ahoraC - $cad['chats']).TotalMinutes -ge $COOL['chats']) { $ronda = @($tres[0]); $cad['chats'] = $ahoraC; $script:nuevosAntes = $nn }
  } elseif ($nn -lt $script:nuevosAntes) { $script:nuevosAntes = $nn }
  if ($ronda.Count) { $script:colaR.Clear(); foreach ($q in (@($ronda | Select-Object -Skip 1) + @($pend | Select-Object -First 1))) { if ($q) { [void]$script:colaR.Add([string]$q.t) } }; $pend = @($ronda) + @($pend) }
  # v3.63: los avisos de prueba salen uno tras otro (antes solo salía el primero y los demás quedaban en la bolita)
  $dePrueba = @($pend | Where-Object { $_.prueba }); if (-not $ronda.Count -and $dePrueba.Count -gt 1) { $script:colaR.Clear(); foreach ($q in ($dePrueba | Select-Object -Skip 1)) { [void]$script:colaR.Add([string]$q.t) }; $pend = $dePrueba }
  try { Set-Content -Path $CADF -Value @($cad.Keys | ForEach-Object { $_ + '|' + $cad[$_].ToString('s') }) -Encoding UTF8 } catch {}
  $script:avisos = $nuevos; $script:i = 0
  foreach ($p in $pend) { $script:vistos[$hoy + $p.t] = 1 }
  if ($pend.Count -gt 0 -and -not (Silenciado)) {
    $badgeTxt.Text = [string]$pend.Count; $badge.Visibility = 'Visible'
    $k0 = $(if ($pend[0].c -and $CASOS[$pend[0].c]) { $pend[0].c } else { Get-Caso $pend[0].t $pend[0].e }); $tt0 = 'Conti'; if ($CASOS[$k0]) { $tt0 = 'Conti · ' + $CASOS[$k0][1] }
    $ni.ShowBalloonTip(7000, $tt0, ([string]$pend[0].t -replace '^\s*¦\s*', '' -replace '\s*¦\s*', ' · ' -replace '§¬', 'Habla primero con ' -replace '¬', ' '), [System.Windows.Forms.ToolTipIcon]::Info)
    for ($j = 0; $j -lt $nuevos.Count; $j++) { if ($nuevos[$j].t -eq $pend[0].t) { $script:i = $j; break } }
    Mostrar
  } elseif ($forzar) { Mostrar }
  Log ('avisos: ' + $nuevos.Count + ' · nuevos: ' + $pend.Count)
}

# ---------- Actualización automática: si hay versión nueva, la baja, se cierra y se abre sola ----------
function Auto-Actualizar {
  try {
    if (-not $PSCommandPath) { return }
    $t = [DateTimeOffset]::Now.ToUnixTimeSeconds()
    $rem = ([string](Invoke-RestMethod -Uri ($GH + 'mascota/escritorio/version.txt?t=' + $t) -TimeoutSec 8)).Trim()
    if (-not $rem -or $rem -eq $VER -or $rem.Length -gt 12) { return }
    $marca = Join-Path $DIR 'actualizado.txt'
    if ((Test-Path $marca) -and ((Get-Content $marca -Raw).Trim() -eq $rem) -and ((Get-Date) - (Get-Item $marca).LastWriteTime).TotalMinutes -lt 30) { return }   # ya lo intentó con esta versión: no repetir
    Set-Content -Path $marca -Value $rem -Encoding ASCII
    $tmp = Join-Path $env:TEMP 'conti-nuevo.ps1'
    Invoke-WebRequest -Uri ($GH + 'mascota/escritorio/Conti3.ps1?t=' + $t) -OutFile $tmp -UseBasicParsing -TimeoutSec 20
    $txt = Get-Content $tmp -Raw -Encoding UTF8
    if ($txt.Length -lt 15000 -or $txt -notmatch [regex]::Escape("`$VER = '" + $rem + "'") -or $txt -notmatch 'app\.Run') { Log ('actualización descartada: archivo incompleto (' + $rem + ')'); return }
    Copy-Item $PSCommandPath ($PSCommandPath + '.anterior') -Force
    Copy-Item $tmp $PSCommandPath -Force
    Log ('actualizado de ' + $VER + ' a ' + $rem)
    $vbs = Join-Path (Split-Path $PSCommandPath) 'Conti.vbs'
    if (Test-Path $vbs) {
      $ni.Visible = $false
      $script:salir = $true
      try { $script:mtx.ReleaseMutex() } catch {}
      Start-Process -FilePath (Join-Path $env:WINDIR 'System32\wscript.exe') -ArgumentList ('"' + $vbs + '"')
      $win.Close()
    }
  } catch { Log ('auto-actualizar: ' + $_.Exception.Message) }
}
$cadaVer = New-Object System.Windows.Threading.DispatcherTimer; $cadaVer.Interval = [TimeSpan]::FromMinutes(5)
$cadaVer.add_Tick({ if ($globo.Visibility -ne 'Visible' -and -not $script:animo -and $script:serie.Count -eq 0) { Auto-Actualizar } }); $cadaVer.Start()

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
$bola.add_MouseEnter({ $bola.Opacity = 1 }); $bola.add_MouseLeave({ $bola.Opacity = 0.55 })
$globo.add_MouseEnter({ $ocultar.Stop() }); $globo.add_MouseLeave({ $ocultar.Start() })
$cerrar.add_MouseLeftButtonUp({ param($s, $ev) $ev.Handled = $true; if (-not (Siguiente-Ronda)) { Esconder-Globo } })
$globo.add_MouseLeftButtonUp({ $script:i++; Mostrar })
$burbuja.add_MouseLeftButtonUp({ Fin-Animo })

# 23/12 v3.53 (pedido de Christopher): latido diario. Una vez al día abre una pestaña con la sesión UC del asesor y la web app anota en «🐯 CONTI ACTIVO» quién tiene Conti activo y su versión.
# Se enciende desde conti/latido.json (rama datos): { para: 'todos' } o { para: [slugs] }.
$LATURL = 'https://script.google.com/a/macros/continental.edu.pe/s/AKfycbxtxA4CJV67zr4lAfzIgkUwjj3Q10fXsdYYqbA82sHKyiPhmIS_V7FYETmld24-rXKekg/exec'
$LATF = Join-Path $DIR 'latido4.txt'
# 24/12 v3.61: el latido se confirma. La Mascota publica conti/activos.json (quién ya quedó registrado hoy); si esta PC no figura, reintenta una vez más.
# Antes se mandaba al prender la PC, cuando Chrome todavía no tenía la sesión UC, y no se volvía a intentar: por eso casi nadie quedaba registrado.
function Activos-Hoy {   # nombres (slug) registrados hoy, o $null si el archivo no es de hoy o no se pudo leer
  try {
    $aj = Invoke-RestMethod -Uri (($RAW -replace 'alertas\.json$', 'activos.json') + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if (-not $aj -or [string]$aj.dia -ne (Get-Date).ToString('dd/MM/yyyy') -or -not $aj.s) { return $null }
    $h = @{}; foreach ($q in $aj.s.PSObject.Properties) { $h[[string]$q.Name] = [string]$q.Value }; if (-not $h.Count) { return $null }; return $h
  } catch { return $null }
}
function Latido {
  try {
    $hl = Get-Date; if ($hl.Hour -lt 7 -or $hl.Hour -ge 20 -or -not $cfg.slug -or $cfg.slug -eq $PRUEBA.s) { return }
    $dl = $hl.ToString('yyyyMMdd'); $n = 0; $ult = $null; $ok = $false
    if (Test-Path $LATF) { $pz = ([string](Get-Content $LATF -Raw)).Trim() -split '\|'; if ($pz[0] -eq $dl) { $n = [int]$pz[1]; if ($pz[2]) { $ult = [datetime]::ParseExact($dl + $pz[2], 'yyyyMMddHHmm', $null) }; $ok = ($pz[3] -eq 'ok') } }
    if ($ok -or $n -ge 2) { return }
    if (($hl - $script:arranque).TotalMinutes -lt 8) { return }                      # recién prendida: Chrome aún sin sesión
    if ($ult -and ($hl - $ult).TotalMinutes -lt 90) { return }
    $lj = Invoke-RestMethod -Uri (($RAW -replace 'alertas\.json$', 'latido.json') + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 8 -Headers @{ 'Cache-Control' = 'no-cache' }
    if (-not $lj -or -not $lj.para) { return }; if (-not ((@($lj.para) -contains 'todos') -or (@($lj.para) -contains $cfg.slug))) { return }
    $act = Activos-Hoy
    if ($act -and $act.ContainsKey([string]$cfg.slug)) { Set-Content -Path $LATF -Value ($dl + '|' + $n + '|' + $hl.ToString('HHmm') + '|ok') -Encoding ASCII; if ($n) { Log 'latido confirmado' }; return }
    if ($n -ge 1 -and -not $act) { return }                                          # sin lista de hoy no se puede saber si falló: no se insiste
    $chrome = [bool](Get-Process -Name chrome -ErrorAction SilentlyContinue)
    if (-not $chrome -and ($hl - $script:arranque).TotalMinutes -lt 60) { return }   # espera a que el asesor abra Chrome (hasta 1 hora)
    Set-Content -Path $LATF -Value ($dl + '|' + ($n + 1) + '|' + $hl.ToString('HHmm') + '|') -Encoding ASCII
    $lu = $LATURL + '?latido=1&s=' + [uri]::EscapeDataString([string]$cfg.slug) + '&v=' + $VER + '&pc=' + [uri]::EscapeDataString([string]$env:COMPUTERNAME)
    try { Start-Process -FilePath 'chrome.exe' -ArgumentList ('"' + $lu + '"') -ErrorAction Stop } catch { Start-Process $lu }
    Log ('latido enviado (intento ' + ($n + 1) + ')')
  } catch { Log ('latido: ' + $_.Exception.Message) }
}
$timer = New-Object System.Windows.Threading.DispatcherTimer; $timer.Interval = [TimeSpan]::FromMinutes(10)
$timer.add_Tick({ if ($cfg.sup -and [string]$cfg.supDia -ne (Get-Date).ToString('yyyyMMdd')) { if (Vuelve-Sup) { $miSup.Visible = $false; $script:vistos = @{}; $script:ultHora = '' } }; if (Vista-Remota) { $miSup.Visible = $false; $script:vistos = @{}; $script:ultHora = '' }; Actualizar $false; Latido }); $timer.Start()

# Revisión rápida cada 45 s (7:00–21:00): si Sheets publicó alertas nuevas, avisa al toque
$script:ultHora = ''
$rapido = New-Object System.Windows.Threading.DispatcherTimer; $rapido.Interval = [TimeSpan]::FromSeconds(45)
# Mensajes de ánimo enviados por el supervisor: conti/animo.json = { id, hasta (ISO), para ('todos' o slug), cada (s), serie [frases] }
$RAWANIMO = 'https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Proceso-de-Gesti-n/datos/conti/animo.json'
$script:serie = New-Object System.Collections.ArrayList
$serieT = New-Object System.Windows.Threading.DispatcherTimer; $serieT.Interval = [TimeSpan]::FromSeconds(30)
$script:tras = 0
$serieT.add_Tick({ if ($script:serie.Count -eq 0) { $serieT.Stop(); return }; if ($script:tras) { $serieT.Stop() }; $f = $script:serie[0]; $script:serie.RemoveAt(0); Animar $f })
function Animo-Remoto {
  try {
    $r = Invoke-RestMethod -Uri ($RAWANIMO + '?t=' + [DateTimeOffset]::Now.ToUnixTimeMilliseconds()) -TimeoutSec 6 -Headers @{ 'Cache-Control' = 'no-cache' }
    if (-not $r -or -not $r.id) { return }
    $marca = Join-Path $DIR 'animo.txt'
    if ((Test-Path $marca) -and ((Get-Content $marca -Raw).Trim() -eq [string]$r.id)) { return }
    Set-Content -Path $marca -Value ([string]$r.id) -Encoding ASCII
    if ($r.hasta -and (Get-Date) -gt [datetime]::Parse($r.hasta)) { return }
    if ($r.para -and -not (@($r.para) -contains 'todos') -and -not (@($r.para) -contains $cfg.slug)) { return }
    $script:etiqueta = $(if ($r.tipo -eq 'comunicado') { 'COMUNICADO DEL SUPERVISOR' } else { '' })
    $script:serie.Clear(); foreach ($f in @($r.serie)) { if ($f) { [void]$script:serie.Add([string]$f) } }
    if ($script:serie.Count -eq 0) { return }
    if ($r.fuegos -and ([string]$script:serie[0]) -notmatch '^\[fuegos\]') { $script:serie[0] = '[fuegos] ' + [string]$script:serie[0] }
    $cada = 30; if ($r.cada) { $cada = [math]::Max(10, [int]$r.cada) }
    $serieT.Stop(); $serieT.Interval = [TimeSpan]::FromSeconds($cada)
    $script:tras = 0; if ($r.tras) { $script:tras = [math]::Max(2, [int]$r.tras) }
    $f = $script:serie[0]; $script:serie.RemoveAt(0); Log ('ánimo del supervisor: ' + $r.id + ' · ' + ($script:serie.Count + 1) + ' mensajes'); Animar $f
    if ($script:serie.Count -gt 0 -and -not $script:tras) { $serieT.Start() }
  } catch {}
}
$rapido.add_Tick({ try {
  Animo-Remoto
  $hh = (Get-Date).Hour; if ($hh -lt 7 -or $hh -ge 21) { return }
  # base nueva: apenas entra la ventana del corte se avisa (sin esperar la vuelta de 10 min)
  $hmB = (Get-Date).ToString('HH:mm'); foreach ($cb in '08:12','09:12','11:12','12:12','15:04','17:04','19:04') { $kb = (Get-Date).ToString('yyyyMMdd') + $cb; if ($hmB -ge $cb -and $hmB -lt ([datetime]::ParseExact($cb, 'HH:mm', $null)).AddMinutes(20).ToString('HH:mm') -and $script:baseVista -ne $kb) { $script:baseVista = $kb; Log 'base nueva'; Actualizar $false } }
  $kr = Toca-Ronda; if ($kr -and $script:rondaInt -ne $kr -and $globo.Visibility -ne 'Visible' -and -not $script:animo -and $script:serie.Count -eq 0) { $script:rondaInt = $kr; Actualizar $false }   # 22/12: ronda de cada hora, sin tapar un comunicado
  $al = Get-Alertas; if (-not $al) { return }
  $firma = ((Mis-Alertas $al) | ConvertTo-Json -Compress -Depth 4)
  if ($firma -and $firma -ne $script:ultHora) { $primera = ($script:ultHora -eq ''); $script:ultHora = $firma; if (-not $primera) { Log 'alerta nueva publicada'; Actualizar $false } }
} catch { Log ('rápido: ' + $_.Exception.Message + ' @ ' + $_.InvocationInfo.ScriptLineNumber) } }); $rapido.Start()

Set-Estado 'feliz' $false; Pegatina 'feliz'
[void](Pintar-Globo 'info' $false); Poner-Texto 'Hola, soy tu Asistente Conti. Te aviso aquí cuando haya algo nuevo.'; $cnt.Text = ''
$globo.Visibility = 'Visible'; $globo.Opacity = 1; $zona.Visibility = 'Collapsed'
$win.Show(); Anclar; $ocultar.Start()
Latido
# 16/12 v3.36 vigía: cada 30 s, si el tigre no se ve (PC que despertó, otro monitor, otra ventana encima) lo vuelve a mostrar y a la esquina
$script:ocultoAsesor = $false
$vigia = New-Object System.Windows.Threading.DispatcherTimer; $vigia.Interval = [TimeSpan]::FromSeconds(30)
$vigia.add_Tick({ try {
  # 23/12 v3.58: una tarjeta no puede quedarse abierta más de 2 min (pasaba si el puntero quedaba quieto encima): mientras está abierta no salen rondas, ánimo ni actualizaciones
  if ($globo.Visibility -eq 'Visible') { if (-not $script:globoDesde) { $script:globoDesde = Get-Date } elseif (((Get-Date) - $script:globoDesde).TotalSeconds -gt 120) { Log 'tarjeta abierta más de 2 min: la oculto'; $script:colaR.Clear(); $script:globoDesde = $null; Esconder-Globo } } else { $script:globoDesde = $null }
  if ($script:salir -or $script:ocultoAsesor) { return }
  if (-not $win.IsVisible) { Log 'vigía: el tigre no se veía, lo muestro'; $win.Show(); Anclar }
  $cx = $win.Left + $win.ActualWidth; $cy = $win.Top + $win.ActualHeight
  if (-not (Dentro-Pantalla $cx $cy)) { Anclar }
  if ($win.WindowState -ne 'Normal') { $win.WindowState = 'Normal' }
  $win.Topmost = $false; $win.Topmost = $true
} catch { Log ('vigía: ' + $_.Exception.Message) } })
$vigia.Start()
# Presentación de Conti la primera vez (o al reinstalar): primero el tigre con sus globos y fuegos; los avisos llegan después
$bienArch = Join-Path $DIR 'bienvenida.txt'
if (-not (Test-Path $bienArch)) {
  try { Esconder-Globo } catch {}
  $trasBien = New-Object System.Windows.Threading.DispatcherTimer; $trasBien.Interval = [TimeSpan]::FromSeconds(70)
  $trasBien.add_Tick({ $trasBien.Stop(); try { Actualizar $false } catch {} })
  $bienT = New-Object System.Windows.Threading.DispatcherTimer; $bienT.Interval = [TimeSpan]::FromSeconds(2)
  $bienT.add_Tick({
    $bienT.Stop()
    try {
      if ($script:serie.Count -gt 0 -or $script:animo) { $bienT.Interval = [TimeSpan]::FromSeconds(20); $bienT.Start(); return }
      try { Set-Content -Path $bienArch -Value $VER -Encoding ASCII } catch {}
      if (-not $script:miNombre) { try { $ix = Get-Json 'fichas/index.json'; foreach ($a in @($ix.asesores)) { if ($a.s -eq $cfg.slug) { $script:miNombre = ([string]$a.d -split ' ')[0] } } } catch {} }
      foreach ($f in @('Te avisaré aquí, junto al reloj, cuando tengas clientes esperando, seguimientos pendientes o un logro.', 'Cada cierto tiempo te dejaré un mensaje de ánimo en un globo como este.', 'Con clic derecho en mi ícono puedes ver tus avisos o pedirme que te anime.', '[fuegos] ¡Mucho éxito hoy, {nombre}! Vamos por un gran día.')) { [void]$script:serie.Add($f) }
      $script:tras = 3; Log 'bienvenida'
      Animar '¡Hola, {nombre}! Soy Conti, tu asistente. Te voy a acompañar durante tu gestión.'
      $trasBien.Start()
    } catch { Log ('bienvenida: ' + $_.Exception.Message); try { Actualizar $false } catch {} }
  })
  $bienT.Start()
} else { Actualizar $false }
Auto-Actualizar
$app = New-Object System.Windows.Application
$app.ShutdownMode = 'OnExplicitShutdown'
$app.add_DispatcherUnhandledException({ param($o, $ev) try { $ln = ''; try { $ln = ' @ ' + $ev.Exception.ErrorRecord.InvocationInfo.ScriptLineNumber } catch {}; Log ('ERROR ventana (sigue abierto): ' + $ev.Exception.Message + $ln) } catch {}; $ev.Handled = $true })
$win.add_Closed({ try { $app.Shutdown() } catch {} })
try { [void]$app.Run($win) } catch { Log ('ERROR Run: ' + $_.Exception.Message) }
$ni.Dispose()
if (-not $script:salir) {
  Log 'se cerró sin «Salir»: vuelvo a abrir'
  try { $script:mtx.ReleaseMutex() } catch {}
  $vbs = Join-Path (Split-Path $PSCommandPath) 'Conti.vbs'
  if (Test-Path $vbs) { Start-Process -FilePath (Join-Path $env:WINDIR 'System32\wscript.exe') -ArgumentList ('"' + $vbs + '"') }
}
