import { Op } from "sequelize";
import db from "../models/index.js";

const unauthorized = (res, message) => res.status(401).send({ message });

export const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!token) {
    return unauthorized(res, "Unauthorized! No token provided.");
  }

  try {
    const session = await db.session.findOne({
      where: {
        token,
        expirationDate: { [Op.gte]: new Date() },
      },
      include: [{ model: db.user }],
    });

    if (!session?.user) {
      return unauthorized(res, "Unauthorized! Invalid or expired token.");
    }

    req.user = {
      id: session.user.id,
      role: session.user.role,
      organizationId: null,
    };

    return next();
  } catch (err) {
    return unauthorized(res, "Unauthorized! Invalid or expired token.");
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role === "admin" || req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Forbidden." });
};

export const requireSuperAdmin = (req, res, next) => {
  if (req.user?.role === "superadmin") {
    return next();
  }

  return res.status(403).send({ message: "Forbidden." });
};

export const getAccessibleListOrNull = async (req, listId) => {
  const row = await db.list.findOne({ where: { id: listId, userId: req.user.id } });
  return row ?? null;
};

export const getAccessibleTodoOrNull = async (req, todoId) => {
  const row = await db.todo.findOne({ where: { id: todoId, userId: req.user.id } });
  return row ?? null;
};

export const getAccessibleUserOrNull = async (req, userId) => {
  if (userId !== req.user.id) {
    return null;
  }

  const row = await db.user.findByPk(userId);
  return row ?? null;
};
