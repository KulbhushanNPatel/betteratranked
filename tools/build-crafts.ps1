# Makes data\crafts.js: tests every search in crafts.txt against the real 1.16.1 item names and recipes (crafts.cs),
# and writes down what else each one shows. Needs PrismLauncher with 1.16.1. Game files stay in the temp folder.
param([string]$Data = "$env:TEMP\betterranked-crafts")
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
Add-Type -TypeDefinition ([IO.File]::ReadAllText("$PSScriptRoot\crafts.cs")) -ReferencedAssemblies System.Core, System.Web.Extensions
New-Item -ItemType Directory -Force $Data | Out-Null
$prism = "$env:APPDATA\PrismLauncher"; $utf8 = New-Object Text.UTF8Encoding $false

# ---------- game files ----------
$index = [IO.File]::ReadAllText("$prism\assets\indexes\1.16.json") | ConvertFrom-Json
foreach ($f in ($index.objects.PSObject.Properties | Where-Object { $_.Name -like 'minecraft/lang/*' })) { $hash = $f.Value.hash; Copy-Item "$prism\assets\objects\$($hash.Substring(0, 2))\$hash" "$Data\$($f.Name -replace '.*/', '')" }
$jar = [IO.Compression.ZipFile]::OpenRead("$prism\libraries\com\mojang\minecraft\1.16.1\minecraft-1.16.1-client.jar")
$json = @{ recipes = New-Object Collections.Generic.List[string]; tags = New-Object Collections.Generic.List[string] }
foreach ($e in $jar.Entries) {
  if ($e.FullName -eq 'assets/minecraft/lang/en_us.json') { [IO.Compression.ZipFileExtensions]::ExtractToFile($e, "$Data\en_us.json", $true) }
  elseif ($e.FullName -match '^data/minecraft/(recipes|tags/items)/([^/]+)\.json$') { $kind = $Matches[1] -replace '/items', ''; $key = $Matches[2]; $r = New-Object IO.StreamReader($e.Open()); $json[$kind].Add("`"$key`":" + $r.ReadToEnd()); $r.Close() }
}
$jar.Dispose()
foreach ($k in $json.Keys) { [IO.File]::WriteAllText("$Data\_$k.json", '{' + ($json[$k] -join ',') + '}') }

# ---------- what you carry at each moment, and what you want then ----------
$flint = 'oak_planks 8,iron_ingot 1,flint 1,cobblestone 3'; $start = 'oak_planks 10,stick 6,iron_ingot 7,iron_nugget 9,cobblestone 6,flint 1,wheat 9'
$bastion = 'white_wool 6,oak_planks 12,stick 6,iron_nugget 18,iron_ingot 6,gold_nugget 8,gold_block 2,gold_ingot 8,blackstone 6,carrot 1,obsidian 10,string 2'
$hand = 'oak_planks 4,string 12,nether_brick 8,glowstone_dust 8,blaze_rod 6,blaze_powder 6,ender_pearl 14,obsidian 10,crying_obsidian 6'
$fortress = 'white_wool 9,oak_planks 12,stick 6,string 3,crying_obsidian 6,glowstone 3,gold_ingot 8,obsidian 10,nether_bricks 4,iron_ingot 2,tripwire_hook 1,apple 1'
$axes = 'iron_axe,stone_axe'; $swords = 'iron_sword,stone_sword'
$want = @{ 'fns' = $flint, 'flint_and_steel'; 'pick' = $start, 'iron_pickaxe'; 'bucket' = $start, 'bucket'; 'axe' = $start, $axes; 'ingot-ow' = $start, 'iron_ingot'; 'bread' = $start, 'bread'; 'boat' = $start, 'oak_boat'
  'bricks' = $hand, 'nether_bricks'; 'wool' = $hand, 'white_wool'; 'stick' = $hand, 'stick'; 'glow' = $hand, 'glowstone'; 'powder' = $hand, 'blaze_powder'; 'eye' = $hand, 'ender_eye'
  'bed' = $bastion, 'white_bed'; 'garrot' = $bastion, 'golden_carrot'; 'ingot' = $bastion, 'iron_ingot'; 'axe-b' = $bastion, $axes; 'sword' = $bastion, $swords; 'ghelm' = $bastion, 'golden_helmet'
  'bow' = $fortress, 'bow'; 'anchor' = $fortress, 'respawn_anchor'; 'bed-f' = $fortress, 'white_bed'; 'gpick' = $fortress, 'golden_pickaxe'; 'gapple' = $fortress, 'golden_apple'; 'xbow' = $fortress, 'crossbow' }

function Quote([string]$s) { '"' + $s.Trim().Replace('\', '\\').Replace('"', '\"') + '"' }
$book = New-Object CraftBook $Data; $english = New-Object CraftBook $Data; $english.Load($Data, 'en_us')
$out = New-Object Collections.Generic.List[string]; $rows = $null; $tested = 0
function Close-Language { if ($script:rows) { $script:out.Add($script:head + '{' + ($script:rows -join ',') + '}}') } }
foreach ($line in [IO.File]::ReadAllLines("$PSScriptRoot\crafts.txt", $utf8)) {
  if ($line -match '^== (.+)$') {
    Close-Language; $p = $Matches[1].Split('|') | ForEach-Object { $_.Trim() }; $book.Load($Data, $p[0]); $rows = New-Object Collections.Generic.List[string]
    $head = '{"id":' + (Quote $p[0]) + ',"name":' + (Quote $book.Title()) + ',"by":' + (Quote $p[1]) + ',"sheet":' + (Quote $p[2]) + ',"about":' + (Quote $p[3]) + ',"crafts":'
  } elseif ($line -match '^([a-z-]+): (.+)$') {
    $item = $Matches[1]; $have, $ids = $want[$item]; $ids = $ids -split ','; $small = $have -eq $hand
    $found = foreach ($q in $Matches[2] -split ' ') {
      $shows = $book.Shows($have, $small, $q); $hit = @($shows | Where-Object { $ids -contains $_ }); $extra = @($shows | Where-Object { $ids -notcontains $_ }); $tested++
      if (-not $hit) { throw "$($book.Title()): '$q' does not find $item" }
      '[' + (Quote $q) + ',[' + (($hit | ForEach-Object { Quote $book.Name($_) }) -join ',') + '],[' + (($hit | ForEach-Object { Quote $english.Name($_) }) -join ',') + '],[' + (($extra | ForEach-Object { Quote $english.Name($_) }) -join ',') + ']]'
    }
    $rows.Add((Quote $item) + ':[' + (@($found) -join ',') + ']')
  }
}
Close-Language
# Searches that work the same in every language, because they look at item ids and hidden tool numbers.
foreach ($l in [IO.File]::ReadAllLines("$PSScriptRoot\crafts.txt", $utf8) | Where-Object { $_ -match '^== (\w+)' }) {
  $book.Load($Data, ($l -replace '^== (\w+).*', '$1'))
  foreach ($t in @(':_i', 'iron_ingot,gold_ingot'), @('+8', 'iron_axe,stone_axe'), @('+4', 'stone_sword')) { $s = @($book.Shows($bastion, $false, $t[0]) | Sort-Object) -join ','; if ($s -ne (@($t[1] -split ',' | Sort-Object) -join ',')) { throw "$l : $($t[0]) shows $s" } }
}
[IO.File]::WriteAllText([IO.Path]::GetFullPath("$PSScriptRoot\..\data\crafts.js"), "// Made by tools/build-crafts.ps1. Don't edit. Each search: [what you type, its name in that language, its English name, what else it shows].`nwindow.MCSR_CRAFTS = [`n" + ($out -join ",`n") + "`n];`n", $utf8)
Write-Output "$tested searches tested, $($out.Count) languages written"
