# ParkWise – Parking Reservation System

A full-stack React project based on the supplied Parking Reservation System flowchart and the DCIT 26 Final Laboratory requirements.

## Included features

- Customer registration and login, plus separate admin/customer permissions
- Customer parking-space list and schedule-based reservation
- Server-side slot/time conflict checking
- Customer reservation history and cancellation
- Admin dashboard, parking-space add/update/delete, reservation management, and user directory
- React Hooks (`useState`, `useEffect`, `useMemo`)
- React Router DOM for protected pages and navigation
- Zustand for global authenticated-user/session state
- Axios for API requests
- Tailwind CSS configured, with custom responsive styling
- Express API with JSON-file persistence and JWT authentication

## Requirements

- Node.js 20 or newer
- npm

## Run locally

From the project root:

```bash
npm run install:all
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The API runs at `http://localhost:5000`.

If the root `concurrently` package is not installed, run `npm install` in the root first.

## Demo accounts

Both demo accounts use the password `Password123!`.

- Admin: `admin@parkwise.test`
- Customer: `customer@parkwise.test`

The API creates these accounts automatically on its first start if the database has no users. New registrations are customers.

## Notes before deployment

This is a classroom-ready starter implementation. The API stores records in `server/data/db.json`; for a production deployment, use a hosted database (such as PostgreSQL or MongoDB), set a strong `JWT_SECRET`, configure `CLIENT_ORIGIN`, and deploy the client and API as separate services. Vercel is suitable for the React client; deploy the Express API to a Node-compatible host or adapt it to serverless functions. Set `VITE_API_URL` in the client deployment to the deployed API base URL ending in `/api`.

The parking fee is displayed per hour in the space list; the current reservation flow records the selected time range and does not yet calculate or process payments because the supplied flowchart does not include a payment step.
