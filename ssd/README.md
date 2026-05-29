# Secure Voting System (SSD Project)

This project is a Node.js and Express based secure voting application.
It provides voter and admin workflows, protected authentication, and security-focused middleware.

## Features

- Role-based flow for voters and admins
- Session-based authentication
- CSRF protection for forms
- Security headers with Helmet
- Request rate limiting
- Encrypted vote handling and security logging

## Tech Stack

- Node.js
- Express
- SQLite
- EJS templates

## Project Structure

- `src/server.js` - app bootstrap and middleware setup
- `src/routes/` - route handlers
- `src/services/` - business and security services
- `docs/` - design, UML, and threat model docs

## Getting Started

1. Install dependencies:

   `npm install`

2. Create a local environment file:

   Copy `.env.example` to `.env` and update secrets.

3. Run in development mode:

   `npm run dev`

4. Open:

   `http://localhost:3000`

## Available Scripts

- `npm run dev` - run server with watch mode
- `npm start` - run server normally
- `npm run audit:deps` - run dependency security audit

## Important Note

Before production deployment, set strong values for:
`SESSION_SECRET`, `VOTE_SECRET`, and `ADMIN_PASSWORD`.
