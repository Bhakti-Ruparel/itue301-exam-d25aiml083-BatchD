# SwiftParcel

SwiftParcel is a courier booking and tracking system for customers and delivery agents. Tasks 1 and 2 provide the React component architecture, routing, auth state, and frontend API integration. The Express/MongoDB backend is not implemented yet.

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

The Login page posts to `/api/v1/auth/login` using `VITE_API_URL` as the backend base URL. Set it in `frontend/.env.local` (for example, `VITE_API_URL=http://localhost:5000`). The backend is not implemented yet, so sign-in cannot succeed end-to-end until Task 3; no credentials or success response are simulated.

The frontend expects login success as `{ token, customer }`, GET `/parcels/my` as either a parcel array or `{ parcels: [...] }`, and booking/cancellation success as a parcel object or `{ parcel: ... }`. These success response shapes must be aligned with and tested against the Task 3 backend.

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

Measured with `npm run build` after the API-integrated pages were in place. Before lazy loading, `AgentPanel` was statically imported; after lazy loading, Vite emitted it separately.

| Build | Main JavaScript bundle | Gzip |
|---|---:|---:|
| Before lazy loading | 267.52 kB | 85.07 kB |
| After lazy loading | 268.91 kB | 85.71 kB |

The final build emitted `dist/assets/AgentPanel-DIOZLiAC.js` as a separate 0.60 kB chunk (0.31 kB gzip). The entry chunk is 1.39 kB larger after adding the lazy-load mechanism; the build therefore verifies code splitting but does not show a smaller entry bundle for this small panel.

Manual evidence still required: capture the DevTools Network tab with **Slow 3G** selected and show the AgentPanel chunk downloading only when `/agent` is opened. The backend is not available yet, so agent authentication and this browser capture must be completed after Task 3.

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
