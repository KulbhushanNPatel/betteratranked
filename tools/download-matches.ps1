# Downloads a few hundred matches of random players in every rank, for build-rarity.ps1. The rank times on the site come from collect.ps1.
# Run by hand. Requests are paced to stay well under the API limit (500 per 10 minutes).
#   powershell -ExecutionPolicy Bypass -File tools\download-matches.ps1
param(
  [int]$PlayersPerRank = 12,
  [int]$MatchesPerPlayer = 8,
  [int]$RequestsPerMinute = 40,
  [string]$Raw = "$env:TEMP\betterranked-raw"
)
$ErrorActionPreference = 'Stop'
$api = 'https://api.mcsrranked.com'
$ranks = @(@('Coal', 0, 599), @('Iron', 600, 899), @('Gold', 900, 1199), @('Emerald', 1200, 1499), @('Diamond', 1500, 1999), @('Netherite', 2000, 9999))
New-Item -ItemType Directory -Force $Raw | Out-Null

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
