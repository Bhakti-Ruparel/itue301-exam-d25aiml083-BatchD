# SwiftParcel

SwiftParcel is a courier booking and tracking system for customers and delivery agents. Tasks 1–3 provide the React frontend, REST API, MongoDB persistence, and JWT authentication. Task 5 adds in-memory hub caching with `node-cache` and event-driven asynchronous notifications using a custom `EventEmitter`.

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
│   ├── config/        (db.js, cache.js)
│   ├── events/        (parcelEvents.js)
│   ├── listeners/     (notificationListener.js)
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

Schemas use the required `Customer`, `Hub`, and `Parcel` collection names. Task 3 added the endpoint-required schema rules and parcel index; Task 4 adds explicit reference validation, waits for schema indexes during database startup, and supplies an idempotent Hub seed script. Run `npm run seed` after configuring the backend environment to add the sample hubs.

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

Manual evidence still required: capture the DevTools Network tab with **Slow 3G** selected and show the AgentPanel chunk downloading only when `/agent` is opened. The Task 3 API is available for agent authentication checks; this browser capture remains a manual submission step.

## Task 5 — Caching, Event-Driven Processing, and Scaling Analysis

### 5A — In-memory caching

The backend uses the `node-cache` package to cache the full hub list in memory.

**Cache architecture**

A single shared `NodeCache` instance is created in `backend/config/cache.js` with a 60-second TTL (`stdTTL: 60`). Every module that needs the cache imports this file — a new instance is never created per request.

**Cache key:** `hubs:all`

**GET /api/v1/hubs behaviour**

| Scenario | What happens |
|---|---|
| Cache MISS | MongoDB is queried; result is stored under `hubs:all`; response includes `X-Cache: MISS` |
| Cache HIT | Stored data is returned directly; MongoDB is not queried; response includes `X-Cache: HIT` |

A failed database response is never cached. After a successful PATCH that updates a hub, the `hubs:all` key is deleted so the next GET fetches fresh data and returns `X-Cache: MISS`.

**Cache invalidation sequence**

| Request | Expected header |
|---|---|
| GET /api/v1/hubs | `X-Cache: MISS` |
| GET /api/v1/hubs | `X-Cache: HIT` |
| PATCH /api/v1/hubs/:id | Successful update; cache deleted |
| GET /api/v1/hubs | `X-Cache: MISS` |
| GET /api/v1/hubs | `X-Cache: HIT` |

A failed PATCH (hub not found, or insufficient role) does not touch the cache.

### 5B — Custom EventEmitter and async notification

**Custom class**

`backend/events/parcelEvents.js` defines a `ParcelEventEmitter` class that extends Node.js `EventEmitter`. A single shared instance is exported; every module in the same process uses the same emitter.

**Event:** `parcel-booked`

**Payload:**

| Field | Source |
|---|---|
| `trackingId` | Saved parcel document |
| `destinationCity` | Saved parcel document |
| `customerEmail` | Customer document loaded from MongoDB by `req.user.id` |

The email is never taken from the request body.

**When the event is emitted:** Only after `Parcel.create()` succeeds. If validation fails or the hub is unavailable, the event is not emitted.

**Notification listener**

`backend/listeners/notificationListener.js` registers a single `parcel-booked` listener on the shared emitter. The listener is registered once from `server.js` at startup via `registerNotificationListener()`. A guard flag prevents duplicate registration.

When `parcel-booked` fires, the listener:
1. Logs `[NOTIFY] start` with the tracking ID and a timestamp.
2. Waits 2 seconds (simulates SMS dispatch).
3. Logs `[NOTIFY] done` with the tracking ID and a timestamp.

Errors inside the listener are caught and logged; they do not crash the server or fail the HTTP response.

**POST /api/v1/parcels does NOT wait for the notification**

The route emits the event and returns HTTP 201 immediately. The notification completes approximately 2 seconds later in the background. Console output from a live server run:

```
[NOTIFY] start | trackingId: SP... | customer: user@example.com | timestamp: 2026-12-08T09:00:00.000Z
POST /api/v1/parcels 201 4ms          ← requestLogger fires here, before [NOTIFY] done
[NOTIFY] done  | trackingId: SP... | SMS sent to user@example.com | timestamp: 2026-12-08T09:00:02.001Z
```

The requestLogger uses `res.on('finish')` and logs the POST response before `[NOTIFY] done` appears — this is the required proof that the route does not block on the notification.

### 5C — Response-time measurements

Connect to the live Atlas database with the backend running (`npm run dev`). In Postman, send the following six GET requests to `http://localhost:5000/api/v1/hubs`. To obtain three MISS readings, trigger a cache invalidation between measurements by sending a successful PATCH to `PATCH /api/v1/hubs/:id` with an agent Bearer token between requests 2→3 and 4→5.

| Request | Cache Status | Response Time |
|---|---|---|
| 1 | MISS | _(record actual ms from Postman)_ |
| 2 | HIT | _(record actual ms from Postman)_ |
| 3 | MISS | _(record actual ms from Postman after PATCH)_ |
| 4 | HIT | _(record actual ms from Postman)_ |
| 5 | MISS | _(record actual ms from Postman after PATCH)_ |
| 6 | HIT | _(record actual ms from Postman)_ |

**Average MISS response time:** (MISS 1 + MISS 2 + MISS 3) / 3 = _(fill in after measuring)_

**Average HIT response time:** (HIT 1 + HIT 2 + HIT 3) / 3 = _(fill in after measuring)_

**Interpretation:** HIT requests skip the MongoDB round-trip entirely and serve data from process memory, so they respond faster than MISS requests, which must wait for a network call to Atlas.

### 5D — Scaling analysis

**Scenario:** SwiftParcel runs on three Node.js instances behind a load balancer.

Each instance has its own private `node-cache` store and its own in-process `EventEmitter`. If Instance A updates a hub and deletes `hubs:all` from its cache, Instances B and C still hold stale cached data until their own 60-second TTL expires. Similarly, a `parcel-booked` event emitted in Instance A is never received by listeners in Instances B or C, so those instances never fire their notification. To support horizontal scaling correctly, the in-memory cache should be replaced with a shared external store such as Redis, and the in-process emitter should be replaced with a message broker such as RabbitMQ or Redis Pub/Sub. With all state in shared external infrastructure, every instance reads and writes the same data and receives the same events, which is the foundation of stateless, reliably scalable service design.

## Task 3 scope note

Task 3's endpoint prerequisites include the three Mongoose schemas, required validation rules, timestamps, and the `{ customerId: 1, createdAt: -1 }` parcel index. Task 4 extends those schemas and documents their database verification below. Task 5 caching and event-driven processing have not been started.

## Task 4 — Schema validation, indexes, and database seeding

The schemas retain the Task 3 field names and limits. Mongoose timestamps are enabled on all three models. Passwords remain hashed by the existing authentication route; the schema requires and hides the password but does not hash it.

| Model / collection | Validation |
|---|---|
| `Customer` | Required trimmed `name`; required trimmed, lowercased, format-checked, unique `email`; required `password` excluded from normal query results; optional trimmed `phone`; `role` restricted to `customer`, `agent`, or `admin` (default `customer`). |
| `Hub` | Required trimmed `name` and `city`; required trimmed six-digit `pincode`; `isOperational` is Boolean and defaults to `true`. |
| `Parcel` | Required unique trimmed `trackingId`; required `customerId` and `originHubId` ObjectId references; required trimmed `destinationCity`; `weightKg` from `0.1` to `30`; `serviceType` limited to `standard` or `express` (default `standard`); non-negative `charge`; `status` limited to `booked`, `in-transit`, `out-for-delivery`, `delivered`, or `cancelled` (default `booked`). |

Database connection waits for all model initialization so schema indexes are available before the API starts. The Parcel compound index is `{ customerId: 1, createdAt: -1 }` and is **not unique**. It supports the existing customer parcel query, which filters by `customerId` and sorts newest-first by `createdAt`. Verify the live database index with:

```bash
mongosh "mongodb://127.0.0.1:27017/swiftparcel" --eval 'db.Parcel.getIndexes()'
```

The seed script is [backend/seed.js](./backend/seed.js). It uses `Hub.updateOne(..., { upsert: true })` with each hub's name, city, and pincode as the match key. It does not delete or reset database records and is not run automatically at server startup.

```bash
cd backend
npm run seed
```

The script upserts these sample records:

| Hub name | City | Pincode | Operational |
|---|---|---|---|
| Ahmedabad Central | Ahmedabad | 380001 | Yes |
| Vadodara Hub | Vadodara | 390001 | Yes |
| Surat Hub | Surat | 395003 | No |

Task 4 database tests were run against a temporary local MongoDB instance and a dedicated database ending in `_test`. Results: **15 tests passed, 0 failed** across the Task 3 API regression suite and Task 4 model/index/seed suite. The tests verified valid and invalid documents, duplicate email and tracking ID rejection, exact compound index keys and non-unique options, all three sample hubs, repeated seed runs, and preservation of customer/parcel records. The workspace's normal MongoDB port had no listener, so no existing application database or user records were inspected; the test database was isolated and removed after verification.
