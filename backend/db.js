const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
const dbPath = process.env.DB_PATH || path.join(dataDir, 'pintreast.db');
if (dbPath !== ':memory:') {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA foreign_keys = ON');
if (dbPath !== ':memory:') {
  db.exec('PRAGMA journal_mode = WAL');
}

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    avatar TEXT,
    bio TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Explore',
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, post_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS saves (
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, post_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (follower_id, following_id),
    FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
  )
`);

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_posts_user_created ON posts(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments(post_id, created_at ASC);
  CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
  CREATE INDEX IF NOT EXISTS idx_saves_post ON saves(post_id);
  CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
`);

function ensureColumn(table, column, definition) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!columns.some((col) => col.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

ensureColumn('users', 'bio', "TEXT NOT NULL DEFAULT ''");
ensureColumn('posts', 'category', "TEXT NOT NULL DEFAULT 'Explore'");

function mapPost(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    image: row.image_url,
    category: row.category || 'Explore',
    createdAt: row.created_at,
    likeCount: row.like_count,
    commentCount: row.comment_count,
    saveCount: row.save_count,
    liked: row.liked === 1,
    saved: row.saved === 1,
    author: {
      id: row.author_id,
      username: row.username,
      name: row.name,
      avatar: row.avatar,
      followerCount: row.follower_count,
      followed: row.followed === 1,
    },
  };
}

function getPosts({ q, category, tab, viewerId = 0, authorId, savedBy, postId, excludeId } = {}) {
  const where = [];
  const params = [viewerId, viewerId, viewerId];

  if (postId) {
    where.push('p.id = ?');
    params.push(postId);
  }
  if (excludeId) {
    where.push('p.id != ?');
    params.push(excludeId);
  }
  if (authorId) {
    where.push('p.user_id = ?');
    params.push(authorId);
  }
  if (savedBy) {
    where.push('EXISTS (SELECT 1 FROM saves sv WHERE sv.post_id = p.id AND sv.user_id = ?)');
    params.push(savedBy);
  }
  if (category && category !== 'All') {
    where.push('lower(p.category) = lower(?)');
    params.push(category);
  }
  if (tab === 'following' && viewerId) {
    where.push('(EXISTS (SELECT 1 FROM follows fw WHERE fw.following_id = p.user_id AND fw.follower_id = ?) OR p.user_id = ?)');
    params.push(viewerId, viewerId);
  }
  if (q) {
    where.push('(p.title LIKE ? OR p.description LIKE ? OR p.category LIKE ? OR u.name LIKE ? OR u.username LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }

  const orderBy = tab === 'today'
    ? 'like_count + save_count + comment_count DESC, p.created_at DESC, p.id DESC'
    : 'p.created_at DESC, p.id DESC';

  const sql = `
    SELECT
      p.id, p.title, p.description, p.image_url, p.category, p.created_at,
      u.id AS author_id, u.username, u.name, u.avatar,
      (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS like_count,
      (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count,
      (SELECT COUNT(*) FROM saves s WHERE s.post_id = p.id) AS save_count,
      (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS follower_count,
      EXISTS(SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS liked,
      EXISTS(SELECT 1 FROM saves s WHERE s.post_id = p.id AND s.user_id = ?) AS saved,
      EXISTS(SELECT 1 FROM follows f WHERE f.following_id = u.id AND f.follower_id = ?) AS followed
    FROM posts p
    JOIN users u ON u.id = p.user_id
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY ${orderBy}
  `;

  return db.prepare(sql).all(...params).map(mapPost);
}

function getComments(postId) {
  return db.prepare(`
    SELECT c.id, c.body, c.created_at, u.id AS user_id, u.username, u.name, u.avatar
    FROM comments c
    JOIN users u ON u.id = c.user_id
    WHERE c.post_id = ?
    ORDER BY c.created_at ASC, c.id ASC
  `).all(postId).map((row) => ({
    id: row.id,
    body: row.body,
    createdAt: row.created_at,
    author: {
      id: row.user_id,
      username: row.username,
      name: row.name,
      avatar: row.avatar,
    },
  }));
}

function getPostDetail(id, viewerId = 0) {
  const post = getPosts({ postId: id, viewerId })[0];
  if (!post) return null;
  post.comments = getComments(id);
  return post;
}

function publicUser(user, viewerId = 0) {
  const followerCount = db.prepare(
    'SELECT COUNT(*) AS n FROM follows WHERE following_id = ?'
  ).get(user.id).n;
  const followingCount = db.prepare(
    'SELECT COUNT(*) AS n FROM follows WHERE follower_id = ?'
  ).get(user.id).n;
  const followed = viewerId
    ? db.prepare(
      'SELECT 1 AS n FROM follows WHERE follower_id = ? AND following_id = ?'
    ).get(viewerId, user.id)
    : null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    bio: user.bio || '',
    followerCount,
    followingCount,
    followed: Boolean(followed),
  };
}

module.exports = {
  db,
  getPosts,
  getPostDetail,
  publicUser,
};
