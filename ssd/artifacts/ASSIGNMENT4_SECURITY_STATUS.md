# Assignment 4 Security Status

## 1) Static Application Security Testing (SAST)

- Tool used: ESLint with `eslint-plugin-security`.
- Config file added: `eslint.config.js`.
- Scan command:
  - `npx eslint src --format json --output-file artifacts/sast/eslint-security.json`
- Machine-readable output:
  - `artifacts/sast/eslint-security.json`
- Triage result:
  - Confirmed: 0
  - False Positive: 0
  - Accepted Risk: 0
  - Critical confirmed findings fixed: Yes (none reported by current run)

## 2) Secrets Detection

- Tool used: Gitleaks.
- Scan command:
  - `gitleaks dir . --report-format json --report-path artifacts/secrets/gitleaks.json`
- Machine-readable output:
  - `artifacts/secrets/gitleaks.json`
- Findings:
  - 4 `generic-api-key` detections from `artifacts/dast/Untitled Session.session.log`.
  - Value detected: `ZAP+WAITFOR+DELAY+` (testing payload string).
- Triage:
  - Marked as False Positive / Test Artifact (not active credential material).

## 3) DAST / API Security

- ZAP-based testing performed on local app target (`http://localhost:3000`).
- Rate-limit evidence file:
  - `artifacts/dast/rate-limit-check.txt`
- Existing DAST session/report artifacts:
  - `artifacts/dast/Untitled Session.session`
  - `artifacts/dast/Untitled Session.session.log`

## 4) Fuzzing

- Three fuzz input surfaces covered:
  - Registration CNIC field (form body)
  - Multipart filename handling
  - Registration JSON body
- Payload files (>=10 test cases each) with SQLi, command injection, XSS, boundary values, type confusion, path traversal:
  - `artifacts/fuzzing/login-username-payloads.txt`
  - `artifacts/fuzzing/file-upload-filename-payloads.txt`
  - `artifacts/fuzzing/api-json-body-payloads.jsonl`
- Execution script and logs:
  - `artifacts/fuzzing/run-fuzzing.ps1`
  - `artifacts/fuzzing/execution-log.md`

## 5) Hardening/Fixes Applied

- Added global handling for oversized request bodies and malformed JSON in `src/server.js`.
- Fixed logout cookie cleanup to match custom session cookie name (`sv.sid`) in `src/routes/authRoutes.js`.

