# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live is a full-stack AI-powered cricket application built using React, Node.js, Express.js, and MongoDB.

The application follows a client-server architecture. The frontend communicates with the backend through REST APIs and Socket.IO for real-time features.

## 2. High-Level Architecture

```mermaid
flowchart TD
    A[User / Browser] --> B[React + Vite Frontend]
    B -->|REST API - Axios| C[Express.js Backend]
    B <-->|Socket.IO| C
    C --> D[Authentication Middleware]
    C --> E[API Routes and Controllers]
    E --> F[Services Layer]
    F --> G[(MongoDB Database)]
    F --> H[Gemini AI API]
    F --> I[External Cricket Data APIs]
    F --> J[YouTube Data API]
    C --> K[Web Push Notifications]
```

## 3. Technology Stack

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
- JSON Web Tokens (JWT)
- Socket.IO
- Google Authentication
- Gemini AI API
- Web Push

### Deployment
- Frontend: Vercel
- Backend: Render
- Database: MongoDB

## 4. Frontend Architecture

The frontend is located inside the `Frontend` directory.

Important directories:

| Directory | Responsibility |
|---|---|
| `src/pages` | Application pages and screens |
| `src/components` | Reusable UI components |
| `src/context` | Authentication and Socket.IO context |
| `src/services` | API and service communication |
| `src/hooks` | Reusable React hooks |
| `public` | Static assets and service worker |

The frontend communicates with the backend using Axios-based services.

Socket.IO Client handles real-time communication.

## 5. Backend Architecture

The backend is located inside the `Backend` directory.

| Directory | Responsibility |
|---|---|
| `config` | Database configuration |
| `controllers` | Request handling and responses |
| `middleware` | Authentication, rate limiting and error handling |
| `models` | MongoDB schemas |
| `routes` | API endpoint definitions |
| `services` | Business logic and external API integrations |
| `scripts` | Administrative and database scripts |

### Request Flow

1. A user performs an action in the frontend.
2. The frontend sends an HTTP request to the backend.
3. Express routes direct the request to the relevant controller.
4. Middleware validates authentication and permissions where required.
5. Controllers use services and Mongoose models.
6. The backend returns a response to the frontend.

## 6. Database Design

Krikbuzz Live uses MongoDB with Mongoose schemas.

The application contains nine main database models.

| Model | Purpose |
|---|---|
| User | Stores user and authentication information |
| Match | Stores cricket match information |
| Ball | Stores ball-by-ball match information |
| Prediction | Stores user match predictions |
| Chat | Stores match-related chat records |
| ChatMessage | Stores chat messages and moderation information |
| Post | Stores community posts, likes and comments |
| MatchMedia | Stores match media and commentary information |
| PushSubscription | Stores browser push notification subscriptions |

### Main Relationships

- A Match can have multiple Ball records.
- A Match can have multiple Prediction records.
- A User can create multiple Predictions.
- Chat records reference Match and User.
- ChatMessage records reference Match and User.
- Posts reference their creating User.
- Post likes and comments reference User records.
- PushSubscription records reference User.
- MatchMedia stores match-related media information.

### Database Indexing

Compound and unique indexes are used in selected models to support efficient queries and prevent duplicate records.

Examples include:
- Unique match, innings and sequence number for Ball.
- Unique match, user, innings and over combination for Prediction.
- Unique endpoint for PushSubscription.

## 7. Authentication and Security

The application supports:

- Admin email and password login.
- Google Sign-In for fans.
- JWT-based authentication.
- Password hashing using bcrypt.
- Protected backend routes.
- Role-based authorization.
- Rate limiting for authentication and chat routes.
- Helmet security middleware.
- Environment-based configuration.

Sensitive credentials and API keys are stored in environment variables and must not be committed to GitHub.

## 8. AI Integration

Google Gemini API is integrated through backend services.

AI-related functionality includes:
- AI-generated cricket commentary.
- Match context generation.
- Cricket insights and analysis.
- AI-powered predictions.

The AI context service can use local match information and supported external cricket data sources.

AI output depends on the quality and availability of the underlying match data and external services.

## 9. Real-Time Communication

Socket.IO is used for real-time communication between the frontend and backend.

The backend initializes socket services for live application updates and chat functionality.

The frontend uses Socket.IO context and service modules to manage connections.

## 10. External Integrations

| Integration | Purpose |
|---|---|
| Gemini API | AI commentary and analysis |
| Google Authentication | Fan sign-in |
| Cricket Data APIs | Cricket match information |
| YouTube Data API | Official live video discovery |
| Web Push | Browser notifications |
| MongoDB | Persistent application data |

External integrations require valid environment configuration and may depend on provider availability, quotas and permissions.

## 11. API Route Organization

The backend organizes endpoints using Express routers.

Mounted route prefixes include:

- `/api/auth`
- `/api/test`
- `/api/matches`
- `/api/balls`
- `/api/predictions`
- `/api/chat`
- `/api/leaderboard`
- `/api/ai`
- `/api/simulator`
- `/api/scorecard`
- `/api/stats`
- `/api/over-predictions`
- `/api/ai-predictions`
- `/api/profile`
- `/api/community`
- `/api/players`
- `/api/notifications`
- `/api/cricket`
- `/api/cricket/replay`

Health check endpoint:

`GET /api/health`

## 12. Architecture Trade-offs

### MERN-style JavaScript stack
Using JavaScript across frontend and backend simplifies development and code sharing.

### MongoDB
MongoDB provides flexible document storage for cricket match information, user data, predictions and community content.

### Service-based backend
Separating business logic into services keeps controllers focused on handling HTTP requests and responses.

### REST API and Socket.IO
REST APIs handle standard application requests, while Socket.IO supports real-time features.

### External AI and cricket APIs
External services provide AI and cricket data capabilities but introduce dependencies on API availability, usage limits and network connectivity.

## 13. Deployment Architecture

The production frontend is deployed on Vercel.

The backend is deployed on Render and communicates with the MongoDB database and configured external services.

Production URLs:

- Frontend: https://krikbuzz-live-one-amber.vercel.app
- Backend: https://krikbuzz-live-backend-ayrd.onrender.com

## 14. Future Improvements

- Expand automated backend and frontend testing.
- Improve frontend code splitting and loading performance.
- Add stronger monitoring and logging.
- Improve external API failure handling.
- Expand database query optimization.
- Add further security and performance checks.

---

**Project:** Krikbuzz Live

**Architecture:** React Frontend + Node.js/Express Backend + MongoDB

**Communication:** REST APIs and Socket.IO