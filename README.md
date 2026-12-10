# VoteRoom

Anonymous, real-time voting for small groups. A host creates a room, adds multiple-choice questions, and opens them for voting one at a time. Voters join with a link, and nobody signs in.

- **Frontend:** React (Create React App)
- **Backend:** Django + Django REST Framework
- **Hosting:** Vercel, as one project. The React build is served as static files, and Django runs as a Python serverless function on `/api`. Data lives in Postgres.

## How it works

1. **Create a room** on the home page. You get a 6-character code such as `K7P2QX`, which is easy to read out or type on a phone.
2. **Write questions** with 2–10 options each. New questions are drafts that voters can't see.
3. **Share the room.** Show the code or the QR code, or send the voter link.
4. **Open voting** on one question, or press **Open all** to open every question at once. Voters at `yoursite/K7P2QX` see each open question, tap an option and cast their vote. Results update live every few seconds.
5. **Close voting** on one question, or press **Close all**, to show the final results. You can also reopen a question, clear its votes or delete it.

### Features

- **No accounts.** The host is identified by a private host key stored in their browser. The "Copy host link" button carries that key, so the host can run the room from another device.
- **One vote per device per question**, enforced by the server.
- **Results stay hidden** from a voter until they've voted, so early numbers don't sway anyone. Hosts always see them.
- **Voter page:** shows the open questions and the results of earlier ones, and updates itself.
- **Rooms you host** are listed on the home page of the device you created them on.
- Light and dark themes that follow the system setting.

## Project layout

```
api/index.py             Vercel serverless entry point; loads Django from backend/
vercel.json              Vercel build settings and routes
requirements.txt         Python dependencies (Vercel installs these)
backend/                 Django project
  backend/settings.py    settings, all configurable through environment variables
  voting/                models, API (viewsets, serializers), tests
frontend/                React app
  src/api.js             axios client; calls /api on the same domain
  src/pages/             Home, HostRoom, VoterRoom
  src/components/        ResultBars and shared UI pieces
```

## Run locally

Requires Python 3.12+ and Node 20+.

**Backend** (http://localhost:8000):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

**Frontend** (http://localhost:3000), in a second terminal:

```bash
cd frontend
npm install
npm start
```

The dev server proxies `/api` requests to `http://localhost:8000`, so the setup works the same way as on Vercel. Locally the backend uses a SQLite file, `backend/db.sqlite3`.

Run the backend tests with `python manage.py test` inside `backend/`.

## API

Base path: `/api/`. Host-only calls need the header `X-Host-Token: <host_token>`.

| Method | Path | Body | Who | Purpose |
| --- | --- | --- | --- | --- |
| POST | `/rooms/` | `{name?}` | anyone | Create a room. The response includes `host_token`, shown only this once. |
| GET | `/rooms/<code>/?voter=<id>` | | anyone | Room, questions and results. `is_host` is true when the host header is valid. |
| PATCH | `/rooms/<code>/` | `{name}` | host | Rename the room |
| DELETE | `/rooms/<code>/` | | host | Delete the room and all its votes |
| POST | `/rooms/<code>/questions/` | `{text, options: [..]}` | host | Add a draft question (2–10 options) |
| POST | `/rooms/<code>/questions/open-all/` | | host | Open voting on every question in the room |
| POST | `/rooms/<code>/questions/close-all/` | | host | Close voting on every question in the room |
| POST | `/questions/<id>/open/` | | host | Open voting |
| POST | `/questions/<id>/close/` | | host | Close voting |
| POST | `/questions/<id>/reset/` | | host | Clear the question's votes |
| DELETE | `/questions/<id>/` | | host | Delete the question |
| POST | `/votes/` | `{option, voter_id}` | anyone | Vote. Returns 400 if voting is closed and 409 if this voter already voted. |

Visibility rules: voters never see draft questions. Vote counts on an open question come back as `null` until the requesting voter has voted.

## Deploy to Vercel

1. **Import the repo.** In Vercel, choose **Add New → Project** and import this repository. Leave **Root Directory** as the repo root. Build settings come from `vercel.json`, so don't override them.
2. **Add a database.** In the project, open **Storage → Create Database**, choose a Postgres provider (e.g. Neon) and connect it to the project. This sets `DATABASE_URL` automatically.
3. **Set the secret key.** Under **Settings → Environment Variables**, add `DJANGO_SECRET_KEY` with a long random value. You can generate one with:
   ```bash
   python -c "import secrets; print(secrets.token_urlsafe(50))"
   ```
4. **Deploy**, or redeploy if the first build ran before steps 2–3. Every push to `main` deploys again after that.

Tables are created automatically: the function runs any pending migrations on cold start.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | yes | Django secret key. The app refuses to start on Vercel without it. |
| `DATABASE_URL` | yes | Postgres connection string, set by the Vercel storage integration (`POSTGRES_URL` also works). |
| `DJANGO_ALLOWED_HOSTS` | no | Custom domains, comma-separated. Vercel's own `*.vercel.app` URLs are allowed automatically. |
| `DJANGO_DEBUG` | no | Defaults to `False` on Vercel. |
| `DJANGO_AUTO_MIGRATE` | no | Set to `0` to stop migrations from running on cold start. |

### Django admin (optional)

The admin is at `/admin/`. Vercel has no shell, so create an admin user from your machine against the production database:

```bash
cd backend
DATABASE_URL="<connection string from Vercel>" python manage.py createsuperuser
```

### How the routing works

| Path | Served by |
| --- | --- |
| `/api/*`, `/admin/*`, `/django-static/*` | Django (`api/index.py`) |
| files in `frontend/build` | Vercel static hosting |
| everything else | `index.html`, so React Router handles the URL |

## Limitations

- Votes are limited per browser, not per person. Someone with a second browser or a private window can vote again. That's fine for friendly groups, but don't use it for anything binding.
- If the host loses their host key (browser data cleared and no saved host link), they can't manage the room again.

## License

MIT, see [LICENSE](LICENSE).
