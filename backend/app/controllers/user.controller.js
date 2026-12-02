import bcrypt from "bcryptjs";
import { Op } from "sequelize";
import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleUserOrNull } from "../authorization/authorization.js";

const exports = {};

const SALT_ROUNDS = 10;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const parseUserId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

const profilePayload = (user) => ({
  id: user.id,
  fName: user.fName,
  lName: user.lName,
  email: user.email,
  username: user.username,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

exports.findOne = async (req, res) => {
  const userId = parseUserId(req.params.id);

  if (userId == null) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }

    return res.send(profilePayload(user));
  } catch (err) {
    logger.error(`Profile fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load profile." });
  }
};

exports.update = async (req, res) => {
  const userId = parseUserId(req.params.id);

  if (userId == null) {
    return res.status(400).send({ message: "Invalid user id." });
  }

  const body = req.body ?? {};
  const password = typeof body.password === "string" ? body.password : "";

  if (password.trim() && password.length < 8) {
    return res.status(400).send({ message: "Password must be at least 8 characters." });
  }

  const fName = clean(body.fName);
  const lName = clean(body.lName);
  const email = clean(body.email);
  const username = clean(body.username).toLowerCase();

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

  try {
    const user = await getAccessibleUserOrNull(req, userId);

    if (!user) {
      return res.status(404).send({ message: `User with id=${userId} not found.` });
    }

    const usernameTaken = await db.user.findOne({
      where: { username, id: { [Op.ne]: user.id } },
    });

    if (usernameTaken) {
      return res.status(400).send({ message: "Username is already taken." });
    }

    const emailTaken = await db.user.findOne({
      where: { email, id: { [Op.ne]: user.id } },
    });

    if (emailTaken) {
      return res.status(400).send({ message: "Email is already registered." });
    }

    user.fName = fName;
    user.lName = lName;
    user.email = email;
    user.username = username;

    if (password.trim()) {
      user.password = bcrypt.hashSync(password, SALT_ROUNDS);
    }

    await user.save();
    logger.debug(`Updated profile user id=${user.id}`);
    return res.send(profilePayload(user));
  } catch (err) {
    logger.error(`Profile update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update profile." });
  }
};

export default exports;
