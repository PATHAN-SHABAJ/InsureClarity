# InsureClarity – Understand Your Insurance

A MERN stack pilot application that simplifies insurance policies into plain English summaries.

## 🎯 What it does

1. **User uploads** an insurance policy document (PDF/JPG/PNG)
2. **System extracts** text from the document
3. **System generates** a simple, plain English summary
4. **User reads** and understands their policy
5. **Admin monitors** all uploads and manages content

## 🛠️ Tech Stack

- **MongoDB** – Database (with in-memory fallback)
- **Express.js** – Backend API server
- **React** – Frontend UI (Vite)
- **Node.js** – Runtime

## 📁 Project Structure

```
task_intern_1/
├── server/               # Backend
│   ├── server.js         # Express server + MongoDB connection
│   ├── models/           # Mongoose schemas (User, Policy)
│   ├── routes/           # API routes (auth, policy, admin)
│   ├── middleware/        # Auth + Upload middleware
│   ├── utils/            # Text extraction + Summary generation
│   ├── uploads/          # Uploaded files stored here
│   └── seed.js           # Admin user seeder
├── client/               # Frontend (React + Vite)
│   ├── src/
│   │   ├── pages/        # 5 screens (Auth, Dashboard, Upload, Summary, Admin)
│   │   ├── components/   # Reusable components (Navbar)
│   │   ├── context/      # Auth context provider
│   │   ├── api.js        # Axios API client
│   │   └── index.css     # Complete design system
│   └── index.html
└── README.md
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+)
- MongoDB (optional – falls back to in-memory DB)

### 1. Start the Backend
```bash
cd server
npm install
npm run dev
```

The server auto-detects MongoDB. If not installed, it uses an in-memory database and auto-creates the admin user.

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```

### 3. Open the App
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000

### Default Admin Credentials
- **Email**: admin@insureclarity.com
- **Password**: admin123

## 📋 Screens

| # | Screen | Purpose |
|---|--------|---------|
| 1 | **Authentication** | Login / Register with email & password |
| 2 | **Dashboard** | View uploaded policies, upload new ones |
| 3 | **Upload Page** | Drag & drop or browse (PDF/JPG/PNG, max 5MB) |
| 4 | **Summary Page** | View simplified policy summary |
| 5 | **Admin Panel** | Manage all policies, delete, regenerate |

## 🎨 Design Theme

- **Colors**: Skyblue (medium) + White + Glass
- **Style**: Glassmorphism with frosted glass effects
- **Fonts**: Outfit (headings) + Inter (body)
- **Animations**: Smooth transitions, floating orbs, micro-interactions

## 🔒 API Endpoints

### Auth
- `POST /api/auth/register` – Create account
- `POST /api/auth/login` – Login
- `GET /api/auth/me` – Get current user

### Policies (requires auth)
- `POST /api/policies/upload` – Upload document
- `GET /api/policies` – Get user's policies
- `GET /api/policies/:id` – Get single policy with summary
- `GET /api/policies/:id/file` – Get original document

### Admin (requires admin role)
- `GET /api/admin/policies` – All policies
- `GET /api/admin/users` – All users
- `DELETE /api/admin/policies/:id` – Delete policy
- `POST /api/admin/policies/:id/regenerate` – Regenerate summary
- `GET /api/admin/stats` – Dashboard stats

## ✅ Success Criteria

- [x] User uploads a policy PDF/image easily
- [x] System shows simple summary in plain English
- [x] User can see: Coverage, Premium, Duration, Exclusions
- [x] Admin can view uploaded policies
- [x] Flow works without breaking
