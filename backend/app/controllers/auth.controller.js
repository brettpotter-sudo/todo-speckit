import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import db from "../models/index.js";
import authConfig from "../config/auth.config.js";
import logger from "../config/logger.js";

const SALT_ROUNDS = 10;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const exports = {};

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const sessionPayload = (user, token) => ({
  userId: user.id,
  username: user.username,
  email: user.email,
  fName: user.fName,
  lName: user.lName,
  role: user.role,
  token,
});

const issueSession = async (user) => {
  const existing = await db.session.findOne({
    where: {
      userId: user.id,
      expirationDate: { [Op.gte]: new Date() },
      token: { [Op.ne]: "" },
    },
  });

  if (existing) {
    return existing.token;
  }

  const token = jwt.sign({ id: user.id }, authConfig.secret, { expiresIn: 86400 });
  await db.session.create({
    token,
    email: user.email,
    expirationDate: new Date(Date.now() + SESSION_TTL_MS),
    userId: user.id,
  });

  return token;
};

exports.register = async (req, res) => {
  const fName = clean(req.body?.fName);
  const lName = clean(req.body?.lName);
  const email = clean(req.body?.email);
  const username = clean(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!fName) {
    return res.status(400).send({ message: "First name is required." });
  }

  if (!lName) {
    return res.status(400).send({ message: "Last name is required." });
  }

  if (!email) {
    return res.status(400).send({ message: "Email is required." });
  }

  if (!EMAIL_REGEX.test(email)) {
    return res.status(400).send({ message: "Enter a valid email address." });
  }

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (!password.trim()) {
    return res.status(400).send({ message: "Password is required." });
  }

  if (password.length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  try {
    const usernameTaken = await db.user.findOne({ where: { username } });
    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await db.user.findOne({ where: { email } });
    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    const user = await db.user.create({
      fName,
      lName,
      email,
      username,
      password: bcrypt.hashSync(password, SALT_ROUNDS),
      role: "worker",
    });

    const token = await issueSession(user);
    logger.debug(`Registered user id=${user.id}`);
    return res.status(201).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`Registration failed: ${err.message}`);
    return res.status(500).send({ message: "Registration failed." });
  }
};

exports.login = async (req, res) => {
  const username = clean(req.body?.username).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!username) {
    return res.status(400).send({ message: "Username is required." });
  }

  if (!password.trim()) {
    return res.status(400).send({ message: "Password is required." });
  }

  try {
    const user = await db.user.unscoped().findOne({ where: { username } });

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).send({ message: "Invalid username or password." });
    }

    const token = await issueSession(user);
    logger.debug(`Login user id=${user.id}`);
    return res.status(200).send(sessionPayload(user, token));
  } catch (err) {
    logger.error(`Login failed: ${err.message}`);
    return res.status(500).send({ message: "Login failed." });
  }
};

exports.logout = async (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  try {
    await db.session.update({ token: "" }, { where: { token, userId: req.user.id } });
    logger.debug(`Logout user id=${req.user.id}`);
    return res.status(200).send({ message: "Signed out." });
  } catch (err) {
    logger.error(`Logout failed: ${err.message}`);
    return res.status(500).send({ message: "Logout failed." });
  }
};

export default exports;
