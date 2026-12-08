# SwiftParcel

SwiftParcel is a courier booking and tracking system for customers and delivery agents. Tasks 1–3 provide the React frontend, REST API, MongoDB persistence, and JWT authentication. Caching and event-driven notifications remain for Task 5.

## Technology stack

- Frontend: React and Vite
- Routing: React Router
- Backend: Node.js and Express.js
- Database: MongoDB and Mongoose
- Authentication: JWT and bcrypt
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
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── test/
│   ├── .env.example
│   └── package.json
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

The Login page posts to `/api/v1/auth/login` using `VITE_API_URL` as the backend base URL. Set it in `frontend/.env.local` (for example, `VITE_API_URL=http://localhost:5000`).

The frontend expects login success as `{ token, customer }`, GET `/parcels/my` as either a parcel array or `{ parcels: [...] }`, and booking/cancellation success as a parcel object or `{ parcel: ... }`. The API returns these values in structured success responses.

## Backend and MongoDB

Install and run MongoDB Community locally or create a MongoDB Atlas database. Confirm MongoDB is reachable at `MONGO_URI`; Atlas users must allow the development machine's IP address. MongoDB creates the database and collections when the application first writes data. Then configure the backend:

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` with a reachable MongoDB URI and a private random JWT secret. Never commit this file. Start the API with `npm run dev` or `npm start`; it connects to MongoDB before listening. The example uses port `5000`.

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Express listening port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/swiftparcel` |
| `JWT_SECRET` | Private signing key for one-hour JWTs | Set a long random value locally |
| `VITE_API_URL` | Frontend API origin, in `frontend/.env.local` | `http://localhost:5000` |

Integration tests use a separate database whose name ends in `_test`; they refuse to clear another database:

```bash
cd backend
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel_task3_test npm test
```

Schemas use the required `Customer`, `Hub`, and `Parcel` collection names. Task 3 includes the Task 4 schema validations and parcel index needed by these endpoints; Task 4 seeding and its separate evidence remain pending. No hub seed records are created yet, so add/seed hubs before booking through the frontend.

## API endpoints

All routes are mounted under `/api/v1`. Protected requests use `Authorization: Bearer <token>`. Registration always creates a `customer`; role values supplied by clients are ignored. Login returns `{ success, token, customer }`, and password hashes are never returned.

| Method | Endpoint | Access |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Public; body: `name`, `email`, `password`, optional `phone` |
| `POST` | `/api/v1/auth/login` | Public; body: `email`, `password` |
| `GET` | `/api/v1/hubs` | Public; returns `{ success, hubs }` |
| `PATCH` | `/api/v1/hubs/:id` | Agent; toggles `isOperational` |
| `POST` | `/api/v1/parcels` | Customer; body: `originHubId`, `destinationCity`, `weightKg`, `serviceType` |
| `GET` | `/api/v1/parcels/my` | Customer; returns `{ success, parcels }` for the token owner |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Parcel owner; only a `booked` parcel can be cancelled |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent; body: next `status` in the required sequence |

Parcel booking ignores any client-supplied charge. The server calculates `round((₹50 + ₹20 × weightKg) × service multiplier)`, where express uses `1.5`. `weightKg` must be from `0.1` through `30`. Agent status transitions are `booked → in-transit → out-for-delivery → delivered`; cancellation is only available to the owner while booked.

Errors use JSON with `success: false` and a human-readable `message`; validation errors also include an `errors` list. Unknown paths return HTTP `404` and `{ "success": false, "message": "Route not found" }`. Middleware order is request logger, JSON parser, CORS, routers, 404 handler, then global error handler. The logger records the final status and duration from the response `finish` event.

Run the integration suite with a dedicated `_test` database as shown above. It exercises registration/login, password hashing and token expiry, role checks, hub operations, booking and server-side charge calculation, parcel ownership/filtering, cancellation, status transitions, and 404 responses.

## Richardson Maturity Model

Level 2: The API models resources with URI paths and uses HTTP methods and status codes to represent operations and outcomes.
It does not include hypermedia controls or links in responses, so it does not reach Level 3.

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

## Task 3 scope note

Task 3's endpoint prerequisites include the three Mongoose schemas, required validation rules, timestamps, and the `{ customerId: 1, createdAt: -1 }` parcel index. Task 4 is not started: no hub seeding or Task 4 evidence/report has been added.
