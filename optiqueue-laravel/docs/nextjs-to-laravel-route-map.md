# OptiQueue Next.js → Laravel Route Map

This Laravel project is scaffolded to mirror the existing OptiQueue Next.js route surface.

## Pages (Web)

- `/` (Welcome)
- `/login`, `/register`, `/forgot-password`, `/reset-password/{token}` (Breeze auth)
- `/dashboard` (Placeholder; intended staff/admin dashboard)
- `/student/dashboard` (Placeholder)
- `/chat` (Placeholder)
- `/public-queue` (Placeholder)
- `/ticket` (Placeholder)
- `/unauthorized` (Placeholder)
- `/auth/redirect` (Placeholder)
- `/auth/role-by-email` (JSON 501 placeholder)

**Admin/staff placeholders**
- `/admin/login-settings`
- `/admin/logs`
- `/call/queue`
- `/call/window`
- `/counter/counters`
- `/counter/new`
- `/counter/edit/{id}`
- `/department/departments`
- `/department/departments/{id}`
- `/department/new`
- `/developer/licenses`
- `/monthly-graph/daily`
- `/monthly-graph/monthly`
- `/services/service`
- `/services/new`
- `/services/edit/{id}`
- `/settings/login`
- `/users/user`
- `/users/new`
- `/users/edit/{id}`
- `/users/edit-student/{id}`
- `/users/import-student-list`
- `/users/banned`
- `/video-advertisement/list`
- `/video-advertisement/new`
- `/video-advertisement/edit/{id}`

**Display placeholders**
- `/display`
- `/display/queue`
- `/display/users-ticket`
- `/display/layout`
- `/display/news-flash`

## API (JSON/SSE)

All API endpoints from the Next.js app are registered under `/api/*` and currently return HTTP 501 from `Api\NotImplementedController`.

Top-level groups:
- `/api/admin/*`
- `/api/analytics/*`
- `/api/auth/*`
- `/api/chat/*`
- `/api/counters/*`
- `/api/cron/*`
- `/api/departments/*`
- `/api/developer/*`
- `/api/display/*`
- `/api/forgot-password`
- `/api/qr-scan/*`
- `/api/queue/*`
- `/api/reset-password`
- `/api/services/*`
- `/api/settings/*`
- `/api/student/*`
- `/api/upload`
- `/api/users/*`
- `/api/videos/*`
- `/api/webhooks/*`

## Status

- Web routes: scaffolded to render a single Inertia page (`Pages/Placeholder.tsx`) so you can incrementally port page-by-page.
- API routes: scaffolded so you can port handlers endpoint-by-endpoint into real controllers/services without breaking the route surface.

