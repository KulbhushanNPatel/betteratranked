# Samples the match history of random players in every rank and writes ..\data\averages.js
# Run by hand. Requests are paced to stay well under the API limit (500 per 10 minutes).
#   powershell -ExecutionPolicy Bypass -File tools\build-averages.ps1
#   ... -BuildOnly   rebuilds the data file from matches already downloaded
param(
  [int]$PlayersPerRank = 12,
  [int]$MatchesPerPlayer = 8,
  [int]$RequestsPerMinute = 40,
  [string]$Raw = "$env:TEMP\betterranked-raw",
  [switch]$BuildOnly
)
$ErrorActionPreference = 'Stop'
$api = 'https://api.mcsrranked.com'
$out = Join-Path $PSScriptRoot '..\data\averages.js'
$ranks = @(@('Coal', 0, 599), @('Iron', 600, 899), @('Gold', 900, 1199), @('Emerald', 1200, 1499), @('Diamond', 1500, 1999), @('Netherite', 2000, 9999))
New-Item -ItemType Directory -Force $Raw, (Split-Path $out) | Out-Null

function Read-Api([string]$path) {
  $text = (& curl.exe -s --max-time 30 "$api$path") -join "`n"
  $json = $text | ConvertFrom-Json
  if ($json.status -ne 'success') { throw "API refused $path : $text" }
  $json.data
}

# Downloads urls to files in small batches, one batch per 30 seconds.
function Save-Paced($items) {
  $size = [math]::Max(1, [int]($RequestsPerMinute / 2))
  for ($i = 0; $i -lt $items.Count; $i += $size) {
    $clock = [Diagnostics.Stopwatch]::StartNew()
    $cfg = Join-Path $Raw 'batch.cfg'
    $items[$i..([math]::Min($i + $size, $items.Count) - 1)] | ForEach-Object {
      "url = `"$($_.url)`""; "output = `"$($_.file.Replace('\', '/'))`""
    } | Out-File -Encoding ascii $cfg
    & curl.exe -s --fail --max-time 30 --parallel --parallel-max 4 -K $cfg
    Write-Output "$([math]::Min($i + $size, $items.Count)) of $($items.Count)"
    if ($i + $size -lt $items.Count) { Start-Sleep -Milliseconds ([math]::Max(0, 30000 - $clock.ElapsedMilliseconds)) }
  }
}

if (-not $BuildOnly) {
  # Pool of active players, taken from several points in time so no single hour or region dominates.
  $pool = @{}
  $latest = @(Read-Api '/matches?count=100&type=2')
  $pages = @(, $latest)
  foreach ($back in 3000, 7000, 12000, 18000) { $pages += , @(Read-Api "/matches?count=100&type=2&before=$($latest[0].id - $back)") }
  foreach ($page in $pages) { foreach ($m in $page) { foreach ($p in $m.players) { if ($null -ne $p.eloRate) { $pool[$p.uuid] = $p.eloRate } } } }
  foreach ($u in (Read-Api '/leaderboard').users) { $pool[$u.uuid] = $u.eloRate }

  $lists = @()
  foreach ($r in $ranks) {
    $ids = @($pool.Keys | Where-Object { $pool[$_] -ge $r[1] -and $pool[$_] -le $r[2] })
    Write-Output "$($r[0]): $($ids.Count) candidates"
    $ids | Get-Random -Count ([math]::Min($PlayersPerRank, $ids.Count)) | ForEach-Object {
      $lists += @{ url = "$api/users/$_/matches?count=$MatchesPerPlayer&type=2&excludedecay=true"; file = "$Raw\list-$_.json" }
    }
  }
  Save-Paced $lists
  $want = @{}
  foreach ($l in $lists) {
    if (Test-Path $l.file) { foreach ($m in ([IO.File]::ReadAllText($l.file) | ConvertFrom-Json).data) { $want[[string]$m.id] = 1 } }
  }
  $details = @($want.Keys | Where-Object { -not (Test-Path "$Raw\$_.json") } | ForEach-Object { @{ url = "$api/matches/$_"; file = "$Raw\$_.json" } })
  Write-Output "$($details.Count) matches to download"
  Save-Paced $details
}

# Keep only the events the site uses. Codes must match EVENT_CODES in js/splits.js.
$codes = @{
  'story.enter_the_nether' = 0; 'nether.find_bastion' = 1; 'nether.find_fortress' = 2
  'projectelo.timeline.blind_travel' = 3; 'story.follow_ender_eye' = 4; 'story.enter_the_end' = 5
  'projectelo.timeline.dragon_death' = 6; 'projectelo.timeline.reset' = 7
  'projectelo.timeline.death' = 8; 'projectelo.timeline.forfeit' = 9
}
$rows = New-Object Collections.Generic.List[string]
$people = @{}; $matchCount = 0; $season = 0
foreach ($f in Get-ChildItem $Raw -Filter *.json | Where-Object { $_.BaseName -match '^\d+$' }) {
  try { $m = ([IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json).data } catch { continue }
  if ($m.type -ne 2 -or $m.decayed -or -not $m.timelines) { continue }
  $matchCount++; $season = [math]::Max($season, $m.season)
  foreach ($c in $m.changes) {
    if ($null -eq $c.eloRate) { continue }
    if (-not $people.ContainsKey($c.uuid)) { $people[$c.uuid] = $people.Count + 1 }
    $ev = New-Object Collections.Generic.List[string]
    foreach ($t in ($m.timelines | Where-Object { $_.uuid -eq $c.uuid -and $codes.ContainsKey($_.type) } | Sort-Object time)) { $ev.Add("$($codes[$t.type]),$($t.time)") }
    foreach ($d in $m.completions) { if ($d.uuid -eq $c.uuid) { $ev.Add("10,$($d.time)") } }
    # elo is the rating going into the match; no names or ids are stored
    # the match number pairs up opponents; then 1 won, 0 lost, -1 draw; the last value is a made-up number per player, used to grade
    $won = if ($null -eq $m.result.uuid) { -1 } elseif ($m.result.uuid -eq $c.uuid) { 1 } else { 0 }
    $rows.Add("[$($c.eloRate),`"$($m.seedType)`",`"$($m.bastionType)`",[$($ev -join ',')],$matchCount,$won,$($people[$c.uuid])]")
  }
}
$js = "window.MCSR_SAMPLE={`"built`":`"$(Get-Date -Format 'yyyy-MM-dd')`",`"season`":$season,`"matches`":$matchCount,`"players`":$($people.Count),`"rows`":[`n$($rows -join ",`n")`n]};`n"
[IO.File]::WriteAllText([IO.Path]::GetFullPath($out), $js)
Write-Output "Wrote $($rows.Count) player-runs from $matchCount matches and $($people.Count) players"
