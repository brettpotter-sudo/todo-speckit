/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, syncTestDatabase } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe("Feature 2 — Todo List Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.body.token))
        .send({ name: "Groceries" });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        name: "Groceries",
        userId: user.body.userId,
      });
      expect(response.body.id).toEqual(expect.any(Number));

      const stored = await db.list.findByPk(response.body.id);
      expect(stored.userId).toBe(user.body.userId);
      expect(stored.name).toBe("Groceries");
    });

    it("User creates a list with an empty name", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.body.token))
        .send({ name: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "List name is required." });
      expect(await db.list.count()).toBe(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .post("/todo/lists")
        .set(auth(user.body.token))
        .send({ name: "a".repeat(101) });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "List name must be 100 characters or fewer." });
      expect(await db.list.count()).toBe(0);
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const user = await registerUser(app);
      await db.list.create({ name: "Work", userId: user.body.userId });
      await db.list.create({ name: "Personal", userId: user.body.userId });

      const response = await request(app).get("/todo/lists").set(auth(user.body.token));

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      await db.list.create({ name: "Secret Project", userId: userB.body.userId });
      await db.list.create({ name: "Groceries", userId: userA.body.userId });

      const response = await request(app).get("/todo/lists").set(auth(userA.body.token));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].name).toBe("Groceries");
      expect(response.body[0].userId).toBe(userA.body.userId);
      expect(response.body.some((list) => list.name === "Secret Project")).toBe(false);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const user = await registerUser(app);
      const list = await db.list.create({ name: "Groceries", userId: user.body.userId });

      const response = await request(app)
        .put(`/todo/lists/${list.id}`)
        .set(auth(user.body.token))
        .send({ name: "  Shopping  " });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: list.id,
        name: "Shopping",
        userId: user.body.userId,
      });

      const stored = await db.list.findByPk(list.id);
      expect(stored.name).toBe("Shopping");
    });

    it("User deletes a list", async () => {
      const user = await registerUser(app);
      const list = await db.list.create({ name: "Groceries", userId: user.body.userId });

      const response = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(auth(user.body.token));

      expect(response.status).toBe(200);
      expect(await db.list.findByPk(list.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const list = await db.list.create({ name: "Secret Project", userId: userB.body.userId });

      const response = await request(app)
        .put(`/todo/lists/${list.id}`)
        .set(auth(userA.body.token))
        .send({ name: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${list.id} not found.` });

      const stored = await db.list.findByPk(list.id);
      expect(stored.name).toBe("Secret Project");
    });

    it("User attempts to delete another user's list", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });
      const list = await db.list.create({ name: "Secret Project", userId: userB.body.userId });

      const response = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set(auth(userA.body.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${list.id} not found.` });
      expect(await db.list.findByPk(list.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const userA = await registerUser(app);

      const response = await request(app)
        .post("/todo/lists")
        .set(auth(userA.body.token))
        .send({ name: "Groceries", userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(userA.body.userId);
      expect(response.body.userId).not.toBe(999);

      const stored = await db.list.findByPk(response.body.id);
      expect(stored.userId).toBe(userA.body.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });
});
