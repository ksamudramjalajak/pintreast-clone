const express = require('express');
const bcrypt = require('bcryptjs');
const { db, publicUser } = require('../db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateSignup(body) {
  const username = String(body.username || '').trim();
  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw httpError(400, 'Username must be 3-20 letters, numbers, or underscores');
  }
  if (name.length < 1 || name.length > 60) {
    throw httpError(400, 'Name is required');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpError(400, 'Enter a valid email');
  }
  if (password.length < 6) {
    throw httpError(400, 'Password must be at least 6 characters');
  }
  return { username, name, email, password };
}

router.post('/signup', (req, res, next) => {
  try {
    const { username, name, email, password } = validateSignup(req.body || {});
    const taken = db.prepare(`
      SELECT username, email FROM users
      WHERE lower(username) = lower(?) OR email = ?
    `).get(username, email);

    if (taken) {
      const sameEmail = taken.email === email;
      throw httpError(409, sameEmail ? 'Email is already registered' : 'Username is already taken');
    }

    const result = db.prepare(`
      INSERT INTO users (username, name, email, password_hash, avatar, created_at)
      VALUES (?, ?, ?, ?, NULL, ?)
    `).run(username, name, email, bcrypt.hashSync(password, 10), new Date().toISOString());

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ token: signToken(user), user: publicUser(user, user.id) });
  } catch (error) {
    next(error);
  }
});

router.post('/login', (req, res, next) => {
  try {
    const body = req.body || {};
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      throw httpError(401, 'Email or password is incorrect');
    }

    res.json({ token: signToken(user), user: publicUser(user, user.id) });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user, req.user.id) });
});

module.exports = router;
