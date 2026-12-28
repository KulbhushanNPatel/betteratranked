# Works out when players of each rank usually reach the small steps inside a split (iron, lava, first blaze rod...)
# and writes ..\data\steps.js. Uses the matches that build-averages.ps1 has already downloaded, so it makes no requests.
#   powershell -ExecutionPolicy Bypass -File tools\build-steps.ps1
#   ... -Report   prints how common and how spread out every step is, and writes nothing
param([string]$Raw = "$env:TEMP\betterranked-raw", [switch]$Report)
$ErrorActionPreference = 'Stop'
$out = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\data\steps.js'))
# The start of a split. Must match EVENT_CODES in js/splits.js.
$codes = @{ 'story.enter_the_nether' = 0; 'nether.find_bastion' = 1; 'nether.find_fortress' = 2; 'projectelo.timeline.blind_travel' = 3; 'story.follow_ender_eye' = 4; 'story.enter_the_end' = 5; 'projectelo.timeline.dragon_death' = 6 }
# Steps that are worth judging: most runs have them, and they come at a similar point each time. Must match js/match-log.js.
$judged = @{ 0 = 'story.iron_tools', 'story.lava_bucket'; 2 = 'nether.loot_bastion', 'nether.obtain_crying_obsidian'; 3 = @('nether.obtain_blaze_rod') }
$mins = 0, 600, 900, 1200, 1500, 2000
$times = @{}; $passes = @{}

function Add-Time([string]$key, [int]$ms) { if (-not $times.ContainsKey($key)) { $times[$key] = New-Object Collections.Generic.List[int] }; $times[$key].Add($ms) }
foreach ($f in Get-ChildItem $Raw -Filter *.json | Where-Object { $_.BaseName -match '^\d+$' }) {
  try { $m = ([IO.File]::ReadAllText($f.FullName) | ConvertFrom-Json).data } catch { continue }
  if ($m.type -ne 2 -or $m.decayed -or -not $m.timelines) { continue }
  foreach ($c in $m.changes) {
    if ($null -eq $c.eloRate) { continue }
    $rank = @($mins | Where-Object { $c.eloRate -ge $_ }).Count - 1
    $stage = 0; $start = 0; $odd = $false; $held = @{}
    foreach ($t in ($m.timelines | Where-Object { $_.uuid -eq $c.uuid } | Sort-Object time)) {
      if ($t.type -eq 'projectelo.timeline.reset') { $stage = 0; $start = $t.time; $odd = $false; $held = @{}; continue }
      if ($stage -gt 6) { continue }
      if (-not $codes.ContainsKey($t.type)) { if (-not $held.ContainsKey($t.type)) { $held[$t.type] = $t.time - $start }; continue }
      $code = $codes[$t.type]
      # Fortress before bastion: the three Nether splits overlap, so nothing counts until the blind.
      if ($code -ne $stage) { $odd = $true }
      if (-not $odd) {
        # Only runs that finished the split count, the same as for the split times.
        $kinds = @('all'); if ($stage -eq 0) { $kinds += $m.seedType } elseif ($stage -eq 2) { $kinds += $m.bastionType }
        foreach ($k in $kinds) {
          Add-Time "$rank|$stage|$k|end" ($t.time - $start)
          foreach ($s in $held.Keys) { Add-Time "$rank|$stage|$k|$s" $held[$s] }
        }
      }
      if ($code -eq 3) { $odd = $false }
      if ($code + 1 -gt $stage) { $stage = $code + 1; $start = $t.time; $held = @{} }
    }
  }
}
function Get-Part($list, $q) { $s = @($list | Sort-Object); $s[[int][math]::Floor(($s.Count - 1) * $q)] }

if ($Report) {
  foreach ($rank in 1, 4) { foreach ($stage in 0..6) {
    $n = $times["$rank|$stage|all|end"].Count
    "rank $rank split $stage : $n passes, end $([int]((Get-Part $times["$rank|$stage|all|end"] 0.5) / 1000))s"
    $times.Keys | Where-Object { $_.StartsWith("$rank|$stage|all|") -and -not $_.EndsWith('|end') } | Sort-Object { -$times[$_].Count } | Select-Object -First 14 | ForEach-Object {
      $l = $times[$_]; "   {0,-42} {1,4}%  {2,4} {3,4} {4,4}s" -f $_.Split('|')[3], [int]($l.Count * 100 / $n), [int]((Get-Part $l 0.25) / 1000), [int]((Get-Part $l 0.5) / 1000), [int]((Get-Part $l 0.75) / 1000)
    }
  } }
  return
}

$least = 12
$parts = foreach ($rank in 0..5) { foreach ($stage in 0..6) { foreach ($kind in ($times.Keys | Where-Object { $_.StartsWith("$rank|$stage|") -and $_.EndsWith('|end') } | ForEach-Object { $_.Split('|')[2] } | Sort-Object)) {
  $row = foreach ($step in (@($judged[$stage]) + 'end' | Where-Object { $_ })) { $l = $times["$rank|$stage|$kind|$step"]; if ($l -and $l.Count -ge $least) { "`"$step`":[$(Get-Part $l 0.5),$($l.Count)]" } }
  if ($row -match '"end"') { "`"$rank|$stage|$kind`":{$($row -join ',')}" }
} } }
[IO.File]::WriteAllText($out, "window.MCSR_STEPS={`n$($parts -join ",`n")`n};`n")
"Wrote $(@($parts).Count) groups"
