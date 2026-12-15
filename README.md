# 🎉 EventHive API

> **Event & Ticket Booking Platform**
>
> A modular RESTful backend API built with **Express 5**, **TypeScript**, and **PostgreSQL (`pg`)** for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

---

## 🔗 Project Links

- **GitHub Repository:** https://github.com/ShafiulAlamDev/eventhive-api/tree/main
- **Live Deployment:** `https://eventhive-api.onrender.com` *(replace with your live URL)*
- **Technical Interview Video:** `https://drive.google.com/...` *(replace with your public video link)*

---

## 🛠️ Tech Stack

- **Runtime:** Node.js (LTS)
- **Language:** TypeScript (`strict: true`)
- **Framework:** Express 5 (`express@^5.3.0`)
- **Database:** PostgreSQL using native `pg` (`Pool`) with parameterized raw SQL queries (no ORM)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & password hashing (`bcryptjs`)
- **Validation & Error Handling:** Custom request validation middleware, centralized `globalErrorHandler`, `routeNotFoundHandler`, and custom `AppError` class

---

## 👥 User Roles & Permissions

| Role | Permissions |
| :--- | :--- |
| **`attendee`** | Register/login, browse and search public events, book tickets, view own booking history, and cancel own bookings |
| **`organizer`** | All `attendee` permissions (except booking their own events — returns `403`), plus creating, updating, and deleting their own events |

---

## 📂 Project Structure

```text
├── package.json
├── tsconfig.json
├── .env.example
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

## ⚙️ Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/ShafiulAlamDev/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the project root by copying `.env.example`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

Then update `.env` with your database and JWT credentials:

```env
PORT=5000
DATABASE_URL=postgresql://username:password@localhost:5432/eventhive
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRES_IN=7d
```

### 4. Run the application
```bash
# Development (with tsx watch)
npm run dev

# Build TypeScript to ./dist
npm run build
```

On startup, `initDB()` in `src/config/db.ts` automatically creates the `users`, `events`, and `bookings` tables if they do not exist.

---

## 🗄️ Database Schema

1. **`users`**
   - `id` (PK), `name`, `email` (`UNIQUE`), `password` (hashed, never returned), `role` (`'attendee'` default), `created_at`, `updated_at`
2. **`events`**
   - `id` (PK), `title`, `description`, `category`, `date`, `location`, `total_seats` (`CHECK > 0`), `available_seats` (`CHECK >= 0 AND <= total_seats`), `price` (`DECIMAL(10, 2) CHECK >= 0`), `organizer_id` (FK → `users.id` `ON DELETE CASCADE`), `created_at`, `updated_at`
3. **`bookings`**
   - `id` (PK), `event_id` (FK → `events.id` `ON DELETE CASCADE`), `attendee_id` (FK → `users.id` `ON DELETE CASCADE`), `tickets_booked` (`CHECK > 0`), `total_price` (`DECIMAL(10, 2) CHECK >= 0`), `status` (`'confirmed'` default), `created_at`, `updated_at`

---

## 🌐 API Endpoints

Base URL: `http://localhost:5000`

### Root
- `GET /` — Health/root info (`200 OK`)

---

### 🔹 Auth Module (`/api/v1/auth`)

#### 1. Register User
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Body:**
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
  *(Note: `role` is optional and defaults to `"attendee"`. Allowed: `"attendee"`, `"organizer"`.)*
- **Responses:** `201 Created` · `400` validation failure · `409` email already registered

#### 2. Login User
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Responses:** `200 OK` (returns `{ token, user }`) · `400` validation failure · `401` invalid email or password

---

### 🔹 Events Module (`/api/v1/events`)

Protected endpoints accept `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`.

#### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` only)
- **Body:**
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
- **Responses:** `201 Created` · `400` validation failure · `401` unauthorized · `403` not an organizer

#### 4. Get All Events
- **Endpoint:** `GET /api/v1/events` (optional `?search=TypeScript`)
- **Access:** Public
- **Query:** `search` — case-insensitive partial match (`ILIKE`) on `title` or `description`; ordered by `created_at DESC`.
- **Responses:** `200 OK` (returns `[]` when empty)

#### 5. Get Single Event
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Responses:** `200 OK` (includes nested `organizer: { id, name, email }`) · `400` invalid id · `404` event not found

#### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Updatable Fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required)
- **Business Rule:** Updating `total_seats` recalculates `available_seats = new_total_seats - confirmed_sold` and rejects with `400` if negative.
- **Responses:** `200 OK` · `400` validation / empty body / below sold seats · `401` · `403` not owner · `404` not found

#### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (`organizer` who created the event)
- **Business Rule:** Rejects with `400` if the event has any `confirmed` bookings; otherwise deletes the event (cascade-deleting any `cancelled` bookings).
- **Responses:** `200 OK` · `400` has confirmed bookings · `401` · `403` not owner · `404` not found

---

### 🔹 Bookings Module (`/api/v1/bookings`)

#### 8. Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Business Rules:**
  - Organizers cannot book their own events (`403`).
  - Rejects past events (`400`) and insufficient seats (`400`).
  - Calculates `total_price = event.price * tickets_booked`, decrements `available_seats`, and creates a `confirmed` booking inside a transaction.
- **Responses:** `201 Created` · `400` validation / sold out / past event · `401` · `403` own event · `404` event not found

#### 9. Get User Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (returns bookings for `req.user.id`, newest first, with nested `event` details)
- **Responses:** `200 OK` (returns `[]` when empty) · `401` unauthorized

#### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Business Rules:**
  - Rejects if already `cancelled` (`409`) or if the event has already started (`400`).
  - Updates booking status to `cancelled` and restores `tickets_booked` back to `events.available_seats`.
- **Responses:** `200 OK` · `400` invalid id / past event · `401` · `403` not owner · `404` not found · `409` already cancelled
