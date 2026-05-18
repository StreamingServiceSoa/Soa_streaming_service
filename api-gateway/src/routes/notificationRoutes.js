const express = require('express');
const router = express.Router();
const { notificationClient, grpcCall } = require('../grpc/clients');

// GET /api/notifications/:userId
router.get('/:userId', async (req, res) => {
  try {
    const result = await grpcCall(notificationClient, 'GetUserNotifications', {
      user_id: req.params.userId,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notifications
router.post('/', async (req, res) => {
  try {
    const { user_id, type, title, message } = req.body;
    const result = await grpcCall(notificationClient, 'SendNotification', {
      user_id, type, title, message,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', async (req, res) => {
  try {
    const result = await grpcCall(notificationClient, 'MarkAsRead', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
