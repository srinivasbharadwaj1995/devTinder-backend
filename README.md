# DevTinder Backend

[![CI](https://github.com/srinivasbharadwaj1995/devTinder-backend/actions/workflows/ci.yml/badge.svg)](https://github.com/srinivasbharadwaj1995/devTinder-backend/actions/workflows/ci.yml)

REST API for DevTinder, a "Tinder for developers" where developers create a profile, discover other developers and connect with them.

**Status:** in active development. The core API is complete and tested; deployment is next.

## Tech stack

| Area | Technology |
|---|---|
| Runtime | Node.js (ES modules) |
| Framework | Express 5 |
| Database | MongoDB Atlas with Mongoose |
| Authentication | JSON Web Tokens in HTTP-only cookies |
| Password hashing | bcrypt |
| Testing | Node.js test runner with an in-memory MongoDB |
| CI | GitHub Actions |

## Features

- Sign up, log in and log out
- View and update your own profile
- Delete your account
- Mark developers as interested or ignored, and accept or reject requests you receive
- See pending requests and your connections
- Browse a paginated feed of developers you have not interacted with yet
- Protected routes through a reusable authentication middleware

## Design decisions

- **Tokens in HTTP-only cookies.** Client-side JavaScript cannot read the token, which limits the damage of an XSS attack. Cookies are also `SameSite=Strict`, and `Secure` in production.
- **Passwords are never returned.** They are hashed with bcrypt and excluded from queries by default at the schema level.
- **Allowlisted profile updates.** Only named profile fields can be changed. A request that includes `email`, `password` or any unknown field is rejected, which prevents mass assignment.
- **Identity comes from the token.** Protected routes take the logged-in user from the verified JWT, never from an ID sent by the client, so users can only act as themselves.
- **Only the receiver can review a request.** The sender cannot accept their own request, and a request can only be reviewed once.
- **Duplicate requests are blocked twice.** The API checks both directions before saving, and a unique database index stops identical requests that arrive at the same moment.
- **Private data stays private.** The feed, requests and connections return only public profile fields, never email addresses.
- **Rate-limited login.** Each IP address gets 10 login attempts every 15 minutes, which slows down password guessing.
- **Server-side validation.** Input is checked on the server, with clear `400` responses for invalid data.

## How connecting works

1. A developer browses the feed and marks someone as `interested` or `ignored`.
2. An `interested` request appears in the other developer's pending requests.
3. They set it to `accepted` or `rejected`. Once accepted, both see each other in their connections.

Developers who already have a request between them, whatever its status, no longer appear in each other's feed.

## API

| Method | Endpoint | Description | Login required |
|---|---|---|---|
| POST | `/auth/signup` | Create an account and log in | No |
| POST | `/auth/login` | Log in | No |
| POST | `/auth/logout` | Clear the login cookie | No |
| GET | `/user/profile` | Get your profile | Yes |
| PATCH | `/user/profile` | Update your profile | Yes |
| DELETE | `/user/account` | Delete your account | Yes |
| GET | `/user/requests` | List pending requests you received | Yes |
| GET | `/user/connections` | List your connections | Yes |
| GET | `/user/feed?page=1&limit=10` | Discover new developers (max 50 per page) | Yes |
| POST | `/request/send/:status/:toUserId` | Send `interested` or `ignored` | Yes |
| POST | `/request/review/:status/:requestId` | Set a received request to `accepted` or `rejected` | Yes |
| GET | `/health` | Health check | No |

### Example

```http
PATCH /user/profile
Content-Type: application/json

{
  "about": "Full Stack Developer",
  "skills": ["Node.js", "React"]
}
```

If a field is not allowed, the API explains why:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["email cannot be updated"]
}
```

## Project structure

```
src/
├── config/        Database connection
├── controllers/   Request handling and business logic
├── middlewares/   JWT authentication
├── models/        Mongoose schemas
├── routes/        Route definitions
├── utils/         Input validation
├── app.js         Express app and middleware setup
└── server.js      Entry point
```

## Run locally

You need Node.js 20.19 or later and a MongoDB database (local or Atlas).

```bash
git clone https://github.com/srinivasbharadwaj1995/devTinder-backend.git
cd devTinder-backend
npm install
```

Copy the example environment file, then fill in your own values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign login tokens |
| `PORT` | Port for the API (defaults to 3000) |

Start the development server:

```bash
npm run dev
```

The API runs at `http://localhost:3000`. It accepts browser requests from a frontend at `http://localhost:5173`; change the CORS origin in `src/app.js` if yours runs elsewhere.

## Tests

```bash
npm test
```

The tests call the real API against a temporary in-memory MongoDB, so they never touch your own database. The first run downloads MongoDB. GitHub Actions runs them on every push to `main` and on every pull request.

## Roadmap

- [x] Authentication
- [x] Profile management
- [x] Connection requests: send, ignore, accept and reject
- [x] Developer feed with pagination
- [ ] Chat between connected developers
- [x] Automated tests and CI
- [ ] Deployment
- [ ] Migration to TypeScript
