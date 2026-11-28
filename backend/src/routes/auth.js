const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { users } = require("../db/mockDb");

const router = express.Router();
const sign = (user) =>
  jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password)
    return res.status(400).json({ error: "All fields are required." });
  if (password.length < 6)
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  const mail = email.trim().toLowerCase();
  if (users.find((u) => u.email === mail))
    return res.status(409).json({ error: "Email already in use." });

  const user = { id: Date.now(), name: name.trim(), email: mail, password: await bcrypt.hash(password, 10) };
  users.push(user);
  res.status(201).json({ token: sign(user), user: { id: user.id, name: user.name, email: user.email } });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  const user = users.find((u) => u.email === (email || "").trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(401).json({ error: "Invalid credentials." });
  res.json({ token: sign(user), user: { id: user.id, name: user.name, email: user.email } });
});

module.exports = router;
