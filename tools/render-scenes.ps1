# Makes the pictures in images\scenes and images\guides: cuts real places out of local Minecraft 1.16.1 worlds (read only),
# then serves tools\scenes.html, which renders them. Run it, open http://localhost:8091 and call render('fortress').
# Game textures and world data stay in the temp folder, because they must not be published with the site.
param([int]$Port = 8091, [string]$Data = "$env:TEMP\betterranked-scenes", [switch]$SkipCut)
$ErrorActionPreference = 'Stop'
$prism = "$env:APPDATA\PrismLauncher"
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
Add-Type -TypeDefinition ([IO.File]::ReadAllText("$PSScriptRoot\world.cs")) -ReferencedAssemblies System.Core
New-Item -ItemType Directory -Force "$Data\tex" | Out-Null

function Get-Saves($instance) { (Get-ChildItem "$prism\instances\$instance" -Directory -Filter '*minecraft' | Select-Object -First 1).FullName + '\saves' }
$rsg = Get-Saves 'RSG'; $ranked = Get-Saves 'MCSR Ranked'

# name, world's region folder, then the corner and size of the box to cut
$cuts = @(
  @('treasure',        "$rsg\Random Speedrun #3\DIM-1\region",            -232, 10,    8, 176, 110, 176),
  @('stables',         "$rsg\Random Speedrun #3\DIM-1\region",              68, 10,  -48, 176, 110, 176),
  @('housing',         "$ranked\mcsrranked #2y6lzDPxD\DIM-1\region",       -20, 10,  -32, 176, 110, 176),
  @('bridge',          "$rsg\Random Speedrun #344\DIM-1\region",          -345, 10, -245, 176, 110, 176),
  @('find_bastion',    "$rsg\Random Speedrun #3\DIM-1\region",            -260, 10,  -60, 240, 110, 240),
  @('fortress',        "$ranked\mcsrranked #2y6lzDPxD\DIM-1\region",       110, 20, -215, 192, 100, 192),
  @('village',         "$rsg\Random Speedrun #1020\region",                -24, 48,   60, 184,  80, 184),
  @('desert_temple',   "$rsg\Random Speedrun #2390\region",                -38, 48,  -38, 160,  70, 160),
  @('shipwreck',       "$rsg\Random Speedrun #2390\region",               -180, 40,  110, 160,  64, 160),
  @('ruined_portal',   "$rsg\Random Speedrun #1\region",                   -34, 50,  220, 145,  70, 160),
  @('buried_treasure', "$rsg\Random Speedrun #2404\region",               -110, 44,  210, 160,  60, 125),
  @('blind',           "$rsg\Random Speedrun #3\region",                   186, 46,   46, 160,  70, 160),
  @('stronghold',      "$ranked\MCSR.Practice.v2.1.0\region",             -216, 58,  354,  64,  36,  64),
  @('end',             "$ranked\MCSR.Practice.v2.1.0\DIM1\region",         -96, 20,  -96, 192, 100, 192),
  @('restart',         "$rsg\Random Speedrun #563\region",                 -90, 50,  -90, 180,  80, 180)
)
# Bastions on their own, for the pictures in images\guides: name, region folder, the bastion's box, then which pieces to keep.
$r3 = "$rsg\Random Speedrun #3\DIM-1\region"; $r344 = "$rsg\Random Speedrun #344\DIM-1\region"
$rp = "$ranked\MCSR.Practice.v2.1.0\DIM-1\region"
$stables = '162 19 -172 233 98 -101'; $housing = '4 20 -329 77 99 -239'; $bridge = '-299 19 -204 -220 107 -117'
$bastions = @(
  @('shape_stables',  $rp, $stables, '.'), @('shape_housing', $r3, $housing, '.'), @('shape_bridge', $r344, $bridge, '.'), @('shape_treasure', $r3, '-174 17 46 -111 114 145', '.'),
  @('stables_triple', $rp, $stables, 'ramparts/ramparts_1'), @('stables_double', $rp, $stables, 'ramparts/ramparts_2'), @('stables_single', $rp, $stables, 'ramparts/ramparts_3'),
  @('stables_good',   $rp, $stables, 'walls/side_wall_1'), @('stables_bad', $rp, $stables, 'walls/side_wall_0'), @('stables_lower', $rp, $stables, 'walls/'), @('stables_front', $rp, $stables, 'walls/|ramparts/'),
  @('housing_triple', $r3, $housing, 'ramparts/ramparts_0'), @('housing_single', $r3, $housing, 'ramparts/ramparts_1'), @('housing_ruin', $rp, '161315 20 299647 161388 99 299737', 'ramparts/ramparts_2'),
  @('stables_chests', $rp, $stables, 'ramparts/ramparts_1'), @('housing_chests', $r3, $housing, 'ramparts/ramparts_0'),
  @('stables_open',   $rp, $stables, 'ramparts/ramparts_2'), @('housing_open', $r3, $housing, 'ramparts/ramparts_1'), @('bridge_open', $r344, $bridge, 'ramparts/rampart_0'),
  @('bridge_triple',  $r344, $bridge, 'ramparts/rampart_1'), @('bridge_single', $r344, $bridge, 'ramparts/rampart_0')
)
if (-not $SkipCut) {
  $jar = [IO.Compression.ZipFile]::OpenRead("$prism\libraries\com\mojang\minecraft\1.16.1\minecraft-1.16.1-client.jar")
  $json = @{ blockstates = New-Object Collections.Generic.List[string]; models = New-Object Collections.Generic.List[string] }
  foreach ($e in $jar.Entries) {
    if ($e.FullName -like 'assets/minecraft/textures/block/*.png' -or $e.FullName -eq 'assets/minecraft/textures/entity/chest/normal.png') { [IO.Compression.ZipFileExtensions]::ExtractToFile($e, "$Data\tex\$($e.Name)", $true) }
    elseif ($e.FullName -match '^assets/minecraft/(blockstates|models)/(block/)?([^/]+)\.json$') {
      $kind = $Matches[1]; $key = $Matches[3]; $r = New-Object IO.StreamReader($e.Open()); $json[$kind].Add("`"$key`":" + $r.ReadToEnd()); $r.Close()
    }
  }
  $jar.Dispose()
  [IO.File]::WriteAllText("$Data\assets.json", '{"states":{' + ($json.blockstates -join ',') + '},"models":{' + ($json.models -join ',') + '}}')
  $list = foreach ($c in $cuts) {
    $states = [World]::Cut($c[1], $c[2], $c[3], $c[4], $c[5], $c[6], $c[7], "$Data\$($c[0]).bin")
    Write-Output "$($c[0]): $($states[0]), $($states.Count - 1) block states" | Out-Host
    '"' + $c[0] + '":{"origin":[' + ($c[2..4] -join ',') + '],"size":[' + ($c[5..7] -join ',') + '],"states":["' + (@($states | Select-Object -Skip 1) -join '","') + '"]}'
  }
  $known = @{}
  $list = @($list) + @(foreach ($b in $bastions) {
    if (-not $known[$b[1]]) { $known[$b[1]] = [World]::Bastions($b[1]) }
    $row = $known[$b[1]] | Where-Object { $_.StartsWith($b[2] + '|') } | Select-Object -First 1; if (-not $row) { throw "No bastion at $($b[2])" }
    $c = $b[2].Split(' ') | ForEach-Object { [int]$_ }; $size = @(($c[3] - $c[0] + 1), ($c[4] - $c[1] + 1), ($c[5] - $c[2] + 1))
    $states = [World]::Cut($b[1], $c[0], $c[1], $c[2], $size[0], $size[1], $size[2], "$Data\$($b[0]).bin")
    $boxes = $row.Split('|')[1].Split(';') | Where-Object { $_ -notmatch '^mobs/' -and $_.Split('@')[0] -match $b[3] } | ForEach-Object { '[' + ($_.Split('@')[1].Split(' ') -join ',') + ']' }
    Write-Output "$($b[0]): $($states[0]), $(@($boxes).Count) pieces" | Out-Host
    '"' + $b[0] + '":{"origin":[' + ($c[0..2] -join ',') + '],"size":[' + ($size -join ',') + '],"boxes":[' + (@($boxes) -join ',') + '],"states":["' + (@($states | Select-Object -Skip 1) -join '","') + '"]}'
  })
  [IO.File]::WriteAllText("$Data\scenes.json", '{' + ($list -join ',') + '}')
}

$images = [IO.Path]::GetFullPath("$PSScriptRoot\..\images"); New-Item -ItemType Directory -Force "$images\scenes", "$images\guides" | Out-Null
$listener = New-Object Net.HttpListener; $listener.Prefixes.Add("http://localhost:$Port/"); $listener.Start()
Write-Output "Scene renderer is running at http://localhost:$Port"
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
      $path = $ctx.Request.Url.AbsolutePath.TrimStart('/')
      if ($ctx.Request.HttpMethod -eq 'POST' -and $path -match '^save/(scenes|guides)/([a-z_]+)$') {
        $f = [IO.File]::Create("$images\$($Matches[1])\$($Matches[2]).webp"); $ctx.Request.InputStream.CopyTo($f); $f.Close()
      } elseif ($ctx.Request.HttpMethod -eq 'POST' -and $path -match '^note/([a-z0-9_]+\.(txt|png))$') {
        $f = [IO.File]::Create("$Data\$($Matches[1])"); $ctx.Request.InputStream.CopyTo($f); $f.Close()
      } else {
        $file = if ($path -eq '') { "$PSScriptRoot\scenes.html" } elseif ($path -eq 'builds.js') { "$PSScriptRoot\builds.js" } elseif ($path -match '^(tex/)?[a-z0-9_]+\.(png|bin|json|js)$') { "$Data\$path" } else { '' }
        if ($file -and (Test-Path -LiteralPath $file)) {
          $bytes = [IO.File]::ReadAllBytes($file); $ctx.Response.Headers.Add('Cache-Control', 'no-store')
          $ctx.Response.ContentType = @{ '.html' = 'text/html; charset=utf-8'; '.png' = 'image/png'; '.json' = 'application/json'; '.js' = 'text/javascript'; '.bin' = 'application/octet-stream' }[[IO.Path]::GetExtension($file)]
          $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else { $ctx.Response.StatusCode = 404 }
      }
    } catch { Write-Output "$_" } finally { $ctx.Response.Close() }
  }
} finally { $listener.Stop() }
