$ErrorActionPreference='Stop'
$dir=Join-Path $env:LOCALAPPDATA 'TMAutoFill'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$exe=Join-Path $dir 'ContextHost.exe'
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /reference:System.Web.Extensions.dll /reference:System.Windows.Forms.dll "/out:$exe" "$PSScriptRoot\ContextHost.cs"
if($LASTEXITCODE){throw 'Compilation failed'}
$manifest=Join-Path $dir 'tm_autofill.json'
$data=@{name='tm_autofill';description='Read the chosen TMAutoFill context';path=$exe;type='stdio';allowed_extensions=@('tmautofill@local')}
[IO.File]::WriteAllText($manifest,($data|ConvertTo-Json))
$key='HKCU:\Software\Mozilla\NativeMessagingHosts\tm_autofill'
New-Item -Path $key -Force | Out-Null
Set-Item -Path $key -Value $manifest
(Get-Item $key).GetValue('')
