const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const gdRoutes = require('./routes/gd');
const adminRoutes = require('./routes/admin');
const GD = require('./models/GD');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/gd', gdRoutes);
app.use('/api/admin', adminRoutes);

// Socket.IO for real-time chat
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', (roomId) => {
    socket.join(roomId);
    socket.to(roomId).emit('user-joined', socket.id);
  });

  socket.on('send-message', (data) => {
    socket.to(data.roomId).emit('receive-message', data);
  });

  socket.on('leave-room', async (roomId) => {
    socket.leave(roomId);
    const roomSockets = await io.in(roomId).fetchSockets();
    if (roomSockets.length === 0) {
      await GD.findOneAndUpdate(
        { roomId: roomId, isActive: true },
        { isActive: false }
      );
      console.log(`Auto-closed empty GD session: ${roomId}`);
    }
  });

  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
    
    // Check all rooms for empty sessions
    const rooms = socket.rooms;
    for (const roomId of rooms) {
      if (roomId !== socket.id) {
        const roomSockets = await io.in(roomId).fetchSockets();
        if (roomSockets.length === 0) {
          // No users left, close the GD session
          const GD = require('./models/GD');
          await GD.findOneAndUpdate(
            { roomId: roomId, isActive: true },
            { isActive: false }
          );
          console.log(`Auto-closed empty GD session: ${roomId}`);
        }
      }
    }
  });
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected successfully'))
  .catch(err => {
    console.log('MongoDB connection error:', err.message);
    console.log('Please ensure MongoDB is running on your system');
    console.log('You can install MongoDB from: https://www.mongodb.com/try/download/community');
  });

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});