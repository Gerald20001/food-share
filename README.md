# Food Share

[![Try the demo](https://img.shields.io/badge/try_the_demo-no_login-126143)](https://food-share-kyiv.cappedmanatee4.chatgpt.site/)
[![License MIT](https://img.shields.io/badge/license-MIT-126143)](LICENSE)

Food Share helps a local organization match a surplus food offer with one volunteer. A bakery can post six loaves, a volunteer can request the batch on a map, and the bakery can confirm who will collect it. The interface supports English and Ukrainian.

**[Open the interactive demo](https://food-share-kyiv.cappedmanatee4.chatgpt.site/)** · [Run locally](#try-a-pickup) · [Self-host](#run-your-own-instance) · [Contribute](CONTRIBUTING.md)

## See both sides of a pickup

1. Choose **Try a pickup**, then **Request to Reserve** and **Send Request**. You can leave the message blank.
2. Switch to **Organization** in the same tab. Select **Approve**, then **Mark as Completed**.
3. Open **View totals**. The example now shows one completed pickup with a declared weight of 3.6 kg. Select **Reset** to try a rejection instead.

The [browser demo](https://food-share-kyiv.cappedmanatee4.chatgpt.site/) uses the Vue interface with fictional data kept in the current tab. Refreshing keeps progress when session storage is enabled. A new UTC day starts a fresh session on reload. The location is for map testing only. Use fictional details and stay where you are.

**Project stage** · Pre-pilot. Food Share grew from an [October 2025 prototype](https://github.com/Gerald20001/foodshare-front/tree/5876d2438e2cefd845de9460291dbaa20f8ce19d). The current version adds a PostgreSQL booking workflow and tracks how much food was offered in completed pickups. The [first rehearsal](docs/pilot.md) is still planned.

## Try a pickup

Use Node.js 24 and npm as a regular user. The demo starts its own temporary PostgreSQL 17 cluster and API on loopback. You can leave PostgreSQL, Docker, mail credentials and environment files out of this setup.

```sh
git clone https://github.com/Gerald20001/food-share.git
cd food-share
npm ci
npm ci --prefix backend
npm run demo
```

Open [127.0.0.1:5174](http://127.0.0.1:5174). Use the buttons in the **Local demo** bar.

1. Choose **Volunteer**. Open **Six loaves of sourdough** with **View**, choose **Request to Reserve**, then **Send Request**. The message is optional.
2. Check that **My Bookings** shows **Pending**. Choose **Organization** in the same tab.
3. Choose **Approve**, then **Mark as Completed**. The request moves to the archive. The home page now counts one completed pickup and 3.6 kg.
4. To try another offer, use **Create New Announcement** or restart the demo. Select **UK** to try the Ukrainian interface.

Use fictional information only. The sample location is for map testing. Stop with Ctrl+C. Restarting creates a fresh database and credentials. Keep the demo local because anyone who can access its web server can use both sample roles. Map tiles and the optional address lookup require internet access.

## Run your own instance

The Vue client and Express API use separate npm installations. Run both `npm ci` commands above, then create an empty PostgreSQL database named `foodshare`. The database role needs permission to create tables and the `uuid-ossp` extension.

1. Copy [backend/.env.example](backend/.env.example) to `backend/.env`. Set the database credentials and a private `JWT_SECRET`. To generate a random value locally, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. From the repository root, initialize the schema and start the API.

```sh
npm run db:init --prefix backend
npm run dev --prefix backend
```

3. In another terminal, run `npm run dev` in the root. Open [localhost:5173](http://localhost:5173). Check [API health](http://localhost:3000/api/health) and [database-backed statistics](http://localhost:3000/api/public/stats).
4. Register an organization and a volunteer using separate browser profiles. This setup starts without sample accounts.

The initializer applies all SQL scripts in one transaction. Running it again preserves user data. Back up existing databases before upgrading. Uploaded files are stored under `backend/uploads` by default. Back them up separately or set `UPLOAD_DIR` to an absolute persistent path.

| Setting | Where | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Root `.env` | API URL including `/api`. Defaults to `http://localhost:3000/api`. Set it before building for a different host. |
| `FRONTEND_URL` | Backend | Allowed client origin and base URL for email links. Defaults to `http://localhost:5173`. |
| `SMTP_*` | Backend | Optional mail transport. In-app notifications work without it. |
| `VAPID_*` | Backend | Optional push delivery configuration. The demo disables external delivery. |

### What gets shared

Offer descriptions, pickup addresses, coordinates and uploaded images are public. The organization handling a request sees the volunteer’s email, optional phone number and message. Profile contact fields are visible to the account owner. Use a public collection point. The map uses OpenStreetMap tiles. The address lookup button sends the entered address to Nominatim and limits the search text to Ukraine. You can enter coordinates manually.

## Development

| Command from the root | Result |
| --- | --- |
| `npm test` | API integration tests against an isolated PostgreSQL cluster |
| `npm run build` | Production client in `dist/` |
| `npm run build:showcase` | Standalone browser demo in `dist-showcase/`. Serve it from the web root |
| `npm run test:showcase` | Browser demo state and role transitions tested in Node |
| `npm run check` | Both builds and both test suites. [Workflow](.github/workflows/check.yml) · [Run history](https://github.com/Gerald20001/food-share/actions/workflows/check.yml) |

The hosted demo uses a [tab-local adapter](src/demo/session.js) and the same [pickup transitions](shared/pickup.js) as the API. It simulates bookings and reviews. Authentication, uploads, notifications and simultaneous requests across devices require the Express server. To preview the static build, run `npm run preview -- --outDir dist-showcase`.

The demo and tests use [embedded-postgres](https://github.com/leinelissen/embedded-postgres). Install platform-specific optional dependencies and run as a non-root user. If port 5174 is busy, stop the earlier demo before launching another one.

### How a pickup changes state

| Action | Reservation | Offer |
| --- | --- | --- |
| Organization publishes | None | Active |
| Volunteer requests | Pending | Reserved |
| Owner approves | Approved | Confirmed |
| Owner rejects or volunteer cancels a pending request | Rejected or cancelled | Active |
| Owner records collection | Completed | Completed |

The [reservation routes](backend/routes/reservations.js) claim an offer and create its booking in one PostgreSQL statement. A competing request receives HTTP 409. Expiry is checked against the database calendar date. Only participants can review a completed pickup. One pickup may contain many items, so the counter measures handoffs.

### Weight and reporting

An organization can enter an optional weight for the entire batch. On completion the database copies that weight to the reservation. Later changes to the offer do not change the recorded amount. The [API example](docs/pickup-report.md) explains how to read the totals and distinguish missing weights from zero.

The client lives in [src](src) with Pinia stores and a shared [API client](src/services/api.js). See [database setup](backend/database/initialize.js) and [executable API examples](backend/test/api.test.js) for the server contract.

## Next steps

The first field goal is a supervised rehearsal with an organization and a volunteer. Planned improvements include pickup time windows, a way to handle missed collections, and accessibility checks with Ukrainian-speaking volunteers. See the [pilot checklist](docs/pilot.md) for how to record results.

[MIT license](LICENSE)
