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
