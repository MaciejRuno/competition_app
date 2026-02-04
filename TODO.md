# Project TODO

## In Progress

## Upcoming

### Phase 1: Material UI Integration
- [ ] Install MUI dependencies
  - @mui/material
  - @mui/icons-material
  - @emotion/react
  - @emotion/styled
- [ ] Configure MUI theme
  - Create theme.js with custom palette
  - Set up ThemeProvider in main.jsx
  - Define typography scale
- [ ] Replace existing UI components with MUI
  - [ ] Button → MUI Button
  - [ ] Card → MUI Card
  - [ ] Input → MUI TextField
  - [ ] Modal → MUI Dialog
- [ ] Replace layout components
  - [ ] Header → MUI AppBar
  - [ ] Footer → MUI Box/Paper
- [ ] Update global styles
  - Remove legacy CSS modules
  - Use MUI sx prop or styled components
  - Ensure responsive design with MUI breakpoints

### Phase 2: SQLite Backend Setup
- [ ] Create server directory structure
  - server/
    - index.js (Express entry)
    - db.js (SQLite connection)
    - routes/
    - middleware/
- [ ] Install server dependencies
  - express
  - better-sqlite3
  - cors
  - dotenv
- [ ] Design SQLite schema
  - competitions table
  - users table
  - stages table
  - votes table
- [ ] Create database initialization script
  - Auto-create tables on first run
  - Handle migrations
- [ ] Implement REST API endpoints
  - GET /api/competitions
  - GET /api/competitions/:id
  - POST /api/competitions
  - POST /api/competitions/:id/join
  - POST /api/votes
  - GET /api/competitions/:id/scores
- [ ] Update frontend services
  - Replace localStorage with fetch calls
  - Add error handling for network failures
  - Add loading states
- [ ] Update package.json scripts
  - Add server start script
  - Concurrent dev server (frontend + backend)

### Phase 3: Negative Weight Support
- [ ] Update stage configuration UI
  - Replace weight input with bidirectional slider
  - Range: -100 to +100
  - Visual center at 0
  - Green gradient for positive, red for negative
  - Display current value with sign (+/-)
- [ ] Update Stage type definition
  - Allow negative weight values
  - Add validation for weight range
- [ ] Update score calculation logic
  - Support negative weight multiplication
  - Handle edge cases (e.g., all negative weights)
- [ ] Update UI indicators
  - Show penalty icon for negative weight stages
  - Display weight sign in stage cards
  - Color-code stage headers (green/red)

### Phase 4: Testing & Polish
- [ ] Write API endpoint tests
- [ ] Update component tests for MUI
- [ ] Test negative weight calculations
- [ ] Add error boundaries
- [ ] Add loading skeletons
- [ ] Test concurrent voting scenarios

## Completed

## Decisions Summary

| Feature | Choice | Notes |
|---------|--------|-------|
| **UI** | Material UI (MUI) | Full component library with icons |
| **Storage** | SQLite | File-based, no separate DB server |
| **Negative Weights** | Direct input + Bidirectional slider | Range -100 to +100, visual color coding |

## Technical Notes

### MUI Theme Customization
- Primary: Blue palette for main actions
- Secondary: Teal for accents
- Error/Warning: Red for negative weights/penalties
- Success: Green for positive weights

### SQLite Schema Draft
```sql
CREATE TABLE competitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  competition_id TEXT,
  nickname TEXT NOT NULL,
  joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (competition_id) REFERENCES competitions(id)
);

CREATE TABLE stages (
  id TEXT PRIMARY KEY,
  competition_id TEXT,
  name TEXT NOT NULL,
  weight REAL NOT NULL, -- Can be negative
  max_score INTEGER DEFAULT 10,
  FOREIGN KEY (competition_id) REFERENCES competitions(id)
);

CREATE TABLE votes (
  id TEXT PRIMARY KEY,
  stage_id TEXT,
  voter_id TEXT,
  target_id TEXT,
  score INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (stage_id) REFERENCES stages(id),
  FOREIGN KEY (voter_id) REFERENCES users(id),
  FOREIGN KEY (target_id) REFERENCES users(id),
  UNIQUE(stage_id, voter_id, target_id) -- One vote per voter per target per stage
);
```

### Weight Slider Design
- Min: -100, Max: 100, Step: 1
- Default: 10 (positive)
- Visual:
  - Left side (negative): Red gradient
  - Center (zero): Gray marker
  - Right side (positive): Green gradient
  - Current value badge shows "+10" or "-10"

