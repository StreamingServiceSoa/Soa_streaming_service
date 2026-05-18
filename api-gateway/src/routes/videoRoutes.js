const express = require('express');
const router = express.Router();
const { videoClient, grpcCall } = require('../grpc/clients');

// GET /api/videos
router.get('/', async (req, res) => {
  try {
    const { genre = '', page = 1, limit = 10 } = req.query;
    const result = await grpcCall(videoClient, 'GetAllVideos', {
      genre,
      page: parseInt(page),
      limit: parseInt(limit),
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/videos/search?q=...
router.get('/search', async (req, res) => {
  try {
    const { q = '' } = req.query;
    const result = await grpcCall(videoClient, 'SearchVideos', { query: q });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/videos/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await grpcCall(videoClient, 'GetVideo', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// POST /api/videos
router.post('/', async (req, res) => {
  try {
    const { title, description, url, genre, uploaded_by, duration } = req.body;
    const result = await grpcCall(videoClient, 'AddVideo', {
      title, description, url, genre,
      uploaded_by, duration: parseInt(duration) || 0,
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/videos/:id
router.put('/:id', async (req, res) => {
  try {
    const { title, description, genre } = req.body;
    const result = await grpcCall(videoClient, 'UpdateVideo', {
      id: req.params.id, title, description, genre,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/videos/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await grpcCall(videoClient, 'DeleteVideo', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/videos/:id/view
router.post('/:id/view', async (req, res) => {
  try {
    const result = await grpcCall(videoClient, 'IncrementView', { id: req.params.id });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
