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
          ├── GridFS image storage on Vercel
          └── MongoDB
```

Backend routes, controllers, models, configuration, and middleware are separate. The frontend uses pages, reusable components, an auth context, and a shared API client. Owner-only actions compare the authenticated user's ID with the item's `postedBy` field on the server.

### Data model

- `User`: trimmed name, unique lowercase email, bcrypt hash (excluded from query results), and timestamps.
- `Item`: title, description, category (`Electronics`, `ID/Cards`, `Clothing`, `Accessories`, `Books`, or `Other`), status (`lost`, `found`, or `resolved`), location, item date, optional image URL, owner reference, and timestamps. Local development stores images in `backend/uploads`; Vercel stores them in MongoDB GridFS.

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

## Deploy with Vercel and GitHub

The public GitHub repository is deployed with Vercel's two-project monorepo setup: one Vercel project serves the Vite frontend and another runs the Express API.

- Live app: <https://foundit-campus-lost-and-found-web.vercel.app/>
- API health: <https://foundit-campus-lost-and-found-api.vercel.app/api/health>
- Public source: <https://github.com/AdhavaJ/foundit-campus-lost-and-found>

Vercel's [monorepo guide](https://vercel.com/docs/monorepos) documents importing separate root directories from the same repository, and its [Express guide](https://vercel.com/docs/frameworks/backend/express) documents the default-export app entry point used by the API.

1. Create a MongoDB Atlas database and copy its application connection string.
2. In Vercel, import `AdhavaJ/foundit-campus-lost-and-found` as a project with **Root Directory** `frontend`. Keep the Vite build command (`npm run build`) and output directory (`dist`). The checked-in [`frontend/vercel.json`](frontend/vercel.json) sends client-side routes back to `index.html` for deep links.
3. Import the same GitHub repository again as a second Vercel project with **Root Directory** `backend`. Vercel detects the Express app in `app.js`.
4. Add `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` to the backend project's Production environment. Use a long random JWT secret and the exact production frontend origin (for example, `https://your-frontend.vercel.app`). Add comma-separated preview origins to `CLIENT_ORIGIN` if preview deployments also need browser access.
5. Deploy the backend and copy its production domain. In the frontend project's Production environment, set `VITE_API_URL` to the API domain followed by `/api` (for example, `https://your-api.vercel.app/api`), then redeploy the frontend.

Vercel serves the frontend's build output and runs Express as a Node.js Function. Vercel does not serve Express static files, so production image uploads are stored in MongoDB GridFS and served through `/api/images/:id`; local development keeps file uploads in `backend/uploads`. See Vercel's [Vite guide](https://vercel.com/docs/frameworks/frontend/vite) and [Express limitations](https://vercel.com/docs/frameworks/backend/express#limitations).

## Checks

Run the backend API integration suite (it starts a temporary MongoDB instance) and create the frontend production build:

```sh
npm test --prefix backend
npm run build --prefix frontend
npm audit --prefix backend
npm audit --prefix frontend
```

The integration checks cover registration, password hashing and login, current-user authentication, request validation, item create and search filters, signed-in-only contact email, image upload and static serving, owner permissions, resolve, update, delete, and 404 behavior. Manual browser checks should also cover responsive layouts and the browser upload control.

Latest verification: all 5 backend integration tests pass; the frontend production build succeeds; `npm audit` reports 0 vulnerabilities for both backend and frontend dependencies. Live checks return HTTP 200 for API health and item browsing, HTTP 400 for an invalid category filter, and the API returns the configured CORS origin for the production frontend. Live browser checks passed registration, sign-in, posting, resolving, and deleting an item. Temporary test accounts and listings were removed; the hosted board is empty.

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

The API validates required fields, item enums and lengths, email shape, and password length. Images must have an image MIME type and be no larger than 5 MB. API failures return JSON with `success` and `message`. This MVP has no rate limiting, password reset, real-time chat, notifications, moderation panel, or multi-campus support. Contact emails are visible to authenticated community members.

The free Vercel setup currently uses an Atlas `0.0.0.0/0` network access rule because Vercel Hobby does not provide a fixed outbound IP for an IP allowlist. This permits connection attempts from any IP; database authentication is still required. Use a strong, unique database password and replace this with a narrower network policy if fixed egress becomes available.

## Screenshots and demo

### Home

![FoundIt home page](docs/screenshots/home.jpg)

### Browse listings

![FoundIt browse listings page](docs/screenshots/browse.jpg)

### Item details

![FoundIt item details page](docs/screenshots/item-detail.jpg)

### Sign in and registration

| Sign in | Register |
| --- | --- |
| ![FoundIt sign in page](docs/screenshots/login.jpg) | ![FoundIt registration page](docs/screenshots/register.jpg) |

### Post an item and My Posts

| Post an item | My Posts |
| --- | --- |
| ![FoundIt post item page](docs/screenshots/post-item.jpg) | ![FoundIt My Posts page](docs/screenshots/my-posts.jpg) |

These captures show the locally running app with fictional sample listings and an in-memory MongoDB. The data was temporary and was not published. The screens cover the main public, account, posting, detail, and owner workflows. The live app is available at <https://foundit-campus-lost-and-found-web.vercel.app/>; the production database currently starts with an empty board.

## AI development experience: Code0

Read-only development requests were sent from the CodeZero VS Code extension using its Codex provider. During these attempts, the extension first reported `Could not reach the identity service`; the session later renewed, but the requests did not return a review or generate code. One retry ended with `Codex app-server did not create a thread`. A fourth schema review request was sent during final verification and remained in “working” without a response. No CodeZero output is claimed below; the implementation and checks were completed and independently verified. This documents the integration issue honestly and does not satisfy the assessment's request for 3–5 successful CodeZero-assisted activities.

| Activity | Request sent in CodeZero | What CodeZero returned | Independent check and outcome |
| --- | --- | --- | --- |
| 1. API review | Review auth, item API responses, ownership, validation, and uploads | No response; remained “working” | Independently reviewed the routes and controllers; integration coverage verifies auth, privacy, filters, validation, and owner checks. |
| 2. Bug investigation | Find one concrete bug or risk in auth and item APIs | No response; remained “working” | Independently added category/status filter validation and rejected `resolved` as a new-post status; integration tests passed. |
| 3. Test planning | Find an uncovered API error-handling edge case and suggest a focused test | Failed with `Codex app-server did not create a thread` | No suggestion was available to verify. The existing API suite passed; this request produced no CodeZero-assisted change. |
| 4. Schema review | Check `backend/models/Item.js` required fields, category/status enums, and length limits against the spec | No response at the time of writing; remained “working” | Independently checked the Mongoose schema and request validators; title is 3–100 characters, description 10–1000, category/status use enums, and required fields are present. |

## GitHub submission

Public repository: <https://github.com/AdhavaJ/foundit-campus-lost-and-found>.

The frontend and API are live on Vercel and connected to the production Atlas database. To run a local demo, follow the setup and run instructions above.
