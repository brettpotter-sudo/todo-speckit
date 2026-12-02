# API Reference

**Status:** current on this branch — Feature 1 auth and Feature 2 list CRUD.

Base path: `/todo` (see `backend/server.js`).

Authenticated routes require `Authorization: Bearer <token>`.

## Endpoints

| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| `GET` | `/todo/health` | No | Process health check |
| `POST` | `/todo/register` | No | Create an account and session |
| `POST` | `/todo/login` | No | Authenticate and return the session payload |
| `POST` | `/todo/logout` | Yes | Clear the current session token |
| `GET` | `/todo/lists` | Yes | Lists owned by `req.user.id`, ordered by name |
| `POST` | `/todo/lists` | Yes | Create a list owned by the caller |
| `PUT` | `/todo/lists/:listId` | Yes | Rename a list owned by the caller |
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller |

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

## Lists

`POST /todo/lists` accepts `{ "name": "Groceries" }`. Any `userId` in the body is ignored. It returns **201** with the list.

`GET /todo/lists` returns an array of lists for the caller, sorted by `name` ascending.

`PUT /todo/lists/:listId` accepts `{ "name": "Shopping" }` and returns **200** with the updated list.

`DELETE /todo/lists/:listId` returns **200** with the deleted list.

List JSON:

```json
{
  "id": 1,
  "name": "Groceries",
  "userId": 42,
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:00:00.000Z"
}
```

Names are trimmed. Empty names return **400** `{ "message": "List name is required." }`. Names longer than 100 characters return **400** `{ "message": "List name must be 100 characters or fewer." }`. A non-numeric `:listId` returns **400** `{ "message": "Invalid list id." }`. A missing or unowned list returns **404** `{ "message": "List with id=<id> not found." }`.

## Errors

`{ "message": "Human-readable explanation." }`

| Status | When |
|--------|------|
| `400` | Missing or invalid registration/login fields, duplicate username or email, blank or overlong list name, non-numeric list id |
| `401` | Invalid credentials, or missing, unknown, expired, or revoked token |
| `404` | List id is not owned by the caller |

## Provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session payload | Feature 1 |
| `GET /todo/lists` scoped read | Feature 1 |
| List create, rename, delete | Feature 2 |
