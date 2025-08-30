const express = require("express");
const http = require("http");
const cors = require("cors");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const socketIo = require("socket.io");

// Load env variables
dotenv.config();

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const ConversationRoutes = require("./routes/conversationRoutes");

// Initialize app
const app = express();
const server = http.createServer(app);

// Middlewares
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/conversations", ConversationRoutes);

// DB connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("✅ MongoDB connected"))
.catch(err => console.error("❌ MongoDB connection error:", err));

// Socket.IO setup
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"]
  }
});

io.on("connection", (socket) => {
  console.log("🔌 User connected:", socket.id);

  socket.on("message:send", (data) => {
    io.to(data.receiverId).emit("message:new", data);
  });

  socket.on("typing:start", (data) => {
    io.to(data.receiverId).emit("typing:start", data);
  });

  socket.on("typing:stop", (data) => {
    io.to(data.receiverId).emit("typing:stop", data);
  });

  socket.on("disconnect", () => {
    console.log("❌ User disconnected:", socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT,"0.0.0.0",() => {
  console.log(`🚀 Server running on port ${PORT}`);
});
