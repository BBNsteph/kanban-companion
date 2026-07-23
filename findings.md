# Findings Tracker & Technical Decisions

---

## 1. Design Reference Extraction
*   **Source**: User-provided dark UI layout screenshot.
*   **Palette Definition**:
    *   App Canvas: `#121315`
    *   Left Icon Rail & Sidebar: `#18191c`
    *   Main Content Container: `#121315`
    *   Column Surface: `#1e1f24` (Header badges, dark borders)
    *   Card Surface: `#25262c` (Subtle 1px border `rgba(255,255,255,0.08)`)
    *   Primary CTA: `#2563eb` Royal Blue (`+ Add Task` button bottom right or top header)
*   **Card Metadata Elements**:
    *   Title & Description
    *   Due Date (`30 September`)
    *   Time Estimate (e.g. `4h` / `8h`)
    *   Subtask counter & comment counter icons
    *   User assignee avatar bubbles

---

## 2. Full-Stack & AI Engine Architecture
*   **Backend REST API**:
    *   `GET /api/board`: Returns column and task model.
    *   `POST /api/tasks`: Appends a new task.
    *   `PUT /api/tasks/:id`: Updates task parameters or column index.
    *   `DELETE /api/tasks/:id`: Removes a task.
    *   `POST /api/ai/command`: Receives text prompt from embedded AI Assistant. Evaluates command against state schema using natural language rule parsing (Extracting action: add/move/update/delete, target title, due date, estimate, column target) and returns generated response + updated state.
*   **Interactive Features**:
    *   Drag-and-drop: HTML5 native API with custom dragover visual states.
    *   Confetti Trigger: `canvas-confetti` library fires when task target column is set to `complete`.
