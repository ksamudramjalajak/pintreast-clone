const bcrypt = require('bcryptjs');
const { db } = require('./db');

const pins = [
  {
    title: 'Digital Art Inspiration',
    description: 'A cinematic digital painting with rich color and light.',
    image: 'https://cdnb.artstation.com/p/marketplace/presentation_assets/004/539/015/large/file.jpg?1747581879',
    category: 'Digital Art',
    author: 'marton',
  },
  {
    title: 'Creative Art Inspiration',
    description: 'Bold shapes and a playful palette for a new moodboard.',
    image: 'https://tse4.mm.bing.net/th/id/OIP.0EXB3aeMKKf2THDFOt2oqAHaHa?r=0&w=2000&h=2000&rs=1&pid=ImgDetMain&o=7&rm=3',
    category: 'Illustration',
    author: 'marton',
  },
  {
    title: 'AI Art Inspiration',
    description: 'Generated scenery with dramatic sky and soft foreground detail.',
    image: 'https://images.nightcafe.studio/jobs/XaQmWA1JgNmdlh9qURAN/XaQmWA1JgNmdlh9qURAN--1--to2mw.jpg?tr=w-1600,c-at_max',
    category: 'AI Art',
    author: 'mickey',
  },
  {
    title: 'Mental Health Awareness',
    description: 'Winter snow walk morning. A quiet image about getting through hard days.',
    image: 'https://img.freepik.com/premium-photo/4k-animation-depicting-depression-within-persons-mind-mental-health-visualization-concept-mental-health-awareness-depression-visualization-animated-short-film-emotional-journey_864588-251541.jpg?w=740',
    category: 'Illustration',
    author: 'mickey',
  },
  {
    title: 'Contemporary Art Inspiration',
    description: 'A gallery piece built from texture, contrast, and negative space.',
    image: 'https://images.saatchiart.com/saatchi/359528/art/10174659/9237405-VNEMOHRU-7.jpg',
    category: 'Contemporary',
    author: 'marton',
  },
  {
    title: 'Design Portfolio Inspiration',
    description: 'Layout studies and visual rhythm from a design portfolio.',
    image: 'https://mir-s3-cdn-cf.behance.net/project_modules/1400/33c6a818477021.562ca1c85e6db.jpg',
    category: 'Design',
    author: 'andy',
  },
  {
    title: 'Artistic Moodboard',
    description: 'Collected references for color, fashion, and atmosphere.',
    image: 'https://i.pinimg.com/1200x/fd/29/ec/fd29ec69ba0d73d98c518fa759ba96de.jpg',
    category: 'Moodboard',
    author: 'wim',
  },
  {
    title: 'Visual Design Inspiration',
    description: 'Graphic details that work well as a saved reference pin.',
    image: 'https://i.pinimg.com/736x/b7/51/95/b75195c8f0a7f2c0fff5f3a098406dbc.jpg',
    category: 'Design',
    author: 'marton',
  },
  {
    title: 'Creative Inspiration',
    description: 'A small scene worth saving for a later project.',
    image: 'https://i.pinimg.com/736x/dc/aa/64/dcaa640c91a9d942a179572e2c62a013.jpg',
    category: 'Moodboard',
    author: 'andy',
  },
  {
    title: 'Contemporary Art Inspiration',
    description: 'Another look at the same contemporary series, framed wider.',
    image: 'https://images.saatchiart.com/saatchi/359528/art/10174659/9237405-VNEMOHRU-7.jpg',
    category: 'Contemporary',
    author: 'wim',
  },
  {
    title: 'Illustration Inspiration',
    description: 'Line, character, and color notes for illustration work.',
    image: 'https://i.pinimg.com/736x/53/06/4a/53064a65254221d2a7d4de7c7c80fa68.jpg',
    category: 'Illustration',
    author: 'mickey',
  },
];

function seed() {
  const existing = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (existing > 0) {
    const updateCat = db.prepare("UPDATE posts SET category = ? WHERE title = ? AND category = 'Explore'");
    for (const pin of pins) {
      updateCat.run(pin.category, pin.title);
    }
    return;
  }

  const passwordHash = bcrypt.hashSync('password123', 10);
  const now = Date.now();
  const insertUser = db.prepare(`
    INSERT INTO users (username, name, email, password_hash, avatar, bio, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const people = [
    ['mickey', 'Mickey', 'mickey@pintreast.dev', 'https://i.pinimg.com/75x75_RS/40/d7/d5/40d7d5658dcb272fbb0d6cd465ddcd0f.jpg', 'Collecting visual stories, color studies, and AI scenes.'],
    ['marton', 'Márton', 'marton@pintreast.dev', 'https://i.pinimg.com/75x75_RS/e5/58/1a/e5581a9d8c67177522aaf62eb7ce1174.jpg', 'Digital painter & contemporary art curator.'],
    ['wim', 'Wim Mostmans', 'wim@pintreast.dev', null, 'Moodboards, editorial fashion, and minimal gallery references.'],
    ['andy', 'Andy', 'andy@pintreast.dev', null, 'Product design portfolios and visual systems.'],
  ];

  db.exec('BEGIN');
  try {
    const ids = {};
    people.forEach(([username, name, email, avatar, bio], index) => {
      const result = insertUser.run(
        username,
        name,
        email,
        passwordHash,
        avatar,
        bio,
        new Date(now - (index + 20) * 86400000).toISOString()
      );
      ids[username] = result.lastInsertRowid;
    });

    const insertPost = db.prepare(`
      INSERT INTO posts (user_id, title, description, image_url, category, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const postIds = pins.map((pin, index) => insertPost.run(
      ids[pin.author],
      pin.title,
      pin.description,
      pin.image,
      pin.category,
      new Date(now - index * 3600000).toISOString()
    ).lastInsertRowid);

    const insertComment = db.prepare(`
      INSERT INTO comments (post_id, user_id, body, created_at)
      VALUES (?, ?, ?, ?)
    `);
    const mentalHealthId = postIds[3];
    insertComment.run(
      mentalHealthId,
      ids.wim,
      "Healing and getting through hard days rarely happens in a straight line, and it's okay if all you managed today was just showing up. Be gentle with yourself right now. Even when things feel heavy and slow, better days are still ahead of you, and you have people in your corner rooting for you every step of the way.",
      new Date(now - 2 * 86400000).toISOString()
    );
    insertComment.run(
      mentalHealthId,
      ids.andy,
      "Sending you so much warmth right now. You don't have to have everything figured out today—just take it one step at a time.",
      new Date(now - 86400000).toISOString()
    );
    insertComment.run(
      postIds[0],
      ids.mickey,
      'The lighting in this one is the part I keep coming back to.',
      new Date(now - 5 * 3600000).toISOString()
    );

    const follow = db.prepare(`
      INSERT INTO follows (follower_id, following_id, created_at) VALUES (?, ?, ?)
    `);
    const followedAt = new Date(now - 3 * 86400000).toISOString();
    follow.run(ids.marton, ids.mickey, followedAt);
    follow.run(ids.wim, ids.mickey, followedAt);
    follow.run(ids.andy, ids.mickey, followedAt);
    follow.run(ids.mickey, ids.marton, followedAt);
    follow.run(ids.wim, ids.marton, followedAt);

    const like = db.prepare('INSERT INTO likes (user_id, post_id, created_at) VALUES (?, ?, ?)');
    like.run(ids.mickey, postIds[0], followedAt);
    like.run(ids.wim, postIds[3], followedAt);
    like.run(ids.andy, postIds[3], followedAt);

    const save = db.prepare('INSERT INTO saves (user_id, post_id, created_at) VALUES (?, ?, ?)');
    save.run(ids.marton, postIds[3], followedAt);
    save.run(ids.mickey, postIds[5], followedAt);

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { seed };
