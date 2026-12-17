# SmartSupply AI API

The API is an independent FastAPI service. The existing static demo can continue to run with `python server.py` on port 4173.

## Run locally

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000/docs` for the interactive API reference. The database is created as `smartsupply.db` on first startup. Set `SMARTSUPPLY_DB` to change its path, `SMARTSUPPLY_SECRET` to a long random secret, and `CORS_ORIGINS` to a comma-separated list of allowed frontend origins before deployment.

## Seeded demo accounts

All seeded accounts use password `demo1234`:

| Role | Email |
|---|---|
| Admin | `admin@smartsupply.demo` |
| Logistics Manager | `logistics@smartsupply.demo` |
| Inventory Manager | `inventory@smartsupply.demo` |
| Supplier | `supplier@smartsupply.demo` |
| Customer | `customer@smartsupply.demo` |
| Driver | `driver@smartsupply.demo` |

The API issues a signed bearer token from `POST /api/auth/signin`. Send it as `Authorization: Bearer <access_token>`. `POST /api/auth/signup` permits only non-admin roles. Passwords are stored as salted PBKDF2 hashes. This is a hackathon demo implementation and is not a production identity system.

## API areas

- `/api/auth/*`: sign-up, sign-in, current user
- `/api/dashboard`: role-scoped overview
- `/api/shipments`: search, status filtering, details, authorized status updates
- `/api/inventory`: role-restricted stock and explicit stock movements
- `/api/suppliers` and `/api/suppliers/performance`: supplier summaries
- `/api/orders`, `/api/distribution`, `/api/ai/insights`, `/api/notifications`
- `/api/tracking/*` and `/ws/tracking/{shipment_id}`: consent-based driver GPS sessions, location history and live updates

Set `GOOGLE_MAPS_SERVER_API_KEY` on the backend to enable the authenticated route lookup (`POST https://routes.googleapis.com/directions/v2:computeRoutes`). This key is used only by FastAPI and is never returned to the browser. Set `VITE_GOOGLE_MAPS_API_KEY` for the Maps JavaScript SDK in the frontend server environment; restrict it by HTTP referrer and enabled APIs. GPS history is stored in SQLite because that is the database used by this demo backend. No coordinates are seeded.

Seeded shipment events, dates, and routes are illustrative demo data. No carrier telematics or AI prediction provider is connected. Driver GPS tracking stores only coordinates received from a consented browser device; Google Routes requires a separately configured server key. Most Checkpoint 1 pages still use their existing in-file demo state.
