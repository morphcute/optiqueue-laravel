## 1. Product Overview
Redesign the OptiQueue Admin UI to match a Salvia-kit Next.js v4 visual “vibe”: a collapsible icon sidebar, modern card-based dashboard, improved table styling, and subtle motion.
The goal is a faster-scanning, more polished admin experience without changing existing admin capabilities.

## 2. Core Features

### 2.1 User Roles
| Role | Registration Method | Core Permissions |
|------|---------------------|------------------|
| Admin User | Uses existing admin login flow | Can access admin pages and perform existing admin actions |

### 2.2 Feature Module
The redesigned admin requirements consist of the following main pages:
1. **Admin Login**: admin authentication entry, error states, loading states.
2. **Admin Dashboard**: collapsible icon sidebar shell, modern KPI cards, quick-glance widgets, subtle animations.
3. **Admin Management (Table View)**: improved data tables (readability + density), consistent row layout, empty/loading states.

### 2.3 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Admin Login | Login form | Authenticate using the existing admin login method; show inline validation, loading state, and failure messaging. |
| Admin Login | Brand + layout | Present updated Salvia-kit styling (card container, balanced spacing, consistent typography) while keeping fields and actions unchanged. |
| Admin Dashboard | Admin shell (sidebar + header) | Navigate admin pages via collapsible sidebar (expanded labels vs icon-only); persist collapse preference per session; highlight active route. |
| Admin Dashboard | KPI card grid | Display existing high-level admin metrics in a responsive card grid; support skeleton loading. |
| Admin Dashboard | Widgets | Show at-a-glance summaries in compact cards (e.g., recent items list/table snippet) using consistent card and spacing system. |
| Admin Dashboard | Motion polish | Apply subtle transitions (sidebar collapse, card hover, table row hover) with reduced-motion support. |
| Admin Management (Table View) | Page shell | Reuse the same admin shell; provide clear page title and context area above table. |
| Admin Management (Table View) | Data table styling | Render existing tabular data with improved readability (sticky header, row hover, clear alignment, consistent typography, truncation + tooltip for long values). |
| Admin Management (Table View) | Table states | Show empty state, loading state, and error state in-table or in surrounding card container. |

## 3. Core Process
**Admin Flow**
1. You open the admin URL and authenticate on Admin Login.
2. After login you land on Admin Dashboard, scan KPI cards and widgets.
3. You use the collapsible icon sidebar to navigate to Admin Management.
4. You review records in the improved table presentation (with clear states and subtle motion), then proceed with any existing actions already supported by the product.

```mermaid
graph TD
  A["Admin Login"] --> B["Admin Dashboard"]
  B --> C["Admin Management (Table View)"]
  C --> B
```
