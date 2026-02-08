## 1.Architecture design
```mermaid
graph TD
  A["User Browser"] --> B["Next.js (React) Admin UI"]
  B --> C["Salvia-kit UI Components"]
  B --> D["Existing Data Source (unchanged)"]

  subgraph "Frontend Layer"
    B
    C
  end

  subgraph "Service Layer (Existing / Out of scope)"
    D
  end
```

## 2.Technology Description
- Frontend: Next.js (React) + TypeScript
- UI: Salvia-kit (Next.js v4 style system) + Tailwind CSS (or the project’s existing utility/styling approach)
- Motion: CSS transitions (preferred) and/or framer-motion for select interactions
- Backend: None (admin UI redesign only; existing backend/data APIs remain unchanged)

## 3.Route definitions
| Route | Purpose |
|-------|---------|
| /admin/login | Admin authentication entry screen (existing auth logic; redesigned UI) |
| /admin | Admin dashboard shell with KPI cards and widgets |
| /admin/manage | Admin management table view (improved table presentation) |
