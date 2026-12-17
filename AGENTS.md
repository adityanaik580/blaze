
## 1. Project Overview

Build **SmartSupply AI**, a responsive, role-aware Smart Supply Chain Management System for the **EXCEPTIONS 2026 — Path 4: The Dunder Mifflin Supply Chain Disaster** hackathon.

The application should help an organisation monitor shipments, manage inventory, evaluate suppliers, and improve distribution efficiency. It should present these capabilities as one connected product rather than four separate applications.

### Core problem

A paper shipment has gone missing, suppliers are delaying deliveries, and customers are at risk of cancelling orders. The system should improve:

1. **Shipment visibility** — know where shipments are and identify delayed or missing deliveries.
2. **Inventory management** — monitor stock, incoming and outgoing quantities, and low-stock risks.
3. **Supplier reliability** — compare supplier performance and identify recurring delays.
4. **Distribution efficiency** — monitor delivery performance and support better delivery planning.

### Project goals

- Deliver a polished, working web application suitable for a two-day hackathon.
- Make the public hero/landing page the default route.
- Let visitors navigate to sign in or sign up.
- After successful authentication, take the user to the correct authenticated dashboard.
- Keep the UI understandable for first-time users.
- Use realistic demo data when live integrations or hardware are unavailable.
- Clearly demonstrate how the solution supports SDG 9, SDG 12, and SDG 13.

---

## 2. Required User Journey and Routing

The following flow is mandatory:

**Open application → Hero page → Sign in / Sign up → Authenticated user dashboard**

The root route `/` must always show the public hero page for unauthenticated visitors. Do not make the dashboard the default landing page.

### Public routes

| Route | Page | Behaviour |
|---|---|---|
| `/` | Hero / Landing page | Default page for visitors |
| `/signin` | Sign-in page | Existing users authenticate |
| `/signup` | Sign-up page | New users create an account |
| `/forgot-password` | Forgot password | Provide a demo reset flow if email delivery is not configured |

### Authenticated routes

| Route | Page |
|---|---|
| `/app` | User dashboard |
| `/app/shipments` | Shipment list and tracking |
| `/app/shipments/:id` | Shipment details |
| `/app/inventory` | Inventory overview |
| `/app/inventory/:id` | Product / stock details |
| `/app/suppliers` | Supplier directory and performance |
| `/app/suppliers/:id` | Supplier details |
| `/app/orders` | Purchase and customer orders |
| `/app/distribution` | Delivery and distribution overview |
| `/app/analytics` | Supply chain analytics |
| `/app/ai-insights` | AI insights and recommendations |
| `/app/notifications` | Alerts and notifications |
| `/app/profile` | User profile and preferences |

### Navigation rules

- Unauthenticated users who visit an `/app/*` route must be redirected to `/signin`.
- Authenticated users who visit `/signin` or `/signup` should be redirected to `/app`.
- After sign-in, redirect to the originally requested protected route when one exists; otherwise redirect to `/app`.
- After sign-up, either sign the user in and redirect to `/app`, or show a clear account-created confirmation and direct them to sign in.
- Provide a visible sign-out action.
- Unknown routes should show a useful 404 page with a link back to `/`.

---

## 3. Hero Page — Default Public Page

The hero page is the first impression of the product. It should communicate the value of SmartSupply AI quickly and provide clear calls to action.

### Required content

**Brand:** SmartSupply AI  
**Headline:** Make every shipment visible. Keep every supply chain moving.  
**Supporting text:** Track shipments, prevent stockouts, understand supplier performance, and make smarter distribution decisions from one intelligent workspace.

### Hero section

Include:

- Product logo/wordmark and a clean top navigation.
- Navigation links: Home, Features, How It Works, SDG Impact.
- Primary CTA: **Get Started** → `/signup`.
- Secondary CTA: **Sign In** → `/signin`.
- A polished dashboard preview or supply-chain illustration.
- Short trust/value indicators such as shipment visibility, inventory intelligence, and delivery insights.

### Feature sections

Show four feature cards:

1. **Shipment Visibility** — Track delivery progress, estimated arrival, and exceptions.
2. **Inventory Intelligence** — Monitor stock levels and receive low-stock warnings.
3. **Supplier Performance** — Compare on-time delivery, lead times, and reliability.
4. **Distribution Efficiency** — Review delivery performance and identify opportunities to reduce delays and waste.

### How it works

Show a simple three-step explanation:

1. Connect or enter supply chain data.
2. Monitor shipments, inventory, suppliers, and orders.
3. Use analytics and recommendations to take action.

### SDG impact section

Explain the connection to the hackathon's stated goals:

- **SDG 9 — Industry, Innovation and Infrastructure:** Improve operational visibility and digital supply-chain infrastructure.
- **SDG 12 — Responsible Consumption and Production:** Reduce avoidable waste and prevent excess or insufficient inventory.
- **SDG 13 — Climate Action:** Support more efficient distribution and reduce unnecessary trips where route data is available.

Do not claim measured environmental savings unless the application has actually calculated them from data.

### Footer

Include product name, a short description, navigation links, and a hackathon/project note. Do not invent partner logos, certifications, customer testimonials, or production security claims.

---

## 4. Authentication Pages

Create consistent, responsive sign-in and sign-up pages that visually match the hero page and dashboard.

### Sign-in page

Fields:
- Email address
- Password
- Show/hide password control
- Remember me (optional for demo)
- Forgot password link
- Sign-in button
- Link to create an account

Requirements:
- Validate required fields and email format.
- Show helpful inline validation and authentication errors.
- Show a loading state while submitting.
- Never display a successful login if authentication failed.
- Do not store plaintext passwords in browser storage.

### Sign-up page

Fields:
- Full name
- Work email
- Password
- Confirm password
- Role selection, if self-service role selection is enabled

For a controlled hackathon demo, it is acceptable to provide a limited role selector or seeded demo accounts. Clearly label demo access. Do not allow public users to register as an administrator.

Requirements:
- Validate all required fields.
- Validate email format and password confirmation.
- Show password requirements.
- Prevent duplicate account creation.
- Show success and error states.
- Link back to sign in.

### Demo authentication

If a real backend authentication service is not ready, implement a clearly identified demo authentication mode with seeded accounts and a mock auth service. Keep the auth service isolated so it can later be replaced with FastAPI/JWT authentication.

Do not pretend that mock authentication is production security.

---

## 5. User Roles and Permissions

Implement role-aware navigation and page permissions. The backend must enforce permissions; hiding a button in React is not sufficient authorization.

Recommended roles:

### Admin
- View the complete organisation overview.
- Manage users, roles, branches, warehouses, suppliers, and system settings.
- View and manage all shipments, inventory, orders, and analytics.
- Access AI insights and audit/activity information.

### Inventory Manager
- View and update assigned warehouse inventory.
- Record stock received and dispatched.
- View low-stock alerts and stock movement history.
- View relevant purchase orders.
- Cannot manage user roles or global system settings.

### Logistics Manager
- View and update assigned shipments and deliveries.
- Update shipment status and delivery estimates.
- Review delayed or at-risk shipments.
- View distribution performance.
- Cannot change user roles or edit inventory configuration.

### Supplier
- View only their own supplier profile and assigned purchase orders.
- Accept or reject purchase orders where permitted.
- Update fulfilment status and expected dispatch/delivery dates.
- View their own performance summary.
- Must not see other suppliers' private data.

### Customer / End User
- View their own orders and shipment tracking information.
- See estimated delivery and current delivery status.
- Receive relevant order and delivery notifications.
- Cannot access internal supplier, warehouse, or organisation-wide analytics.

### Permission principles

- Use least-privilege access.
- Scope records by the authenticated user's organisation, branch, warehouse, supplier, or customer relationship.
- Validate ownership and role permissions on every protected API endpoint.
- Never rely on a role value sent by the browser without verifying it against the authenticated user.
- Provide a clear access-denied state when a user lacks permission.

---

## 6. Authenticated Dashboard

After sign-in, show `/app` as the user's dashboard. The dashboard should adapt to the signed-in user's role.

### Shared application layout

Include:
- Collapsible left sidebar.
- Top header with page title and breadcrumb.
- Global search (can be demo-only initially).
- Notifications indicator.
- User avatar/name and profile menu.
- Sign-out action.
- Responsive mobile navigation.

### Customer / End User dashboard

This is the default experience for a normal end user/customer account.

Show:
- Welcome message with the user's name.
- Active orders count.
- In-transit shipments count.
- Delivered orders count.
- Delayed orders count.
- Recent orders table.
- Shipment tracking cards with status and estimated arrival.
- Recent notifications.
- A clear **Track Shipment** action.

Customers must only see their own orders and shipments.

### Admin dashboard

Show:
- Total shipments.
- In-transit shipments.
- Delayed / at-risk shipments.
- Total inventory value or quantity (state the chosen measure).
- Low-stock products.
- Active suppliers.
- On-time delivery rate.
- Recent exceptions and activity.
- Charts for shipment status, inventory trends, and supplier performance.

### Inventory Manager dashboard

Show:
- Total products/SKUs in assigned warehouse.
- Low-stock and out-of-stock items.
- Incoming stock.
- Outgoing stock.
- Recent stock movements.
- Reorder suggestions.

### Logistics Manager dashboard

Show:
- Active shipments.
- Delayed shipments.
- Deliveries due soon.
- Delivery status breakdown.
- At-risk shipments and exceptions.
- Recent status updates.

### Supplier dashboard

Show:
- Open purchase orders.
- Orders awaiting acceptance.
- Orders being prepared.
- Dispatches and deliveries.
- Expected delivery dates.
- Supplier's own on-time delivery summary.

### Dashboard quality requirements

- Use clear labels and meaningful empty states.
- Show units and date ranges on charts.
- Avoid decorative charts with no business meaning.
- Make tables searchable, sortable, and filterable where practical.
- Provide loading, error, and no-data states.
- Ensure the dashboard works on laptop and mobile screen sizes.

---

## 7. Core Product Modules

### A. Shipment Visibility

Required features:
- Shipment list with search and filters.
- Shipment detail view.
- Shipment ID / tracking number.
- Origin and destination.
- Supplier and customer/order reference.
- Current status.
- Dispatch date and estimated delivery date.
- Last updated timestamp.
- Delay or exception indicator.
- Status history / tracking timeline.

Suggested shipment statuses:
`Created`, `Confirmed`, `Packed`, `Dispatched`, `In Transit`, `Delayed`, `Out for Delivery`, `Delivered`, `Exception`, `Cancelled`.

For the hackathon demo, shipment movement may be simulated with seeded events. Label simulated tracking clearly; do not claim real GPS tracking unless a real location source is integrated.

### B. Inventory Management

Required features:
- Product/SKU list.
- Warehouse and branch association.
- Available quantity.
- Reserved quantity.
- Reorder threshold.
- Incoming and outgoing stock.
- Stock movement history.
- Low-stock and out-of-stock alerts.
- Manual stock adjustment with a reason.

Use a consistent stock calculation. For example:

`Available Stock = On-hand Stock - Reserved Stock`

Do not silently modify stock when a shipment status changes. Inventory changes should be recorded as explicit stock movements or clearly defined business events.

### C. Supplier Reliability

Required features:
- Supplier directory.
- Supplier contact and service details (demo data only).
- Purchase orders associated with each supplier.
- Expected versus actual delivery dates.
- On-time delivery rate.
- Average delay in days.
- Order fulfilment status.
- Supplier comparison.

Use transparent formulas. For example:

`On-time Delivery Rate = On-time completed deliveries / Total completed deliveries × 100`

Exclude incomplete deliveries from the denominator and explain the calculation in the UI.

### D. Distribution Efficiency

Required features:
- Delivery list and status.
- Origin and destination.
- Planned and actual delivery dates.
- Delivery priority.
- Route or distance information when available.
- Delayed delivery identification.
- Basic route comparison or route recommendation.

If no mapping or routing API is configured, use a clearly labelled demo route/distance dataset. Do not display fabricated live traffic or GPS information.

---

## 8. AI and Data Science Features

AI should solve visible supply-chain problems, not exist only as a chatbot decoration.

Prioritise these features in this order:

### 1. Delay risk detection
Use available shipment attributes such as supplier, planned lead time, current status, and historical delay data to estimate risk. If there is no suitable training dataset, begin with a transparent rule-based risk score and label it as such.

### 2. Demand forecasting
Use historical product demand to forecast near-term demand. A simple baseline model is acceptable for the hackathon. Display the forecast horizon and make it clear when values are predictions rather than actual stock.

### 3. Reorder recommendations
Recommend products for replenishment based on available stock, reorder threshold, and expected demand. Show the reason behind each recommendation.

### 4. AI Supply Chain Assistant
Provide a chat-style interface for questions such as:
- Which shipments are delayed?
- Which products are below their reorder threshold?
- Which supplier has the lowest on-time delivery rate?
- Which orders are at risk of missing their delivery date?

The assistant must use application data through approved backend functions. It must not invent shipment statuses, stock quantities, or supplier metrics. If it cannot find the answer, it should say so.

### AI safety and transparency
- Show whether an insight is rule-based, model-predicted, or generated by an LLM.
- Display the data or factors behind important recommendations.
- Do not let an LLM directly change inventory, orders, or shipment records without a validated backend action and explicit user confirmation.
- Validate all AI-generated actions on the server.
- Provide a graceful fallback if an AI provider key or external service is unavailable.
- Never expose API keys in frontend code.

---

## 9. Suggested Technology Stack

Use the existing repository's stack if one is already established. Do not replace working project infrastructure without a clear reason.

Suggested stack:

### Frontend
- React
- Vite
- TypeScript preferred; JavaScript acceptable if the project is already using it
- Tailwind CSS
- React Router
- Recharts for charts
- Lucide React for icons
- A reusable component system

### Backend
- Python
- FastAPI
- Pydantic
- SQLAlchemy
- JWT-based authentication for a real auth implementation

### Database
- PostgreSQL

### Data Science
- Python
- Pandas
- Scikit-learn for baseline forecasting/classification where suitable

### Deployment
- Frontend: Vercel or equivalent
- Backend: Render or equivalent
- Database: managed PostgreSQL or a local/demo database during development

Do not add libraries simply for the sake of using them. Prefer the smallest dependable stack that can be completed and demonstrated.

---

## 10. Suggested Data Model

Create a practical schema with relationships and timestamps. At minimum consider:

- `users`: id, name, email, password_hash, role, organisation_id, created_at
- `organisations`: id, name, created_at
- `branches`: id, organisation_id, name, address
- `warehouses`: id, branch_id, name, location
- `products`: id, sku, name, category, unit
- `inventory`: id, product_id, warehouse_id, on_hand_quantity, reserved_quantity, reorder_level
- `stock_movements`: id, inventory_id, movement_type, quantity, reason, created_by, created_at
- `suppliers`: id, organisation_id, name, contact_details, status
- `purchase_orders`: id, supplier_id, warehouse_id, order_date, expected_date, status
- `purchase_order_items`: id, purchase_order_id, product_id, quantity, unit_price
- `customers`: id, user_id, name, contact_details
- `orders`: id, customer_id, order_date, status
- `order_items`: id, order_id, product_id, quantity
- `shipments`: id, order_id, supplier_id, origin, destination, status, dispatched_at, estimated_delivery_at, delivered_at
- `shipment_events`: id, shipment_id, status, description, event_time, location_label
- `notifications`: id, user_id, title, message, read_at, created_at

Adapt the schema to the actual application needs. Add foreign keys, indexes, validation, and organisation/ownership scoping. Do not store passwords as plaintext.

---

## 11. API Design

Use consistent REST endpoints and response formats. Example endpoint groups:

- `/api/auth/signup`
- `/api/auth/signin`
- `/api/auth/me`
- `/api/shipments`
- `/api/shipments/{id}`
- `/api/shipments/{id}/events`
- `/api/inventory`
- `/api/inventory/{id}`
- `/api/inventory/{id}/movements`
- `/api/suppliers`
- `/api/suppliers/{id}/performance`
- `/api/orders`
- `/api/purchase-orders`
- `/api/analytics/overview`
- `/api/ai/delay-risks`
- `/api/ai/demand-forecast`
- `/api/ai/recommendations`
- `/api/notifications`

Requirements:
- Validate request and response data.
- Return appropriate HTTP status codes.
- Apply authentication and role/ownership checks.
- Paginate list endpoints where appropriate.
- Support search, filters, and sorting where needed.
- Keep secrets in backend environment variables.
- Provide useful API error messages without leaking internal stack traces.

---

## 12. UI / UX Design Direction

Create a polished, modern B2B SaaS interface suitable for a hackathon presentation.

### Visual direction
- Professional logistics / operations dashboard.
- Light neutral background with dark navy or charcoal text.
- One consistent primary accent colour.
- Green for successful/on-time states.
- Amber for warnings and at-risk states.
- Red for delayed, failed, or critical states.
- Use consistent spacing, typography, borders, shadows, and corner radii.
- Use icons consistently and avoid excessive gradients or animations.

### Interaction requirements
- Every visible button must perform a real action, navigate somewhere, or be clearly disabled with an explanation.
- Forms must validate and show success/error feedback.
- Tables must have useful empty states.
- Use confirmation dialogs for destructive or high-impact actions.
- Use accessible labels, keyboard focus states, and sufficient contrast.
- Avoid placeholder links (`href="#"`) and dead controls.
- Do not use fake real-time indicators. If data is simulated, label it.

---

## 13. Demo Data and Hackathon Demonstration

Seed coherent demo data so the system can be demonstrated immediately after setup.

Include:
- Multiple branches and warehouses.
- Several paper products / SKUs.
- Products with healthy, low, and out-of-stock inventory.
- Multiple suppliers with different delivery histories.
- Orders in different states.
- Shipments that are on time, delayed, in transit, and delivered.
- Shipment event timelines.
- Notifications and AI/rule-based insights.

Keep data consistent across modules. For example, a shipment's order, supplier, destination, and product quantities should agree with the related records.

Provide demo login accounts for each role in the development environment. Document their credentials in the project README or a local seed guide only; never hard-code production credentials.

### Suggested demo story

1. A customer signs in and tracks an order.
2. A logistics manager sees that a shipment is delayed.
3. An inventory manager sees that the related paper SKU is running low.
4. The supplier's delivery history shows a pattern of delays.
5. The admin views the overall risk and the system's recommendation.
6. The team explains how improved distribution planning can reduce avoidable trips and waste.

---

## 14. Implementation Priorities for a Two-Day Hackathon

Build a working end-to-end flow before adding advanced AI.

### Priority 1 — Essential
- Hero page as `/`.
- Sign-in and sign-up pages.
- Authentication state and protected routes.
- Role-aware dashboard.
- Shipment list and detail/tracking timeline.
- Inventory overview and low-stock indicators.
- Supplier list and basic performance metrics.
- Seeded demo data.
- Responsive layout and reliable navigation.

### Priority 2 — Strong demo value
- Shipment delay alerts.
- Supplier comparison.
- Inventory movement records.
- Basic analytics charts.
- Reorder recommendations.
- Role-specific dashboard content.

### Priority 3 — Only if time remains
- Demand forecasting model.
- AI assistant connected to backend data.
- Route optimisation integration.
- External IoT sensors or live GPS integrations.
- Advanced multi-organisation administration.

Do not sacrifice a reliable core workflow to add an unfinished AI feature.

---

## 15. Development Instructions for the Coding Agent

Before making changes:

1. Inspect the existing repository, package files, source structure, and current implementation.
2. Identify the framework, installed dependencies, existing routes, and design conventions.
3. Preserve working code and existing functionality.
4. Do not assume a file or feature exists; inspect before editing.
5. If the project already has a backend, database, or authentication flow, extend it rather than creating a conflicting second implementation.

While implementing:

- Build reusable components and keep pages organised.
- Separate API calls from UI components.
- Keep authentication and role checks centralised.
- Use environment variables for service configuration.
- Include loading, error, empty, and success states.
- Keep demo data clearly separated from production data.
- Do not fabricate successful API responses.
- Do not leave unfinished buttons, broken routes, or placeholder pages.
- Avoid unnecessary dependencies and overengineering.
- Make reasonable implementation decisions without repeatedly asking the user about minor styling choices.

After implementing:

1. Run the available lint, type-check, and build commands.
2. Fix errors introduced by the changes.
3. Test the public-to-authenticated flow.
4. Test protected-route redirects.
5. Test each role's visible navigation and permissions.
6. Test the application at desktop and mobile widths.
7. Report what is implemented, what was tested, and what remains incomplete.

---

## 16. Definition of Done

The project is ready for the hackathon demo when:

- Opening `/` displays the hero page.
- The hero page has working Sign In and Get Started actions.
- Sign-up and sign-in validation work.
- Successful authentication leads to the correct dashboard.
- Unauthenticated users cannot access protected pages.
- The dashboard changes according to the signed-in user's role.
- Customers can only see their own orders and shipments.
- Shipment tracking, inventory, supplier performance, and distribution pages show coherent data.
- Important warnings and recommendations have clear explanations.
- The UI works on laptop and mobile.
- No major navigation links or buttons are broken.
- The application can be started using documented commands.

**Primary product principle:** Build one coherent Smart Supply Chain Management System in which shipment visibility, inventory management, supplier reliability, and distribution efficiency share the same data and workflow.
"""

output_path = "/mnt/data/AGENT.md"
pypandoc.convert_text(content, "md", format="md", outputfile=output_path, extra_args=["--standalone"])
print(f"Created {output_path}")
