# FoundIt — Campus Lost & Found

FoundIt is a campus lost and found portal. Students and staff can report lost or found belongings, search community posts, and contact the person who posted an item. This is a MERN stack assessment project.

## Problem and users

Students and staff often lose everyday items around campus, while finders have no reliable place to post them. FoundIt gives the campus community one searchable board for lost and found reports, with a short path from post to return.

## Main workflows and features

- Register and sign in with email and password; passwords are hashed with bcrypt and sessions use JWTs.
- Create lost/found posts with title, description, category, location, date, and optional image.
- Browse recent posts and filter by keyword, category, and status.
- View item details; contact email is returned only to signed-in users.
- View, resolve, and delete your own posts.
- Client and server validation, API errors, loading and empty states, and mobile responsive layouts.
- A responsive glass interface with layered translucent cards, soft gradients, and reduced-motion support.

## Technologies

MongoDB, Mongoose, Express, Node.js, React, Vite, React Router, Axios, bcryptjs, jsonwebtoken, Multer, and Lucide React.

## Architecture

```text
Browser (React + Vite :5173)
  └── HTTP JSON/multipart requests (Axios, JWT bearer token)
      └── Express API (:5000)
          ├── /api/auth — register, login, current user
          ├── /api/items — browse, detail, create, update, resolve, delete, mine
          ├── Mongoose User and Item models
          └── MongoDB
```

Backend routes, controllers, models, configuration, and middleware are separate. The frontend uses pages, reusable components, an auth context, and a shared API client. Owner-only actions compare the authenticated user's ID with the item's `postedBy` field on the server.

### Data model

- `User`: trimmed name, unique lowercase email, bcrypt hash (excluded from query results), and timestamps.
- `Item`: title, description, category (`Electronics`, `ID/Cards`, `Clothing`, `Accessories`, `Books`, or `Other`), status (`lost`, `found`, or `resolved`), location, item date, optional local image path, owner reference, and timestamps.

### User workflow

1. Browse the public board and combine a keyword with category and status filters.
2. Register or sign in to post an item; browser and API validate the fields.
3. Open a post. Signed-in users can see the poster's email and contact them directly.
4. The post owner can update, mark the item resolved, or delete it from My Posts.

## Requirements and setup

Use Node.js 20.19+ and npm, with MongoDB running locally or an Atlas URI.

```sh
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run install:all
```

Set `MONGODB_URI` and a long random `JWT_SECRET` in `backend/.env`. `CLIENT_ORIGIN` defaults to `http://localhost:5173`; `PORT` defaults to `5000`. `VITE_API_URL` defaults to `http://localhost:5000/api`.

## Run

Start these from the project root in two terminals:

```sh
npm run dev:backend
npm run dev:frontend
```

Open <http://localhost:5173>. API health: <http://localhost:5000/api/health>. Or run each app with `npm run dev --prefix backend` and `npm run dev --prefix frontend`.

## Checks

Run the backend API integration suite (it starts a temporary MongoDB instance) and create the frontend production build:

```sh
npm test --prefix backend
npm run build --prefix frontend
npm audit --prefix backend
npm audit --prefix frontend
```

The integration checks cover registration, password hashing and login, current-user authentication, request validation, item create and search filters, signed-in-only contact email, image upload and static serving, owner permissions, resolve, update, delete, and 404 behavior. Manual browser checks should also cover responsive layouts and the browser upload control.

## API overview

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Get JWT |
| GET | `/api/auth/me` | Signed in | Current profile |
| GET | `/api/items?search=&category=&status=` | Public | Search and filter |
| GET | `/api/items/:id` | Public (email requires sign in) | Item details |
| POST | `/api/items` | Signed in | Create; optional multipart `image` |
| PUT | `/api/items/:id` | Owner | Update |
| PATCH | `/api/items/:id/resolve` | Owner | Resolve |
| DELETE | `/api/items/:id` | Owner | Delete |
| GET | `/api/items/mine` | Signed in | List own posts |

## Validation and limitations

The API validates required fields, item enums and lengths, email shape, and password length. Images must have an image MIME type and be no larger than 5 MB. API failures return JSON with `success` and `message`. This MVP has no rate limiting, password reset, real-time chat, notifications, moderation panel, or multi-campus support. Images are stored on the backend filesystem; production should use object storage. Contact emails are visible to authenticated community members.

## Screenshots and demo

### Home page (mobile layout)

![FoundIt home page on a mobile viewport](docs/screenshots/home-mobile.jpg)

This screenshot was captured from the local Vite preview. The API was not connected during capture, so the “Recently posted” section shows the expected connection error state. No hosted demo is configured; use the local setup above to try the complete application with MongoDB.

## AI development experience: Code0

CodeZero was opened in the FoundIt VS Code workspace and selected with its Codex provider. Three read-only development requests were attempted, but CodeZero did not return a review or generate code. After the extension remained in “working” for several minutes, a retry ended with `Codex app-server did not create a thread`. The project changes and test cases below were completed and verified independently. These attempts are documented honestly; they do not satisfy the requirement for 3–5 successful CodeZero-assisted activities.

| Activity | Request sent in CodeZero | What CodeZero returned | Independent check and outcome |
| --- | --- | --- | --- |
| 1. API review | Review auth, item API responses, ownership, validation, and uploads | No response; remained “working” | Independently reviewed the routes and controllers; integration coverage verifies auth, privacy, filters, validation, and owner checks. |
| 2. Bug investigation | Find one concrete bug or risk in auth and item APIs | No response; remained “working” | Independently added category/status filter validation and rejected `resolved` as a new-post status; integration tests passed. |
| 3. Test planning | Find an uncovered API error-handling edge case and suggest a focused test | Failed with `Codex app-server did not create a thread` | No suggestion was available to verify. The existing API suite passed; this request produced no CodeZero-assisted change. |

## GitHub submission

Public repository: <https://github.com/AdhavaJ/foundit-campus-lost-and-found>.

No hosted demo is configured. To run a local demo, follow the setup and run instructions above.
