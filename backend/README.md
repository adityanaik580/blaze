# SmartSupply AI API

The API uses MongoDB. Install MongoDB Community Server locally or use a MongoDB Atlas connection URI.

```powershell
cd backend
python -m pip install -r requirements.txt
Copy-Item .env.example .env
# Start local mongod, or edit MONGODB_URI in .env for Atlas
python -m uvicorn main:app --env-file .env --reload --host 127.0.0.1 --port 8000
```

MongoDB creates the `smartsupply` database and collections on first startup and seeds demo records. Collections: `users`, `movements`, `notifications`, `inventory`, `shipments`, `suppliers`, `orders`. API docs: http://127.0.0.1:8000/docs.

Demo accounts use password `demo1234`: `admin@smartsupply.demo`, `logistics@smartsupply.demo`, `inventory@smartsupply.demo`, `supplier@smartsupply.demo`, `customer@smartsupply.demo`.

Set a long random `SMARTSUPPLY_SECRET` before deployment. Demo shipment tracking, dates, and routes are simulated; no live carrier, GPS, traffic, or AI provider is connected. Signup/signin use the API; other existing frontend module views still contain demo presentation data.

## API areas

- `/api/auth/*`: sign-up, sign-in, current user
- `/api/dashboard`: role-scoped overview
- `/api/shipments`: search, status filtering, details, authorized status updates
- `/api/shipments/tracking`: role-scoped current position, remaining ETA, route, and nearest eligible fulfillment branch (refresh every 30 seconds)
- `/api/branches`: public branch locations for the tracking map; inventory quantities are not exposed
- `/api/inventory`: role-restricted stock and explicit stock movements
- `/api/suppliers` and `/api/suppliers/performance`: supplier summaries
- `/api/orders`, `/api/distribution`, `/api/ai/insights`, `/api/notifications`

Seeded shipment events, dates, branch inventory, and routes are illustrative demo data. Tracking positions advance from dispatch and ETA timestamps; no live carrier, GPS, traffic, or AI provider is connected. The customer dashboard uses the authenticated, customer-scoped tracking endpoint. Branch assignment chooses the nearest seeded branch that has enough demo stock for the shipment. Customer delivery points use city-level coordinates until an address/geocoding source is configured.
