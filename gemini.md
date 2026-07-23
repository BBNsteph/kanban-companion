# Project Constitution & Architectural Invariants

Welcome to the **Kanban Companion** project constitution. This document establishes the guidelines, architectural invariants, and design boundaries that govern development.

---

## 1. Project Mission & Core Purpose
**Kanban Companion** is a local-first, deterministic, self-healing full-stack Kanban board application with an embedded AI assistant and multi-user authentication system.

---

## 2. Tech Stack & Dependencies
*   **Backend**: Node.js & Express.js server (`server.js`).
*   **Frontend Core**: Semantic HTML5 (structure) and Modern Vanilla ES6+ JavaScript (`app.js`).
*   **Styling**: Vanilla CSS3 using design tokens extracted directly from the reference dark theme image.
*   **Authentication**: Custom session-token REST authentication with per-user isolated task stores.
*   **Fonts**: Outfit (headings) & Inter (body).
*   **Libraries**: `canvas-confetti` (for complete column celebration).
*   **State Persistence**: Express REST API + JSON store (`board.json`) & `localStorage` fallback.

---

## 3. Design System & Brand Guidelines
*   **App Canvas Background**: `#121315` (Deep Charcoal Space).
*   **Auth Overlay Surface**: Glassmorphism container (`#18191c` / `#25262c`) with `#34363e` borders.
*   **Primary Accent**: `#2563eb` Royal Blue for Sign In / Sign Up CTAs and active states.
*   **Status Badges**:
    *   **TO DO**: Dark grey pill (`#272930`).
    *   **IN PROGRESS**: Dark amber/yellow pill (`#362c15`).
    *   **IN REVIEW**: Dark rust/orange pill (`#362015`).
    *   **COMPLETED**: Dark emerald pill (`#143222`).

---

## 4. Architectural Invariants
1.  **Authentication & Multi-User Isolation**:
    *   Main board layout is locked behind an authentication gate (`#auth-screen`).
    *   Every user's board state is isolated by their user ID / email.
    *   When a new account is registered, a default seed board is automatically provisioned for that user.
2.  **Self-Healing State Engine**:
    *   If user store or board store is missing/corrupted, the server re-seeds default user data without crashing.
3.  **Deterministic REST Sync**:
    *   All API calls (`/api/board`, `/api/tasks`, `/api/ai/command`) pass the user session token in `x-user-email` header.
