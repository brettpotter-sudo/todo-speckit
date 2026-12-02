import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull, getAccessibleTodoOrNull } from "../authorization/authorization.js";

const exports = {};

const TITLE_MAX = 255;

const cleanTitle = (value) => (typeof value === "string" ? value.trim() : "");

const titleError = (title) => {
  if (!title) {
    return "Todo title is required.";
  }

  if (title.length > TITLE_MAX) {
    return "Todo title must be 255 characters or fewer.";
  }

  return "";
};

const parseId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

exports.findAll = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (listId == null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todos = await db.todo.findAll({
      where: { listId, userId: req.user.id },
      order: [
        ["completed", "ASC"],
        ["createdAt", "ASC"],
        ["id", "ASC"],
      ],
    });

    return res.send(todos);
  } catch (err) {
    logger.error(`Todo fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load todos." });
  }
};

exports.create = async (req, res) => {
  const listId = parseId(req.params.listId);

  if (listId == null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const title = cleanTitle(req.body?.title);
  const message = titleError(title);

  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    const todo = await db.todo.create({
      title,
      listId,
      userId: req.user.id,
      completed: false,
    });

    logger.debug(`Created todo id=${todo.id} list id=${listId} user id=${req.user.id}`);
    return res.status(201).send(todo);
  } catch (err) {
    logger.error(`Todo create failed: ${err.message}`);
    return res.status(500).send({ message: "Could not create todo." });
  }
};

exports.update = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (todoId == null) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  const body = req.body ?? {};
  const hasTitle = Object.prototype.hasOwnProperty.call(body, "title");
  const hasCompleted = Object.prototype.hasOwnProperty.call(body, "completed");

  if (!hasTitle && !hasCompleted) {
    return res.status(400).send({ message: "Todo title or completed status is required." });
  }

  let title;
  if (hasTitle) {
    title = cleanTitle(body.title);
    const message = titleError(title);
    if (message) {
      return res.status(400).send({ message });
    }
  }

  if (hasCompleted && typeof body.completed !== "boolean") {
    return res.status(400).send({ message: "Completed must be true or false." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    if (hasTitle) {
      todo.title = title;
    }

    if (hasCompleted) {
      todo.completed = body.completed;
    }

    await todo.save();
    logger.debug(`Updated todo id=${todo.id} user id=${req.user.id}`);
    return res.send(todo);
  } catch (err) {
    logger.error(`Todo update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not update todo." });
  }
};

exports.destroy = async (req, res) => {
  const todoId = parseId(req.params.id);

  if (todoId == null) {
    return res.status(400).send({ message: "Invalid todo id." });
  }

  try {
    const todo = await getAccessibleTodoOrNull(req, todoId);

    if (!todo) {
      return res.status(404).send({ message: `Todo with id=${todoId} not found.` });
    }

    await todo.destroy();
    logger.debug(`Deleted todo id=${todoId} user id=${req.user.id}`);
    return res.status(200).send(todo);
  } catch (err) {
    logger.error(`Todo delete failed: ${err.message}`);
    return res.status(500).send({ message: "Could not delete todo." });
  }
};

export default exports;
