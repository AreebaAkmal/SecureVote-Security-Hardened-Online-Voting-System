# Threat Model (Secure Voting System)

## Scope
- Authentication and session flow
- Admin election management actions
- Vote casting, storage, and result viewing
- Audit trail and operational logging

## Assets
- User identities (CNIC, names)
- Password hashes
- Session cookies
- Election, candidate, and vote records
- Audit logs and security events

## Trust Boundaries
- Browser <-> Web server
- Web server <-> SQLite database
- Authenticated voter <-> admin-only operations

## Primary Threats
- Credential stuffing and brute force on login
- Session fixation and session hijacking
- CSRF on state-changing routes
- XSS via user-controlled inputs
- SQL injection in DB operations
- IDOR and privilege escalation to admin paths
- Data disclosure in transit and verbose errors
- Abuse of unsupported file upload content types

## Controls Implemented
- Input validation and sanitization for auth and admin forms
- Parameterized SQL queries using bound placeholders
- Password hashing with Argon2id (bcrypt migration support)
- OTP second factor for login (MFA)
- Auth rate limiting on login, OTP verify, and password change
- Session hardening (`httpOnly`, `sameSite=strict`, timeout, rolling)
- Session regeneration on successful OTP verification
- CSRF protection with tokenized forms (`csurf`)
- CSP and secure headers via Helmet
- HTTPS redirect + HSTS in production
- Generic user-facing errors and structured security logs
- Vote payload encryption (AES-256-GCM) before storage
- File upload blocking (`multipart/form-data` rejected)

## Residual Risks
- SQLite file itself is not transparently full-disk encrypted by app logic
- Client-side devtools blocking is bypassable and not a hard security boundary
- Production deployment still depends on secure reverse proxy/TLS setup

## Operational Recommendations
- Always set strong `SESSION_SECRET`, `VOTE_SECRET`, and `ADMIN_PASSWORD`
- Run `npm run audit:deps` in CI/CD
- Rotate admin password on first deployment
- Restrict server file and process permissions at OS level
