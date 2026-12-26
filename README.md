# Krikbuzz Live 🏏

**AI-Powered Cricket Platform**

Krikbuzz Live is a full-stack cricket web application that brings cricket information, live match experiences, AI-powered commentary, predictions, and community interaction together.

## Features

- Live cricket match information and score updates.
- AI-powered cricket commentary and match insights.
- Match scorecards and ball-by-ball information.
- AI predictions and over predictions.
- Cricket match simulator.
- Historical match replay.
- Player information and statistics.
- Leaderboard and prediction points.
- Fan community and chat.
- User authentication with Admin login and Google Sign-In for fans.
- Notifications and live updates using Socket.IO.

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS
- Axios
- React Router
- Socket.IO Client
- Recharts
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Socket.IO
- Google Authentication
- Gemini AI API
- Web Push Notifications

## Project Structure

```text
Krikbuzz-Live/
│
├── Backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── .env.example
│   ├── index.js
│   └── package.json
│
├── Frontend/
│   ├── public/
│   ├── src/
│   ├── .env.example
│   └── package.json
│
├── ARCHITECTURE.md
├── README.md
└── .gitignore
```

## Prerequisites

Install the following before running the project:

- Node.js
- npm
- MongoDB database
- Git

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/nishakm02991/Krikbuzz-Live.git
cd Krikbuzz-Live
```

### 2. Backend Setup

```bash
cd Backend
npm install
```

Create a `.env` file using `.env.example` and configure the required environment variables.

Configure your MongoDB connection, JWT secret, admin credentials, and the API credentials needed for the services you want to use.

Start the backend:

```bash
npm run dev
```

The backend uses port `5001` by default.

### 3. Create Admin Account

Configure `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `MONGO_URI` in the backend `.env` file.

Run:

```bash
npm run create-admin
```

### 4. Frontend Setup

Open another terminal:

```bash
cd Frontend
npm install
```

Create a `.env` file using `.env.example`.

Configure the frontend API URL, Socket.IO URL, and Google Client ID.

Start the frontend:

```bash
npm run dev
```

The frontend development server runs on port `5173` by default.

## Environment Variables

Environment variable templates are available here:

- `Backend/.env.example`
- `Frontend/.env.example`

Never commit actual `.env` files, API keys, passwords, or private credentials.

## Authentication

- **Admin:** Email and password authentication.
- **Fan:** Google Sign-In.
- Protected backend routes use JWT authentication.

Admin credentials are configured through environment variables. No public demo password is included in this repository.

## AI Integration

Krikbuzz Live uses Google's Gemini API for AI-powered cricket features.

AI-related functionality includes:

- Cricket commentary generation.
- Match context and insights.
- AI-powered predictions and analysis.

AI responses depend on the availability and accuracy of the underlying match data and configured API services.

## Available Scripts

### Backend

| Command | Purpose |
|---|---|
| `npm start` | Start backend |
| `npm run dev` | Start backend with Nodemon |
| `npm run create-admin` | Create admin account |
| `npm run seed-matches` | Seed match data |

### Frontend

| Command | Purpose |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build production frontend |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## Deployment

**Frontend:**

https://krikbuzz-live-one-amber.vercel.app

**Backend:**

https://krikbuzz-live-backend-ayrd.onrender.com

**GitHub Repository:**

https://github.com/nishakm02991/Krikbuzz-Live

## Testing and Validation

The project has been manually validated for selected functionality, including:

- Backend syntax validation.
- Frontend production build.
- ESLint checks.
- Authentication flow checks.
- Protected API route checks.
- AI cricket commentary integration.

An automated test suite is not currently configured.

## AI Usage Log

AI tools were used as development assistance for selected tasks, including:

- Understanding and debugging errors.
- Improving AI cricket commentary integration.
- Reviewing code and resolving lint issues.
- Assisting with documentation and development workflows.

The project code, implementation, testing, and integration were reviewed during development.

## Project Status

The application has deployed frontend and backend environments. Some external services and live-data features depend on their respective API availability and configuration.

## License

This project is intended for educational and demonstration purposes.
