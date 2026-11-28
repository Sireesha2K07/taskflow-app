const express = require("express");
const { tasks } = require("../db/mockDb");

const router = express.Router();
let nextId = 1;
const FIELDS = ["title", "description", "status", "priority", "category", "dueDate"];
const STATUS = ["todo", "in-progress", "done"];
const PRIORITY = ["low", "medium", "high"];

const room = (req) => `user:${req.user.id}`;
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => f in body).map((f) => [f, body[f]]));
const invalid = (d) =>
  (d.status && !STATUS.includes(d.status)) || (d.priority && !PRIORITY.includes(d.priority));

router.get("/", (req, res) => res.json(tasks.filter((t) => t.userId === req.user.id)));

router.post("/", (req, res) => {
  const data = pick(req.body || {});
  if (!data.title || !data.title.trim()) return res.status(400).json({ error: "Title is required." });
  if (invalid(data)) return res.status(400).json({ error: "Invalid status or priority." });
  const task = {
    id: nextId++,
    userId: req.user.id,
    title: data.title.trim(),
    description: data.description || "",
    status: data.status || "todo",
    priority: data.priority || "medium",
    category: data.category || "Other",
    dueDate: data.dueDate || null,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  req.app.get("io").to(room(req)).emit("task:created", task);
  res.status(201).json(task);
});

router.put("/:id", (req, res) => {
  const idx = tasks.findIndex((t) => t.id === +req.params.id && t.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: "Task not found." });
  const data = pick(req.body || {});
  if (data.title !== undefined && !String(data.title).trim())
    return res.status(400).json({ error: "Title cannot be empty." });
  if (invalid(data)) return res.status(400).json({ error: "Invalid status or priority." });
  tasks[idx] = { ...tasks[idx], ...data };
  req.app.get("io").to(room(req)).emit("task:updated", tasks[idx]);
  res.json(tasks[idx]);
});

router.delete("/:id", (req, res) => {
  const idx = tasks.findIndex((t) => t.id === +req.params.id && t.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: "Task not found." });
  const [removed] = tasks.splice(idx, 1);
  req.app.get("io").to(room(req)).emit("task:deleted", { id: removed.id });
  res.json({ message: "Task deleted." });
});

module.exports = router;
