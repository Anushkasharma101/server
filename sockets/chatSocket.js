const jwt = require('jsonwebtoken');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

const onlineUsers = new Map(); // userId -> Set(socketIds)

const initSocket = (server) => {
  const { Server } = require('socket.io');
  const io = new Server(server, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('No token'));
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.userId;

    if (!onlineUsers.has(uid)) onlineUsers.set(uid, new Set());
    onlineUsers.get(uid).add(socket.id);

    io.emit('user:online', { userId: uid });

    socket.on('message:send', async ({ conversationId, toUserId, text }) => {
      try {
        if (!conversationId) {
          let conv = await Conversation.findOne({ participants: { $all: [uid, toUserId], $size: 2 } });
          if (!conv) {
            conv = await Conversation.create({ participants: [uid, toUserId] });
          }
          conversationId = conv._id;
        }

        const msg = await Message.create({ conversation: conversationId, sender: uid, text });

        await Conversation.findByIdAndUpdate(conversationId, { lastMessage: msg._id });

        const fullMsg = await Message.findById(msg._id).populate('sender', 'name');

        // send to both sender & recipient
        [uid, toUserId].forEach(user => {
          const sockets = onlineUsers.get(user) || [];
          sockets.forEach(sid => io.to(sid).emit('message:new', fullMsg));
        });
      } catch (err) {
        console.error('Error sending message:', err.message);
      }
    });

    socket.on('typing:start', ({ toUserId, conversationId }) => {
      (onlineUsers.get(toUserId) || []).forEach(sid =>
        io.to(sid).emit('typing:start', { from: uid, conversationId })
      );
    });

    socket.on('typing:stop', ({ toUserId, conversationId }) => {
      (onlineUsers.get(toUserId) || []).forEach(sid =>
        io.to(sid).emit('typing:stop', { from: uid, conversationId })
      );
    });

    socket.on('disconnect', () => {
      if (onlineUsers.has(uid)) {
        const set = onlineUsers.get(uid);
        set.delete(socket.id);
        if (set.size === 0) {
          onlineUsers.delete(uid);
          io.emit('user:offline', { userId: uid });
        }
      }
    });
  });
};

module.exports = { initSocket };
