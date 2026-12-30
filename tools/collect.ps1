# Collects ranked matches and turns them into the rank times on the site. GitHub runs it every night (.github/workflows/collect.yml).
#   powershell -ExecutionPolicy Bypass -File tools\collect.ps1 -Store C:\somewhere\matches -Minutes 5
#   ... -Minutes 0      collects nothing and only rebuilds data\averages.js and data\steps.js
#   ... -Import <dir>   first adds matches saved as <id>.json by download-matches.ps1
# Every match is one line in <Store>\s<season>\<date>.txt.gz:
#   id|season|date|seed|bastion|player,elo,result,event time event time ...|(the other player)
# Player is a short code made from their id, never a name. Result is 1 won, 0 lost, -1 draw. Events are places in LOG_TYPES in js/splits.js.
param(
  [Parameter(Mandatory)][string]$Store,
  [double]$Minutes = 55,
  [int]$PerMinute = 35,        # the API allows 50, so this is 70% of it
  [int]$Enough = 1500,         # runs to collect for each division and season, after that it is left alone
  [int]$OnSite = 250,          # runs of each division that visitors download
  [string]$Import,
  [switch]$Force               # writes the site's files even if little has changed
)
$ErrorActionPreference = 'Stop'
$api = 'https://api.mcsrranked.com'; $root = [IO.Path]::GetFullPath("$PSScriptRoot\.."); $utf8 = New-Object Text.UTF8Encoding($false)
New-Item -ItemType Directory -Force $Store | Out-Null; $Store = (Resolve-Path $Store).Path
$steps = 0, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1650, 1800, 2000 # where each division starts, as in js/splits.js
function Get-Division([int]$elo) { $i = $steps.Count - 1; while ($elo -lt $steps[$i]) { $i-- }; $i }
function Get-Rank([int]$division) { [math]::Min(5, [math]::Floor($division / 3)) }

# The event list comes from the site's own code, so the two can't drift apart.
$js = [IO.File]::ReadAllText("$root\js\splits.js")
$types = @([regex]::Matches([regex]::Match($js, '(?s)const EVENT_CODES = \{(.*?)\};').Groups[1].Value, "'([^']+)'") | ForEach-Object { $_.Groups[1].Value })
$types += @([regex]::Matches([regex]::Match($js, '(?s)const LOG_TYPES = \[(.*?)\];').Groups[1].Value, "'([^']+)'") | ForEach-Object { $_.Groups[1].Value })
$codeOf = @{}; for ($i = 0; $i -lt $types.Count; $i++) { $codeOf[$types[$i]] = $i }
if ($codeOf['finish'] -ne 10 -or $codeOf['projectelo.timeline.dragon_death'] -ne 6) { throw 'The event list in js/splits.js has changed shape.' }

$sha = [Security.Cryptography.SHA256]::Create()
function Get-Code([string]$uuid) { -join ($sha.ComputeHash([Text.Encoding]::ASCII.GetBytes("betteratranked:$uuid"))[0..5] | ForEach-Object { $_.ToString('x2') }) }
function ConvertTo-Line($m) {
  if ($m.type -ne 2 -or $m.decayed -or -not $m.timelines) { return }
  $sides = foreach ($c in $m.changes) {
    if ($null -eq $c.eloRate) { continue }
    $ev = foreach ($t in ($m.timelines | Where-Object { $_.uuid -eq $c.uuid -and $codeOf.ContainsKey($_.type) } | Sort-Object time)) { "$($codeOf[$t.type]) $($t.time)" }
    $ev = @($ev) + @($m.completions | Where-Object { $_.uuid -eq $c.uuid } | ForEach-Object { "10 $($_.time)" }) | Where-Object { $_ }
    $won = if ($null -eq $m.result.uuid) { -1 } elseif ($m.result.uuid -eq $c.uuid) { 1 } else { 0 }
    "$(Get-Code $c.uuid),$($c.eloRate),$won,$($ev -join ' ')"
  }
  if ($sides) { "$($m.id)|$($m.season)|$($m.date)|$($m.seedType)|$($m.bastionType)|$($sides -join '|')" }
}

# ---------- what is already there ----------
$lines = New-Object Collections.Generic.List[string]; $have = New-Object Collections.Generic.HashSet[string]; $fresh = New-Object Collections.Generic.List[string]
$filled = @{} # "season|division" -> runs
function Add-Line([string]$line) {
  $p = $line.Split('|'); if (-not $have.Add($p[0])) { return $false }
  $lines.Add($line); foreach ($side in $p[5..($p.Count - 1)]) { $filled["$($p[1])|$(Get-Division $side.Split(',')[1])"]++ }
  $true
}
foreach ($f in Get-ChildItem $Store -Recurse -Filter *.txt.gz | Sort-Object FullName) {
  $in = New-Object IO.StreamReader((New-Object IO.Compression.GZipStream([IO.File]::OpenRead($f.FullName), [IO.Compression.CompressionMode]::Decompress)), $utf8)
  try { while ($null -ne ($line = $in.ReadLine())) { if ($line) { [void](Add-Line $line) } } } finally { $in.Dispose() }
}
"$($lines.Count) matches in the store"
if ($Import) {
  foreach ($f in Get-ChildItem $Import -Filter *.json | Where-Object { $_.BaseName -match '^\d+$' }) { try { $line = ConvertTo-Line ([IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json).data } catch { continue }; if ($line -and (Add-Line $line)) { $fresh.Add($line) } }
  "$($fresh.Count) imported"
}

# ---------- collecting ----------
$clock = [Diagnostics.Stopwatch]::StartNew(); $sent = 0; $stop = $null; $temp = Join-Path ([IO.Path]::GetTempPath()) "collect-$PID"; New-Item -ItemType Directory -Force $temp | Out-Null
function Test-Time { -not $script:stop -and $clock.Elapsed.TotalMinutes -lt $Minutes }
# Asks for a few addresses at once, then waits so the whole run keeps to the pace. Stops everything when the API says it is too much.
function Read-Api([string[]]$paths) {
  $cfg = for ($i = 0; $i -lt $paths.Count; $i++) { "url = `"$api$($paths[$i])`""; "output = `"$("$temp\$i.json".Replace('\', '/'))`"" }
  Remove-Item "$temp\*.json" -ErrorAction SilentlyContinue; [IO.File]::WriteAllLines("$temp\batch.cfg", [string[]]$cfg)
  $wait = $script:sent * 60000 / $PerMinute - $clock.ElapsedMilliseconds; if ($wait -gt 0) { Start-Sleep -Milliseconds $wait }
  $script:sent += $paths.Count
  $codes = & curl.exe -s --max-time 30 --parallel --parallel-max 4 -A 'BetterAtRanked/1.0' -w '%{http_code}\n' -K "$temp\batch.cfg"
  if ($codes -contains '429') { $script:stop = 'MCSR Ranked asked us to slow down' }
  elseif (-not ($codes -match '^[24]')) { $script:misses++; if ($script:misses -ge 3) { $script:stop = 'MCSR Ranked is not answering' } } else { $script:misses = 0 }
  for ($i = 0; $i -lt $paths.Count; $i++) { if (Test-Path "$temp\$i.json") { try { $j = [IO.File]::ReadAllText("$temp\$i.json", $utf8) | ConvertFrom-Json; if ($j.status -eq 'success') { , $j.data } } catch { } } }
}
try {
  if ($Minutes -gt 0) {
    # Players seen at several points of the last day, so no single hour or region dominates.
    $latest = (Read-Api '/matches?count=100&type=2')[0]
    if (-not $latest) { throw 'Could not reach MCSR Ranked.' }
    $now = [int]$latest[0].season; $pool = @{}
    $pages = @(, $latest) + @(Read-Api (2000, 4500, 7000, 9500, 12000, 14500, 17000 | ForEach-Object { "/matches?count=100&type=2&before=$($latest[0].id - $_)" }))
    foreach ($page in $pages) { foreach ($m in $page) { foreach ($p in $m.players) { if ($null -ne $p.eloRate) { $pool[$p.uuid] = Get-Division $p.eloRate } } } }
    $board = (Read-Api '/leaderboard')[0]; foreach ($u in $board.users) { $pool[$u.uuid] = Get-Division $u.eloRate }
    $asked = @{}; $queue = @{}
    while (Test-Time) {
      # The division with the fewest runs that still has players to ask goes first.
      $open = 0..($steps.Count - 1) | Where-Object { $filled["$now|$_"] -lt $Enough } | Sort-Object { [int]$filled["$now|$_"] }
      $players = @(); foreach ($d in $open) { $players += @($pool.Keys | Where-Object { $pool[$_] -eq $d -and -not $asked[$_] } | Get-Random -Count 2); if ($players.Count -ge 4) { break } }
      if (-not $players) { "Nothing left to ask for: $($open.Count) divisions still open"; break }
      $players | ForEach-Object { $asked[$_] = 1 }
      # A few recent matches from each player, so nobody counts for too much.
      $ids = foreach ($list in (Read-Api ($players | ForEach-Object { "/users/$_/matches?count=8&type=2&excludedecay=true&season=$now" }))) { foreach ($m in $list) { if (-not $have.Contains([string]$m.id) -and -not $queue["$($m.id)"]) { $queue["$($m.id)"] = 1; $m.id } } }
      $ids = @($ids | Where-Object { $_ })
      for ($i = 0; $i -lt $ids.Count -and (Test-Time); $i += 10) {
        foreach ($m in (Read-Api ($ids[$i..([math]::Min($i + 10, $ids.Count) - 1)] | ForEach-Object { "/matches/$_" }))) { $line = ConvertTo-Line $m; if ($line -and (Add-Line $line)) { $fresh.Add($line) } }
      }
    }
    "$sent requests in $([math]::Round($clock.Elapsed.TotalMinutes, 1)) minutes$(if ($stop) { ". Stopped early: $stop" })"
  }
} finally { Remove-Item $temp -Recurse -Force -ErrorAction SilentlyContinue }
foreach ($group in $fresh | Group-Object { $_.Split('|')[1] }) {
  $dir = "$Store\s$($group.Name)"; New-Item -ItemType Directory -Force $dir | Out-Null
  $file = "$dir\$([DateTime]::UtcNow.ToString('yyyy-MM-dd-HHmm')).txt.gz"
  $w = New-Object IO.StreamWriter((New-Object IO.Compression.GZipStream([IO.File]::Create($file), [IO.Compression.CompressionLevel]::Optimal)), $utf8); $w.NewLine = "`n"
  try { $group.Group | ForEach-Object { $w.WriteLine($_) } } finally { $w.Dispose() }
}
"$($fresh.Count) new matches, $($lines.Count) in total"

# ---------- the season to show ----------
# A new season takes over once every rank has enough runs. Netherite needs fewer, because nobody is there in the first weeks.
$seasons = @($filled.Keys | ForEach-Object { [int]$_.Split('|')[0] } | Sort-Object -Unique -Descending)
$season = $seasons | Where-Object { $s = $_; -not (0..5 | Where-Object { $r = $_; $n = 0; 0..15 | Where-Object { (Get-Rank $_) -eq $r } | ForEach-Object { $n += $filled["$s|$_"] }; $n -lt $(if ($r -eq 5) { 60 } else { 150 }) }) } | Select-Object -First 1
if (-not $season) { 'No season has enough matches yet, so the site keeps what it has'; return }
$matches_ = @($lines | Where-Object { $_.Split('|')[1] -eq "$season" })
$file = "$root\data\averages.js"; $old = [regex]::Match([IO.File]::ReadAllText($file), '"season":(\d+),"matches":(\d+)(?:,"players":\d+,"all":(\d+))?')
$before = if ($old.Groups[3].Success) { [int]$old.Groups[3].Value } else { [int]$old.Groups[2].Value }
# Small additions change nothing you could notice, so the site is only updated once there are 10% more matches.
if (-not $Force -and [int]$old.Groups[1].Value -eq $season -and $matches_.Count -lt $before * 1.1) { "Season $season went from $before to $($matches_.Count) matches, too little to update the site"; return }

# ---------- data\averages.js ----------
# Visitors get a sample: whole matches in a fixed random order, until each division has enough. At most 12 runs from one player.
$order = $matches_ | Sort-Object { $h = $sha.ComputeHash([Text.Encoding]::ASCII.GetBytes($_.Split('|')[0])); [BitConverter]::ToString($h, 0, 6) }
$took = @{}; $per = @{}; $people = @{}; $rows = New-Object Collections.Generic.List[string]; $count = 0
foreach ($line in $order) {
  $p = $line.Split('|'); $sides = @($p[5..($p.Count - 1)] | ForEach-Object { , $_.Split(',') })
  if (-not ($sides | Where-Object { $took[(Get-Division $_[1])] -lt $OnSite -and $per[$_[0]] -lt 12 })) { continue }
  $count++
  foreach ($s in $sides) {
    $took[(Get-Division $s[1])]++; $per[$s[0]]++; if (-not $people.ContainsKey($s[0])) { $people[$s[0]] = $people.Count + 1 }
    $e = $s[3].Split(' '); $keep = for ($i = 0; $i + 1 -lt $e.Count; $i += 2) { if ([int]$e[$i] -le 10) { "$($e[$i]),$($e[$i + 1])" } }
    # Elo is the rating going into the match. The match number pairs up opponents, the last value is a made-up number per player.
    $rows.Add("[$($s[1]),`"$($p[3])`",`"$($p[4])`",[$($keep -join ',')],$count,$($s[2]),$($people[$s[0]])]")
  }
}
[IO.File]::WriteAllText($file, "window.MCSR_SAMPLE={`"built`":`"$([DateTime]::UtcNow.ToString('yyyy-MM-dd'))`",`"season`":$season,`"matches`":$count,`"players`":$($people.Count),`"all`":$($matches_.Count),`"rows`":[`n$($rows -join ",`n")`n]};`n", $utf8)

# ---------- data\steps.js ----------
# When players of each rank usually reach the small steps inside a split. Uses every match. The steps must match js/match-log.js.
$judged = @{ 0 = 'story.iron_tools', 'story.lava_bucket'; 2 = 'nether.loot_bastion', 'nether.obtain_crying_obsidian'; 3 = @('nether.obtain_blaze_rod') }
$wanted = @{}; $judged.Values | ForEach-Object { $_ } | ForEach-Object { $wanted[[string]$codeOf[$_]] = $_ }
$times = @{}
function Add-Time([string]$key, [int]$ms) { $l = $times[$key]; if (-not $l) { $l = $times[$key] = New-Object Collections.Generic.List[int] }; $l.Add($ms) }
foreach ($line in $matches_) {
  $p = $line.Split('|')
  foreach ($side in $p[5..($p.Count - 1)]) {
    $s = $side.Split(','); $rank = Get-Rank (Get-Division $s[1]); $e = $s[3].Split(' '); $stage = 0; $start = 0; $odd = $false; $held = @{}
    for ($i = 0; $i + 1 -lt $e.Count; $i += 2) {
      $code = [int]$e[$i]; $at = [int]$e[$i + 1]
      if ($code -eq 7) { $stage = 0; $start = $at; $odd = $false; $held = @{}; continue }
      if ($stage -gt 6) { continue }
      if ($code -gt 6) { $step = $wanted[$e[$i]]; if ($step -and -not $held.ContainsKey($step)) { $held[$step] = $at - $start }; continue }
      # Fortress before bastion: the three Nether splits overlap, so nothing counts until the blind.
      if ($code -ne $stage) { $odd = $true }
      if (-not $odd) {
        $kinds = @('all'); if ($stage -eq 0) { $kinds += $p[3] } elseif ($stage -eq 2) { $kinds += $p[4] }
        foreach ($k in $kinds) { Add-Time "$rank|$stage|$k|end" ($at - $start); foreach ($n in $held.Keys) { Add-Time "$rank|$stage|$k|$n" $held[$n] } }
      }
      if ($code -eq 3) { $odd = $false }
      if ($code + 1 -gt $stage) { $stage = $code + 1; $start = $at; $held = @{} }
    }
  }
}
function Get-Middle($list) { $list.Sort(); $list[[math]::Floor(($list.Count - 1) * 0.5)] }
$parts = foreach ($rank in 0..5) { foreach ($stage in 0..6) { foreach ($kind in ($times.Keys | Where-Object { $_.StartsWith("$rank|$stage|") -and $_.EndsWith('|end') } | ForEach-Object { $_.Split('|')[2] } | Sort-Object)) {
  $row = foreach ($step in (@($judged[$stage]) + 'end' | Where-Object { $_ })) { $l = $times["$rank|$stage|$kind|$step"]; if ($l -and $l.Count -ge 12) { "`"$step`":[$(Get-Middle $l),$($l.Count)]" } }
  if ($row -match '"end"') { "`"$rank|$stage|$kind`":{$($row -join ',')}" }
} } }
[IO.File]::WriteAllText("$root\data\steps.js", "window.MCSR_STEPS={`n$($parts -join ",`n")`n};`n", $utf8)
"Site updated: season $season, $count of $($matches_.Count) matches, $($rows.Count) runs from $($people.Count) players"
