# Serves the site at http://localhost:8080 for local testing. Only reachable from this computer.
param([int]$Port = 8080)
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\') + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.webp' = 'image/webp'; '.jpg' = 'image/jpeg'; '.png' = 'image/png' }
$skins = @{}; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$listener = New-Object Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "BetterAtRanked is running at http://localhost:$Port"
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    try {
      $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
      if (-not $rel) { $rel = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $rel))
      $type = $types[[IO.Path]::GetExtension($file)]
      if ($rel -match '^api/skin/([0-9a-f]{32})$') {
        # The same as functions/api/[[path]].js does online: ask Mojang which skin the player wears, and pass it on.
        $id = $Matches[1]
        if (-not $skins.ContainsKey($id)) {
          $profile = Invoke-RestMethod "https://sessionserver.mojang.com/session/minecraft/profile/$id" -TimeoutSec 10
          $worn = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($profile.properties[0].value)) | ConvertFrom-Json
          $skins[$id] = (New-Object Net.WebClient).DownloadData(($worn.textures.SKIN.url -replace '^http:', 'https:'))
        }
        $ctx.Response.ContentType = 'image/png'; $ctx.Response.Headers.Add('Cache-Control', 'max-age=3600'); $ctx.Response.OutputStream.Write($skins[$id], 0, $skins[$id].Length)
      } elseif ($type -and $file.StartsWith($root) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
        $bytes = [IO.File]::ReadAllBytes($file)
        $ctx.Response.ContentType = $type
        $ctx.Response.Headers.Add('Cache-Control', 'no-store')
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else { $ctx.Response.StatusCode = 404 }
    } catch { try { $ctx.Response.StatusCode = 404 } catch { } } finally { $ctx.Response.Close() }
  }
} finally { $listener.Stop() }
