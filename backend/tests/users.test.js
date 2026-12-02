/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";
import { registerUser, syncTestDatabase } from "./helpers.js";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const profileBody = (overrides = {}) => ({
  fName: "Janet",
  lName: "Doe",
  email: "janet@example.com",
  username: "janet",
  ...overrides,
});

describe("Feature 4 — User Profile Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set(auth(user.body.token))
        .send(profileBody({ password: "newpassword123", role: "admin" }));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.body.userId,
        fName: "Janet",
        lName: "Doe",
        email: "janet@example.com",
        username: "janet",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
      expect(JSON.stringify(response.body)).not.toMatch(/\$2[aby]\$/);

      const stored = await db.user.unscoped().findByPk(user.body.userId);
      expect(stored.fName).toBe("Janet");
      expect(stored.role).toBe("worker");
      expect(await bcrypt.compare("newpassword123", stored.password)).toBe(true);
    });

    it("User fetches their own profile", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .get(`/todo/users/${user.body.userId}`)
        .set(auth(user.body.token));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.body.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const response = await request(app)
        .get(`/todo/users/${userB.body.userId}`)
        .set(auth(userA.body.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.body.userId} not found.` });
    });

    it("User attempts to update another user's profile", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const response = await request(app)
        .put(`/todo/users/${userB.body.userId}`)
        .set(auth(userA.body.token))
        .send(profileBody({ fName: "Hijacked" }));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.body.userId} not found.` });

      const stored = await db.user.findByPk(userB.body.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Unauthenticated profile API request", async () => {
      const response = await request(app).get("/todo/users/1");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });

    it("Profile update rejects a password that is too short", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set(auth(user.body.token))
        .send({ password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("Profile update rejects missing required fields", async () => {
      const user = await registerUser(app);

      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set(auth(user.body.token))
        .send(profileBody({ fName: "   " }));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(user.body.userId);
      expect(stored.fName).toBe("Jane");
      expect(stored.email).toBe("jdoe@example.com");
    });

    it("Profile update rejects a duplicate username", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "userb@example.com",
      });

      const response = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(auth(userA.body.token))
        .send(
          profileBody({
            username: "userb",
            email: "usera@example.com",
            fName: "Jane",
            lName: "Doe",
          })
        );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });

      const storedB = await db.user.findByPk(userB.body.userId);
      expect(storedB.username).toBe("userb");
    });

    it("Profile update rejects a duplicate email", async () => {
      const userA = await registerUser(app, {
        username: "usera",
        email: "usera@example.com",
      });
      const userB = await registerUser(app, {
        username: "userb",
        email: "b@example.com",
      });

      const response = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set(auth(userA.body.token))
        .send(
          profileBody({
            email: "b@example.com",
            username: "usera",
            fName: "Jane",
            lName: "Doe",
          })
        );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });

      const storedB = await db.user.findByPk(userB.body.userId);
      expect(storedB.email).toBe("b@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const response = await request(app).put("/todo/users/1").send(profileBody());

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });
});
