# Project TODO

## In Progress

## Upcoming

### Phase 4: Testing & Polish
- [ ] Update component tests for MUI
  - Update Button.test.jsx for MUI classes
  - Update Input.test.jsx for MUI TextField
  - Update Card.test.jsx for MUI Card
  - Update Modal.test.jsx for MUI Dialog
  - Update Header.test.jsx for MUI AppBar
  - Update Footer.test.jsx for MUI Box
  - Update HomePage.test.jsx for new API services
- [ ] Test negative weight calculations
- [ ] Add error boundaries
- [ ] Add loading skeletons
- [ ] Test concurrent voting scenarios

## Completed

### Phase 1: Material UI Integration ✅
- [x] Install MUI dependencies
  - @mui/material
  - @mui/icons-material
  - @emotion/react
  - @emotion/styled
- [x] Configure MUI theme
  - Create theme.js with custom palette
  - Set up ThemeProvider in main.jsx
  - Define typography scale
- [x] Replace existing UI components with MUI
  - Button → MUI Button
  - Card → MUI Card
  - Input → MUI TextField
  - Modal → MUI Dialog
- [x] Replace layout components
  - Header → MUI AppBar
  - Footer → MUI Box/Paper
- [x] Update global styles
  - Remove legacy CSS modules
  - Use MUI sx prop or styled components
  - Ensure responsive design with MUI breakpoints

### Phase 2: SQLite Backend Setup ✅
- [x] Create server directory structure
  - server/
    - index.js (Express entry)
    - db.js (SQLite connection)
    - routes/
    - middleware/
- [x] Install server dependencies
  - express
  - better-sqlite3
  - cors
  - dotenv
  - uuid
- [x] Design SQLite schema
  - competitions table
  - users table
  - stages table
  - votes table
- [x] Create database initialization script
  - Auto-create tables on first run
  - Handle migrations
- [x] Implement REST API endpoints
  - GET /api/competitions
  - GET /api/competitions/:id
  - POST /api/competitions
  - POST /api/competitions/:id/join
  - POST /api/votes
  - GET /api/competitions/:id/scores
  - GET /api/scores/competition/:id
  - GET /api/scores/user/:id
  - GET /api/scores/stage/:id
- [x] Update frontend services
  - Created apiClient.js for centralized HTTP
  - Updated storageService.js to use API
  - Updated competitionService.js for API
  - Updated voteService.js for API
  - Updated scoringService.js for negative weights
- [x] Update package.json scripts
  - Add server start script
  - Add server:dev for development with watch
  - Add dev:full for concurrent frontend + backend
  - Configure Vite proxy for API requests

### Phase 3: Negative Weight Support ✅
- [x] Update stage configuration UI
  - Created WeightSlider component with bidirectional slider
  - Range: -100 to +100
  - Visual center at 0
  - Green gradient for positive, red for negative
  - Display current value with sign (+/-)
- [x] Update Stage type definition
  - Allow negative weight values (-100 to +100)
  - Added validation for weight range
  - Added helper functions (getWeightType, formatWeight, getWeightColor)
- [x] Update score calculation logic
  - Support negative weight multiplication in backend
  - Handle edge cases (all negative weights, mixed weights)
  - Added normalized score calculation (0-100 scale)
- [x] Update UI indicators
  - WeightSlider shows penalty/bonus/neutral labels
  - Color-coded weights in API responses
  - Stage scores include weightType field
- [x] Update HomePage with new WeightSlider component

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

### Running the Application

**Development (Frontend only):**
```bash
npm run dev
```

**Development (Backend only):**
```bash
npm run server:dev
```

**Development (Full stack):**
```bash
# Terminal 1: Backend
npm run server:dev

# Terminal 2: Frontend
npm run dev
```

**Production Build:**
```bash
npm run build
npm run server
```

### Test Status
- Service tests: ✅ 168 passing
- Utility tests: ✅ All passing
- Component tests: ⚠️ Need updates for MUI (76 failing due to CSS class name changes)
