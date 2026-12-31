# Digital Wedding Invitation

A responsive digital wedding invitation with an animated frontend and FastAPI RSVP backend.

## Structure

- `frontend/` - Static invitation site
- `backend/` - FastAPI application and PostgreSQL models

## Local setup

The backend uses SQLite by default, so local setup requires no database server. To use PostgreSQL in production, set `DATABASE_URL` to a PostgreSQL URL.

1. From `backend/`, create a virtual environment and install dependencies:

   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

2. Optionally copy `.env.example` to `.env` and update `DATABASE_URL`.
3. Start the API:

   ```powershell
   uvicorn app.main:app --reload
   ```

4. Serve the frontend directory:

   ```powershell
   python -m http.server 5500
   ```

## Updating invitation details

Edit `frontend/js/config.js`:

- `brideName`
- `groomName`
- `countdownDate` (currently midnight IST on the first event date)
- `weddingDate` (ISO date/time including the event timezone, for example `2027-05-10T10:30:00+05:30`)
- `calendarDurationMinutes`
- `dateLabel`
- `receptionDate`
- `receptionTime`
- `muhurthamDate`
- `muhurthamTime`
- `ceremonyTime`
- `venue`
- `location`
- `mapUrl`
- `heroImage`

Replace `frontend/assets/images/placeholder-couple.svg` with the couple photo, or update `heroImage` to the photo path.

The date labels are set to reception on 3 March 2027 and muhurtham on 4 March 2027. The countdown currently targets midnight IST on 3 March because the exact event time is not set yet. `weddingDate` remains blank, so calendar actions stay disabled until a real start time is added instead of creating an event at a placeholder time.

## Shared RSVPs and wishes

For a static GitHub Pages deployment, set up the Google Sheets web app described in [backend/google-apps-script/SETUP.md](backend/google-apps-script/SETUP.md) and put its `/exec` URL in `googleSheetsEndpoint` in `frontend/js/config.js`. With that setting configured, RSVP submissions and wishes are stored in the sheet and the wishes wall is shared across visitors. The sheet itself remains private to its owner. Like selections are still browser-local.

If `googleSheetsEndpoint` is blank, the frontend uses the FastAPI service at `apiBaseUrl`; that service must be deployed and reachable by guests for public use.

## Use your own background song

Create `frontend/assets/music/` if it does not exist, put an MP3 that you own or are licensed to use there, then set `musicSource` in `frontend/js/config.js` to its path relative to `frontend/`, for example:

```js
musicSource: "assets/music/our-song.mp3",
```

The invitation will play that song when opened and loop it; the music button pauses and resumes it. Leave `musicSource` blank to use the original synthesized music instead.

Do not commit or publish music unless you have the rights to distribute it on the website. The MP3 currently in this workspace is selected in `frontend/js/config.js` and must be included in the repository for the deployed GitHub Pages site to play it. If you do not have distribution rights, set `musicSource` to an empty string and remove the MP3 from the published site.

## Publish on GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes only the `frontend/` directory. After creating a GitHub repository and pushing the project to its `main` branch, go to **Settings > Pages** and choose **GitHub Actions** as the build and deployment source. The workflow deploys the page on each push to `main`.

Before sharing the live URL, fill in the real invitation details and configure `googleSheetsEndpoint` as described above. GitHub Pages hosts the static frontend; it does not host the FastAPI backend or the Google Sheet.

## API

- Frontend: http://127.0.0.1:5500
- Swagger: http://127.0.0.1:8000/docs
- Health: http://127.0.0.1:8000/health

## Clear wishes from the wall

This clears wish messages but keeps all RSVP names and attendance responses. From the `backend/` directory, run:

```powershell
$script = @'
from sqlalchemy import text
from app.database import engine

with engine.begin() as connection:
    result = connection.execute(
        text("UPDATE wedding_rsvps SET wishes = NULL WHERE wishes IS NOT NULL")
    )

print(f"Cleared {result.rowcount} wishes.")
'@
$script | python -
```

Reload the invitation after the command finishes. The wishes wall reads from the same database, so its cards will be cleared.
