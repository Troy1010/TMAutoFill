# Run only if Firefox reports a 403 after loading TMAutoFill.
$ErrorActionPreference = 'Stop'
$origin = (Read-Host 'Paste the Firefox origin shown under Context & connection').Trim()
if ($origin -notmatch '^moz-extension://[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$') { throw 'Expected a single Firefox extension origin.' }
$old = [Environment]::GetEnvironmentVariable('OLLAMA_ORIGINS','User')
if (!$old) { $old = [Environment]::GetEnvironmentVariable('OLLAMA_ORIGINS','Machine') }
$origins = @($old -split ',' | Where-Object { $_ })
if ($origin -notin $origins) {
 [Environment]::SetEnvironmentVariable('OLLAMA_ORIGINS', (($origins + $origin) -join ','), 'User')
}
Write-Host 'Quit Ollama via its tray icon and reopen it from Start. Then retry.'
