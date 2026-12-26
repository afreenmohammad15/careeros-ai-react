# CareerOS Career Workspace

CareerOS brings the day-to-day job search into one workspace:

- Overview with a locally saved career profile and application summary.
- Search current job-board listings and record applications in a private tracker.
- Prepare for a role with resume-to-description keyword matching, cover-letter drafts, and interview practice.
- Review resume structure and writing signals.
- Edit and preview a resume in Modern, Startup, Classic, or Compact layouts; print or save it as PDF.
- Save, load, and delete named resume versions in this browser.

The job search links open external job boards; CareerOS does not invent or claim to host listings. Applications, profile details, resume drafts and versions, and practice notes are saved in this browser without an account. They are not synced between devices. Resume review can use the backend when configured; if it is unavailable, the browser provides clearly labeled, rules-based local guidance. Resume and job-description text is sent to the configured backend only when you run a review or comparison. Keyword matching is not an ATS score or hiring prediction, and the analysis endpoint does not store submitted text.

## Run

Start the frontend from this directory:

```powershell
npm install
npm start
```

The core workspace works without a backend. To enable backend-powered resume review, start the backend from the `backend` folder with `mvn spring-boot:run`. By default, the API is `http://localhost:8080`; set `REACT_APP_API_URL` before starting the frontend to use another API.
For stable JWTs across backend restarts, set `JWT_SECRET` in the backend environment. Without it, a new random signing key is generated each time the backend starts.

## Validate

```powershell
npm test -- --watchAll=false
npm run build
```
