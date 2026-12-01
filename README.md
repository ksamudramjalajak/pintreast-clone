# Pintreast Clone

A Pinterest-inspired visual discovery app built with React, Vite, Tailwind CSS, Express, and SQLite. Browse a masonry-style image feed, filter by category or feed tab, inspect pins, save favorites, comment, follow creators, and manage your profile.

## Features

- Responsive masonry feed with category pills (`Digital Art`, `AI Art`, `Illustration`, `Design`, `Contemporary`, `Moodboard`, `Explore`) and feed tabs (`Explore`, `Today`, `Following`)
- Interactive Pin cards with hover **Save**, **Like**, and **Copy link** actions
- Pin detail page with full image view, likes, saves, share link, edit/delete for owners, comments (with delete), creator follow toggle, and **More to explore** related pins
- User profile pages (`/profile` and `/user/:id`) with **Created** and **Saved** tabs, follower/following counts, and profile/avatar editing
- Create-pin form supporting drag-and-drop image upload or image URL with category selection and live preview
- JWT authentication (`signup`, `login`, and demo account login) backed by SQLite

Accounts, pins, comments, likes, saves, and follows are stored by the Express API in a local SQLite database.

## Tech stack

- React and JavaScript
- Vite
- Tailwind CSS and CSS
- React Router
- Node.js, Express, and SQLite (`node:sqlite`)

## Requirements

- Node.js 22+ and npm

## Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Run the backend

In a separate terminal:

```bash
cd backend
npm install
npm start
```

The Express server listens on port `3000` by default. Set the `PORT` environment variable to use a different port. Copy `backend/.env.example` to `backend/.env` if you want to customize `PORT` or `JWT_SECRET`.

The first launch creates `backend/data/pintreast.db` and seeds demo accounts. Every demo account uses the password `password123`:

- `mickey@pintreast.dev`
- `marton@pintreast.dev`
- `wim@pintreast.dev`
- `andy@pintreast.dev`

### API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | No | API and SQLite health check |
| POST | `/api/auth/signup` | No | Create an account and return a token |
| POST | `/api/auth/login` | No | Log in with email and password |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/posts` | Optional | Feed with optional `q`, `category`, `tab`, `authorId`, or `saved=1` |
| GET | `/api/posts/:id` | Optional | Pin, creator, comments, and related pins |
| POST | `/api/posts` | Yes | Publish a pin (`title`, `description`, `category`, and `image` file or `imageUrl`) |
| PATCH | `/api/posts/:id` | Yes | Edit your own pin (`title`, `description`, `category`) |
| DELETE | `/api/posts/:id` | Yes | Delete your own pin |
| POST | `/api/posts/:id/comments` | Yes | Add a comment (`body`) |
| DELETE | `/api/posts/:id/comments/:commentId` | Yes | Delete a comment (comment author or pin owner) |
| POST | `/api/posts/:id/like` | Yes | Like or unlike |
| POST | `/api/posts/:id/save` | Yes | Save or unsave |
| GET | `/api/users/:id` | Optional | Profile, created pins, and saved pins |
| PATCH | `/api/users/me` | Yes | Update display name, bio, and avatar image |
| POST | `/api/users/:id/follow` | Yes | Follow or unfollow |

Send the token as `Authorization: Bearer <token>`. Uploaded images are served from `/uploads`.

## Test, build, and lint

```bash
# Backend API tests
cd backend
npm test

# Frontend lint and production build
cd ../frontend
npm run lint
npm run build
```
