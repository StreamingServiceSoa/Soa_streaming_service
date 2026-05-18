const express = require('express');
const router = express.Router();
const { userClient, grpcCall } = require('../grpc/clients');

// POST /api/users/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const result = await grpcCall(userClient, 'Register', { username, email, password });
    res.status(201).json(result);
  } catch (err) {
    const status = err.code === 5 ? 404 : 500; // grpc NOT_FOUND = 5
    res.status(status).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

// POST /api/users/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await grpcCall(userClient, 'Login', { email, password });
    if (!result.success) return res.status(401).json({ error: result.message });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

// GET /api/users
router.get('/', async (req, res) => {
  try {
    const result = await grpcCall(userClient, 'GetAllUsers', {});
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

// GET /api/users/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await grpcCall(userClient, 'GetUser', { id: req.params.id });
    res.json(result);
  } catch (err) {
    const status = err.code === 5 ? 404 : 500; // grpc NOT_FOUND = 5
    res.status(status).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

// PUT /api/users/:id
router.put('/:id', async (req, res) => {
  try {
    const { username, email } = req.body;
    const result = await grpcCall(userClient, 'UpdateUser', { id: req.params.id, username, email });
    res.json(result);
  } catch (err) {
    const status = err.code === 5 ? 404 : 500;
    res.status(status).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

// DELETE /api/users/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await grpcCall(userClient, 'DeleteUser', { id: req.params.id });
    res.json(result);
  } catch (err) {
    const status = err.code === 5 ? 404 : 500;
    res.status(status).json({ error: err.message, grpc_code: err.code, details: err.details });
  }
});

module.exports = router;
