require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/tasks");
const { verifyToken } = require("./middleware/authMiddleware");

if (!process.env.JWT_SECRET) {
  console.error("Missing JWT_SECRET. Copy .env.example to .env first.");
  process.exit(1);
}

const ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:3000";
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ORIGIN } });
app.set("io", io);

app.use(cors({ origin: ORIGIN }));
app.use(express.json());
app.get("/", (_req, res) => res.json({ status: "TaskFlow API running" }));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", verifyToken, taskRoutes);

// Socket auth: each user joins a private room so they only receive their own task events
io.use((socket, next) => {
  try {
    socket.user = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error("Unauthorized"));
  }
});
io.on("connection", (socket) => {
  socket.join(`user:${socket.user.id}`);
  console.log("⚡ connected:", socket.user.email);
  socket.on("disconnect", () => console.log("❌ disconnected:", socket.user.email));
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
