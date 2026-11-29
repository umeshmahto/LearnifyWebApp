# Learnify — Institution Management Frontend

Learnify is a React + Vite frontend foundation for an institution management suite. The current project includes administrator/student sign-in, an overview dashboard, course management, student registration, and configuration screens for connecting Spring Boot services.

## Requirements

- Node.js 18 or newer
- npm
- A running Spring Boot backend for authenticated and data-backed workflows

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local Vite URL shown in the terminal.

## Configure the Spring Boot backend

Edit `.env` before starting/building the app:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_SERVICE_PATH=/authservice/api
VITE_MASTER_SERVICE_PATH=/masterservice/api
VITE_STUDENT_SERVICE_PATH=/studentservice/api
VITE_API_TIMEOUT_MS=20000
VITE_HEALTH_CHECK_PATH=/actuator/health
```

The API base URL is the backend origin/root. Service paths are appended to it by shared Axios clients. Root-level endpoints such as `/login`, `/check-validity`, `/log-out` and `/api/city/...` continue to use the core API client.

The administrator can also open **System settings → API & services** to override the backend URL, service paths, request timeout and health-check endpoint in the current browser. Runtime overrides are stored in browser localStorage and take precedence over `.env` values until **Reset to environment** is selected. These values are not secrets and should not be used to store credentials or API keys.

After changing `.env`, restart the Vite development server. For production, set the `VITE_*` variables in your build/deployment environment and rebuild the frontend. Configure Spring Security CORS to allow the frontend origin.

## Shared API layer

- `src/config/runtimeConfig.js` — environment defaults and browser runtime overrides.
- `src/services/apiClient.js` — shared Axios clients for core, auth, master and student services; bearer token injection; runtime reconfiguration.
- `src/auth/AuthContext.jsx` — JWT session validation, login and logout.
- `src/auth/ProtectedRoute.jsx` — authentication and role-based route protection.

## Existing backend endpoint assumptions

The frontend preserves endpoint patterns found in the supplied source:

- Core API: `/login`, `/check-validity`, `/log-out`, `/api/city/...`, `/api/student/add`
- Auth service: `/login`
- Master service: `/course/...`, `/city/...`
- Student service: `/student/initiate-registration`, `/student/add`

Confirm these paths and response DTOs against the Spring Boot controllers before production use.

## Current integration status

- Course CRUD is connected to the existing master-service endpoint patterns.
- Admin and student authentication use the configured API clients.
- Student creation and public registration use the existing endpoint patterns.
- The student directory still uses clearly labelled sample data because no student-list endpoint was present in the supplied frontend. Summary counts are calculated from the displayed preview records.
- Instructor and certification screens are structured module entry points; their CRUD and issuance workflows need backend endpoints.
- The overview avoids fabricated totals and charts; live metrics can be added once dashboard APIs are defined.

## Updated interface

- A custom Learnify SVG identity mark is shared by the sidebar, sign-in pages and browser favicon.
- Administrator and student sign-in use the same responsive brand layout while retaining their separate API clients.
- Sign-out asks for confirmation before clearing the local session.
- The overview uses workspace shortcuts and setup steps rather than invented KPI values.

## Build and lint

```bash
npm run build
npm run lint
```

## Production security checklist

- Serve the frontend and backend over HTTPS.
- Use a strict CORS allowlist in Spring Boot.
- Enforce all role permissions in Spring Security; frontend route checks are not a security boundary.
- Review JWT expiry/refresh handling with the backend.
- For higher security, consider HttpOnly, Secure, SameSite cookies instead of localStorage-based token storage.
- Exclude `.env` files containing environment-specific values from version control; only commit `.env.example`.


## Student registration address data

The student registration form now uses a frontend-owned India location list (`src/data/indiaLocations.js`). It contains all 28 States and 8 Union Territories, plus common city/town suggestions for each. City remains an editable field so applicants from smaller towns can type their location. The form no longer calls `/api/city/get-list` or `/api/city/{stateId}`.

**Backend contract note:** the registration payload now sends the selected `state` and `city` as their display-name strings (not the numeric master-data IDs used by the old API-driven dropdown), and sends `country` as `India`. Ensure the Spring Boot request DTO accepts `String state`, `String city`, and `String country`. The `zipcode` is a 6-digit PIN code string; `phone` is the 10-digit Indian mobile number without the `+91` display prefix.
