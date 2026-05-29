# Configuration Files

This document explains the configuration files used in this project.

## Environment Files

- `.env.example` - template of required environment variables
- `.env` - your local runtime configuration (create this manually, do not commit)

## Required Environment Variables

- `NODE_ENV` - runtime mode (`development` or `production`)
- `PORT` - HTTP server port (default is `3000`)
- `SESSION_SECRET` - secret key for session signing
- `VOTE_SECRET` - secret key used for vote-related encryption logic
- `ADMIN_PASSWORD` - initial/admin credential used by admin flow

## Setup Steps

1. Copy `.env.example` to `.env`
2. Replace placeholder values with strong secrets
3. Restart the server after changes

## Security Guidance

- Never commit `.env` to version control
- Use long random values for secrets
- Rotate secrets if they are exposed
