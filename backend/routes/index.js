const express = require('express');
const { db } = require('../db');

const router = express.Router();

router.get('/', function(req, res) {
  res.json({
    name: 'Pintreast API',
    health: '/api/health',
    auth: ['POST /api/auth/signup', 'POST /api/auth/login', 'GET /api/auth/me'],
    posts: [
      'GET /api/posts',
      'GET /api/posts/:id',
      'POST /api/posts',
      'DELETE /api/posts/:id',
      'POST /api/posts/:id/comments',
      'POST /api/posts/:id/like',
      'POST /api/posts/:id/save',
    ],
    users: ['GET /api/users/:id', 'POST /api/users/:id/follow'],
  });
});

router.get('/api/health', function(req, res, next) {
  try {
    db.prepare('SELECT 1 AS ok').get();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
