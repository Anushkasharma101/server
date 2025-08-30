const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const authMiddleware = require('../middleware/authMiddleware');

// create or get conversation
router.post('/', authMiddleware, conversationController.createOrGetConversation);

// get all conversations for user
router.get('/', authMiddleware, conversationController.getConversations);

// get messages of a conversation
router.get('/:id/messages', authMiddleware, conversationController.getMessages);

// send a message
router.post('/:id/messages', authMiddleware, conversationController.sendMessage);

module.exports = router;
