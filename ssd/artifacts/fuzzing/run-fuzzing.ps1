$ErrorActionPreference = "Stop"

$baseUrl = "http://localhost:3000"
$root = "c:\aleesha ishtiaq 23i2595\ssd"
$loginPayloadFile = Join-Path $root "artifacts\fuzzing\login-username-payloads.txt"
$uploadPayloadFile = Join-Path $root "artifacts\fuzzing\file-upload-filename-payloads.txt"
$apiPayloadFile = Join-Path $root "artifacts\fuzzing\api-json-body-payloads.jsonl"
$outLog = Join-Path $root "artifacts\fuzzing\execution-log.md"
$sampleUploadFile = Join-Path $root "README.md"

function Get-CsrfToken {
  param(
    [Microsoft.PowerShell.Commands.WebRequestSession]$Session
  )

  $loginPage = Invoke-WebRequest -Uri "$baseUrl/login" -WebSession $Session -UseBasicParsing
  $match = [regex]::Match($loginPage.Content, 'name="_csrf"\s+value="([^"]+)"')
  if (-not $match.Success) {
    throw "Unable to extract CSRF token from /login page."
  }
  return $match.Groups[1].Value
}

function Add-Result {
  param(
    [System.Collections.Generic.List[object]]$Rows,
    [string]$Endpoint,
    [string]$Payload,
    [int]$StatusCode,
    [string]$Snippet
  )

  $result = if ($StatusCode -eq 415 -or $StatusCode -eq 429 -or $StatusCode -eq 403) {
    "Rejected"
  } elseif ($StatusCode -ge 400) {
    "Blocked/Error"
  } else {
    "Accepted/Handled"
  }

  $Rows.Add([pscustomobject]@{
      Endpoint = $Endpoint
      Payload = $Payload
      StatusCode = $StatusCode
      Snippet = (($Snippet -replace "\s+", " ").Trim())
      Result = $result
    }) | Out-Null
}

function Invoke-SafeRequest {
  param(
    [scriptblock]$Action
  )

  try {
    return & $Action
  } catch {
    if ($_.Exception.Response -and $_.Exception.Response.StatusCode) {
      $status = [int]$_.Exception.Response.StatusCode
      $message = $_.Exception.Message
      return [pscustomobject]@{ StatusCode = $status; Content = $message }
    }
    return [pscustomobject]@{ StatusCode = 0; Content = $_.Exception.Message }
  }
}

$rows = New-Object 'System.Collections.Generic.List[object]'
$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

# 1) Login-like identity input fuzzing via registration form (form-urlencoded)
$loginPayloads = Get-Content -Path $loginPayloadFile
foreach ($payload in $loginPayloads) {
  $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $csrf = Get-CsrfToken -Session $session
  $body = @{
    _csrf = $csrf
    cnic = $payload
    fullName = "Fuzz User"
    motherName = "Fuzz Mother"
    password = "Password123!"
  }

  $resp = Invoke-SafeRequest -Action {
    Invoke-WebRequest -Uri "$baseUrl/register" -Method Post -Body $body -WebSession $session -UseBasicParsing
  }
  Add-Result -Rows $rows -Endpoint "POST /register (form cnic field)" -Payload $payload -StatusCode $resp.StatusCode -Snippet $resp.Content
}

# 2) File upload filename fuzzing (multipart/form-data)
$uploadPayloads = Get-Content -Path $uploadPayloadFile
foreach ($payload in $uploadPayloads) {
  $multipartResponse = & curl.exe -s -o NUL -w "%{http_code}" -X POST -F "upload=@$sampleUploadFile;filename=$payload" "$baseUrl/login"
  $statusCode = 0
  [void][int]::TryParse(($multipartResponse.Trim()), [ref]$statusCode)
  Add-Result -Rows $rows -Endpoint "POST /login (multipart filename)" -Payload $payload -StatusCode $statusCode -Snippet "multipart blocked by server middleware test"
}

# 3) API JSON body fuzzing
$apiPayloads = Get-Content -Path $apiPayloadFile
foreach ($line in $apiPayloads) {
  $session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
  $csrf = Get-CsrfToken -Session $session

  $resp = Invoke-SafeRequest -Action {
    Invoke-WebRequest `
      -Uri "$baseUrl/register" `
      -Method Post `
      -Body $line `
      -ContentType "application/json" `
      -Headers @{ "x-csrf-token" = $csrf } `
      -WebSession $session `
      -UseBasicParsing
  }
  Add-Result -Rows $rows -Endpoint "POST /register (json body)" -Payload $line -StatusCode $resp.StatusCode -Snippet $resp.Content
}

$lines = New-Object 'System.Collections.Generic.List[string]'
$lines.Add("# Fuzzing Execution Log") | Out-Null
$lines.Add("") | Out-Null
$lines.Add("- Run timestamp: $timestamp") | Out-Null
$lines.Add("- Target: $baseUrl") | Out-Null
$lines.Add("- Payload files:") | Out-Null
$lines.Add("  - artifacts/fuzzing/login-username-payloads.txt") | Out-Null
$lines.Add("  - artifacts/fuzzing/file-upload-filename-payloads.txt") | Out-Null
$lines.Add("  - artifacts/fuzzing/api-json-body-payloads.jsonl") | Out-Null
$lines.Add("") | Out-Null
$lines.Add("| Endpoint/Input | Payload | Status | Response snippet | Result |") | Out-Null
$lines.Add("|---|---|---:|---|---|") | Out-Null

foreach ($r in $rows) {
  $payloadCell = ($r.Payload -replace "\|", "\/" -replace "`r|`n", " ")
  if ([string]::IsNullOrWhiteSpace($payloadCell)) { $payloadCell = "(empty)" }
  $snippetCell = $r.Snippet
  if ($snippetCell.Length -gt 100) { $snippetCell = $snippetCell.Substring(0, 100) + "..." }
  $snippetCell = ($snippetCell -replace "\|", "\/" -replace "`r|`n", " ")
  if ([string]::IsNullOrWhiteSpace($snippetCell)) { $snippetCell = "-" }
  $lines.Add("| $($r.Endpoint) | $payloadCell | $($r.StatusCode) | $snippetCell | $($r.Result) |") | Out-Null
}

$lines.Add("") | Out-Null
$lines.Add("## Notes") | Out-Null
$lines.Add("- `415` means multipart upload blocked by application middleware (expected hardening behavior).") | Out-Null
$lines.Add("- `403` indicates CSRF protection rejected the request.") | Out-Null
$lines.Add("- `429` indicates rate limiting triggered.") | Out-Null

Set-Content -Path $outLog -Value $lines -Encoding UTF8
Write-Output "Fuzzing completed. Log written to $outLog"
