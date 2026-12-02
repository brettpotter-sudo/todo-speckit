import db from "../models/index.js";
import logger from "../config/logger.js";
import { getAccessibleListOrNull } from "../authorization/authorization.js";

const exports = {};

const NAME_MAX = 100;

const cleanName = (value) => (typeof value === "string" ? value.trim() : "");

const nameError = (name) => {
  if (!name) {
    return "List name is required.";
  }

  if (name.length > NAME_MAX) {
    return "List name must be 100 characters or fewer.";
  }

  return "";
};

const parseListId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
};

exports.findAll = async (req, res) => {
  try {
    const lists = await db.list.findAll({
      where: { userId: req.user.id },
      order: [["name", "ASC"]],
    });

    return res.send(lists);
  } catch (err) {
    logger.error(`List fetch failed: ${err.message}`);
    return res.status(500).send({ message: "Could not load lists." });
  }
};

exports.create = async (req, res) => {
  const name = cleanName(req.body?.name);
  const message = nameError(name);

  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await db.list.create({
      name,
      userId: req.user.id,
    });

    logger.debug(`Created list id=${list.id} user id=${req.user.id}`);
    return res.status(201).send(list);
  } catch (err) {
    logger.error(`List create failed: ${err.message}`);
    return res.status(500).send({ message: "Could not create list." });
  }
};

exports.update = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (listId == null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  const name = cleanName(req.body?.name);
  const message = nameError(name);

  if (message) {
    return res.status(400).send({ message });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    list.name = name;
    await list.save();
    logger.debug(`Renamed list id=${list.id} user id=${req.user.id}`);
    return res.send(list);
  } catch (err) {
    logger.error(`List update failed: ${err.message}`);
    return res.status(500).send({ message: "Could not rename list." });
  }
};

exports.destroy = async (req, res) => {
  const listId = parseListId(req.params.listId);

  if (listId == null) {
    return res.status(400).send({ message: "Invalid list id." });
  }

  try {
    const list = await getAccessibleListOrNull(req, listId);

    if (!list) {
      return res.status(404).send({ message: `List with id=${listId} not found.` });
    }

    await list.destroy();
    logger.debug(`Deleted list id=${listId} user id=${req.user.id}`);
    return res.status(200).send(list);
  } catch (err) {
    logger.error(`List delete failed: ${err.message}`);
    return res.status(500).send({ message: "Could not delete list." });
  }
};

export default exports;
