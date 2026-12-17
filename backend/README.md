# SmartSupply AI API

The API runs with the local SQLite database by default, so it does not require a separate database service. MongoDB is optional: set `MONGODB_URI` to use MongoDB when it is available. If MongoDB is unreachable, the API falls back to SQLite.

```powershell
cd backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

To use MongoDB, copy `.env.example` to `.env`, set `MONGODB_URI`, and start with `python -m uvicorn main:app --env-file .env --reload --host 127.0.0.1 --port 8000`. SQLite stores data in `backend/smartsupply.db`; MongoDB uses the `users`, `movements`, `notifications`, `inventory`, `shipments`, `suppliers`, and `orders` collections. API docs: http://127.0.0.1:8000/docs.

Demo accounts use password `demo1234`: `admin@smartsupply.demo`, `logistics@smartsupply.demo`, `inventory@smartsupply.demo`, `supplier@smartsupply.demo`, `customer@smartsupply.demo`.

Set a long random `SMARTSUPPLY_SECRET` before deployment. Demo shipment tracking, dates, and routes are simulated; no live carrier, GPS, traffic, or AI provider is connected. Signup/signin use the API; other existing frontend module views still contain demo presentation data.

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

Seeded shipment events, dates, branch inventory, and routes are illustrative demo data. Tracking positions advance from dispatch and ETA timestamps; no live carrier, GPS, traffic, or AI provider is connected. The customer dashboard uses authenticated, customer-scoped tracking. Customer orders create persistent demo order and shipment records in the selected database. Branch assignment chooses the nearest seeded branch that has enough demo stock. Delivery points use city-level coordinates until an address/geocoding source is configured.
