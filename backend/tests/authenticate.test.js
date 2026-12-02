/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, syncTestDatabase } from "./helpers.js";

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const registered = await registerUser(app);

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${registered.body.token}`);

      expect(registered.body.token).toEqual(expect.any(String));
      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it("Protected API request succeeds with a valid session", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const ownList = await db.list.create({ name: "User A list", userId: userA.body.userId });
      await db.list.create({ name: "User B list", userId: userB.body.userId });

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].id).toBe(ownList.id);
      expect(response.body[0].userId).toBe(userA.body.userId);
      expect(response.body[0].name).toBe("User A list");
    });

    it("Expired or invalid session token", async () => {
      const registered = await registerUser(app);
      await db.session.update(
        { expirationDate: new Date(Date.now() - 60 * 1000) },
        { where: { userId: registered.body.userId } }
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${registered.body.token}`);

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/i);

      const invalid = await request(app)
        .get("/todo/lists")
        .set("Authorization", "Bearer not-a-real-token");

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });
});
