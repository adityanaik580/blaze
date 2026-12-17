MASTER FRONTEND DEVELOPMENT PROMPT — NEXUS

Act as a senior frontend architect, product designer, UI/UX engineer and enterprise SaaS developer.

Build a complete, highly interactive, premium-quality frontend for a real-world company-based hackathon project called:

NEXUS — Supply Chain Intelligence & Autonomous Decision Platform

Tagline: "Connecting Every Link. Predicting Every Move."

1. PROJECT OBJECTIVE

NEXUS is an AI-powered supply chain intelligence platform designed to solve real-world business problems:

- Shipment tracking and visibility.
- Inventory management.
- Supplier reliability.
- AI/ML-based demand forecasting.
- Shipment delay detection.
- Distribution efficiency.
- Supply chain risk analysis.
- Intelligent decision-making and recovery recommendations.

The backend team is independently developing:

- Python FastAPI.
- REST APIs.
- PostgreSQL database.
- Inventory and shipment management.
- AI/ML demand prediction.
- Shipment delay detection.

Your responsibility is to build the entire frontend and integrate it with these backend services.

IMPORTANT: Do not create a basic admin dashboard, generic CRUD application, or ordinary logistics website.

Create a visually impressive enterprise-grade application that feels like a real product used by a multinational logistics or manufacturing company.

2. DESIGN DIRECTION

Use a hybrid combination of futuristic AI command center and premium enterprise SaaS.

Visual identity:

- Main background: Deep navy (#080D19).
- Secondary background: #101827.
- Card background: #151F30.
- Primary accent: Electric cyan (#19D5F2).
- Secondary accent: Blue (#477BFF).
- Warning: Orange (#FFAA45).
- Critical: Red (#FF5268).
- Success: Green (#39D99A).
- Text: White and muted slate.

Design requirements:

- Premium dark interface.
- Professional typography.
- Beautiful spacing and alignment.
- Subtle glassmorphism.
- Smooth animations.
- Interactive data visualizations.
- High-quality icons.
- Responsive layouts.
- Excellent visual hierarchy.
- Avoid excessive neon effects.
- Avoid unnecessary gradients.
- No generic template appearance.

The design should look like a $50,000 enterprise SaaS product.

3. APPLICATION LAYOUT

Create a persistent left sidebar containing:

1. Command Center
2. Shipment Intelligence
3. Inventory Intelligence
4. Demand Forecast Lab
5. Supplier Intelligence
6. Supply Chain Digital Twin
7. Decision Intelligence
8. AI Copilot
9. Alerts & Incidents
10. Reports & Analytics

Sidebar requirements:

- Collapsible sidebar.
- Active navigation indicator.
- Beautiful icons.
- Smooth page transitions.
- Company logo and NEXUS branding.
- User profile section.

Top navigation:

- Global search.
- Notification center.
- Current operational status.
- Date and time.
- User profile.
- Settings.

4. COMMAND CENTER — MAIN DASHBOARD

This is the most important screen.

Create an impressive executive control center.

Top KPI cards:

- Total Shipments.
- Active Shipments.
- Delayed Shipments.
- Inventory Health.
- Supplier Reliability.
- Predicted Stockout Risk.

Each KPI card should contain:

- Large numerical value.
- Comparison with previous period.
- Trend indicator.
- Small visualization.
- Appropriate status color.

Main dashboard sections:

A. Supply Chain Health Overview

- Overall operational health score.
- Animated circular progress indicator.
- Risk classification.
- Live activity summary.

B. Shipment Operations Map

- Interactive map.
- Warehouse locations.
- Shipment markers.
- Route visualization.
- Delayed shipment indicators.
- Shipment detail popup.

C. Demand Intelligence

- Historical demand chart.
- Predicted demand chart.
- Actual versus predicted comparison.
- Confidence interval when supplied by the ML model.

D. Critical Incidents

- Shipment delays.
- Low inventory.
- Supplier failures.
- Predicted shortages.

E. Recent Activity Timeline

- Shipment created.
- Inventory updated.
- Supplier delayed.
- Prediction generated.
- Incident resolved.

5. SHIPMENT INTELLIGENCE

Create a professional shipment management experience.

Features:

- Shipment search.
- Tracking ID search.
- Shipment status filters.
- Origin and destination.
- Expected delivery date.
- Current shipment status.
- Carrier information.
- Delay probability, if supplied by backend.

Shipment details page:

When a user clicks a shipment, open a detailed view containing:

- Shipment information.
- Interactive route map.
- Shipment journey timeline.
- Current status.
- Expected delivery time.
- Delay risk.
- Related inventory impact.
- Related customer orders, if available.

Include shipment creation, editing and status updates if supported by APIs.

Add a dedicated delayed shipment view.

6. INVENTORY INTELLIGENCE

Create an enterprise-grade inventory management interface.

Features:

- Total products.
- Total stock.
- Low-stock products.
- Out-of-stock products.
- Warehouse stock distribution.
- Inventory valuation, if available.
- Inventory search and filtering.

Product table:

- Product ID.
- Product name.
- Category.
- Warehouse.
- Available quantity.
- Minimum stock level.
- Stock status.
- Last updated.

Interactions:

- Add product.
- Edit product.
- Delete product with confirmation.
- Search product.
- Filter by warehouse.
- Update stock quantity.
- View product details.

Use clear inventory status indicators.

7. DEMAND FORECAST LAB — AI/ML

This page should visually communicate the intelligence of the ML model.

Create a sophisticated forecasting interface.

Features:

- Product selection.
- Warehouse selection.
- Historical demand.
- Predicted future demand.
- Forecast horizon selection.
- Actual versus predicted chart.
- Prediction confidence, when available.
- Expected stockout date, when available.
- Recommended reorder quantity, when available.

Create beautiful time-series charts.

Clearly distinguish:

- Historical actual demand.
- Predicted demand.
- Uncertainty ranges.

Include a prediction explanation section using information returned by the backend.

Never invent model accuracy or prediction confidence.

8. SUPPLIER INTELLIGENCE

Create a supplier performance management system.

Features:

- Supplier list.
- Supplier profiles.
- Supplier reliability scores.
- Delivery performance.
- Delay history.
- Average lead time.
- Supplier risk classification.
- Supplier comparison.

Include supplier details with charts and performance history.

Allow authorized users to add, edit and manage suppliers.

9. SUPPLY CHAIN DIGITAL TWIN — SIGNATURE FEATURE

This is the most visually distinctive page.

Create an interactive supply chain network visualization.

Display connected nodes:

- Suppliers.
- Warehouses.
- Inventory.
- Shipments.
- Distribution centers.
- Customers.

Use React Flow or another suitable graph visualization library.

Features:

- Interactive nodes.
- Connected relationships.
- Zoom and pan.
- Node selection.
- Node detail panel.
- Search nodes.
- Status indicators.
- Highlight affected connections.

Create a visual Supply Chain Ripple Effect.

Example:

When a shipment is delayed:

1. Highlight the shipment node in red.
2. Highlight its connected warehouse.
3. Display inventory shortage risk.
4. Highlight potentially affected customer orders.
5. Show the predicted business impact if available.
6. Display recovery recommendations.

The graph should react to real backend incident data.

This feature should be the visual centerpiece of the project.

10. DECISION INTELLIGENCE — WHAT-IF SIMULATOR

Build an interactive supply chain scenario simulator.

Allow users to explore hypothetical scenarios:

- What if a supplier fails?
- What if a shipment is delayed?
- What if demand increases?
- What if warehouse stock becomes insufficient?

Features:

- Scenario selection.
- Select supplier or shipment.
- Adjustable simulation parameters.
- Run simulation button.
- Impact visualization.
- Affected warehouses.
- Potential inventory shortages.
- Alternative recovery recommendations.

Display before-versus-after comparisons.

Use real simulation API responses when available.

If no simulation API exists, use clearly labelled demo scenarios rather than pretending they are real predictions.

11. AI COPILOT

Create an enterprise AI assistant interface.

Design:

- Modern conversational interface.
- Chat history.
- Message timestamps.
- Typing indicator.
- Suggested questions.
- Structured AI responses.
- Data-backed charts and tables when appropriate.

Suggested questions:

- Which shipments are delayed?
- Which products may run out of stock?
- Which supplier has the highest delay risk?
- What is the expected demand next month?
- What are the biggest supply chain risks?
- How can we recover from the current shipment disruption?

Display recommendations with:

- Problem.
- Evidence.
- Business impact.
- Recommended action.

Support API-based AI responses.

Do not simulate a real AI model with hardcoded answers without clearly labelling demo mode.

12. ALERTS AND INCIDENT MANAGEMENT

Create an incident management center.

Categories:

- Critical.
- High.
- Medium.
- Low.

Features:

- Alert list.
- Alert filters.
- Incident details.
- Related shipment/product/supplier.
- Acknowledge alert.
- Resolve incident.
- Incident history.
- Resolution timeline.

Use clear visual indicators.

13. REPORTS AND ANALYTICS

Create a reporting interface.

Include:

- Shipment performance.
- Inventory performance.
- Supplier performance.
- Demand trends.
- Delay analysis.
- Operational efficiency.

Add date filters and chart interactions.

Allow CSV export where supported.

14. UNIQUE SIGNATURE EXPERIENCE

Create a polished end-to-end demonstration scenario called:

"THE SUPPLY CHAIN CRISIS"

Use fictional demo data.

Scenario:

A major paper shipment is delayed.

The platform should demonstrate:

1. Delay detection.
2. Inventory shortage risk.
3. Demand forecast impact.
4. Supplier reliability investigation.
5. Affected customer orders.
6. AI recovery recommendation.
7. Recovery action execution.
8. Incident resolution.

Create a guided demo mode.

A judge should be able to click "Start Crisis Simulation" and experience the entire workflow.

Use a step-by-step interactive presentation with animated status changes.

Clearly label all simulated data.

15. TECHNICAL REQUIREMENTS

Frontend stack:

- React.js.
- Vite.
- TypeScript.
- Tailwind CSS.
- React Router.
- Axios.
- Recharts.
- React Flow.
- Framer Motion.
- Lucide React.
- MapLibre GL or Leaflet.

Architecture:

- Reusable components.
- Feature-based folder structure.
- Separate API service layer.
- Centralized API configuration.
- Reusable chart components.
- Reusable modal components.
- Reusable tables.
- Proper TypeScript interfaces.
- Error boundaries.
- Loading skeletons.
- Empty states.
- Error handling.
- Toast notifications.

Suggested structure:

src/
components/
layout/
common/
charts/
maps/
ui/

pages/
CommandCenter/
Shipments/
Inventory/
DemandForecast/
Suppliers/
DigitalTwin/
DecisionIntelligence/
AICopilot/
Alerts/
Reports/

services/
api.ts
shipmentService.ts
inventoryService.ts
supplierService.ts
forecastService.ts
incidentService.ts

hooks/
context/
types/
utils/
data/
App.tsx
main.tsx

16. BACKEND INTEGRATION

Backend is independently developed using FastAPI and PostgreSQL.

Use a centralized environment variable:

VITE_API_BASE_URL=http://localhost:8000

Create reusable Axios API services.

Important:

- Never hardcode API URLs throughout components.
- Keep API integration separate from UI.
- Use TypeScript response interfaces.
- Handle loading, errors and empty responses.
- Support authentication if backend provides it.
- Do not invent backend endpoints.
- Coordinate endpoint names and JSON response structures with the backend team.
- If APIs are not ready, create a clearly separated mock-data service.
- Allow switching between demo mode and live API mode.

The frontend must work independently in demo mode before backend integration.

17. FUNCTIONALITY REQUIREMENTS

Every visible button must work.

Every navigation link must work.

Every search field must work.

Every filter must work.

Every modal must open and close correctly.

Every form must validate inputs.

All charts should respond to user interactions.

Tables should support sorting and filtering where appropriate.

Forms should show success or error feedback.

Do not create decorative controls that do nothing.

Do not leave unfinished pages or placeholder sections.

18. RESPONSIVE DESIGN

Support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Desktop is the primary hackathon demonstration environment.

Make sure the dashboard is especially polished at 1440px width.

19. FINAL QUALITY EXPECTATIONS

The finished application must:

- Look like a professional enterprise product.
- Have a consistent design system.
- Contain realistic, clearly labelled demo data.
- Have smooth transitions.
- Have fully working frontend interactions.
- Have clean and maintainable code.
- Be ready for FastAPI integration.
- Have no broken routes.
- Have no console errors.
- Have no nonfunctional buttons.
- Start successfully using npm run dev.

Do not stop after creating the first dashboard.

Build all pages and interactions.

First establish the project structure and design system, then implement the complete application.

Finally test the entire frontend and fix all issues.

MOST IMPORTANT:

The NEXUS frontend must make judges understand that this is not simply an inventory management system.

It is an intelligent supply chain decision platform that connects shipment visibility, inventory, supplier reliability, demand forecasting, delay detection and business recovery into one interactive experience.

# AGENTS.md: Branch Wars, Checkpoint 2 Frontend

## Goal
Build the frontend for Checkpoint 2 of Branch Wars: Code Edition (EXCEPTIONS 2026). It **extends the Checkpoint 1 project**. Do not start afresh or rebuild what already works.

## Team path
`PATH = <set to 1, 2, 3 or 4>`

If this is not set, work it out from the Checkpoint 1 code and confirm with the team before writing anything. Build only that path.

## Before writing code
1. Read the repository: framework, styling, routes, API endpoints, data models, auth and run commands.
2. Reuse the existing stack and components. If there is no frontend yet, use React, Vite and TypeScript with plain CSS modules.
3. List which endpoints exist and which Checkpoint 2 needs. Share a short plan with the team, then build.

## Screens for your path

### Path 1: The Phishing Incident
Requirement: detect suspicious emails and impersonation attempts.
- **Inbox scan:** paste or upload an email (sender, reply-to, subject, body, links).
- **Result:** verdict (Safe, Suspicious or Impersonation), risk score, and the reasons, with the suspicious parts highlighted.
- **History:** past scans, filterable by verdict.

### Path 2: The Smart Office
Requirement: automate office monitoring and resource management.
- **Monitoring dashboard:** current readings and status per room or device, refreshed automatically.
- **Resources:** what is available, in use or faulty.
- **Automation and alerts:** active rules, what they triggered and when, with a manual override.

### Path 3: The AI Colleague
Requirement: a conversational virtual employee.
- **Chat:** message thread, input box, typing indicator, retry on failure.
- **Colleague profile:** name, role and what it can help with.
- **Conversation history:** reopen earlier chats and keep context within a chat.

### Path 4: The Inventory Predictor
Requirement: predict inventory shortages and recommend restocking.
- **Inventory table:** item, stock level, usage rate, reorder point.
- **Forecast:** per-item chart with the predicted shortage date.
- **Restock list:** recommended quantity, urgency and reason, with an action to mark as ordered.

## Rules for every screen
- Checkpoint 1 features stay reachable from the same navigation and keep working.
- Handle loading, empty, error and success states.
- Get predictions, verdicts and replies from the backend. Never hard-code results to look like a working model.
- If an endpoint is missing, say so, put mock data in one clearly named file, show a "Sample data" label, and replace it before the demo.
- Keep the API base URL in an environment variable. Commit no secrets.
- Make it readable on a projector and usable on a laptop screen: clear contrast, large text, keyboard accessible.

## Git
- Commit after each working step with a message saying what changed and why. The team must explain this history to the judges.
- Push to GitHub regularly. Do not squash or rewrite history.
- Work only within the event's allotted schedule.

## Done when
- [ ] The path's requirement works through the UI.
- [ ] Checkpoint 1 and Checkpoint 2 run together, end to end.
- [ ] The README has setup and run commands.
- [ ] Work is committed and pushed.
- [ ] A demo script exists: what Checkpoint 1 did, what Checkpoint 2 adds, then a live run.
