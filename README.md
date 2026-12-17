# SmartSupply AI

A responsive supply-chain visibility demo for EXCEPTIONS 2026 — Path 4. It brings shipment tracking, inventory signals, supplier performance, orders, and distribution into one connected interface.

## Run locally

Requires Python 3. Run:

```sh
python3 server.py
```

Then open [http://127.0.0.1:4173](http://127.0.0.1:4173). The local server provides fallback routing for the public and `/app/*` pages.

## Demo accounts

All demo accounts use the password `demo1234`.

| Role | Email |
| --- | --- |
| Admin | `admin@smartsupply.demo` |
| Logistics Manager | `logistics@smartsupply.demo` |
| Inventory Manager | `inventory@smartsupply.demo` |
| Supplier | `supplier@smartsupply.demo` |
| Customer | `customer@smartsupply.demo` |

## Checkpoint 2 — Inventory Predictor (Path 4)

Open **Inventory predictor** from the workspace sidebar. The screen includes a searchable inventory table, selectable per-item usage chart, shortage estimate, suggested restock quantity, and a restock list with a persistent “Mark ordered” action. The Checkpoint 1 pages remain in the same app and navigation.

The repository contains no backend code, OpenAPI schema, or inventory prediction endpoint. The predictor therefore defaults to **Sample data** from `sample-data.js`; its estimates use the seeded daily usage rates and are not model output. To connect the backend, agree the endpoint and response contract with the backend team, then start the server with `VITE_API_BASE_URL` and `VITE_INVENTORY_FORECAST_PATH` set. The forecast request uses `GET {base URL}/{configured path}?sku={SKU}`. Expected JSON fields are optional `daily_usage` (number array), `projected_usage` (number array), `predicted_shortage_date` (string), `recommended_reorder_quantity` (number), and `explanation` (string). A failed live request displays an error and retry control; it does not silently substitute sample predictions.

Example local configuration after the backend confirms its route:

```sh
VITE_API_BASE_URL=http://localhost:8000 VITE_INVENTORY_FORECAST_PATH='<confirmed route>' python3 server.py
```

Copy `.env.example` as a reference; `server.py` reads these variables from the process environment. No credentials or secrets are needed by the frontend.

## Demo script

1. Sign in using `admin@smartsupply.demo` / `demo1234` and show the Checkpoint 1 shipment, inventory, supplier, order, and distribution views.
2. Open **Inventory predictor** and point out the visible **Sample data** label, search, and changing item selection.
3. Select recycled paper to show its stock versus reorder point, usage history, estimated depletion, and the explanation behind the proposed replenishment quantity.
4. Mark the recommendation as ordered, then refresh or revisit the page to show the action remains recorded in this browser.
5. For a live backend demo, configure the confirmed API route and show a forecast response and its explanation; the UI identifies the source as **Live API**.

## Demo scope

The app uses seeded data in `app.js`. Shipment events and route information are simulated; no carrier, GPS, database, or AI service is connected. Delay and reorder insights are transparent rules over the demo records. Demo sign-in stores the selected identity in the current browser session only. It is not production authentication, and the frontend does not enforce backend permissions. Sign-up, order creation, and stock movement entry are not connected to a service.

The dashboard's inventory summary, stock list, shipment records, and supplier metrics are intended to tell one coherent demo story. Available inventory is calculated as on-hand minus reserved. Supplier on-time rate excludes incomplete deliveries.
