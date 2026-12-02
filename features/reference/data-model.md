# Data Model Reference

**Status:** current on this branch — users, sessions, lists, and todos.

## `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored lowercase |
| `password` | STRING(255) | Required; bcrypt hash only; omitted by the default scope and profile responses. Profile update changes it only when a new password is sent |
| `role` | STRING(20) | Required; default `worker`; not changed by profile update |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

## `sessions`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `token` | STRING(512) | Required; empty string after logout |
| `email` | STRING | Required |
| `expirationDate` | DATE | Required; 24 hours from creation |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

## `lists`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `name` | STRING(100) | Required; trimmed; max 100 characters |
| `userId` | INTEGER FK | Required; references `users.id`; set from the session on create and never changed |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

Ownership is fixed at create. Reads, renames, and deletes include `userId` from the session. Deleting a list deletes its todos.

## `todos`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `listId` | INTEGER FK | Required; references `lists.id`; cascade when the list is deleted |
| `title` | STRING(255) | Required; trimmed; max 255 characters |
| `completed` | BOOLEAN | Required; default `false` |
| `userId` | INTEGER FK | Required; references `users.id`; set from the session on create |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

A todo stays on its original list and user. Reads, updates, and deletes include `userId` from the session.

## Associations

- `User hasMany Session` / `Session belongsTo User` (`userId`)
- `User hasMany List` / `List belongsTo User` (`userId`)
- `List hasMany Todo` / `Todo belongsTo List` (`listId`, on delete cascade)
- `User hasMany Todo` / `Todo belongsTo User` (`userId`)

## Provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1; profile update in Feature 4 |
| `lists` | Feature 1 read model; Feature 2 create, rename, delete |
| `todos` | Feature 3 |
