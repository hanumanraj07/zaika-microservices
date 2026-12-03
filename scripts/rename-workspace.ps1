param([string]$NewName = 'Zaika')
$ErrorActionPreference = 'Stop'
$workspace = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$parent = Split-Path -Parent $workspace
if ($NewName -notmatch '^[A-Za-z0-9_-]+$') { throw 'Use a simple directory name.' }
$target = Join-Path $parent $NewName
if ((Split-Path -Parent $target) -ne $parent) { throw 'Target must stay in the same parent directory.' }
if ($workspace -eq $target) { Write-Output 'Workspace already has that name.'; exit 0 }
if (Test-Path -LiteralPath $target) { throw 'Destination already exists. Nothing was moved.' }
Set-Location -LiteralPath $parent
Rename-Item -LiteralPath $workspace -NewName $NewName
Write-Output "Workspace renamed to $target. Reopen that folder in your editor."
