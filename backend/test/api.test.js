const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { Duplex } = require('node:stream');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pintreast-test-'));
process.env.NODE_ENV = 'test';
process.env.DB_PATH = path.join(tempDir, 'test.db');
process.env.UPLOAD_DIR = path.join(tempDir, 'uploads');
process.env.JWT_SECRET = 'test-secret-key';

const app = require('../app');
const { db } = require('../db');

class MockSocket extends Duplex {
  constructor() {
    super();
    this.writable = true;
    this.remoteAddress = '127.0.0.1';
  }
  _read() {}
  _write(chunk, encoding, callback) {
    callback();
  }
}

function request(method, url, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new MockSocket();
    const req = new http.IncomingMessage(socket);
    req.httpVersion = '1.1';
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost:3000', ...headers };

    let payload = null;
    if (body !== undefined) {
      if (Buffer.isBuffer(body)) {
        payload = body;
      } else {
        payload = Buffer.from(JSON.stringify(body));
        if (!req.headers['content-type']) {
          req.headers['content-type'] = 'application/json';
        }
      }
      req.headers['content-length'] = String(payload.length);
    }

    const res = new http.ServerResponse(req);
    res.assignSocket(socket);

    const bodyChunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      return origWrite(chunk, encoding, cb);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk && typeof chunk !== 'function') {
        const enc = typeof encoding === 'string' ? encoding : undefined;
        bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc));
      }
      const result = origEnd(chunk, encoding, cb);
      const text = Buffer.concat(bodyChunks).toString('utf8');
      let json = null;
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = null;
      }
      resolve({ status: res.statusCode, headers: res.getHeaders(), text, json });
      return result;
    };

    res.on('error', reject);
    app(req, res);

    if (payload && payload.length) {
      req.push(payload);
    }
    req.complete = true;
    req.push(null);
  });
}

function buildMultipart({ fields = {}, file } = {}) {
  const boundary = '----PintreastTestBoundary' + Date.now();
  const parts = [];
  for (const [name, value] of Object.entries(fields)) {
    parts.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`
    ));
  }
  if (file) {
    parts.push(Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${file.field}"; filename="${file.filename}"\r\nContent-Type: ${file.contentType}\r\n\r\n`
    ));
    parts.push(file.data);
    parts.push(Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    body: Buffer.concat(parts),
  };
}

test.after(() => {
  db.close();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('health check and API index respond', async () => {
  const indexRes = await request('GET', '/');
  assert.equal(indexRes.status, 200);
  assert.equal(indexRes.json.name, 'Pintreast API');

  const healthRes = await request('GET', '/api/health');
  assert.equal(healthRes.status, 200);
  assert.deepEqual(healthRes.json, { ok: true });
});

test('auth signup, duplicate rejection, login, and /me', async () => {
  const badSignup = await request('POST', '/api/auth/signup', {
    body: { username: 'a', name: 'A', email: 'bad', password: '123' },
  });
  assert.equal(badSignup.status, 400);

  const signup = await request('POST', '/api/auth/signup', {
    body: {
      username: 'tester_1',
      name: 'Test User',
      email: 'tester@example.com',
      password: 'password123',
    },
  });
  assert.equal(signup.status, 201);
  assert.ok(signup.json.token);
  assert.equal(signup.json.user.username, 'tester_1');

  const dup = await request('POST', '/api/auth/signup', {
    body: {
      username: 'tester_1',
      name: 'Test User 2',
      email: 'tester2@example.com',
      password: 'password123',
    },
  });
  assert.equal(dup.status, 409);

  const login = await request('POST', '/api/auth/login', {
    body: { email: 'mickey@pintreast.dev', password: 'password123' },
  });
  assert.equal(login.status, 200);
  assert.equal(login.json.user.username, 'mickey');

  const badLogin = await request('POST', '/api/auth/login', {
    body: { email: 'mickey@pintreast.dev', password: 'wrong' },
  });
  assert.equal(badLogin.status, 401);

  const meUnauth = await request('GET', '/api/auth/me');
  assert.equal(meUnauth.status, 401);

  const me = await request('GET', '/api/auth/me', {
    headers: { authorization: `Bearer ${signup.json.token}` },
  });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.email, 'tester@example.com');
});

test('feed, search, single post, comments, likes, saves, follows, upload, and delete', async () => {
  const feed = await request('GET', '/api/posts');
  assert.equal(feed.status, 200);
  assert.equal(feed.json.posts.length, 11);

  const search = await request('GET', '/api/posts?q=Mental');
  assert.equal(search.status, 200);
  assert.equal(search.json.posts.length, 1);

  const byCategory = await request('GET', '/api/posts?category=AI%20Art');
  assert.equal(byCategory.status, 200);
  assert.equal(byCategory.json.posts.length, 1);
  assert.equal(byCategory.json.posts[0].category, 'AI Art');

  const todayFeed = await request('GET', '/api/posts?tab=today');
  assert.equal(todayFeed.status, 200);
  assert.equal(todayFeed.json.posts.length, 11);

  const singleRes = await request('GET', '/api/posts/1');
  assert.equal(singleRes.status, 200);
  assert.ok(Array.isArray(singleRes.json.related));
  assert.ok(singleRes.json.related.length > 0);
  assert.ok(singleRes.json.related.every((p) => p.id !== 1));

  const missingPost = await request('GET', '/api/posts/invalid-id');
  assert.equal(missingPost.status, 404);

  const login = await request('POST', '/api/auth/login', {
    body: { email: 'andy@pintreast.dev', password: 'password123' },
  });
  const token = login.json.token;
  const authHeader = { authorization: `Bearer ${token}` };

  // Upload invalid post (missing title) should clean up uploaded file
  const invalidUpload = buildMultipart({
    fields: { title: '', description: 'missing title' },
    file: {
      field: 'image',
      filename: 'bad.png',
      contentType: 'image/png',
      data: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
    },
  });
  const badCreate = await request('POST', '/api/posts', {
    headers: { ...authHeader, 'content-type': invalidUpload.contentType },
    body: invalidUpload.body,
  });
  assert.equal(badCreate.status, 400);
  assert.equal(fs.readdirSync(process.env.UPLOAD_DIR).length, 0);

  // Valid upload
  const validUpload = buildMultipart({
    fields: { title: 'My Uploaded Pin', description: 'Uploaded via multipart test' },
    file: {
      field: 'image',
      filename: 'pin.png',
      contentType: 'image/png',
      data: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    },
  });
  const created = await request('POST', '/api/posts', {
    headers: { ...authHeader, 'content-type': validUpload.contentType },
    body: validUpload.body,
  });
  assert.equal(created.status, 201);
  assert.match(created.json.post.image, /^\/uploads\/.+\.png$/);
  const createdId = created.json.post.id;

  // Uploaded file should be served statically from /uploads
  const served = await request('GET', created.json.post.image);
  assert.equal(served.status, 200);

  // Like, save, comment
  const liked = await request('POST', `/api/posts/${createdId}/like`, { headers: authHeader });
  assert.equal(liked.status, 200);
  assert.equal(liked.json.post.liked, true);
  assert.equal(liked.json.post.likeCount, 1);

  const saved = await request('POST', `/api/posts/${createdId}/save`, { headers: authHeader });
  assert.equal(saved.status, 200);
  assert.equal(saved.json.post.saved, true);

  const savedList = await request('GET', '/api/posts?saved=1', { headers: authHeader });
  assert.equal(savedList.status, 200);
  assert.ok(savedList.json.posts.some((p) => p.id === createdId));

  const commented = await request('POST', `/api/posts/${createdId}/comments`, {
    headers: authHeader,
    body: { body: 'Nice pin!' },
  });
  assert.equal(commented.status, 201);
  assert.equal(commented.json.post.comments.length, 1);
  assert.equal(commented.json.post.comments[0].body, 'Nice pin!');
  const commentId = commented.json.post.comments[0].id;

  // Edit pin
  const edited = await request('PATCH', `/api/posts/${createdId}`, {
    headers: authHeader,
    body: { title: 'Updated Pin Title', category: 'Design' },
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.json.post.title, 'Updated Pin Title');
  assert.equal(edited.json.post.category, 'Design');

  // Delete comment
  const delComment = await request('DELETE', `/api/posts/${createdId}/comments/${commentId}`, {
    headers: authHeader,
  });
  assert.equal(delComment.status, 200);
  assert.equal(delComment.json.post.comments.length, 0);

  // User profile, edit profile, savedPosts, and follow toggle
  const editProfile = await request('PATCH', '/api/users/me', {
    headers: authHeader,
    body: { name: 'Andy Updated', bio: 'Design curator' },
  });
  assert.equal(editProfile.status, 200);
  assert.equal(editProfile.json.user.name, 'Andy Updated');
  assert.equal(editProfile.json.user.bio, 'Design curator');

  const profile = await request('GET', '/api/users/2', { headers: authHeader });
  assert.equal(profile.status, 200);
  assert.equal(profile.json.user.email, undefined);
  assert.ok(Array.isArray(profile.json.savedPosts));

  const followed = await request('POST', '/api/users/2/follow', { headers: authHeader });
  assert.equal(followed.status, 200);
  assert.equal(followed.json.user.followed, true);

  const followingFeed = await request('GET', '/api/posts?tab=following', { headers: authHeader });
  assert.equal(followingFeed.status, 200);
  assert.ok(followingFeed.json.posts.length > 0);

  // Another user cannot delete Andy's post
  const mickeyLogin = await request('POST', '/api/auth/login', {
    body: { email: 'mickey@pintreast.dev', password: 'password123' },
  });
  const forbidden = await request('DELETE', `/api/posts/${createdId}`, {
    headers: { authorization: `Bearer ${mickeyLogin.json.token}` },
  });
  assert.equal(forbidden.status, 403);

  // Owner can delete post and uploaded image is removed
  const deleted = await request('DELETE', `/api/posts/${createdId}`, { headers: authHeader });
  assert.equal(deleted.status, 200);
  assert.deepEqual(deleted.json, { ok: true });
});
