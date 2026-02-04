# Stage Types & Creator Controls - Implementation Progress

## Completed ✅

### 1. Type Definitions (src/types/stage.js)
- [x] Added `StageType` type: `'normal' | 'ranking' | 'matchmaking'`
- [x] Added default constants: `DEFAULT_STAGE_TYPE`, `DEFAULT_ALLOW_PARTICIPANT_SCORING`
- [x] Added helper functions:
  - `getStageTypeLabel()` - Human-readable labels
  - `getStageTypeIcon()` - Emoji icons for each type
  - `getStageTypeDescription()` - Descriptive text

### 2. Competition Creation UI (src/pages/HomePage.jsx)
- [x] Added stage type selector dropdown for each stage
- [x] Added "Allow Participant Scoring" checkbox toggle
- [x] Display stage type description below selector
- [x] Default values: `type: 'normal'`, `allowParticipantScoring: true`

### 3. Competition Page - Permissions (src/pages/CompetitionPage.jsx)
- [x] Added `isCreator()` check
- [x] Added `getVotableStages()` - returns stages user can vote on
- [x] Added `getCreatorOnlyStages()` - returns creator-managed stages
- [x] Voting grid filters to only show votable stages
- [x] Non-creators see "Creator-Managed Stages" notice for restricted stages
- [x] Added CSS styles for creator-only notice

### 4. Backend API
- [x] Database schema: Added `type` and `allow_participant_scoring` columns to stages table
- [x] Database migrations for existing databases
- [x] Competition creation: Stores stage type and allowParticipantScoring
- [x] Competition retrieval: Returns properly mapped fields
- [x] Fixed creator tracking: `createdBy` now stores user ID (not nickname)

### 5. Testing
- [x] All 244 tests passing
- [x] Build compiles successfully

---

## Next Steps (Future Features)

### Feature 2: Ranking Stage
- [ ] Ranking stage config UI (points vs placement method)
- [ ] Drag-to-rank or placement entry component
- [ ] Ranking score calculation (placement or points method)
- [ ] Ranking results display with medals (🥇🥈🥉)

### Feature 3: Matchmaking Stage
- [ ] Bracket generation algorithm (single/double elimination, round-robin)
- [ ] Bracket visualization component
- [ ] Match result recording modal
- [ ] Tournament score calculation
- [ ] Handle byes and withdrawals

### Feature 4: Polish
- [ ] Add stage type badges/icons in results page
- [ ] Add tooltips explaining each stage type
- [ ] Test edge cases (all stages creator-only, mixed stage types)

---

## Usage Guide

### Creating a Competition with Creator-Only Stages

1. Go to home page and create a competition
2. For each stage, you can now configure:
   - **Type**: Select "Normal Voting" (others coming soon)
   - **Allow Participant Scoring**: 
     - ✅ Checked: Everyone can vote (default)
     - ⬜ Unchecked: Only you (creator) can enter scores
3. Create the competition

### Participant Experience

- **Normal stages** (allowParticipantScoring=true): Voting grid visible, can enter scores
- **Creator-only stages** (allowParticipantScoring=false): Read-only notice shown
- **Mixed**: Votable stages show inputs, creator-only stages listed in notice

### Creator Experience

- Creator always sees voting inputs for ALL stages
- Can edit scores on any stage regardless of settings
- Useful for entering official race results, match outcomes, etc.
