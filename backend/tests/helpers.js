import request from "supertest";
import db from "../app/models/index.js";

/** Sync schema for tests. */
export const syncTestDatabase = async () => {
  await db.sequelize.sync({ force: true });
};

export const validRegistration = (overrides = {}) => ({
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  password: "password123",
  ...overrides,
});

export const registerUser = async (app, overrides = {}) => {
  return request(app).post("/todo/register").send(validRegistration(overrides));
};
