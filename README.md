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

## Demo scope

The app uses seeded data in `app.js`. Shipment events and route information are simulated; no carrier, GPS, database, or AI service is connected. Delay and reorder insights are transparent rules over the demo records. Demo sign-in stores the selected identity in the current browser session only. It is not production authentication, and the frontend does not enforce backend permissions. Sign-up, order creation, and stock movement entry are not connected to a service.

The dashboard's inventory summary, stock list, shipment records, and supplier metrics are intended to tell one coherent demo story. Available inventory is calculated as on-hand minus reserved. Supplier on-time rate excludes incomplete deliveries.
