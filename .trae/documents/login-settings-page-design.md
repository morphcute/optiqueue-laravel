# Page Design Spec — Login Settings Redesign (Desktop-first)

## Global Styles (applies across these pages)
- Layout system: CSS Grid for page-level columns; Flexbox for component alignment.
- Spacing: 8px base spacing (e.g., 8/16/24/32).
- Typography scale: 14px body, 16px form labels, 20–24px section titles.
- Colors: follow existing Tailwind theme; emphasize primary CTA for Save/Publish.
- Buttons:
  - Primary: “Save/Publish” (disabled until dirty + valid)
  - Secondary: “Cancel/Revert”
  - Danger: “Remove logo” (only when a logo is set)
- Inputs:
  - Show inline validation text under field (length/required)
  - Character counter on multiline fields (if applicable)
- Links: standard underline on hover.

---

## 1) Page: Login Settings (/admin/login-settings)

### Meta Information
- Title: “Login Settings | OptiQueue”
- Description: “Customize login and ticket branding: logo and copy.”
- Open Graph:
  - og:title = “Login Settings”
  - og:description = “Customize logo and login/ticket text with live preview.”

### Layout
- Desktop-first two-column grid:
  - Left column (editor): fixed min width ~520px, max ~680px
  - Right column (preview): flexible, min ~420px
  - Gap: 24px
- Sticky top action bar for Save/Publish:
  - Sticks within left column on scroll (so primary action stays visible).
- Responsive behavior:
  - <= 1024px: switch to single column; preview becomes a collapsible panel under the editor (default expanded).

### Page Structure
1. Top header row
2. Two-column main content: Editor (left) + Live Preview (right)

### Sections & Components

#### A. Top Header
- Breadcrumbs: “Admin / Settings / Login Settings”
- Page title: “Login Settings”
- Helper text (1 line): “Update the logo and the text shown on your Login and Ticket screens.”

#### B. Save/Publish Bar (sticky)
- Left: status indicator
  - “Saved” / “Unsaved changes” / “Saving…” / “Save failed”
- Right:
  - Secondary button: “Cancel” (revert form back to last loaded settings)
  - Primary button: “Save/Publish”
- Behavior:
  - Primary disabled if: not dirty OR validation failing OR saving in progress
  - On success: toast + status becomes “Saved”
  - On error: toast + inline banner with retry

#### C. Editor Panel (left column)
Use stacked cards (Radix + Tailwind) with clear section titles.

1) Card: Logo
- Current logo preview (square or wide container with neutral checker/gray background)
- Upload control:
  - Button “Upload logo” opens file picker
  - Accept typical image formats (as already supported by your stack)
- Actions:
  - “Remove logo” (if set)
  - “Revert to published” (if changed)

2) Card: Login Text
- Fields:
  - “Login headline” (required)
  - “Login subheadline” (optional)
- Validation:
  - Required field must be non-empty
  - Length limits enforced consistently with backend

3) Card: Ticket Text
- Fields:
  - “Ticket headline” (required)
  - “Ticket body” (optional; allow multi-line)
- Small helper note: “This text appears on the ticket screen.”

4) Inline “Unsaved changes” warning
- Appears when dirty and user attempts navigation.

#### D. Live Preview Panel (right column)
- Preview container uses a “device frame” (simple bordered panel) with tab switcher.

1) Tabs
- Tab 1: “Login preview”
- Tab 2: “Ticket preview”

2) Preview rendering rules
- Uses the current form state (not only saved state).
- If a logo is removed, show the default placeholder or no logo (match product behavior).

3) Preview content (Login)
- Logo at top
- Headline + subheadline
- Non-interactive stub of the login form area (visual-only; no actual auth actions)

4) Preview content (Ticket)
- Logo at top or header area
- Ticket headline + body copy in the same typography as the real ticket UI

---

## 2) Page: Login Page (/login)

### Meta Information
- Title: “Login | OptiQueue”
- Description: “Sign in to OptiQueue.”
- Open Graph:
  - og:title = “Login”
  - og:description = “Sign in to OptiQueue.”

### Layout
- Centered column layout (max width ~420–520px), vertically centered on desktop.
- Responsive: on small screens, reduce padding and keep logo above the form.

### Sections & Components
- Brand header block:
  - Logo (published)
  - Headline + subheadline (published)
- Existing login form component (unchanged functionality)

---

## 3) Page: Ticket Page/Screen (existing ticket route)

### Meta Information
- Title: “Ticket | OptiQueue”
- Description: “Your ticket details.”

### Layout
- Use existing ticket layout; add a consistent branded header region.

### Sections & Components
- Branded header:
  - Logo (published)
  - Ticket headline + body (published)
- Existing ticket details and actions (unchanged functionality)

---

## Interaction & State Guidelines
- Loading states:
  - Login Settings initial load: skeletons for cards + disabled Save/Publish.
- Error states:
  - Inline banner at top of editor column for load/save failures.
- Transitions:
  - Subtle 150–200ms transition on tab switch and card hover.
