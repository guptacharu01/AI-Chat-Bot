# Nova — AI Chatbot

A chatbot app I built with Next.js, Express and MongoDB. It uses Gemini for
the AI replies, Socket.io for live chat, and saves all my chats in MongoDB.

## What it can do

- Register / log in (JWT, passwords are hashed)
- Chat live with Nova — replies come back without refreshing the page
- Chat history: old chats are saved, I can open them again or delete them
- Change the chatbot name and switch light / dark theme
- Pick a category for each chat: Casual, Professional or Creative
- Rate AI replies with thumbs up / down and leave short feedback
- Admin page (`/admin`) with simple numbers: users, chats, messages, ratings

## Run it on my computer (Windows)

You need Node.js and MongoDB. For MongoDB, either install it locally or use
a free MongoDB Atlas cluster — the connection string goes in `.env`.

### 1. Backend

```powershell
cd C:\Users\kgkes\Downloads\AI-Chat-Bot\AI-Chat-Bot\backend
npm install
copy .env.example .env
notepad .env
```

In `.env`, set these three things:

- `MONGODB_URI` — `mongodb://localhost:27017/ai-chat-bot` for local MongoDB,
  or your Atlas connection string
- `JWT_SECRET` — any long random text
- `GEMINI_API_KEY` — your key from Google AI Studio
  (https://aistudio.google.com/app/apikey)
- `ADMIN_EMAIL` — the email that should be admin (optional)

Then start it:

```powershell
npm start
```

It should say `MongoDB connected` and `Backend running on http://localhost:5000`.
If it says `MONGODB_URI is not set`, check the `.env` file.

### 2. Frontend (open a second terminal)

```powershell
cd C:\Users\kgkes\Downloads\AI-Chat-Bot\AI-Chat-Bot\frontend
npm install
copy .env.example .env.local
npm run dev
```

Open http://localhost:3000, register, then start a new chat and ask something.

## First check

1. Register a new account.
2. Click **+ New Chat**, pick a category, type a message and send.
3. Nova replies. Refresh the page — the chat is still in the sidebar.
4. Try the thumbs up / down on a reply, and change the chatbot name or theme.

If Nova says the Gemini key is not set, add `GEMINI_API_KEY` in
`backend\.env` and restart the backend. The app never makes up fake
AI answers — without a key it tells you so.

## Deploy

- Frontend: Vercel (Root Directory `frontend`, it reads `.env.local` values
  as environment variables — set `NEXT_PUBLIC_API_URL` and
  `NEXT_PUBLIC_SOCKET_URL` to your backend URL)
- Backend: Render or Railway (Root Directory `backend`, set the same `.env`
  values there, including `CLIENT_URL` = your Vercel URL)
- Database: MongoDB Atlas (put the Atlas string in `MONGODB_URI`)

## API (short list)

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`,
  `PUT /api/auth/settings`
- `GET /api/chats`, `POST /api/chats`, `GET /api/chats/:id`,
  `POST /api/chats/:id/messages`, `POST /api/chats/:id/messages/:messageId/rate`,
  `DELETE /api/chats/:id`
- `GET /api/admin/stats` (admin only)

Socket.io events: client sends `send_message`, server sends `typing`,
`ai_message` and `error_message`.

## Files

- `backend/server.js` — Express + Socket.io start
- `backend/routes/` — auth, chats, admin
- `backend/models/` — User, Conversation
- `backend/services/ai.js` — Gemini call + category prompts + 10-min cache
- `frontend/app/` — chat page, login, register, admin
- `frontend/components/` — ChatMessage, Sidebar, SettingsPanel
- `frontend/lib/` — api.js (fetch + token), socket.js
