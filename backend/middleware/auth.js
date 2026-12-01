const jwt = require('jsonwebtoken');
const { db } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'pintreast-dev-secret';

function signToken(user) {
  return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '7d' });
}

function readUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return db.prepare('SELECT * FROM users WHERE id = ?').get(payload.id) || null;
  } catch {
    return null;
  }
}

function optionalAuth(req, res, next) {
  req.user = readUser(req);
  next();
}

function requireAuth(req, res, next) {
  const user = readUser(req);
  if (!user) {
    const error = new Error('Please log in to continue');
    error.status = 401;
    next(error);
    return;
  }
  req.user = user;
  next();
}

module.exports = { signToken, optionalAuth, requireAuth };
