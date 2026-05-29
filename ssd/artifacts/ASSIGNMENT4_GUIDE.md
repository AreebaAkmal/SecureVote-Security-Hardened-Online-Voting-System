# Assignment 4 Execution Guide (Security Testing)

Use this checklist to complete the assignment on your own project and collect all required artifacts.

## 1) SAST (Semgrep)

You already have a Semgrep output file:
- `artifacts/sast/semgrep.json`

Re-run (recommended before submission):

```powershell
cd "c:\aleesha ishtiaq 23i2595\ssd"
semgrep scan --config p/javascript --json --output "artifacts\sast\semgrep.json" src
```

What to report:
- Finding ID
- Severity
- File/path
- Status: Confirmed / False Positive / Accepted Risk
- Remediation note

Current observation from your existing scan:
- `semgrep.json` currently shows 3 warnings in `src/server.js` related to session cookie settings (`domain`, `expires`, `secure`).
- No Critical findings are visible in that output.

## 2) Secrets Detection (Gitleaks)

You already have:
- `artifacts/secrets/gitleaks.json` (currently empty array `[]`)

Re-run:

```powershell
cd "c:\aleesha ishtiaq 23i2595\ssd"
gitleaks detect --source . --report-format json --report-path "artifacts\secrets\gitleaks.json"
```

If secrets are found:
- Rotate keys/tokens immediately.
- Remove exposed secrets from code/history.
- Add explanation in report.

## 3) DAST (OWASP ZAP preferred)

1. Start your app:

```powershell
cd "c:\aleesha ishtiaq 23i2595\ssd"
npm start
```

2. In ZAP:
- Set target URL (example: `http://localhost:3000`).
- Run Spider/AJAX Spider.
- Run Passive Scan.
- Run Active Scan on auth, forms, and API routes.
- Add authenticated context (valid test user credentials/session).
- Export full report to `artifacts/dast/zap-report.html`.

3. Manually verify at least 3 findings and capture screenshots:
- request/response evidence
- affected endpoint
- why it is valid

## 4) API Security Testing

If you have REST endpoints:
- Import OpenAPI/Postman collection into ZAP or Postman.
- Run automated checks.
- Test rate limiting with rapid requests:

```powershell
for ($i=1; $i -le 25; $i++) { curl.exe -s -o NUL -w "%{http_code}`n" "http://localhost:3000/login" }
```

Expected: after threshold, app should return 429 (or block/delay).

## 5) Fuzzing (Prepared Files)

Prepared payload files:
- `artifacts/fuzzing/login-username-payloads.txt`
- `artifacts/fuzzing/file-upload-filename-payloads.txt`
- `artifacts/fuzzing/api-json-body-payloads.jsonl`

Use them via ZAP Fuzzer, Burp Intruder, or custom scripts.
For each payload, record:
- endpoint/input field
- payload used
- status code
- response snippet/error
- result: Rejected / Sanitized / Accepted

Store logs in:
- `artifacts/fuzzing/execution-log.md`

## 6) Attack Categories Coverage (Must Include)

Your report must cover each category at least once:
- Injection
- Authentication Bypass
- Broken Authorization/IDOR
- XSS (reflected/stored/DOM)
- CSRF
- Sensitive Data Exposure
- Input Validation Bypass
- Security Misconfiguration

Tip: add one table row per category with test evidence and status.

## 7) Demo Video (10–20 min)

Record:
- brief architecture recap
- SAST + secrets outputs
- live DAST run snippets
- 3 manually verified findings
- fuzzing payload execution
- fixes/mitigations shown in code

All group members must speak.

## 8) Final Submission Structure

Suggested:

```text
artifacts/
  sast/semgrep.json
  secrets/gitleaks.json
  dast/zap-report.html
  fuzzing/
    login-username-payloads.txt
    file-upload-filename-payloads.txt
    api-json-body-payloads.jsonl
    execution-log.md
  screenshots/
    finding-1.png
    finding-2.png
    finding-3.png
report/
  assignment4-report.pdf
demo/
  assignment4-demo.mp4
```
