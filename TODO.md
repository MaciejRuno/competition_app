# TODO - Codebase Refactoring & Improvements

> Last updated: 2026-02-05  
> Based on: [CODEBASE_ANALYSIS_REPORT.md](./CODEBASE_ANALYSIS_REPORT.md)

---

## 🔴 High Priority

### 1. Extract Weight Helper Functions
**Issue:** `getWeightType()`, `formatWeight()`, `getWeightColor()` are duplicated in:
- `src/types/stage.js` (lines 107-131)
- `src/services/scoringService.js` (lines 16-41)

**Action:** 
- [ ] Keep implementations in `src/types/stage.js`
- [ ] Remove duplicates from `src/services/scoringService.js`
- [ ] Update imports in `scoringService.js`

**Estimated time:** 30 minutes

---

### 2. Move Bracket Generation Logic
**Issue:** `src/types/stage.js` (lines 479-693) contains bracket generation algorithms that belong in services.

**Action:**
- [ ] Move `generateSingleEliminationBracket()` to `src/services/matchmakingService.js`
- [ ] Move `generateRoundRobinBracket()` to `src/services/matchmakingService.js`
- [ ] Move `generateBracket()` to `src/services/matchmakingService.js`
- [ ] Update imports in files that use these functions
- [ ] Keep only type definitions and simple helpers in `stage.js`

**Estimated time:** 1 hour

---

### 3. Create Nickname Check Hook
**Issue:** Nickname reservation checking logic is duplicated between:
- `src/pages/CompetitionPage.jsx` (lines 204-230, 326-351)
- `src/pages/HomePage.jsx` (lines 211-237, 297-322)

**Action:**
- [ ] Create `src/hooks/useNicknameCheck.js`
- [ ] Extract `forceNicknameCheck()` function
- [ ] Extract `checkNicknameReservation()` debounced function
- [ ] Extract nickname check state management
- [ ] Replace duplicate code in both pages with the hook

**Estimated time:** 1 hour

---

### 4. Create Competition Data Transform Utility
**Issue:** Competition data transformation pattern is repeated in:
- `src/pages/CompetitionPage.jsx` (multiple places)
- `src/pages/ResultsPage.jsx` (lines 39-45)

**Pattern:**
```javascript
const transformedData = {
  ...data,
  participants: data.users || [],
  votes: data.votes || [],
  matches: data.matches || [],
  status: data.status || 'active'
};
```

**Action:**
- [ ] Create `src/utils/competitionTransform.js`
- [ ] Add `transformCompetitionData(data)` function
- [ ] Replace all occurrences with utility call

**Estimated time:** 30 minutes

---

## 🟡 Medium Priority

### 5. Split CompetitionPage Component
**Issue:** `src/pages/CompetitionPage.jsx` is 1,460 lines and handles too many responsibilities.

**Proposed structure:**
```
src/pages/CompetitionPage/
├── index.jsx                    # Main page component (~200 lines)
├── components/
│   ├── JoinModal.jsx            # Join competition modal
│   ├── VotingGrid.jsx           # Normal voting grid
│   ├── RankingSection.jsx       # Ranking stages UI
│   ├── MatchmakingSection.jsx   # Matchmaking stages UI
│   ├── LobbyCard.jsx            # Lobby mode display
│   └── ArchivedCard.jsx         # Archived mode display
└── hooks/
    ├── useCompetition.js        # Competition data loading
    ├── useVotes.js              # Vote state and submission
    └── useMatchmaking.js        # Matchmaking bracket management
```

**Action:**
- [ ] Extract `JoinModal` component
- [ ] Extract `LobbyCard` component
- [ ] Extract `ArchivedCard` component
- [ ] Extract `VotingGrid` component
- [ ] Extract `RankingSection` component
- [ ] Extract `MatchmakingSection` component
- [ ] Create custom hooks for state management
- [ ] Update imports and tests

**Estimated time:** 3-4 hours

---

### 6. Split HomePage Component
**Issue:** `src/pages/HomePage.jsx` is 1,093 lines and handles both competition browsing and creation.

**Proposed structure:**
```
src/pages/HomePage/
├── index.jsx                    # Main page with tabs
├── components/
│   ├── CompetitionList.jsx      # Browse existing competitions
│   ├── CreateCompetitionForm.jsx # Competition creation form
│   └── StageConfigurator.jsx    # Stage configuration UI
```

**Action:**
- [ ] Extract `CompetitionList` component
- [ ] Extract `CreateCompetitionForm` component
- [ ] Extract `StageConfigurator` component
- [ ] Update imports and tests

**Estimated time:** 2-3 hours

---

### 7. Standardize Service Export Patterns
**Issue:** Inconsistent export patterns across services:
- Class-based: `VoteService`, `CompetitionService`, `AuthService`
- Named exports: `matchmakingService`, `scoringService`
- Mixed: `storageService`

**Action:**
- [ ] Decide on standard pattern (named exports recommended)
- [ ] Refactor `VoteService` to use named exports
- [ ] Refactor `CompetitionService` to use named exports
- [ ] Refactor `AuthService` to use named exports
- [ ] Refactor `storageService` to use named exports
- [ ] Update all imports across codebase
- [ ] Update tests

**Estimated time:** 2 hours

---

### 8. Create Storage Keys Constant
**Issue:** Inconsistent localStorage key naming across codebase:
- `competition_${id}_participant`
- `competition_${id}_user` (legacy)
- `user_nickname`
- `voteQueue`
- `registered_user`

**Action:**
- [ ] Create `src/constants/storageKeys.js`
- [ ] Define all storage keys as constants
- [ ] Replace all hardcoded keys with constants
- [ ] Add helper functions for dynamic keys

**Example:**
```javascript
export const STORAGE_KEYS = {
  PARTICIPANT: (id) => `competition_${id}_participant`,
  USER_NICKNAME: 'user_nickname',
  VOTE_QUEUE: 'voteQueue',
  AUTH: 'registered_user',
};
```

**Estimated time:** 1 hour

---

### 9. Extract Participant Name Helper
**Issue:** `getParticipantName()` function is duplicated in:
- `src/pages/CompetitionPage.jsx` (lines 719-726)
- `src/pages/ResultsPage.jsx` (lines 144-150)

**Action:**
- [ ] Create `src/utils/participantHelpers.js`
- [ ] Add `getParticipantName(participant)` function
- [ ] Update imports in both pages

**Estimated time:** 20 minutes

---

### 10. Extract Collapsible Description Component
**Issue:** Collapsible description pattern is duplicated in:
- `src/pages/CompetitionPage.jsx`
- `src/pages/ResultsPage.jsx`

**Action:**
- [ ] Create `src/components/common/CollapsibleDescription.jsx`
- [ ] Replace duplicate code in both pages

**Estimated time:** 30 minutes

---

## 🟢 Low Priority

### 11. Update DESIGN.md Documentation
**Issue:** `DESIGN.md` is outdated - missing:
- Stage types (ranking, matchmaking)
- Lobby/active/archived competition states
- Authentication/registration features
- Vote queue system

**Action:**
- [ ] Add stage types documentation
- [ ] Add competition lifecycle documentation
- [ ] Add authentication flow documentation
- [ ] Add vote queue system documentation

**Estimated time:** 1-2 hours

---

### 12. Standardize Error Handling
**Issue:** Inconsistent error handling patterns:
- Silent catch blocks
- Console-only logging
- User-facing errors only
- Mixed approaches

**Action:**
- [ ] Create `src/utils/errorHandler.js`
- [ ] Define error severity levels
- [ ] Create standard error messages
- [ ] Add user notification helper
- [ ] Replace inconsistent error handling across codebase

**Estimated time:** 2 hours

---

### 13. Standardize Import Order
**Issue:** Files don't consistently follow import order (React → Third-party → Local).

**Action:**
- [ ] Configure ESLint `import/order` rule
- [ ] Run auto-fix across codebase
- [ ] Update AGENTS.md with enforced rules

**Estimated time:** 30 minutes

---

### 14. Consolidate CSS Approach
**Issue:** Mix of CSS Modules, MUI sx prop, and inline styles.

**Action:**
- [ ] Decide on standard approach
- [ ] Document in AGENTS.md
- [ ] Gradually refactor inconsistent styling

**Estimated time:** Ongoing

---

## 📊 Progress Tracker

| Category | Total | Completed |
|----------|-------|-----------|
| High Priority | 4 | 0 |
| Medium Priority | 6 | 0 |
| Low Priority | 4 | 0 |
| **Total** | **14** | **0** |

---

## 🎯 Quick Wins (Start Here)

If you want to make immediate progress with minimal risk:

1. **#4 - Competition Transform Utility** (30 min, very safe)
2. **#9 - Participant Name Helper** (20 min, very safe)
3. **#1 - Extract Weight Helpers** (30 min, safe)
4. **#10 - Collapsible Description** (30 min, safe)

These changes are purely extractive and don't modify logic, making them very safe to implement.
