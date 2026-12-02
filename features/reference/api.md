# API Reference

**Status:** current on this branch — auth, lists, todos, and profile.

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
| `DELETE` | `/todo/lists/:listId` | Yes | Delete a list owned by the caller, and its todos |
| `GET` | `/todo/lists/:listId/todos` | Yes | Todos in an owned list |
| `POST` | `/todo/lists/:listId/todos` | Yes | Add a todo to an owned list |
| `PUT` | `/todo/todos/:id` | Yes | Update an owned todo's title and/or completed flag |
| `DELETE` | `/todo/todos/:id` | Yes | Delete an owned todo |
| `GET` | `/todo/users/:id` | Yes | Fetch the signed-in user's own profile |
| `PUT` | `/todo/users/:id` | Yes | Update the signed-in user's own profile |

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

Names are trimmed. Empty names return **400** `{ "message": "List name is required." }`. Names longer than 100 characters return **400** `{ "message": "List name must be 100 characters or fewer." }`. A non-numeric `:listId` returns **400** `{ "message": "Invalid list id." }`. A missing or unowned list returns **404** `{ "message": "List with id=<id> not found." }`. Deleting a list also deletes its todos.

## Todos

`POST /todo/lists/:listId/todos` accepts `{ "title": "Buy milk" }`. Client `userId`, `listId`, and `completed` values are ignored. The todo is owned by the caller, attached to the route's list, and stored with `completed: false`. It returns **201**.

`GET /todo/lists/:listId/todos` returns that list's todos for the caller, incomplete first, then by `createdAt` ascending, then `id`.

`PUT /todo/todos/:id` accepts `{ "title": "Buy oat milk" }`, `{ "completed": true }`, or both. It returns **200**. `listId` and `userId` in the body are ignored.

`DELETE /todo/todos/:id` returns **200** with the deleted todo.

Todo JSON:

```json
{
  "id": 10,
  "listId": 1,
  "title": "Buy milk",
  "completed": false,
  "userId": 42,
  "createdAt": "2026-07-02T12:05:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

Titles are trimmed. An empty title returns **400** `{ "message": "Todo title is required." }`. A title longer than 255 characters returns **400** `{ "message": "Todo title must be 255 characters or fewer." }`. A non-numeric todo id returns **400** `{ "message": "Invalid todo id." }`. An unowned parent list returns **404** `{ "message": "List with id=<id> not found." }`. An unowned todo returns **404** `{ "message": "Todo with id=<id> not found." }`.

## Profile

`GET /todo/users/:id` and `PUT /todo/users/:id` succeed only when `:id` is the caller. Any other id returns **404** `{ "message": "User with id=<id> not found." }`. A non-numeric id returns **400** `{ "message": "Invalid user id." }`.

`PUT` accepts first name, last name, email, and username. `password` is optional; a blank password leaves the current hash unchanged. A non-blank password shorter than 8 characters returns **400** `{ "message": "Password must be at least 8 characters." }` before the other field checks. A missing first name returns **400** `{ "message": "First name is required." }`. Duplicate username and email use the same messages as registration. `role` in the body is ignored.

The profile response is **200** and never includes `password`:

```json
{
  "id": 42,
  "fName": "Jane",
  "lName": "Doe",
  "email": "jane@example.com",
  "username": "jdoe",
  "role": "worker",
  "createdAt": "2026-07-02T12:00:00.000Z",
  "updatedAt": "2026-07-02T12:05:00.000Z"
}
```

## Errors

`{ "message": "Human-readable explanation." }`

| Status | When |
|--------|------|
| `400` | Missing or invalid registration/login fields, duplicate username or email, blank or overlong list name or todo title, non-numeric list or todo id |
| `401` | Invalid credentials, or missing, unknown, expired, or revoked token |
| `404` | List, todo, or profile id is not owned by the caller |

## Provenance

| Area | Introduced |
|------|------------|
| Register, login, logout, session payload | Feature 1 |
| `GET /todo/lists` scoped read | Feature 1 |
| List create, rename, delete | Feature 2 |
| Todo create, read, update, delete | Feature 3 |
| Own-profile read and update | Feature 4 |
