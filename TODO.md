# Scoring App - Implementation Plan

Based on DESIGN.md - A lightweight, login-free competitive scoring application with live results.

---

## Phase 1: Core Data Layer

### 1.1 Storage Service
- [ ] Create `src/services/storageService.js`
  - `getCompetition(id)` - Retrieve competition by ID
  - `saveCompetition(competition)` - Save/update competition
  - `generateId()` - Generate unique competition ID
  - localStorage wrapper with error handling

### 1.2 Scoring Engine
- [ ] Create `src/services/scoringService.js`
  - `calculateStageScore(votes, targetId)` - Weighted average per stage
  - `calculateFinalScore(competition, participantId)` - Sum of weighted stage scores
  - `getLeaderboard(competition)` - Sort participants by final score
  - Handle ties by vote count, then alphabetically

### 1.3 Type Definitions (Update)
- [ ] Update `src/types/competition.js` with new fields
- [ ] Ensure all types match DESIGN.md data model

---

## Phase 2: Page Components

### 2.1 Home Page - Create Competition
- [ ] Create `src/pages/HomePage.jsx`
  - Nickname input (required, 2-30 chars)
  - Competition name input (required, 3-50 chars)
  - Dynamic stage configuration:
    - Add/remove stage buttons
    - Stage name input
    - Weight input (positive number)
  - Create button → generates competition, redirects to `/c/{id}`

### 2.2 Competition Page - Join & Vote
- [ ] Create `src/pages/CompetitionPage.jsx`
  - Check if user already has a nickname for this competition
  - Show join modal if new user (nickname optional)
  - Display all stages and participants
  - Voting grid: rows=participants, columns=stages
  - Score input (0-100) per cell
  - Prevent self-voting
  - Auto-save votes to storage
  - "View Results" button → `/c/{id}/results`

### 2.3 Results Page - Live Leaderboard
- [ ] Create `src/pages/ResultsPage.jsx`
  - Real-time leaderboard (recalculates on every vote change)
  - Participant rank, name, final score
  - Expandable stage breakdown
  - Vote count per participant
  - "Live" indicator badge
  - Auto-refresh or subscribe to storage changes

---

## Phase 3: UI Components

### 3.1 Competition Components
- [ ] Create `src/components/StageConfig.jsx` - Stage configuration in create form
- [ ] Create `src/components/VotingGrid.jsx` - Matrix of score inputs
- [ ] Create `src/components/ScoreInput.jsx` - 0-100 input with validation
- [ ] Create `src/components/Leaderboard.jsx` - Ranked results table
- [ ] Create `src/components/StageBreakdown.jsx` - Expandable per-stage scores
- [ ] Create `src/components/JoinModal.jsx` - Nickname entry modal
- [ ] Create `src/components/InviteLink.jsx` - Copy-to-clipboard invite link

### 3.2 Utility Components
- [ ] Create `src/components/ParticipantBadge.jsx` - Display name with guest indicator
- [ ] Create `src/components/ProgressBar.jsx` - Voting completion percentage

---

## Phase 4: Routing

- [ ] Update `src/App.jsx` with routes:
  - `/` → HomePage
  - `/c/:id` → CompetitionPage
  - `/c/:id/results` → ResultsPage
- [ ] Handle 404 for invalid competition IDs
- [ ] Redirect to home if competition not found

---

## Phase 5: Integration & Polish

### 5.1 Real-time Updates
- [ ] Implement storage event listener for cross-tab sync
- [ ] Results page updates when votes change in other tabs
- [ ] Debounce rapid vote submissions

### 5.2 Validation & Error Handling
- [ ] Form validation with user-friendly messages
- [ ] Handle localStorage quota exceeded
- [ ] Handle invalid competition IDs gracefully

### 5.3 Styling
- [ ] Create `src/pages/HomePage.module.css`
- [ ] Create `src/pages/CompetitionPage.module.css`
- [ ] Create `src/pages/ResultsPage.module.css`
- [ ] Responsive design for mobile voting

---

## Phase 6: Testing

### 6.1 Service Tests
- [ ] `tests/services/storageService.test.js`
- [ ] `tests/services/scoringService.test.js`

### 6.2 Component Tests
- [ ] `tests/pages/HomePage.test.jsx`
- [ ] `tests/pages/CompetitionPage.test.jsx`
- [ ] `tests/pages/ResultsPage.test.jsx`
- [ ] `tests/components/VotingGrid.test.jsx`
- [ ] `tests/components/Leaderboard.test.jsx`

### 6.3 Integration Tests
- [ ] End-to-end: Create → Join → Vote → View Results
- [ ] Multi-user simulation (guest vs participant weights)

---

## Implementation Order (Recommended)

1. **Start with**: Storage service + Scoring engine (foundation)
2. **Then**: HomePage (create competition)
3. **Then**: CompetitionPage (join + voting)
4. **Then**: ResultsPage (live leaderboard)
5. **Finally**: Polish, tests, edge cases

---

## Acceptance Criteria

- [ ] User can create a competition with multiple weighted stages
- [ ] Creator automatically becomes first participant
- [ ] Invite link can be shared and copied
- [ ] Others can join with or without nickname (guests)
- [ ] Participants can vote 0-100 on others (not themselves)
- [ ] Guest votes count at 0.5 weight
- [ ] Results calculate correctly using weighted average formula
- [ ] Leaderboard updates live as votes come in
- [ ] Stage breakdown visible on results page
- [ ] Data persists across browser refreshes
