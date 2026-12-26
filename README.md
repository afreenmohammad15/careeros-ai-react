# CareerOS Resume Studio

This React frontend provides a focused resume workspace:

- Review structure and writing signals.
- Compare resume text with a job description using simple keyword overlap.
- Edit and preview a resume in Modern, Startup, Classic, or Compact layouts; print or save it as PDF.
- Save, load, and delete named resume versions in this browser.

The keyword comparison is not an ATS score or a hiring prediction. Resume and job-description text is sent to the configured backend only when you run a review or comparison. If the backend is unreachable, the browser shows a clearly labeled, rules-based local review instead. The analysis endpoint does not store submitted text. Drafts and versions are kept in browser local storage.

## Run

Start the backend from the `backend` folder with `mvn spring-boot:run`, then start this frontend:

```powershell
npm install
npm start
```

By default, the API is `http://localhost:8080`. Set `REACT_APP_API_URL` before starting the frontend to use another API.
For stable JWTs across backend restarts, set `JWT_SECRET` in the backend environment. Without it, a new random signing key is generated each time the backend starts.

## Validate

```powershell
npm test -- --watchAll=false
npm run build
```
