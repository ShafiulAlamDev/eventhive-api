# 🎉 EventHive API

A scalable, modular RESTful backend API for managing community events, ticket reservations with real-time seat inventory, and role-based event organization—built with **Express 5**, **TypeScript**, and **PostgreSQL (`pg`)**.

---

## 🔗 Links

- **GitHub Repository:** https://github.com/ShafiulAlamDev/eventhive-api/tree/main
- **Live Deployment:** `https://eventhive-api.onrender.com` *(update with your live URL)*
- **Technical Interview Video:** `https://drive.google.com/...` *(update with your public video link)*

---

## 📖 Overview

EventHive API powers an event and ticket booking platform supporting two user roles (`attendee` and `organizer`). Public users can browse and search events, while authenticated users can book tickets or cancel their reservations with automatic seat-count synchronization. Organizers can create, update, and delete their own events with built-in safeguards to preserve booking history.

**Key Features**
- **Stateless JWT Authentication & RBAC:** Supports `attendee` and `organizer` roles with `Bearer <token>` or raw `<token>` `Authorization` headers.
- **Transactional Seat Inventory:** Uses PostgreSQL transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) and row-level locks (`FOR UPDATE`) to prevent overbooking and keep `available_seats` accurate on bookings, cancellations, and capacity updates.
- **Raw Parameterized SQL (`pg.Pool`):** Every database query uses `$1, $2, ...` placeholders with no ORM.
- **Custom Validation & Centralized Error Handling:** Dedicated validation middlewares (`validate.create.event.ts`, `validate.update.event.ts`, `validate.create.booking.ts`), `AppError`, `routeNotFoundHandler`, and `globalErrorHandler`.
- **Automatic Schema Initialization:** `initDB()` creates `users`, `events`, and `bookings` tables with `CHECK`, `UNIQUE`, `NOT NULL`, and `FOREIGN KEY` constraints on startup.

---

## 🛠️ Tech Stack

| Layer / Tool | Technology |
| :--- | :--- |
| **Runtime** | Node.js (LTS) |
| **Language** | TypeScript (`strict: true`) |
| **Framework** | Express 5 (`express@^5.3.0`) |
| **Database** | PostgreSQL via native `pg` (`Pool`) |
| **Authentication** | `jsonwebtoken` + `bcryptjs` |
| **Configuration** | `dotenv` |
| **Dev Runner** | `tsx` (`tsx watch ./src/server.ts`) |

---

## 🏗️ Architecture

The project follows a **feature-based modular layered architecture** (`route` → `controller` → `service`), with shared configuration, middleware, types, and utilities:

```text
├── .env.example
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.ts
    │   ├── globalErrorHandler.ts
    │   ├── index.d.ts
    │   ├── logger.ts
    │   ├── validate.create.booking.ts
    │   ├── validate.create.event.ts
    │   └── validate.update.event.ts
    ├── types/
    │   └── index.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── sencResponse.ts
    └── modules/
        ├── auth/
        │   ├── auth.controller.ts
        │   ├── auth.route.ts
        │   ├── auth.service.ts
        │   └── user.interface.ts
        ├── events/
        │   ├── event.controller.ts
        │   ├── event.route.ts
        │   └── event.service.ts
        ├── bookings/
        │   ├── booking.controller.ts
        │   ├── booking.route.ts
        │   └── booking.service.ts
        └── users/
            ├── user.controller.ts
            ├── user.interface.ts
            ├── user.route.ts
            └── user.service.ts
```

---

## 🗄️ Database Schema

### `users`
| Column | Type & Constraints | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Unique user ID |
| `name` | `VARCHAR(255) NOT NULL` | Display name |
| `email` | `VARCHAR(255) UNIQUE NOT NULL` | Unique login email |
| `password` | `VARCHAR(255) NOT NULL` | Bcrypt-hashed password |
| `role` | `VARCHAR(20) DEFAULT 'attendee'` | `'attendee'` or `'organizer'` |
| `created_at` | `TIMESTAMP DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMP DEFAULT NOW()` | Last update timestamp |

### `events`
| Column | Type & Constraints | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Unique event ID |
| `title` | `VARCHAR(255) NOT NULL` | Event title |
| `description` | `TEXT NOT NULL` | Event description |
| `category` | `VARCHAR(100) NOT NULL` | Event category |
| `date` | `TIMESTAMP NOT NULL` | Event date/time |
| `location` | `TEXT NOT NULL` | Venue or online link |
| `total_seats` | `INT NOT NULL CHECK (total_seats > 0)` | Maximum capacity |
| `available_seats` | `INT NOT NULL CHECK (available_seats >= 0 AND available_seats <= total_seats)` | Remaining seats |
| `price` | `DECIMAL(10, 2) NOT NULL CHECK (price >= 0)` | Ticket price |
| `organizer_id` | `INT NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Event owner |
| `created_at` | `TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP` | Creation timestamp |
| `updated_at` | `TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP` | Last update timestamp |

### `bookings`
| Column | Type & Constraints | Description |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Unique booking ID |
| `event_id` | `INT NOT NULL REFERENCES events(id) ON DELETE CASCADE` | Booked event |
| `attendee_id` | `INT NOT NULL REFERENCES users(id) ON DELETE CASCADE` | Booking user |
| `tickets_booked` | `INTEGER NOT NULL CHECK (tickets_booked > 0)` | Number of tickets |
| `total_price` | `DECIMAL(10, 2) NOT NULL CHECK (total_price >= 0)` | `tickets_booked * event.price` |
| `status` | `VARCHAR(20) NOT NULL DEFAULT 'confirmed'` | `'confirmed'` or `'cancelled'` |
| `created_at` | `TIMESTAMP DEFAULT NOW()` | Creation timestamp |
| `updated_at` | `TIMESTAMP DEFAULT NOW()` | Last update timestamp |

---

## ⚙️ Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/ShafiulAlamDev/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment Variables (`.env.example`)
Create a `.env` file in the project root from `.env.example`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Update `.env` with your configuration:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
```

### 4. Start the server
```bash
# Development mode (hot reload)
npm run dev

# Build TypeScript to ./dist
npm run build
```

---

## 🔐 Authentication

- **JWT Payload:** `{ "id": <user_id>, "role": "<attendee | organizer>" }`
- **Authorization Header:** Every protected route accepts both:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- **Middleware Behavior:**
  - Missing, malformed, invalid, or expired token → `401 Unauthorized`
  - Valid token with insufficient role or non-owner access → `403 Forbidden`
  - Decoded user payload is attached to `req.user` (typed via `src/middleware/index.d.ts`).

---

## 📡 API Documentation

Base URL: `http://localhost:5000`

### Endpoint Summary

| # | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| 2 | `POST` | `/api/v1/auth/login` | Public | Authenticate user & get JWT |
| 3 | `POST` | `/api/v1/events` | `organizer` | Create a new event |
| 4 | `GET` | `/api/v1/events` | Public | List/search all events |
| 5 | `GET` | `/api/v1/events/:id` | Public | Get event details with organizer |
| 6 | `PATCH` | `/api/v1/events/:id` | `organizer` (owner) | Update event & adjust seats |
| 7 | `DELETE` | `/api/v1/events/:id` | `organizer` (owner) | Delete event (if no confirmed bookings) |
| 8 | `POST` | `/api/v1/bookings` | `attendee` / `organizer` | Book tickets for an event |
| 9 | `GET` | `/api/v1/bookings` | Authenticated user | Get current user's bookings |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Booking owner | Cancel booking & restore seats |

---

### 1. User Registration
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Request Body:** (`role` is optional and defaults to `"attendee"`)
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Request Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
- **Errors:** `400` validation failure · `401` invalid email or password

---

### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure · `401` unauthorized · `403` caller is not an organizer

---

### 4. Get All Events (with optional search)
- **Endpoint:** `GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`
- **Access:** Public
- **Query Params:** `search` *(optional)* — case-insensitive partial match (`ILIKE`) on `title` or `description`. Results are ordered by `created_at DESC`.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns and modular design.",
        "category": "tech",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 50,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-11-15T10:30:00.000Z",
        "updated_at": "2026-11-15T10:30:00.000Z"
      }
    ]
  }
  ```

---

### 5. Get Single Event by ID
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Updatable Fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required)
- **Business Rule:** If `total_seats` is updated, `available_seats = new_total_seats - confirmed_tickets_sold`. Rejects with `400` if `available_seats` would become negative.
- **Request Body:**
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure / empty body / `total_seats` below sold · `401` · `403` not owner · `404` event not found

---

### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Business Rule:** Rejects with `400` if any `confirmed` bookings exist; otherwise deletes the event (and cascade-deletes any `cancelled` bookings).
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
- **Errors:** `400` event has confirmed bookings · `401` · `403` not owner · `404` event not found

---

### 8. Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Request Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Business Rules:**
  - Organizers cannot book their own events (`403`).
  - Rejects past events (`400`) and insufficient seats (`400`).
  - Calculates `total_price = event.price * tickets_booked`, decrements `available_seats`, and creates a `confirmed` booking.
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation failure / insufficient seats / past event · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get User Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (returns only `req.user.id` bookings, newest first)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```
- **Errors:** `401` missing/invalid token

---

### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`
- **Business Rules:**
  - Rejects if already `cancelled` (`409`) or if the event has already passed (`400`).
  - Sets `status = 'cancelled'` and adds `tickets_booked` back to `events.available_seats`.
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id / past event · `401` · `403` not owner · `404` booking not found · `409` already cancelled

---

## 🚨 HTTP Status Codes

| Code | Meaning |
| :--- | :--- |
| `200 OK` | Successful `GET`, `PATCH`, or `DELETE` operation |
| `201 Created` | Resource created (`signup`, `create event`, `book tickets`) |
| `400 Bad Request` | Validation error, invalid ID, sold out, past event, `total_seats` below sold, or delete blocked by confirmed bookings |
| `401 Unauthorized` | Missing, malformed, invalid, or expired JWT token; invalid login credentials |
| `403 Forbidden` | Insufficient role, organizer booking own event, or modifying another user's resource |
| `404 Not Found` | Event, booking, user, or route does not exist |
| `409 Conflict` | Email already registered or booking already cancelled |
| `500 Internal Server Error` | Unexpected server or database error |

---

## 🔒 Security Notes

- **SQL Injection Prevention:** All PostgreSQL queries use parameterized placeholders (`$1, $2, ...`) via `pg.Pool`; user input is never interpolated into SQL strings.
- **Password Protection:** Passwords are hashed using `bcryptjs` before storage and are excluded from API responses.
- **Token-Derived Identity:** `organizer_id` and `attendee_id` are always taken from the verified JWT payload (`req.user.id`), never trusted from the request body.
- **Concurrency Safety:** Seat-modifying operations (booking, cancelling, updating `total_seats`, deleting events) run inside database transactions with row-level locks (`FOR UPDATE`).
- **Safe Error Responses:** Centralized error handling avoids exposing stack traces or raw SQL errors to clients.
