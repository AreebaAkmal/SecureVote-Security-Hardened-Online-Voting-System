# Secure Software Design - Assignment 4 Report

## 1. Executive Summary
- Project tested:
- Testing dates:
- Total findings:
- Critical/High/Medium/Low counts:
- Overall risk posture:

## 2. Testing Scope and Methodology
- Components tested:
- Environment (local/staging):
- Tools used:
  - SAST:
  - Secrets scan:
  - DAST:
  - API tests:
  - Fuzzing:

## 3. SAST Results
| Finding ID | Severity | File/Location | Description | Status (Confirmed/FP/Accepted Risk) | Remediation Status |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

## 4. Secrets Detection Results
- Tool output summary:
- Number of exposed secrets:
- Actions taken (rotation/removal/history cleanup):

## 5. DAST Results
| Severity | Endpoint | Finding | Evidence (Screenshot) | Remediation |
|---|---|---|---|---|
|  |  |  |  |  |

## 6. Fuzzing Results

### 6.1 Input Surface 1: Login Username
- Payload file: `artifacts/fuzzing/login-username-payloads.txt`
- Interesting responses:

| Payload | Endpoint | Status Code | Response Behavior | Outcome (Rejected/Sanitized/Accepted) |
|---|---|---|---|---|
|  |  |  |  |  |

### 6.2 Input Surface 2: File Upload Filename
- Payload file: `artifacts/fuzzing/file-upload-filename-payloads.txt`
- Interesting responses:

| Payload | Endpoint | Status Code | Response Behavior | Outcome (Rejected/Sanitized/Accepted) |
|---|---|---|---|---|
|  |  |  |  |  |

### 6.3 Input Surface 3: API JSON Body
- Payload file: `artifacts/fuzzing/api-json-body-payloads.jsonl`
- Interesting responses:

| Payload | Endpoint | Status Code | Response Behavior | Outcome (Rejected/Sanitized/Accepted) |
|---|---|---|---|---|
|  |  |  |  |  |

## 7. Attack Coverage Matrix
| Attack Category | Test Performed | Result (Passed/Failed/NA) | Evidence |
|---|---|---|---|
| Injection Attacks |  |  |  |
| Authentication Bypass |  |  |  |
| Broken Authorization / IDOR |  |  |  |
| Cross-Site Scripting (XSS) |  |  |  |
| CSRF |  |  |  |
| Sensitive Data Exposure |  |  |  |
| Input Validation Bypass |  |  |  |
| Security Misconfiguration |  |  |  |

## 8. Reflection
- What worked well:
- What surprised the team:
- What would be improved next time:

## 9. Appendices
- Full raw tool outputs
- Payload files
- Screenshots
- DAST export report
