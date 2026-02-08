## 1.Architecture design
```mermaid
graph TD
  A["User Browser"] --> B["Next.js (React) Web App"]
  B --> C["NextAuth"]
  B --> D["Route Handlers / Server Actions"]
  D --> E["Prisma ORM"]
  E --> F["SQL Database"]
  D --> G["Cloudinary"]

  subgraph "Frontend Layer"
    B
  end

  subgraph "Backend Layer (Next.js runtime)"
    C
    D
    E
  end

  subgraph "Data Layer"
    F
  end

  subgraph "External Services"
    G
  end
```

## 2.Technology Description
- Frontend: Next.js@15 (React@19) + TypeScript + tailwindcss@3 + Radix UI
- Backend: Next.js Route Handlers / Server Actions
- Auth: NextAuth (existing)
- ORM: Prisma@5
- Media storage: Cloudinary (existing) for logo asset

## 3.Route definitions
| Route | Purpose |
|-------|---------|
| /login | Login page that renders published logo + login copy around the existing login form |
| /admin/login-settings | Admin-only page to edit logo + login/ticket texts with live preview |
| /ticket (or existing ticket route) | Ticket UI that renders published logo + ticket copy |

## 4.API definitions (If it includes backend services)
### 4.1 Core API
Settings CRUD (admin-only)
```
GET /api/settings/login
PUT /api/settings/login
```

Request (PUT) TypeScript shape
```ts
export type LoginBrandingSettingsUpdate = {
  logoUrl: string | null;
  loginHeadline: string;
  loginSubheadline: string | null;
  ticketHeadline: string;
  ticketBody: string | null;
};
```

Response TypeScript shape
```ts
export type LoginBrandingSettings = {
  id: string;
  logoUrl: string | null;
  loginHeadline: string;
  loginSubheadline: string | null;
  ticketHeadline: string;
  ticketBody: string | null;
  updatedAt: string; // ISO
};
```

Logo upload support (optional if you already upload elsewhere)
```
POST /api/uploads/logo/sign
```
- Returns a short-lived signature/preset data for direct-to-Cloudinary upload.

## 5.Server architecture diagram (If it includes backend services)
```mermaid
graph TD
  A["Client (Admin UI)"] --> B["Route Handler: /api/settings/login"]
  B --> C["Auth Guard (NextAuth)"]
  B --> D["Validation"]
  B --> E["Service: Settings"]
  E --> F["Repository: Prisma"]
  F --> G["Database"]

  subgraph "Server (Next.js)"
    B
    C
    D
    E
    F
  end
```

## 6.Data model(if applicable)

### 6.1 Data model definition
```mermaid
erDiagram
  LOGIN_BRANDING_SETTINGS {
    uuid id PK
    string logo_url
    string login_headline
    string login_subheadline
    string ticket_headline
    string ticket_body
    datetime created_at
    datetime updated_at
  }
```

### 6.2 Data Definition Language
Login Branding Settings (login_branding_settings)
```
-- create table
CREATE TABLE login_branding_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  logo_url TEXT,
  login_headline TEXT NOT NULL,
  login_subheadline TEXT,
  ticket_headline TEXT NOT NULL,
  ticket_body TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- optional: enforce single-row pattern in application logic
-- (e.g., always read the most recently updated row)

-- create index for fast fetch of latest
CREATE INDEX idx_login_branding_settings_updated_at
  ON login_branding_settings(updated_at DESC);

-- init data (example defaults)
INSERT INTO login_branding_settings (
  logo_url, login_headline, login_subheadline, ticket_headline, ticket_body
) VALUES (
  NULL,
  'Welcome',
  NULL,
  'Your ticket is confirmed',
  NULL
);
```
