# Works out how rare each advancement is and writes ..\data\rarity.js.
#   powershell -ExecutionPolicy Bypass -File tools\build-rarity.ps1
#   ... -BuildOnly   uses the players already downloaded
# 1. Picks players from every rank out of the matches that download-matches.ps1 downloaded, and reads their profile, last 100 matches and
#    past seasons. That is 3 requests each, spaced out to stay well under the API limit (500 per 10 minutes).
# 2. Serves tools\rarity.html, which runs the site's own advancement code on them. Open http://localhost:8092 and it saves the result.
param([int]$PerRank = 30, [int]$RequestsPerMinute = 40, [int]$Port = 8092, [string]$Raw = "$env:TEMP\betterranked-raw", [switch]$BuildOnly)
$ErrorActionPreference = 'Stop'
$api = 'https://api.mcsrranked.com'; $root = [IO.Path]::GetFullPath("$PSScriptRoot\..").TrimEnd('\') + '\'; $people = "$Raw\players"
New-Item -ItemType Directory -Force $people | Out-Null
$mins = 0, 600, 900, 1200, 1500, 2000

if (-not $BuildOnly) {
  $elo = @{}
  foreach ($f in Get-ChildItem $Raw -Filter *.json | Where-Object { $_.BaseName -match '^\d+$' }) { try { foreach ($c in ([IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json).data.changes) { if ($null -ne $c.eloRate) { $elo[$c.uuid] = $c.eloRate } } } catch { continue } }
  $jobs = New-Object Collections.Generic.List[object]
  foreach ($k in 0..5) {
    $top = if ($k -eq 5) { 99999 } else { $mins[$k + 1] }
    # Sorted by id, so running this again picks the same players and only downloads what is missing.
    $pick = $elo.Keys | Where-Object { $elo[$_] -ge $mins[$k] -and $elo[$_] -lt $top } | Sort-Object | Select-Object -First $PerRank
    foreach ($id in $pick) { foreach ($part in @(@('user', ''), @('list', '/matches?count=100&type=2&excludedecay=true'), @('seasons', '/seasons'))) { $file = "$people\$id-$($part[0]).json"; if (-not (Test-Path $file)) { $jobs.Add(@{ url = "$api/users/$id$($part[1])"; file = $file }) } } }
  }
  Write-Output "$($jobs.Count) requests, about $([math]::Ceiling($jobs.Count / $RequestsPerMinute)) minutes"
  $size = [math]::Max(1, [int]($RequestsPerMinute / 4))
  for ($i = 0; $i -lt $jobs.Count; $i += $size) {
    $clock = [Diagnostics.Stopwatch]::StartNew(); $cfg = "$people\batch.cfg"
    $jobs[$i..([math]::Min($i + $size, $jobs.Count) - 1)] | ForEach-Object { "url = `"$($_.url)`""; "output = `"$($_.file.Replace('\', '/'))`"" } | Out-File -Encoding ascii $cfg
    & curl.exe -s --fail --max-time 20 --parallel --parallel-max 4 -K $cfg
    Write-Output "$([math]::Min($i + $size, $jobs.Count)) of $($jobs.Count)"
    if ($i + $size -lt $jobs.Count) { Start-Sleep -Milliseconds ([math]::Max(0, 15000 - $clock.ElapsedMilliseconds)) }
  }
}

$all = foreach ($u in Get-ChildItem $people -Filter '*-user.json') { $id = $u.BaseName -replace '-user$'; $l = "$people\$id-list.json"; $s = "$people\$id-seasons.json"; if ((Test-Path $l) -and (Test-Path $s)) { '{"user":' + [IO.File]::ReadAllText($u.FullName) + ',"list":' + [IO.File]::ReadAllText($l) + ',"seasons":' + [IO.File]::ReadAllText($s) + '}' } }
[IO.File]::WriteAllText("$people\all.json", '[' + ($all -join ',') + ']')
Write-Output "$(@($all).Count) players ready. Open http://localhost:$Port"
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css'; '.png' = 'image/png' }
$listener = New-Object Net.HttpListener; $listener.Prefixes.Add("http://localhost:$Port/"); $listener.Start()
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
      $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if ($ctx.Request.HttpMethod -eq 'POST' -and $path -eq 'save') {
        $reader = New-Object IO.StreamReader($ctx.Request.InputStream, [Text.Encoding]::UTF8); [IO.File]::WriteAllText("${root}data\rarity.js", $reader.ReadToEnd()); Write-Output 'Saved data\rarity.js'
      } else {
        $file = if ($path -eq '') { "${root}tools\rarity.html" } elseif ($path -eq 'players.json') { "$people\all.json" } else { [IO.Path]::GetFullPath($root + $path) }
        if (($file.StartsWith($root) -or $path -eq 'players.json') -and (Test-Path -LiteralPath $file -PathType Leaf)) {
          $bytes = [IO.File]::ReadAllBytes($file); $ctx.Response.Headers.Add('Cache-Control', 'no-store'); $type = $types[[IO.Path]::GetExtension($file)]; $ctx.Response.ContentType = if ($type) { $type } else { 'application/json' }
          $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else { $ctx.Response.StatusCode = 404 }
      }
    } catch { Write-Output "$_" } finally { $ctx.Response.Close() }
  }
} finally { $listener.Stop() }
