# Checkpoint 2 judging demo

## Project evolution

Use the repository history to show the progression:

1. `45fdb04` — completed the first frontend experience and core supply-chain screens.
2. `afe2fb9` — added the FastAPI backend, demo authentication, and role-scoped data.
3. `4d032ed` — added shipment tracking and the Dunder Mifflin branch network.
4. Checkpoint 2 working changes extend those screens with customer package ETAs, nearest-branch fulfillment, and inventory shortage forecasts with restock quantities.

Useful history commands:

```powershell
git log --oneline --decorate -8
git show --stat 45fdb04
git show --stat afe2fb9
git show --stat 4d032ed
```

## Live demo flow

1. Sign in as `customer@smartsupply.demo` with password `demo1234`. Show the package map, current estimated location, ETA countdown, and assigned branch.
2. Select **Order a package**, choose Premium A4 paper, quantity 80, and Salem. Place the demo order. It is saved to SQLite, assigned to the nearest eligible Portland sub-branch, and appears immediately in the customer’s package map.
3. Sign out and sign in as `inventory@smartsupply.demo` with password `demo1234`. Open **Inventory** and show days to reorder, estimated days to stockout, seven-day projected stock, and recommended reorder quantity.
4. Explain that customer tracking refreshes every 30 seconds and inventory forecasts use seeded daily-demand and lead-time assumptions. Both are clearly labeled demo data; no real carrier GPS feed, payment, or purchasing system is connected.

## Checkpoint 2 additions

- Customer-scoped package locations and arrival estimates.
- A main Seattle branch plus Tacoma, Portland, and Spokane sub-branches; dispatch chooses the nearest branch with enough demo stock.
- A rate-based inventory predictor that surfaces low stock and suggests replenishment quantities.

The predictor is intentionally transparent: it uses the configured demo demand and supplier lead times, rather than claiming a trained forecasting model.
