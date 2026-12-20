<<<<<<< HEAD
# SevaSetu — Emergency Essentials Request and Distribution Portal

A centralized, frontend-only React + Tailwind CSS portal connecting people in need (individuals, families, old-age homes, orphanages, and rural communities) with local donors, NGO coordinators, and delivery volunteers across Belagavi and Karnataka.

## How to Run Locally

```bash
npm install
npm run dev
```

Open the local development server URL (port `3000`) in your browser.

## Architecture & Folders

- `src/data/mockData.js`: MongoDB-shaped sample collections (`users`, `beneficiaries`, `requests`, `donations`, `inventory`, `volunteers`, `distributions`, `notifications`).
- `src/services/api.js`: Service functions (`loginUser`, `registerUser`, `getRequests`, `createRequest`, etc.) annotated with `TODO` comments indicating exact Express/MongoDB REST endpoints for backend migration.
- `src/context/PortalContext.tsx`: Role-based authentication and shared in-memory state updates across all dashboards.
- `src/components/`: Reusable UI building blocks (`Navbar`, `Sidebar`, `StatCard`, `StatusBadge`, `DataTable`, `Modal`, `Stepper`, `Toast`, `VoiceInputButton`, `LocationButton`, `ProtectedRoute`).
- `src/layouts/`: `PublicLayout` and `DashboardLayout`.
- `src/utils/`: English / Kannada / Hindi label dictionary (`i18n.ts`) and formatters/CSV export (`formatters.ts`).

## Pages Included

### Public Pages
- `/` — Landing / Home page (hero, 5-step workflow, impact counters, essentials overview, SDG alignment)
- `/register` — Role-aware registration with GPS location capture and Beneficiary/Volunteer fields
- `/login` — Sign in with email/password, Forgot Password modal, and 4 one-click Demo Role buttons

### Beneficiary Pages
- `/beneficiary/dashboard` — Quick stats, New Request CTA, recent requests
- `/beneficiary/new-request` — Icon cards, quantity stepper, Web Speech API voice input, Geolocation API, validation, and confirmation ID screen
- `/beneficiary/requests` — Filterable & searchable request list
- `/beneficiary/track/:requestId?` — 5-step visual progress tracker with timestamps and volunteer contact
- `/beneficiary/notifications` — Updates with read/unread state
- `/beneficiary/profile` — View and edit profile details

### Donor Pages
- `/donor/dashboard` — Donation stats and recent pledges
- `/donor/donate` — New donation form with positive quantity validation
- `/donor/donations` — Filterable donations list
- `/donor/notifications` & `/donor/profile`

### Volunteer Pages
- `/volunteer/dashboard` — Task summary and today's active deliveries
- `/volunteer/tasks` — Delivery cards with Map preview, Mark as Collected, and Mark as Delivered actions
- `/volunteer/profile` & `/volunteer/notifications`

### Administrator Pages
- `/admin/dashboard` — 7 KPI cards, weekly requests bar chart, resource donut chart, low-stock alert, and activity feed
- `/admin/requests` — Filterable requests table, detail modal, Approve, Reject (with reason modal), and Allocate shortcut
- `/admin/allocate` — Stock-checked resource allocation and volunteer assignment
- `/admin/inventory` — Inventory management with low-stock highlights, restock, and add/edit modals
- `/admin/donations` — Accept/reject donations and Add to Inventory action
- `/admin/volunteers` — Volunteer directory and task assignment/unassignment
- `/admin/users` — Searchable users & beneficiaries table with view & activate/deactivate
- `/admin/distributions` — Complete distribution audit records
- `/admin/reports` — Totals by resource type & month with CSV export
- `/admin/notifications` & `/admin/profile`
=======
# SEVASETU1
>>>>>>> bb1558f94e1bbf2fc76df39a1438877be0f9c58b
