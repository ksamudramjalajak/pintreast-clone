const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const createError = require('http-errors');
const express = require('express');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');

const { seed } = require('./seed');
const indexRouter = require('./routes/index');
const authRouter = require('./routes/auth');
const postsRouter = require('./routes/posts');
const usersRouter = require('./routes/users');

seed();

const app = express();
const uploadsDir = process.env.UPLOAD_DIR || path.join(__dirname, 'uploads');

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(cors({ origin: true }));
app.use(logger('dev', { skip: () => process.env.NODE_ENV === 'test' }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

app.use('/', indexRouter);
app.use('/api/auth', authRouter);
app.use('/api/posts', postsRouter);
app.use('/api/users', usersRouter);

app.use(function(req, res, next) {
  if (req.originalUrl.startsWith('/api')) {
    res.status(404).json({ message: 'Not found' });
    return;
  }
  next(createError(404));
});

app.use(function(err, req, res, next) {
  const status = err.status || 500;
  if (req.originalUrl.startsWith('/api')) {
    if (status === 500) console.error(err);
    res.status(status).json({
      message: status === 500 ? 'Server error' : err.message,
    });
    return;
  }

  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};
  res.status(status);
  res.render('error');
});

module.exports = app;
