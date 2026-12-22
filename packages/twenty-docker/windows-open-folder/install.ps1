param([switch]$AllUsers)

$ErrorActionPreference = 'Stop'

if ($AllUsers) {
  $installFolder = Join-Path $env:ProgramFiles 'OpenFolderCRM'
  $protocolKey = 'HKLM:\SOFTWARE\Classes\openfoldercrm'
} else {
  $installFolder = Join-Path $env:LOCALAPPDATA 'OpenFolderCRM'
  $protocolKey = 'HKCU:\SOFTWARE\Classes\openfoldercrm'
}

$scriptPath = Join-Path $installFolder 'openfoldercrm.js'
$wscriptPath = Join-Path $env:SystemRoot 'System32\wscript.exe'

New-Item -ItemType Directory -Force -Path $installFolder | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'openfoldercrm.js') -Destination $scriptPath -Force

New-Item -Force -Path "$protocolKey\shell\open\command" | Out-Null
Set-Item -Path $protocolKey -Value 'URL:Open Folder CRM Protocol'
Set-ItemProperty -Path $protocolKey -Name 'URL Protocol' -Value ''
Set-Item -Path "$protocolKey\shell\open\command" -Value "`"$wscriptPath`" //Nologo `"$scriptPath`" `"%1`""

Write-Output "openfoldercrm:// installed: $scriptPath"
