# Data Model Reference

**Status:** current on this branch — users, sessions, and lists.

## `users`

| Field | Type | Rules |
|-------|------|-------|
| `id` | INTEGER PK | Auto-increment |
| `fName` | STRING | Required |
| `lName` | STRING | Required |
| `email` | STRING | Required, unique |
| `username` | STRING(100) | Required, unique; stored lowercase |
| `password` | STRING(255) | Required; bcrypt hash only; omitted by the default scope |
| `role` | STRING(20) | Required; default `worker` |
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
| `name` | STRING(100) | Required |
| `userId` | INTEGER FK | Required; references `users.id` |
| `createdAt` / `updatedAt` | DATE | Sequelize timestamps |

Read path only in Feature 1. Create, update, and delete arrive with Feature 2.

## Associations

- `User hasMany Session` / `Session belongsTo User` (`userId`)
- `User hasMany List` / `List belongsTo User` (`userId`)

## Provenance

| Area | Introduced |
|------|------------|
| `users`, `sessions` | Feature 1 |
| `lists` (read model) | Feature 1 |
