# API Reference

**Status:** current on this branch — Feature 1 auth and the authenticated list read used to prove session scope.

Base path: `/todo` (see `backend/server.js`).

Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create an account and session |
| `POST` | `/todo/login` | No | Authenticate and return the session payload |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id` only |

## Auth payload

`POST /todo/register` returns **201**. `POST /todo/login` returns **200**. Both send flat JSON:

```json
{
  "userId": 1,
  "username": "jdoe",
  "email": "jdoe@example.com",
  "fName": "Jane",
  "lName": "Doe",
  "role": "worker",
  "token": "<jwt>"
}
```

The password hash is never included.

`POST /todo/logout` returns **200** `{ "message": "Signed out." }` and stores an empty token on that session row.

## Errors

`{ "message": "Human-readable explanation." }`

| Status | When |
|--------|------|
| `400` | Missing or invalid registration/login fields, duplicate username or email |
| `401` | Invalid credentials, or missing, unknown, expired, or revoked token |

## Provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session payload | Feature 1 |
| `GET /todo/lists` scoped read | Feature 1 (isolation proof; list create/update/delete is Feature 2) |
