# Behavior & Rules Reference

**Living snapshot** of product rules currently enforced.

| Rule | Enforcement | Introduced |
|------|-------------|------------|
| Sign-in is username + password. Username is trimmed and stored/compared lowercase. | `auth.controller` login/register | Feature 1 |
| Registration requires first name, last name, email, username, and password. | Register API and register form | Feature 1 |
| Email must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`. Empty email: **"Email is required."** Invalid format: **"Enter a valid email address."** | `emailRules` on the register form; same checks on the register API | Feature 1 |
| Password minimum length is 8 characters. Message: **"Password must be at least 8 characters."** | Register API and register form | Feature 1 |
| Confirm password must match. Message: **"Passwords do not match."** | Register form | Feature 1 |
| Passwords are bcrypt hashes (`SALT_ROUNDS = 10`) and are never returned by the API. | `auth.controller`; User `defaultScope` | Feature 1 |
| Duplicate username → `400` **"Username is already taken."** Duplicate email → `400` **"Email is already registered."** | Register API | Feature 1 |
| Unknown username or wrong password → `401` **"Invalid username or password."** | Login API; login page `v-alert` | Feature 1 |
| New users receive role `worker`. | User model default; register create | Feature 1 |
| Sessions last 24 hours. Login reuses a non-expired, non-revoked session for that user. | Session row + JWT `expiresIn: 86400` | Feature 1 |
| Protected routes require `Authorization: Bearer <token>` that matches a non-expired session. Otherwise `401` with an **Unauthorized** message. | `authenticate` | Feature 1 |
| Logout clears the session token, removes `localStorage` key `user`, and sends the user to login. | Logout API; profile menu **Log out** | Feature 1, Feature 4 |
| The client stores the login/register payload in `localStorage` key `user` and sends its token on later API calls. A `401` clears `user` and redirects to login. | `Utils.setStore`; axios interceptors | Feature 1 |
| Guests can open login and register only. Any other route redirects to login. A signed-in user who opens login or register is sent home. | `router.beforeEach` | Feature 1 |
| `GET /todo/lists` returns only rows with `userId = req.user.id`, ordered by name. | `list.controller.findAll` | Feature 1, Feature 2 |
| List create ignores a client `userId` and stores `req.user.id`. Rename and delete use `getAccessibleListOrNull`. Another user's list returns **404** `List with id=<id> not found.` | `list.controller`; `authorization.js` | Feature 2 |
| List names are trimmed. Blank: **"List name is required."** Longer than 100 characters: **"List name must be 100 characters or fewer."** | Create and rename API; dashboard name field | Feature 2 |
| The home route is the lists dashboard: heading **My Lists**, **+ New List**, edit and delete icon actions, empty copy **"No lists yet. Create your first list."** | `Dashboard.vue` | Feature 2 |
| `MenuBar` is hidden on login and register. The app bar has a user icon and no **Sign out** button. The dropdown shows full name, username, email, **Edit Profile**, and **Log out**. | `MenuBar.vue`; `App.vue` | Feature 2, Feature 4 |
| Profile edits are limited to the signed-in user. Names and email are trimmed; username is stored lowercase. Optional password is hashed with bcrypt. The response never includes the hash. `role` is not editable. | `user.controller`; `getAccessibleUserOrNull` | Feature 4 |
| After a successful profile save, `localStorage` key `user` keeps its token and stores the new name, username, and email. A `user-logged-in` event refreshes the menu. | `MenuBar.vue` | Feature 4 |
| Each list row has **View items for {name}**. **+ Add Item** exists only inside that list's items dialog. | `Dashboard.vue` | Feature 3 |
| New todos are incomplete. Titles are trimmed. Blank: **"Todo title is required."** Longer than 255 characters: **"Todo title must be 255 characters or fewer."** | Todo API; add and edit item forms | Feature 3 |
| Todo reads are scoped to the caller and parent list. Results are incomplete first, then `createdAt`, then `id`. | `todo.controller.findAll` | Feature 3 |
| Create ignores client `userId`, `listId`, and `completed`. Another user's list or todo returns **404**. | `todo.controller`; `getAccessibleTodoOrNull` | Feature 3 |
| Deleting a list deletes its todos. | List `hasMany` Todo `onDelete: CASCADE` | Feature 3 |
| Completed todo titles are struck through. An empty items dialog says **"No todos in this list yet."** | `Dashboard.vue` | Feature 3 |

## Provenance

| Area | Introduced |
|------|------------|
| Auth, session, route guard | Feature 1 |
| List read isolation | Feature 1 |
| List create, rename, delete, dashboard, menu bar | Feature 2 |
| Todos, items dialog, list delete cascade | Feature 3 |
| Profile dropdown, edit dialog, logout entry point | Feature 4 |
