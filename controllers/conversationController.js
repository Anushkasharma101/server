const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

// Create or get a conversation between two users
exports.createOrGetConversation = async (req, res) => {
  try {
    const { userId } = req.body; // the other participant
    const currentUserId = req.user.id; // from JWT middleware

    // check if a conversation already exists
    let conversation = await Conversation.findOne({
      participants: { $all: [currentUserId, userId] }
    }).populate('participants', 'name email');

    if (!conversation) {
      // create new conversation
      conversation = new Conversation({
        participants: [currentUserId, userId]
      });
      await conversation.save();
    }

    res.json(conversation);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all conversations for the logged-in user
exports.getConversations = async (req, res) => {
  try {
    const currentUserId = req.user.id;

    const conversations = await Conversation.find({
      participants: currentUserId
    })
      .populate('participants', 'name email')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all messages in a conversation
exports.getMessages = async (req, res) => {
  try {
    const { id } = req.params; // conversationId

    const messages = await Message.find({ conversation: id })
      .populate('sender', 'name email')
      .sort('createdAt');

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Send a message in a conversation
exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body;
    const currentUserId = req.user.id;

    // create new message
    const message = new Message({
      conversation: conversationId,
      sender: currentUserId,
      text
    });

    await message.save();

    // update last message on conversation
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id
    });

    res.json(message);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
