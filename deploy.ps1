# Publishes the latest commit to GitHub Pages.
# Pushes only the gh-pages branch: a clean copy of the site, no dev history, no personal email.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$idx = Join-Path $env:TEMP 'souq-deploy-index'
if (Test-Path $idx) { Remove-Item $idx }
$env:GIT_INDEX_FILE = $idx
git read-tree HEAD
git rm -q --cached -r --ignore-unmatch .claude server.ps1 deploy.ps1 | Out-Null

# Custom domain: added only once its DNS points to GitHub Pages, so the github.io link never breaks.
# (After that, souq-app.github.io/souq redirects to the domain automatically.)
$domain = 'www.souq-app.com'
$dnsReady = $false
try {
  $recs = Resolve-DnsName $domain -Server 8.8.8.8 -ErrorAction Stop
  $dnsReady = [bool]($recs | Where-Object { $_.NameHost -eq 'souq-app.github.io' })
} catch { }
if ($dnsReady) {
  $blob = $domain | git hash-object -w --stdin
  git update-index --add --cacheinfo "100644,$blob,CNAME"
  Write-Host "Custom domain on: $domain"
} else {
  Write-Host "Custom domain waiting for DNS ($domain) - site stays on souq-app.github.io/souq"
}
$tree = git write-tree
Remove-Item Env:GIT_INDEX_FILE
Remove-Item $idx

$env:GIT_AUTHOR_NAME = 'Souq'; $env:GIT_AUTHOR_EMAIL = 'souq@users.noreply.github.com'
$env:GIT_COMMITTER_NAME = 'Souq'; $env:GIT_COMMITTER_EMAIL = 'souq@users.noreply.github.com'

$parent = git rev-parse -q --verify refs/heads/gh-pages 2>$null
if ($parent -and (git rev-parse "$parent^{tree}") -eq $tree) {
  Write-Host 'Nothing new to publish'
} else {
  $msg = 'Deploy ' + (Get-Date -Format 'yyyy-MM-dd HH:mm')
  $c = if ($parent) { git commit-tree $tree -p $parent -m $msg } else { git commit-tree $tree -m $msg }
  git update-ref refs/heads/gh-pages $c
}

if (git remote) { git push origin gh-pages } else { Write-Host 'No remote yet - add the GitHub repo first' }
