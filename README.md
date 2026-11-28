# TaskFlow – Task Management Application

Full-stack task manager: **React** frontend + **Node.js/Express** REST API, **JWT** auth and **Socket.io** real-time updates.

## Features
- User authentication & authorization (register / login, JWT, per-user data)
- CRUD operations for tasks (title, description, status, priority, category, due date)
- Real-time updates via WebSockets (changes appear instantly in every open tab/device of the same user)
- Responsive Kanban board (works on desktop and mobile), search and status filter

## Project structure
```
taskflow-app/
├── backend/    Express API + Socket.io
└── frontend/   React app (Create React App)
```

## Run locally
**1. Backend**
```
cd backend
npm install
copy .env.example .env      (Windows)   |   cp .env.example .env   (Mac/Linux)
npm run dev
```
Runs on http://localhost:4000

**2. Frontend** (new terminal)
```
cd frontend
npm install
npm start
```
Runs on http://localhost:3000

## API
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | /api/auth/register | No | Register |
| POST | /api/auth/login | No | Login, returns JWT |
| GET | /api/tasks | Yes | List my tasks |
| POST | /api/tasks | Yes | Create task |
| PUT | /api/tasks/:id | Yes | Update task |
| DELETE | /api/tasks/:id | Yes | Delete task |

Socket events (server → client): `task:created`, `task:updated`, `task:deleted`.

> Note: data is stored in memory (resets when the server restarts). Swap `backend/src/db/mockDb.js` for MongoDB/PostgreSQL for persistence.
