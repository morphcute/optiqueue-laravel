# Admin UI Redesign — Page Design Spec (Desktop-first)

## Global Design
### Layout
- Primary system: CSS Grid for page shell; Flexbox for component internals.
- Desktop-first: 1200–1440px content max for main area; fluid within.
- Spacing: 8px base grid (8/16/24/32).

### Meta Information (defaults)
- Title pattern: `OptiQueue Admin — {Page}`
- Description: `Admin dashboard and management for OptiQueue.`
- Open Graph: title + description + `og:type=website`.

### Global Styles (Salvia-kit vibe)
- Background: soft neutral (e.g., `--bg: #F7F8FA`) with elevated surfaces on cards.
- Surface: `--card: #FFFFFF`, subtle border `--border: rgba(15,23,42,0.08)`.
- Text: `--text: #0F172A`, muted `--muted: rgba(15,23,42,0.6)`.
- Accent: salvia-green-like primary (define as token, e.g., `--primary: #2F8F6B`).
- Radius: 10–12px on cards; 8px on inputs.
- Shadow: low-elevation (tight + soft) for cards; avoid heavy drop shadows.
- Buttons: solid primary, subtle hover (slightly darker) and focus ring; secondary as outline.
- Links: primary color with underline on hover.
- Motion: 120–180ms ease-out for hover/expand; 200–260ms for sidebar collapse; respect `prefers-reduced-motion`.

---

## Page 1: Admin Login
### Layout
- Centered single-column layout using Flexbox; max width 420px.

### Page Structure
1. Background (neutral) + centered login card.
2. Card contains brand header + form + footer help text.

### Sections & Components
- Login Card
  - Header: product mark + “Admin” label.
  - Form fields: existing email/username + password inputs; show inline validation.
  - Primary CTA button: “Sign in” with loading spinner state.
  - Error banner: top-of-card compact alert style.
- Interaction
  - Input focus ring; button hover; subtle card entrance (fade/translate) if motion enabled.

---

## Page 2: Admin Dashboard
### Layout
- App shell (Grid):
  - Left column: collapsible sidebar (icon + label when expanded; icon-only when collapsed).
  - Top header: page title + optional right-side utility area.
  - Main: card dashboard grid.

### Page Structure
1. Sidebar (persistent)
2. Header row (sticky optional)
3. Main content
   - KPI card grid
   - Secondary widgets row(s)

### Sections & Components
- Sidebar
  - Collapse toggle (top/bottom); tooltip labels when collapsed.
  - Nav items: icon + label; active indicator (left bar + tinted background).
  - Behavior: collapse animates width; main content reflows; remember preference in local storage.
- Header
  - Page title “Dashboard” + breadcrumb (optional if already present in product).
- KPI Cards
  - 3–6 cards in responsive grid; each card: metric label, value, small trend/secondary text.
  - States: skeleton loaders; empty metrics show “—”.
- Widgets
  - Use cards containing compact summaries; consistent headings and spacing.
- Motion
  - Card hover lift (1–2px) + shadow increase; no distracting movement.

---

## Page 3: Admin Management (Table View)
### Layout
- Same app shell as Dashboard.
- Main area uses a “table card” container.

### Page Structure
1. Header: page title + short description/context line.
2. Table card
   - Optional top utility row (only if existing in product: e.g., search, filters).
   - Table
   - Footer row for pagination (only if existing).

### Sections & Components
- Table Card
  - Title row: “Management” + optional context chips.
- Data Table (visual improvements only)
  - Sticky header with subtle background tint.
  - Column alignment rules: numbers right-aligned; statuses center; text left.
  - Row states: hover highlight; selected row tint (if selection exists).
  - Long text: truncation with tooltip on hover.
  - Empty state: centered illustration-less message + suggestion text.
  - Loading: skeleton rows.
  - Error: compact inline alert with retry affordance (if existing).
- Subtle animations
  - Row hover transition; dropdown/menu open/close (if present) with small scale+fade.
