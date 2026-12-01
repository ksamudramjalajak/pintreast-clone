const fs = require('fs');
const path = require('path');
const express = require('express');
const { db, getPosts, getPostDetail } = require('../db');
const { optionalAuth, requireAuth } = require('../middleware/auth');
const { uploadsDir, uploadSingleImage } = require('../middleware/upload');

const router = express.Router();
const uploadImage = uploadSingleImage('image');

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function viewerId(req) {
  return req.user ? req.user.id : 0;
}

function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizeCategory(value) {
  const cleaned = String(value || '').trim();
  if (!cleaned) return 'Explore';
  return cleaned.slice(0, 40);
}

router.get('/', optionalAuth, (req, res, next) => {
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const tab = String(req.query.tab || '').trim().toLowerCase();
  const rawAuthorId = req.query.authorId;
  const authorId = rawAuthorId ? parseId(rawAuthorId) : undefined;
  const saved = req.query.saved === '1';

  if ((saved || tab === 'following') && !req.user) {
    next(httpError(401, 'Please log in to continue'));
    return;
  }

  res.json({
    posts: getPosts({
      q,
      category,
      tab,
      viewerId: viewerId(req),
      authorId: authorId || undefined,
      savedBy: saved && req.user ? req.user.id : undefined,
    }),
  });
});

router.get('/:id', optionalAuth, (req, res, next) => {
  const postId = parseId(req.params.id);
  const viewer = viewerId(req);
  const post = postId ? getPostDetail(postId, viewer) : null;
  if (!post) {
    next(httpError(404, 'Post not found'));
    return;
  }
  const related = getPosts({ viewerId: viewer, excludeId: post.id }).slice(0, 8);
  res.json({ post, related });
});

router.post('/', requireAuth, uploadImage, (req, res, next) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const description = String(body.description || '').trim();
    const category = normalizeCategory(body.category);
    const imageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : String(body.imageUrl || '').trim();

    if (!title || title.length > 140) {
      throw httpError(400, 'Title is required and must be 140 characters or less');
    }
    if (description.length > 2000) {
      throw httpError(400, 'Description must be 2000 characters or less');
    }
    if (!imageUrl) {
      throw httpError(400, 'An image is required');
    }
    if (!req.file && !/^https?:\/\//i.test(imageUrl)) {
      throw httpError(400, 'Image URL must start with http:// or https://');
    }

    const result = db.prepare(`
      INSERT INTO posts (user_id, title, description, image_url, category, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(req.user.id, title, description, imageUrl, category, new Date().toISOString());

    res.status(201).json({ post: getPostDetail(result.lastInsertRowid, req.user.id) });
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

router.patch('/:id', requireAuth, (req, res, next) => {
  try {
    const postId = parseId(req.params.id);
    const post = postId ? db.prepare('SELECT * FROM posts WHERE id = ?').get(postId) : null;
    if (!post) {
      throw httpError(404, 'Post not found');
    }
    if (post.user_id !== req.user.id) {
      throw httpError(403, 'You can only edit your own pins');
    }

    const body = req.body || {};
    const title = body.title !== undefined ? String(body.title).trim() : post.title;
    const description = body.description !== undefined ? String(body.description).trim() : post.description;
    const category = body.category !== undefined ? normalizeCategory(body.category) : post.category;

    if (!title || title.length > 140) {
      throw httpError(400, 'Title is required and must be 140 characters or less');
    }
    if (description.length > 2000) {
      throw httpError(400, 'Description must be 2000 characters or less');
    }

    db.prepare(`
      UPDATE posts SET title = ?, description = ?, category = ? WHERE id = ?
    `).run(title, description, category, post.id);

    res.json({ post: getPostDetail(post.id, req.user.id) });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', requireAuth, (req, res, next) => {
  const postId = parseId(req.params.id);
  const post = postId ? db.prepare('SELECT * FROM posts WHERE id = ?').get(postId) : null;
  if (!post) {
    next(httpError(404, 'Post not found'));
    return;
  }
  if (post.user_id !== req.user.id) {
    next(httpError(403, 'You can only delete your own pins'));
    return;
  }
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  if (post.image_url.startsWith('/uploads/')) {
    fs.unlink(path.join(uploadsDir, path.basename(post.image_url)), () => {});
  }
  res.json({ ok: true });
});

router.post('/:id/comments', requireAuth, (req, res, next) => {
  const postId = parseId(req.params.id);
  const body = String((req.body && req.body.body) || '').trim();
  const post = postId ? db.prepare('SELECT id FROM posts WHERE id = ?').get(postId) : null;
  if (!post) {
    next(httpError(404, 'Post not found'));
    return;
  }
  if (!body || body.length > 1000) {
    next(httpError(400, 'Comment must be between 1 and 1000 characters'));
    return;
  }
  db.prepare(`
    INSERT INTO comments (post_id, user_id, body, created_at)
    VALUES (?, ?, ?, ?)
  `).run(postId, req.user.id, body, new Date().toISOString());
  res.status(201).json({ post: getPostDetail(postId, req.user.id) });
});

router.delete('/:id/comments/:commentId', requireAuth, (req, res, next) => {
  const postId = parseId(req.params.id);
  const commentId = parseId(req.params.commentId);
  const post = postId ? db.prepare('SELECT id, user_id FROM posts WHERE id = ?').get(postId) : null;
  if (!post) {
    next(httpError(404, 'Post not found'));
    return;
  }
  const comment = commentId
    ? db.prepare('SELECT id, user_id FROM comments WHERE id = ? AND post_id = ?').get(commentId, postId)
    : null;
  if (!comment) {
    next(httpError(404, 'Comment not found'));
    return;
  }
  if (comment.user_id !== req.user.id && post.user_id !== req.user.id) {
    next(httpError(403, 'You cannot delete this comment'));
    return;
  }
  db.prepare('DELETE FROM comments WHERE id = ?').run(comment.id);
  res.json({ post: getPostDetail(postId, req.user.id) });
});

function toggle(table, req, res, next) {
  const postId = parseId(req.params.id);
  const post = postId ? db.prepare('SELECT id FROM posts WHERE id = ?').get(postId) : null;
  if (!post) {
    next(httpError(404, 'Post not found'));
    return;
  }
  const existing = db.prepare(
    `SELECT 1 AS n FROM ${table} WHERE user_id = ? AND post_id = ?`
  ).get(req.user.id, postId);

  if (existing) {
    db.prepare(`DELETE FROM ${table} WHERE user_id = ? AND post_id = ?`).run(req.user.id, postId);
  } else {
    db.prepare(
      `INSERT INTO ${table} (user_id, post_id, created_at) VALUES (?, ?, ?)`
    ).run(req.user.id, postId, new Date().toISOString());
  }
  res.json({ post: getPostDetail(postId, req.user.id) });
}

router.post('/:id/like', requireAuth, (req, res, next) => toggle('likes', req, res, next));
router.post('/:id/save', requireAuth, (req, res, next) => toggle('saves', req, res, next));

module.exports = router;
