# DevTinder Backend

REST API for DevTinder, a "Tinder for developers" where developers create a profile, discover other developers and connect with them.

**Status:** in active development. Authentication and profile management are complete; connection requests are next.

## Tech stack

| Area | Technology |
|---|---|
| Runtime | Node.js (ES modules) |
| Framework | Express 5 |
| Database | MongoDB Atlas with Mongoose |
| Authentication | JSON Web Tokens in HTTP-only cookies |
| Password hashing | bcrypt |

## Features

- Sign up, log in and log out
- View and update your own profile
- Delete your account
- Protected routes through a reusable authentication middleware

## Design decisions

- **Tokens in HTTP-only cookies.** Client-side JavaScript cannot read the token, which limits the damage of an XSS attack. Cookies are also `SameSite=Strict`, and `Secure` in production.
- **Passwords are never returned.** They are hashed with bcrypt and excluded from queries by default at the schema level.
- **Allowlisted profile updates.** Only named profile fields can be changed. A request that includes `email`, `password` or any unknown field is rejected, which prevents mass assignment.
- **Identity comes from the token.** Profile routes use the user ID in the verified JWT, never one sent by the client, so users can only act on their own account.
- **Server-side validation.** Input is checked on the server, with clear `400` responses for invalid data.

## API

| Method | Endpoint | Description | Login required |
|---|---|---|---|
| POST | `/auth/signup` | Create an account and log in | No |
| POST | `/auth/login` | Log in | No |
| POST | `/auth/logout` | Clear the login cookie | No |
| GET | `/user/profile` | Get your profile | Yes |
| PATCH | `/user/profile` | Update your profile | Yes |
| DELETE | `/user/account` | Delete your account | Yes |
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

Create a `.env` file in the project root:

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
PORT=3000
```

Start the development server:

```bash
npm run dev
```

The API runs at `http://localhost:3000`.

## Roadmap

- [x] Authentication
- [x] Profile management
- [ ] Connection requests: send, ignore, accept and reject
- [ ] Developer feed with pagination
- [ ] Chat between connected developers
- [ ] Automated tests
- [ ] Migration to TypeScript


