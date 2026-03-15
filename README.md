# Event Booking System API

A RESTful backend API for managing events and bookings, built with Express 5, TypeScript, and PostgreSQL.

Organizers can create and manage events. Customers can browse events and book tickets.

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** Express 5
- **Database:** PostgreSQL (Neon compatible)
- **Auth:** JWT (access + refresh token rotation)
- **Validation:** Zod
- **Logging:** Pino

## Getting Started

### Prerequisites

- Node.js >= 18
- PostgreSQL database (or a [Neon](https://neon.tech) account)

### Installation

```bash
git clone <repo-url>
cd cactro-2
npm install
```

### Environment Variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | `development` / `production` / `test` | `development` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `JWT_SECRET` | Secret key for signing JWTs (min 16 chars) | — |
| `JWT_ACCESS_EXPIRY` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRY` | Refresh token lifetime | `7d` |

### Run

```bash
# Development (hot reload)
npm run dev

# Production
npm run build
npm start

# Run migrations only
npm run migrate
```

Migrations run automatically on server startup.

## API Endpoints

### Health

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Register a new user (ORGANIZER or CUSTOMER) |
| POST | `/login` | No | Login with email and password |
| POST | `/refresh` | No | Refresh access token (token rotation) |
| POST | `/logout` | No | Revoke refresh token |
| GET | `/me` | Yes | Get current user profile |

### Events (`/api/events`)

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| GET | `/` | No | — | List published events (paginated) |
| GET | `/:id` | No | — | Get event by ID |
| POST | `/` | Yes | ORGANIZER | Create a new event |
| GET | `/my/events` | Yes | ORGANIZER | List organizer's own events |
| PUT | `/:id` | Yes | ORGANIZER | Update own event |
| DELETE | `/:id` | Yes | ORGANIZER | Delete own event |

### Bookings (`/api/bookings`)

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| POST | `/` | Yes | CUSTOMER | Book tickets for an event |
| GET | `/` | Yes | CUSTOMER | List own bookings |
| GET | `/:id` | Yes | CUSTOMER | Get booking details |
| DELETE | `/:id` | Yes | CUSTOMER | Cancel booking (restores tickets) |

## Authentication

The API uses JWT-based auth with refresh token rotation:

1. **Register/Login** returns an `accessToken` (short-lived) and a `refreshToken` (7 days)
2. Use the access token in the `Authorization: Bearer <token>` header
3. When the access token expires, call `/refresh` with the refresh token to get a new pair
4. The old refresh token is revoked on each refresh (rotation)

## Project Structure

```
src/
├── config/          # Environment validation, DB pool
├── db/              # Database migrations
├── jobs/            # Background job queue and processors
├── modules/
│   ├── auth/        # Authentication (register, login, JWT, refresh tokens)
│   ├── users/       # User repository
│   ├── events/      # Event CRUD
│   └── bookings/    # Booking CRUD
├── shared/
│   ├── errors/      # AppError class
│   ├── middleware/   # Auth, role, validation, error handling
│   ├── response/    # Response formatters
│   └── types/       # TypeScript type augmentations
├── app.ts           # Express app setup
└── server.ts        # Bootstrap and entry point
```

## Database Schema

Four tables: `users`, `events`, `bookings`, and `refresh_tokens`.

- **users** — `id`, `name`, `email` (unique), `password_hash`, `role` (ORGANIZER/CUSTOMER)
- **events** — `id`, `organizer_id` (FK), `title`, `description`, `event_date`, `total_tickets`, `available_tickets`, `price`, `status` (DRAFT/PUBLISHED/CANCELLED)
- **bookings** — `id`, `customer_id` (FK), `event_id` (FK), `tickets_count`, `total_price`, `status` (CONFIRMED/CANCELLED)
- **refresh_tokens** — `id`, `user_id` (FK), `token_hash`, `expires_at`, `revoked`

Ticket availability is managed atomically using `UPDATE ... WHERE available_tickets >= $1` to prevent overbooking.

## Postman Collection

Import `postman_collection.json` at the project root for a ready-to-use API test suite.
