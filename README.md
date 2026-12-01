# ⚡ Task & Expense Tracker

> A modern, full-stack **Task & Expense Management** web application built with **React (Vite + Tailwind CSS)**, **Node.js / Express**, **MongoDB**, **Recharts**, and **Google Gemini AI**.

[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://task-expense-hub-1796126252.netlify.app)

### 🚀 Live Demo
- **Live App (Frontend)**: [https://task-expense-hub-1796126252.netlify.app](https://task-expense-hub-1796126252.netlify.app)
- **Live API (Backend)**: [https://task-tracker-xezj.onrender.com](https://task-tracker-xezj.onrender.com)

---

## ✨ Features

### 📋 Task Management
- **List & Kanban Board Views**: Toggle between a filterable list view and a drag-and-drop Kanban board (*To Do*, *In Progress*, *Done*).
- **Priorities, Categories & Due Dates**: Organize tasks with `Low` / `Medium` / `High` priorities, category tags (`Work`, `Personal`, `Study`, `Urgent`, `General`), and overdue/today badges.
- **Subtasks & Checklists**: Expandable step-by-step checklists with completion progress per task.
- **Today's Focus Card**: Automatically surfaces your top 3 urgent/high-priority pending tasks.

### 💰 Expense Tracking & Analytics
- **Expense CRUD**: Log, edit, filter, and delete expenses across `Food`, `Travel`, `Bills`, `Entertainment`, and `Other`.
- **Monthly Budget Tracker**: Set a monthly budget and monitor total spent, remaining allowance, and transaction counts.
- **Interactive Charts (Recharts)**: Budget Donut chart, Category Distribution Pie chart, and Monthly Spending Bar chart at `/expenses/charts`.

### 🤖 AI-Powered Capabilities
- **AI Subtask Generator**: Break down any task into 3–5 actionable steps in one click using Google Gemini (`POST /api/tasks/ai/subtasks`).
- **AI Task Assistant Chatbot**: Conversational drawer accessible across all pages for task queries, analysis, and productivity tips.
- **Smart Dual-Intent Quick-Add**: Type natural language like `"Submit report tomorrow high #work"` (creates a **Task**) or `"$25 lunch #food"` (creates an **Expense**) — intent is auto-detected as you type.

### 🎨 UX, Productivity & Performance
- **Unified Create Modal (`+ Create`)**: Tabbed modal to create either a **Task** or an **Expense** from anywhere.
- **Dark / Light Mode**: Persistent theme toggle in the navbar.
- **Command Palette (`Ctrl+K` / `⌘K`) & Shortcuts**: Quick navigation, task search, theme switch, `N` for New, `/` for Search.
- **Workspace Pulse & 7-Day Activity**: Live task completion rate, spending summary, and 7-day activity bar chart.
- **Route Code-Splitting**: Lazy-loaded routes and vendor chunks via Vite for fast initial page loads.

---

## 🛠️ Tech Stack

### Frontend
- **React 19** + **Vite 7**
- **Tailwind CSS v4** (with Dark Mode support)
- **React Router DOM v7**
- **Recharts** (Expense & Budget visualizations)
- **Axios** (Centralized API client with JWT interceptor)
- **Lucide React**, **date-fns**, **React Toastify**

### Backend
- **Node.js** + **Express 5**
- **MongoDB** + **Mongoose**
- **JWT (`jsonwebtoken`)** + **bcrypt** (Authentication)
- **Google Generative AI (`@google/generative-ai`)**

---

## 📂 Project Structure

```text
Task-Tracker/
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   └── passport.js
│   ├── controllers/
│   │   ├── expenseController.js
│   │   ├── taskController.js
│   │   └── userController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── expenseModel.js
│   │   └── taskModel.js
│   ├── models/
│   │   └── userModel.js
│   ├── routes/
│   │   ├── expenseRoute.js
│   │   ├── taskRoute.js
│   │   └── userRoute.js
│   ├── utils/
│   │   └── geminiAI.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js
│   │   ├── components/
│   │   │   ├── Chatbot.jsx
│   │   │   ├── CommandPalette.jsx
│   │   │   ├── ExpenseItem.jsx
│   │   │   ├── ExpenseModel.jsx
│   │   │   ├── KanbanBoard.jsx
│   │   │   ├── Layout.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── SignUp.jsx
│   │   │   ├── TaskItem.jsx
│   │   │   ├── TaskModel.jsx
│   │   │   └── UnifiedCreateModal.jsx
│   │   ├── context/
│   │   │   └── ThemeContext.jsx
│   │   ├── pages/
│   │   │   ├── CompletePage.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ExpenseChartPage.jsx
│   │   │   ├── ExpensesPage.jsx
│   │   │   ├── PendingPage.jsx
│   │   │   ├── PrivacyPolicy.jsx
│   │   │   └── TermsOfService.jsx
│   │   ├── utils/
│   │   │   └── taskUtils.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── netlify.toml
│   ├── package.json
│   └── vite.config.js
├── render.yaml
└── README.md
```

---

## 🚀 Local Setup

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** (MongoDB Atlas M0 free tier or local instance)
- **Google Gemini API Key** (from Google AI Studio)

### 1. Backend Setup
```bash
cd backend
npm install
```
Create `backend/.env`:
```env
MONGO_URI=your_mongodb_connection_string
PORT=4000
JWT_SECRET=your_jwt_secret
SESSION_SECRET=your_session_secret
GEMINI_API_KEY=your_gemini_api_key
```
Start the backend:
```bash
npm start        # Development (nodemon)
npm run prod     # Production (node server.js)
```

### 2. Frontend Setup
```bash
cd frontend
npm install
```
Create `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:4000
```
Start the frontend:
```bash
npm run dev      # http://localhost:5173
```

---

## 📡 API Endpoints

All `/api/tasks/*` and `/api/expenses/*` endpoints require `Authorization: Bearer <token>`.

### User (`/api/user`)
- `POST /api/user/register` — Register a new user
- `POST /api/user/login` — Login and receive JWT
- `GET /api/user/me` — Get authenticated user profile
- `PUT /api/user/profile` — Update profile details
- `PUT /api/user/password` — Change password

### Tasks & AI (`/api/tasks`)
- `GET /api/tasks/gp` — Get all tasks for authenticated user
- `POST /api/tasks/gp` — Create a task (`title`, `description`, `priority`, `category`, `status`, `subtasks`, `dueDate`, `completed`)
- `GET /api/tasks/:id/gp` — Get task by ID
- `PUT /api/tasks/:id/gp` — Update task by ID
- `DELETE /api/tasks/:id/gp` — Delete task by ID
- `POST /api/tasks/ai/subtasks` — Generate AI subtasks from `{ title, description }`
- `POST /api/tasks/chatbot/query` — Query tasks with Gemini AI `{ query, history }`
- `GET /api/tasks/chatbot/suggestions` — Get AI task management suggestions

### Expenses (`/api/expenses`)
- `GET /api/expenses/gp` — Get all expenses (supports `?category=&startDate=&endDate=`)
- `POST /api/expenses/gp` — Create an expense (`amount`, `category`, `date`, `note`)
- `GET /api/expenses/:id/gp` — Get expense by ID
- `PUT /api/expenses/:id/gp` — Update expense by ID
- `DELETE /api/expenses/:id/gp` — Delete expense by ID
- `GET /api/expenses/summary` — Aggregated spending summary by total, category, and month

---

## ☁️ Free-Tier Deployment

- **Backend (Render)**: Configured via [render.yaml](render.yaml) (`Root Directory: backend`, `Build Command: npm install`, `Start Command: npm run prod`).
- **Frontend (Netlify)**: Configured via [frontend/netlify.toml](frontend/netlify.toml) (`Base directory: frontend`, `Build command: npm run build`, `Publish directory: dist`, with SPA redirect `/* -> /index.html`). Set `VITE_API_BASE_URL` to your Render backend URL.
