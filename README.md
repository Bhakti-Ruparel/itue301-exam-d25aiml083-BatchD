# SwiftParcel

SwiftParcel is a courier booking and tracking system for customers and delivery agents. This repository is being implemented in five exam tasks; only Task 1 (the React component architecture, routing, and auth state) is complete so far.

## Technology stack

- Frontend: React and Vite
- Routing: React Router
- Backend: Node.js and Express.js (Task 3)
- Database: MongoDB and Mongoose (Task 4)
- Authentication: JWT and bcrypt (Task 3)
- Caching: node-cache (Task 5)
- Background processing: Node.js EventEmitter (Task 5)

## Folder structure

```text
.
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   └── pages/
│   └── package.json
├── backend/                 # Added in Task 3
├── README.md
└── .gitignore
```

## Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Run a production build with `npm run build`.

## Backend and MongoDB

Backend setup, environment variables, and MongoDB instructions will be documented when those tasks are implemented. The final backend will use `MONGO_URI`, `JWT_SECRET`, and `PORT` from a local `.env`; only `.env.example` will be committed.

## API endpoints

The required `/api/v1/` endpoints will be implemented in Task 3:

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/hubs` | Public |
| PATCH | `/api/v1/hubs/:id` | Agent |
| POST | `/api/v1/parcels` | Customer |
| GET | `/api/v1/parcels/my` | Customer |
| PATCH | `/api/v1/parcels/:id/cancel` | Owner |
| PATCH | `/api/v1/parcels/:id/status` | Agent |

## Richardson Maturity Model

Pending Task 3 API implementation. The API level and its two-line justification will be recorded after the implemented endpoints can be assessed.

## Task 2 bundle-size comparison

Measurements have not been taken yet. The required before/after builds will be measured in Task 2; no values are reported in advance.

| Build | Main JavaScript bundle |
|---|---:|
| Before lazy loading | Not measured |
| After lazy loading | Not measured |

## Task 5 cache response-time measurements

Measurements have not been taken yet. Three actual MISS and three actual HIT response times, including their averages, will be recorded in Task 5.

| Request | Response time |
|---|---:|
| MISS 1 / 2 / 3 | Not measured |
| MISS average | Not measured |
| HIT 1 / 2 / 3 | Not measured |
| HIT average | Not measured |

## Task 5 scaling analysis

Scaling analysis will be added after the in-memory cache and EventEmitter are implemented in Task 5.
