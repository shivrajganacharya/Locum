# Locum — Professional Shift Replacement Marketplace

## Overview

Locum is a full-stack **Next.js 16** web application that serves as a marketplace where professionals (doctors, nurses, lawyers) can post shift-replacement requests and qualified peers can apply to cover them. It uses a deep-dark premium UI aesthetic with glassmorphism, gradient accents, and smooth micro-animations.

---

## Tech Stack

| Layer        | Technology                                    |
| ------------ | --------------------------------------------- |
| Framework    | Next.js 16 (App Router, JavaScript, no TS)    |
| React        | React 19                                      |
| Database     | SQLite via `better-sqlite3` (WAL mode)        |
| Auth         | Custom cookie-based sessions (`bcryptjs`, `uuid`) |
| Styling      | Vanilla CSS with CSS custom properties        |
| Font         | Inter (Google Fonts, weights 300–900)          |
| Config       | `jsconfig.json` with `@/` path alias          |

### Key Dependencies

- `next` ^16.2.4
- `react` / `react-dom` ^19.2.5
- `better-sqlite3` ^12.9.0
- `bcryptjs` ^3.0.3
- `uuid` ^14.0.0

### Next.js Config

```js
serverExternalPackages: ['better-sqlite3']
```

---

## Project Structure

```
E:\Antigravity_Projects\Locum\
├── data/                        # SQLite database (locum.db)
├── scripts/
│   ├── seed-demo.js             # Seeds 3 demo doctors + 5 shifts
│   └── webp-to-mp4.js           # Video conversion utility
├── src/
│   ├── app/
│   │   ├── globals.css           # Full design system (326 lines)
│   │   ├── layout.js             # Root layout with providers
│   │   ├── page.js               # Landing / home page
│   │   ├── login/page.js         # Login page
│   │   ├── register/page.js      # Multi-step registration
│   │   ├── profile/page.js       # User profile editor
│   │   ├── dashboard/page.js     # Dashboard with tabs
│   │   ├── shifts/
│   │   │   ├── page.js           # Browse/search shifts
│   │   │   ├── new/page.js       # Post a new shift
│   │   │   └── [id]/page.js      # Shift detail + apply
│   │   └── api/                  # REST API routes
│   │       ├── auth/{login,register,me,logout}/route.js
│   │       ├── shifts/route.js
│   │       ├── shifts/[id]/route.js
│   │       ├── shifts/[id]/applications/route.js
│   │       ├── applications/[id]/route.js
│   │       ├── categories/route.js
│   │       ├── dashboard/route.js
│   │       ├── notifications/route.js
│   │       └── profile/route.js
│   ├── components/
│   │   ├── AuthProvider.js       # React context for auth state
│   │   ├── ToastProvider.js      # Toast notification system
│   │   ├── Navbar.js             # Sticky top navigation
│   │   ├── Modal.js              # Reusable modal overlay
│   │   └── DynamicForm.js        # Schema-driven form renderer
│   └── lib/
│       ├── db.js                 # SQLite singleton connection
│       ├── auth.js               # Session CRUD, password hashing
│       └── migrations.js         # Schema creation + category seeding
├── package.json
├── next.config.js
└── jsconfig.json
```

---

## Database Schema

Six tables in SQLite with foreign keys enabled:

### `categories`
| Column         | Type    | Notes                                     |
| -------------- | ------- | ----------------------------------------- |
| id             | INTEGER | PK, autoincrement                         |
| slug           | TEXT    | Unique (e.g. `doctors`, `nurses`, `lawyers`) |
| name           | TEXT    | Display name                              |
| description    | TEXT    | Category description                      |
| icon           | TEXT    | Emoji icon (🩺, 👩‍⚕️, ⚖️)                    |
| fields_schema  | TEXT    | JSON — defines `profile_fields` and `shift_fields` per category |
| created_at     | DATETIME| Auto timestamp                            |

### `users`
| Column        | Type    | Notes                              |
| ------------- | ------- | ---------------------------------- |
| id            | INTEGER | PK, autoincrement                  |
| email         | TEXT    | Unique                             |
| password_hash | TEXT    | bcrypt hash                        |
| full_name     | TEXT    | Required                           |
| avatar_url    | TEXT    | Optional                           |
| phone         | TEXT    | Optional                           |
| category_id   | INTEGER | FK → categories                    |
| profile_data  | TEXT    | JSON — category-specific fields    |
| role          | TEXT    | Default `professional`             |
| created_at    | DATETIME| Auto timestamp                     |

### `shifts`
| Column       | Type     | Notes                                    |
| ------------ | -------- | ---------------------------------------- |
| id           | INTEGER  | PK, autoincrement                        |
| poster_id    | INTEGER  | FK → users (who posted)                  |
| category_id  | INTEGER  | FK → categories                          |
| title        | TEXT     | Required                                 |
| description  | TEXT     | Optional                                 |
| location     | TEXT     | Optional                                 |
| lat / lng    | REAL     | Optional geolocation                     |
| start_time   | DATETIME | Required                                 |
| end_time     | DATETIME | Required                                 |
| hourly_rate  | REAL     | Optional                                 |
| currency     | TEXT     | Default `USD`                            |
| urgency      | TEXT     | `low`, `medium`, `high`, `critical`      |
| status       | TEXT     | `open`, `filled`, `cancelled`            |
| requirements | TEXT     | JSON array                               |
| shift_data   | TEXT     | JSON — category-specific fields          |
| created_at   | DATETIME | Auto                                     |
| updated_at   | DATETIME | Auto                                     |

### `applications`
| Column       | Type     | Notes                                    |
| ------------ | -------- | ---------------------------------------- |
| id           | INTEGER  | PK, autoincrement                        |
| shift_id     | INTEGER  | FK → shifts                              |
| applicant_id | INTEGER  | FK → users                               |
| cover_note   | TEXT     | Optional                                 |
| status       | TEXT     | `pending`, `accepted`, `rejected`, `withdrawn` |
| created_at   | DATETIME | Auto                                     |
| updated_at   | DATETIME | Auto                                     |
| UNIQUE       |          | (shift_id, applicant_id)                 |

### `notifications`
| Column     | Type    | Notes                              |
| ---------- | ------- | ---------------------------------- |
| id         | INTEGER | PK, autoincrement                  |
| user_id    | INTEGER | FK → users                         |
| type       | TEXT    | `new_application`, `application_accepted`, `application_rejected`, `shift_cancelled` |
| message    | TEXT    | Human-readable notification text   |
| link       | TEXT    | URL to navigate to                 |
| is_read    | INTEGER | 0 = unread, 1 = read               |
| created_at | DATETIME| Auto timestamp                     |

### `sessions`
| Column     | Type     | Notes                       |
| ---------- | -------- | --------------------------- |
| id         | TEXT     | PK, UUID v4                 |
| user_id    | INTEGER  | FK → users                  |
| expires_at | DATETIME | 7 days from creation        |
| created_at | DATETIME | Auto timestamp              |

### Database Indexes
- `idx_shifts_category`, `idx_shifts_status`, `idx_shifts_poster`
- `idx_applications_shift`, `idx_applications_applicant`
- `idx_notifications_user`, `idx_sessions_user`

---

## Seeded Categories

Three categories are auto-seeded on first run, each with a custom `fields_schema`:

### Doctors (🩺)
- **Profile fields**: License #, Specialty (18 options), Years of Experience, Hospital Affiliation
- **Shift fields**: Facility Type (Hospital/Clinic/Urgent Care/etc.), Department, Required Specialty

### Nurses (👩‍⚕️)
- **Profile fields**: License #, Certification (RN/LPN/NP/etc.), Years of Experience
- **Shift fields**: Facility Type, Unit/Ward

### Lawyers (⚖️)
- **Profile fields**: Bar Number, Practice Area (9 options), Years of Experience
- **Shift fields**: Engagement Type (Court Appearance/Consultation/etc.), Court Name

---

## Authentication System

- **Method**: Cookie-based sessions (httpOnly, sameSite: lax, secure in production)
- **Session duration**: 7 days
- **Password hashing**: bcrypt with salt rounds = 10
- **Session ID**: UUID v4
- **Client-side state**: React Context (`AuthProvider`) fetches `/api/auth/me` on mount
- **Provides**: `user`, `loading`, `login()`, `register()`, `logout()`, `refetch()`

---

## API Endpoints

| Method | Endpoint                              | Auth | Description                        |
| ------ | ------------------------------------- | ---- | ---------------------------------- |
| POST   | `/api/auth/register`                  | No   | Create account + auto-login        |
| POST   | `/api/auth/login`                     | No   | Login with email/password          |
| POST   | `/api/auth/logout`                    | Yes  | Destroy session                    |
| GET    | `/api/auth/me`                        | Yes  | Get current user from session      |
| GET    | `/api/categories`                     | No   | List all categories with counts    |
| GET    | `/api/shifts`                         | No   | List shifts (filter, search, paginate) |
| POST   | `/api/shifts`                         | Yes  | Create a new shift                 |
| GET    | `/api/shifts/[id]`                    | No   | Get shift detail (+ user app status) |
| PATCH  | `/api/shifts/[id]`                    | Yes  | Update shift (owner only)          |
| DELETE | `/api/shifts/[id]`                    | Yes  | Cancel shift (owner only)          |
| GET    | `/api/shifts/[id]/applications`       | Yes  | List applications (owner only)     |
| POST   | `/api/shifts/[id]/applications`       | Yes  | Apply to a shift                   |
| PATCH  | `/api/applications/[id]`              | Yes  | Accept/reject/withdraw application |
| GET    | `/api/dashboard`                      | Yes  | User's shifts, apps, and stats     |
| GET    | `/api/notifications`                  | Yes  | User's notifications + unread count|
| PATCH  | `/api/notifications`                  | Yes  | Mark notifications as read         |
| GET    | `/api/profile`                        | Yes  | Get full user profile              |
| PATCH  | `/api/profile`                        | Yes  | Update name, phone, profile_data   |

### Shift Filtering (GET `/api/shifts`)
- `category` — filter by category slug
- `status` — default `open`
- `urgency` — filter by urgency level
- `search` — searches title, location, description (LIKE)
- `page` / `limit` — pagination (default: page 1, limit 12)

---

## Pages & Features

### Landing Page (`/`)
- **Hero section** with animated gradient text: "Find Your Next Shift Coverage Instantly"
- Radial gradient background overlay (purple/violet)
- Dynamic CTA buttons (changes based on auth state)
- **Stats bar**: Open Shifts, Professionals, Categories, 24/7 Availability
- **Categories grid**: Glassmorphism cards with emoji icons, descriptions, live counts
- **Latest shifts**: 6 most recent open shifts in a card grid
- **CTA footer**: "Ready to Get Started?" section

### Browse Shifts (`/shifts`)
- **Filter bar**: Search input, category dropdown, urgency dropdown
- **Shift card grid**: Title, urgency badge, location, date, category, rate, applicant count
- **Pagination**: Numbered page buttons
- **Empty state**: Illustrated placeholder when no shifts match
- Suspense wrapper for search params

### Shift Detail (`/shifts/[id]`)
- Breadcrumb back link
- Urgency + status badges
- Title, poster name, category
- **Detail grid** (2-col): Location, rate, start/end time, duration, applicant count + dynamic category fields
- Description section (glass card)
- **Apply button** → opens modal with cover note textarea
- **Owner view**: Application list with accept/reject buttons per applicant
- Cancel shift functionality (soft delete → status = cancelled + notify applicants)

### Post Shift (`/shifts/new`)
- Auth-gated (redirects to login)
- Form sections in glass cards:
  - Title, description, location
  - Start/end time (datetime-local inputs)
  - Hourly rate, urgency selector
- **Dynamic category fields** via `DynamicForm` component (rendered from `fields_schema`)

### Login (`/login`)
- Centered glass card
- Email + password form
- Links to registration
- Toast notifications on success/error

### Register (`/register`)
- **Multi-step form** (2-3 steps):
  1. Select profession (radio cards with emoji icons)
  2. Basic info (name, email, password, phone)
  3. Category-specific fields (dynamic, only if category has profile_fields)
- Step indicator dots (active/completed states)
- Back/Continue navigation

### Dashboard (`/dashboard`)
- Auth-gated
- **Stats cards**: My Shifts, Open, Applications Sent, Accepted
- **Tab navigation**: My Shifts | My Applications | Notifications
- **My Shifts tab**: Shift cards with status badges
- **My Applications tab**: List of applied shifts with poster name, status badges
- **Notifications tab**: Notification list with unread indicators, "Mark all read" button
- Supports `?tab=notifications` query param

### Profile (`/profile`)
- Auth-gated
- Avatar circle (first letter of name, gradient background)
- Basic info form: Full name (editable), email (disabled), phone
- Dynamic category-specific fields
- Save button

---

## Design System & Styling

### Color Palette (CSS Custom Properties)

```
Backgrounds:
  --bg-primary:     #0a0a0f     (deep dark navy-black)
  --bg-secondary:   #12121a     (slightly lighter)
  --bg-tertiary:    #1a1a2e     (form inputs, elevated surfaces)
  --bg-card:        rgba(255,255,255,0.03)   (glass card base)
  --bg-card-hover:  rgba(255,255,255,0.06)   (glass card hover)
  --bg-glass:       rgba(255,255,255,0.05)   (glass effects)

Borders:
  --border-color:   rgba(255,255,255,0.08)
  --border-hover:   rgba(255,255,255,0.15)

Text:
  --text-primary:   #f0f0f5     (main text)
  --text-secondary: #8888a0     (subtitles, meta)
  --text-muted:     #55556a     (placeholders, least important)

Accent (Purple):
  --accent:         #6c5ce7     (primary purple)
  --accent-light:   #a29bfe     (lighter purple for links/highlights)
  --accent-glow:    rgba(108,92,231,0.3)  (glow/shadow effects)

Semantic Colors:
  --success:   #00b894   (green — rates, accepted)
  --warning:   #fdcb6e   (yellow — medium urgency, pending)
  --danger:    #e17055   (orange — high urgency, rejected)
  --critical:  #d63031   (red — critical urgency, pulsing badge)
  --info:      #74b9ff   (blue — low urgency, filled status)

Each semantic color has a matching `-bg` variant at 10% opacity.
```

### Typography
- **Font**: `'Inter'` with system fallbacks (`-apple-system, BlinkMacSystemFont, sans-serif`)
- **Weights used**: 300, 400, 500, 600, 700, 800, 900
- **Antialiasing**: `-webkit-font-smoothing: antialiased`
- **Line height**: 1.6 (body default)

### Border Radii
```
--radius-sm: 8px    (buttons, inputs, small cards)
--radius-md: 12px   (dropdowns, notifications, modals)
--radius-lg: 16px   (glass cards, main card containers)
--radius-xl: 24px   (large decorative elements)
```

### Shadows
```
--shadow-sm:   0 2px 8px rgba(0,0,0,0.3)
--shadow-md:   0 4px 16px rgba(0,0,0,0.4)
--shadow-lg:   0 8px 32px rgba(0,0,0,0.5)
--shadow-glow: 0 0 30px var(--accent-glow)    (purple glow on hover)
```

### Transitions
```
--transition:      0.2s cubic-bezier(0.4,0,0.2,1)    (default)
--transition-slow: 0.4s cubic-bezier(0.4,0,0.2,1)    (slow)
```

### Animations (Keyframes)
| Name           | Effect                                    | Usage                  |
| -------------- | ----------------------------------------- | ---------------------- |
| `fadeIn`       | Fade in + slide up 10px                   | `.animate-fade`        |
| `slideUp`      | Fade in + slide up 30px                   | `.animate-slide`, modals |
| `pulse-badge`  | Opacity pulse 1→0.6→1                     | `.badge-critical`      |
| `shimmer`      | Background position shift                 | Loading states         |
| `float`        | Vertical float -8px                       | Decorative             |
| `gradient-shift`| Background position cycle                | Hero gradient text     |
| `spin`         | 360° rotation                             | `.spinner`             |

### Component Classes

**Buttons** (`.btn`): inline-flex, centered, 600 weight, 0.9rem
- `.btn-primary` — purple gradient (`#6c5ce7` → `#8b5cf6`), white text, glow on hover, translateY(-1px)
- `.btn-secondary` — dark bg, border, hover highlight
- `.btn-danger` — red bg
- `.btn-success` — green bg
- `.btn-ghost` — transparent, subtle hover bg
- Sizes: `.btn-sm`, `.btn-lg`, `.btn-full`
- `.btn:disabled` — 50% opacity, no pointer

**Glass Cards** (`.glass-card`): Semi-transparent bg, `backdrop-filter: blur(20px)`, 1px border, 16px radius, hover border brighten

**Badges** (`.badge`): Pill-shaped (100px radius), uppercase, 0.75rem, 600 weight
- Urgency: `.badge-low` (blue), `.badge-medium` (yellow), `.badge-high` (orange), `.badge-critical` (red, pulsing)
- Status: `.badge-open` (green), `.badge-filled` (blue), `.badge-cancelled` (red)
- Application: `.badge-pending` (yellow), `.badge-accepted` (green), `.badge-rejected` (red), `.badge-withdrawn` (gray)

**Navbar** (`.navbar`): Sticky, `rgba(10,10,15,0.8)` bg, `backdrop-filter: blur(20px)`, 64px height
- Logo: gradient text with ⚡ icon
- Active links: purple tint background
- User dropdown: dark bg, shadow, animated fade
- Notification bell with red unread count badge
- Avatar: gradient circle (purple), first letter of name
- Mobile hamburger menu (hidden >768px)

**Forms**: Dark tertiary bg inputs, purple focus glow (`box-shadow: 0 0 0 3px accent-glow`), custom SVG select arrows

**Modals**: Fixed overlay with `rgba(0,0,0,0.7)` + blur(8px), centered content, slideUp animation

**Toasts**: Fixed top-right, colored by type (success/error/info), bordered, slideUp animation, auto-dismiss 4s

### Layout
- **Max width**: 1280px (`.container`)
- **Container padding**: 0 24px

### Responsive Breakpoints
Single breakpoint at `768px`:
- Form rows → single column
- Shift grids → single column
- Categories grid → single column
- Filter bar → vertical stack
- Navbar links → hidden (hamburger menu)
- Dashboard stats → 2-column

---

## Business Logic

### Shift Lifecycle
1. User posts shift → status = `open`
2. Other users apply → application status = `pending`
3. Owner accepts one application → shift status = `filled`, accepted app = `accepted`, all other pending apps = `rejected` (with notifications)
4. Owner can cancel → shift status = `cancelled`, pending applicants notified

### Application Rules
- Cannot apply to own shift
- Cannot apply twice to same shift (UNIQUE constraint)
- Can only apply to `open` shifts
- Applicant can withdraw their own application
- Owner can accept or reject pending applications

### Notifications (Automatic)
- `new_application` — sent to shift owner when someone applies
- `application_accepted` — sent to applicant when accepted
- `application_rejected` — sent to applicant when rejected (or shift filled by another)
- `shift_cancelled` — sent to pending applicants when shift cancelled
- Navbar polls every 30 seconds for unread count

---

## Demo Data (seed-demo.js)

Creates 3 doctor users and 5 shifts:
- **Dr. Sarah Johnson** — Cardiology, 12yr exp → posts 3 shifts (ER Weekend, ICU Night, Cardiology Clinic)
- **Dr. John Miller** — Emergency Medicine, 8yr exp → posts 2 shifts (Pediatrics On-Call, Urgent Care Evening)
- **Dr. Priya Patel** — Pediatrics, 6yr exp (no shifts, can be an applicant)
- **Password for all**: `password123`

Run: `node scripts/seed-demo.js`

---

## Running the App

```bash
npm install
npm run dev          # Starts on http://localhost:3000
```

Database is auto-created at `data/locum.db` on first request. Categories are auto-seeded.

---

## Key Patterns

1. **All pages are client components** (`'use client'`) — fetch data via API routes
2. **API routes** are server-side, import `better-sqlite3` directly
3. **Dynamic forms** — category `fields_schema` drives both registration profile fields and shift-specific fields at runtime via `DynamicForm` component
4. **Auth guard pattern** — protected pages check `useAuth()` and redirect to `/login` in `useEffect`
5. **Suspense boundaries** — pages using `useSearchParams()` wrap inner content in `<Suspense>`
6. **JSON storage in TEXT columns** — `profile_data`, `shift_data`, `requirements`, `fields_schema` are stored as JSON strings in SQLite TEXT columns
