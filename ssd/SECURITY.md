# Security Documentation

This file provides a quick security overview for the Secure Voting System.

## Implemented Controls

- Password hashing and secure authentication flow
- Session hardening (`httpOnly`, `sameSite`, timeout, regeneration)
- CSRF protection for state-changing requests
- Helmet security headers and production HSTS
- Basic abuse protection through rate limiting
- Structured security logging
- Secure handling of vote-related sensitive data

## Existing Detailed Security Docs

For more detail, see:

- `docs/threat-model.md`

## Deployment Security Checklist

- Use HTTPS in production
- Configure strong `SESSION_SECRET`
- Configure strong `VOTE_SECRET`
- Configure a strong `ADMIN_PASSWORD`
- Restrict database and app file permissions
- Regularly run `npm run audit:deps`

## Reporting Security Issues

If you discover a security issue, report it privately to the project maintainers.
Do not disclose sensitive vulnerabilities publicly before they are patched.
