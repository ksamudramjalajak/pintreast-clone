const fs = require('fs');
const path = require('path');
const express = require('express');
const { db, getPosts, publicUser } = require('../db');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const { uploadsDir, uploadSingleImage } = require('../middleware/upload');

const router = express.Router();
const uploadAvatar = uploadSingleImage('avatar');

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

router.patch('/me', requireAuth, uploadAvatar, (req, res, next) => {
  try {
    const body = req.body || {};
    const name = body.name !== undefined ? String(body.name).trim() : req.user.name;
    const bio = body.bio !== undefined ? String(body.bio).trim() : (req.user.bio || '');
    const nextAvatar = req.file ? `/uploads/${req.file.filename}` : req.user.avatar;

    if (name.length < 1 || name.length > 60) {
      throw httpError(400, 'Name must be between 1 and 60 characters');
    }
    if (bio.length > 240) {
      throw httpError(400, 'Bio must be 240 characters or less');
    }

    db.prepare('UPDATE users SET name = ?, bio = ?, avatar = ? WHERE id = ?')
      .run(name, bio, nextAvatar, req.user.id);

    if (req.file && req.user.avatar && req.user.avatar.startsWith('/uploads/')) {
      fs.unlink(path.join(uploadsDir, path.basename(req.user.avatar)), () => {});
    }

    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    res.json({ user: publicUser(updated, updated.id) });
  } catch (error) {
    if (req.file && req.file.path) {
      try {
        fs.unlinkSync(req.file.path);
      } catch {
        // Ignore cleanup errors
      }
    }
    next(error);
  }
});

router.get('/:id', optionalAuth, (req, res, next) => {
  const userId = parseId(req.params.id);
  const user = userId ? db.prepare('SELECT * FROM users WHERE id = ?').get(userId) : null;
  if (!user) {
    next(httpError(404, 'User not found'));
    return;
  }
  const viewerId = req.user ? req.user.id : 0;
  const profile = publicUser(user, viewerId);
  if (!req.user || req.user.id !== user.id) delete profile.email;
  res.json({
    user: profile,
    posts: getPosts({ authorId: user.id, viewerId }),
    savedPosts: getPosts({ savedBy: user.id, viewerId }),
  });
});

router.post('/:id/follow', requireAuth, (req, res, next) => {
  const targetId = parseId(req.params.id);
  const target = targetId ? db.prepare('SELECT * FROM users WHERE id = ?').get(targetId) : null;
  if (!target) {
    next(httpError(404, 'User not found'));
    return;
  }
  if (target.id === req.user.id) {
    next(httpError(400, 'You cannot follow yourself'));
    return;
  }

  const existing = db.prepare(`
    SELECT 1 AS n FROM follows WHERE follower_id = ? AND following_id = ?
  `).get(req.user.id, target.id);

  if (existing) {
    db.prepare('DELETE FROM follows WHERE follower_id = ? AND following_id = ?')
      .run(req.user.id, target.id);
  } else {
    db.prepare(`
      INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)
    `).run(req.user.id, target.id, new Date().toISOString());
  }

  const profile = publicUser(target, req.user.id);
  delete profile.email;
  res.json({ user: profile });
});

module.exports = router;
