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

The API issues a signed bearer token from `POST /api/auth/signin`. Send it as `Authorization: Bearer <access_token>`. `POST /api/auth/signup` permits only non-admin roles. Passwords are stored as salted PBKDF2 hashes. This is a hackathon demo implementation and is not a production identity system.

## API areas

- `/api/auth/*`: sign-up, sign-in, current user
- `/api/dashboard`: role-scoped overview
- `/api/shipments`: search, status filtering, details, authorized status updates
- `/api/shipments/tracking`: role-scoped current position, remaining ETA, route, and nearest eligible fulfillment branch (refresh every 30 seconds)
- `/api/branches`: public branch locations for the tracking map; inventory quantities are not exposed
- `/api/inventory`: role-restricted stock and explicit stock movements
- `/api/inventory/predictions`: role-restricted 7/14-day stock projections and restock quantities from transparent seeded demand and lead-time assumptions
- `/api/suppliers` and `/api/suppliers/performance`: supplier summaries
- `/api/orders`: customer order creation and role-scoped order listing
- `/api/distribution`, `/api/ai/insights`, `/api/notifications`

Seeded shipment events, dates, branch inventory, and routes are illustrative demo data. Tracking positions advance from dispatch and ETA timestamps; no live carrier, GPS, traffic, or AI provider is connected. The customer dashboard uses authenticated, customer-scoped tracking. Customer orders create persistent demo order and shipment records in SQLite. Branch assignment chooses the nearest seeded branch that has enough demo stock. Delivery points use city-level coordinates until an address/geocoding source is configured.
