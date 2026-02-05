# Codebase Analysis Report

**Date:** 2026-02-05  
**Project:** Scoring App (React-based voting application)

---

## Executive Summary

This report analyzes the Scoring App codebase for refactoring opportunities, inconsistencies, and code duplication. The codebase consists of ~6,500 lines of JavaScript/JSX code with a frontend React application and Node.js backend.

---

## 1. Files That Should Be Broken Down

### 1.1 `src/pages/CompetitionPage.jsx` (1,460 lines)
**Issue:** This is the largest file in the codebase, handling multiple responsibilities:
- Competition loading and state management
- User authentication and joining flow
- Voting UI for multiple stage types (normal, ranking, matchmaking)
- Matchmaking bracket management
- Real-time polling
- Modal management (join, delete, copy fallback, password)

**Recommended Split:**
```
src/pages/CompetitionPage/
├── index.jsx                    # Main page component (~200 lines)
├── hooks/
│   ├── useCompetition.js        # Competition data loading
│   ├── useVotes.js              # Vote state and submission
│   ├── useMatchmaking.js        # Matchmaking bracket management
│   └── usePolling.js            # Real-time updates
├── components/
│   ├── JoinModal.jsx            # Join competition modal
│   ├── VotingGrid.jsx           # Normal voting grid
│   ├── RankingSection.jsx       # Ranking stages UI
│   ├── MatchmakingSection.jsx   # Matchmaking stages UI
│   ├── LobbyCard.jsx            # Lobby mode display
│   └── ArchivedCard.jsx         # Archived mode display
└── utils.js                     # Helper functions
```

### 1.2 `src/pages/HomePage.jsx` (1,093 lines)
**Issue:** Handles both competition creation and competition browsing/joining

**Recommended Split:**
```
src/pages/HomePage/
├── index.jsx                    # Main page with tabs/router
├── components/
│   ├── CompetitionList.jsx      # Browse existing competitions
│   ├── CreateCompetitionForm.jsx # Competition creation form
│   └── StageConfigurator.jsx    # Stage configuration UI
└── hooks/
    └── useCompetitions.js       # Competition fetching
```

### 1.3 `src/types/stage.js` (714 lines)
**Issue:** Contains both type definitions and complex business logic for:
- Stage type helpers
- Ranking calculations
- Tournament bracket generation (single elimination, round robin)
- Matchmaking score calculations

**Recommended Split:**
```
src/types/
├── stage.js                     # Type definitions only (~100 lines)
├── stageHelpers.js              # Basic helpers (labels, icons)
└── stageCalculations.js         # Ranking and scoring logic

src/services/
├── bracketGenerator.js          # Bracket generation algorithms (moved from types)
```

### 1.4 `src/services/scoringService.js` (458 lines)
**Issue:** Mixes calculation logic with API calls

**Recommended Split:**
```
src/services/
├── scoring/
│   ├── index.js                 # Public API exports
│   ├── calculations.js          # Pure calculation functions
│   ├── leaderboard.js           # Leaderboard generation
│   └── matchmakingScores.js     # Matchmaking-specific scoring
└── api/
    └── leaderboardApi.js        # API calls (move getLeaderboardFromApi here)
```

---

## 2. Code Duplication

### 2.1 Weight/Scoring Helper Functions
**Location:** `src/types/stage.js` (lines 107-131) and `src/services/scoringService.js` (lines 16-41)

**Duplicated Code:**
```javascript
// In src/types/stage.js
export function getWeightType(weight) { ... }
export function formatWeight(weight) { ... }
export function getWeightColor(weight) { ... }

// In src/services/scoringService.js
export function getWeightType(weight) { ... }
export function formatWeight(weight) { ... }
export function getWeightColor(weight) { ... }
```

**Recommendation:** Keep only in `src/types/stage.js` (it's a type utility) and import from there in `scoringService.js`.

### 2.2 Bracket Generation Logic
**Location:** `src/types/stage.js` (lines 479-693) and `src/services/matchmakingService.js`

**Issue:** Bracket generation exists in types but is called from service. The types file shouldn't contain business logic.

**Recommendation:** Move all bracket generation to `src/services/matchmakingService.js` or a dedicated `src/services/bracketService.js`.

### 2.3 Nickname Reservation Check
**Location:** `src/pages/CompetitionPage.jsx` (lines 204-230, 326-351) and `src/pages/HomePage.jsx` (lines 211-237, 297-322)

**Duplicated Pattern:**
- `forceNicknameCheck()` function (nearly identical)
- `checkNicknameReservation()` debounced function
- Nickname check state management

**Recommendation:** Create a custom hook:
```javascript
// src/hooks/useNicknameCheck.js
export function useNicknameCheck() {
  const [checkState, setCheckState] = useState({...});
  const checkNickname = useMemo(() => debounce(...), []);
  const forceCheck = async (name) => { ... };
  return { checkState, checkNickname, forceCheck };
}
```

### 2.4 Participant Name Display
**Location:** `src/pages/CompetitionPage.jsx` (lines 719-726) and `src/pages/ResultsPage.jsx` (lines 144-150)

**Duplicated Logic:**
```javascript
// Both files have similar logic:
const getParticipantName = (participant) => {
  const baseName = participant.nickname || 'Guest';
  if (participant.isGuest || !participant.isParticipant) {
    return `${baseName} (Guest)`;
  }
  return baseName;
};
```

**Recommendation:** Move to `src/utils/participantHelpers.js`.

### 2.5 Competition Data Transformation
**Pattern appears in:**
- `src/pages/CompetitionPage.jsx` (lines 111-118, 293-299, 370-375, etc.)
- `src/pages/ResultsPage.jsx` (lines 39-45)

**Duplicated Pattern:**
```javascript
const transformedData = {
  ...data,
  participants: data.users || [],
  votes: data.votes || [],
  matches: data.matches || [],
  status: data.status || 'active'
};
```

**Recommendation:** Create a utility function:
```javascript
// src/utils/competitionTransform.js
export function transformCompetitionData(data) {
  return {
    ...data,
    participants: data.users || [],
    votes: data.votes || [],
    matches: data.matches || [],
    status: data.status || 'active'
  };
}
```

### 2.6 Description Toggle Pattern
**Location:** `src/pages/CompetitionPage.jsx` and `src/pages/ResultsPage.jsx`

**Issue:** Both pages have nearly identical collapsible description sections.

**Recommendation:** Create a reusable component:
```javascript
// src/components/common/CollapsibleDescription.jsx
```

---

## 3. Inconsistencies

### 3.1 Import Order
**Issue:** Files don't consistently follow the import order specified in AGENTS.md (React → Third-party → Local alphabetical).

**Examples:**
- `src/pages/HomePage.jsx`: Mixes MUI imports with local component imports
- Some files import React hooks separately, others use `React.useState`

**Recommendation:** Run ESLint with import/order rule to enforce consistency.

### 3.2 Service Export Patterns
**Issue:** Inconsistent export patterns across services:

```javascript
// Class-based (VoteService, CompetitionService, AuthService)
class VoteService { ... }
export default VoteService;

// Named exports (matchmakingService, scoringService)
export function generateBracket() { ... }
export function recordMatchResult() { ... }

// Mixed (storageService)
export function generateId() { ... }
export default { generateId, ... };
```

**Recommendation:** Standardize on one pattern. Suggestion: Use named exports for all services as they're tree-shakeable and more explicit.

### 3.3 Error Handling Patterns
**Issue:** Inconsistent error handling:

```javascript
// Pattern 1: Silent catch
} catch {
  setLoading(false);
}

// Pattern 2: Console error
catch (error) {
  console.error('Error:', error);
}

// Pattern 3: User-facing error
catch (error) {
  setError('Failed to load competition');
}

// Pattern 4: Both
catch (error) {
  console.error('Error:', error);
  setError(error.message);
}
```

**Recommendation:** Create an error handling utility that consistently handles different error types.

### 3.4 CSS Module Patterns
**Issue:** Inconsistent styling approaches:
- `CompetitionPage.jsx` uses CSS Modules (CompetitionPage.module.css)
- `HomePage.jsx` uses MUI's `sx` prop extensively
- Some components use inline styles

**Recommendation:** Standardize on CSS Modules for custom styles and MUI for layout/grid components.

### 3.5 Type Definitions vs Runtime Code
**Issue:** `src/types/stage.js` contains both JSDoc types and substantial runtime code (bracket generation).

**Recommendation:** Types should be type definitions only. Move runtime code to appropriate services.

### 3.6 Storage Key Naming
**Issue:** Inconsistent localStorage key patterns:
```javascript
// Pattern 1
localStorage.setItem(`competition_${id}_participant`, user.id);

// Pattern 2 (legacy mentioned in code)
localStorage.getItem(`competition_${id}_user`);

// Pattern 3
localStorage.setItem('user_nickname', value);

// Pattern 4
localStorage.setItem('voteQueue', JSON.stringify(queue));
```

**Recommendation:** Create a centralized storage keys file:
```javascript
// src/constants/storageKeys.js
export const STORAGE_KEYS = {
  PARTICIPANT: (id) => `competition_${id}_participant`,
  USER_NICKNAME: 'user_nickname',
  VOTE_QUEUE: 'voteQueue',
  AUTH: 'registered_user',
};
```

### 3.7 Function Declaration Styles
**Issue:** Mix of arrow functions and regular functions:

```javascript
// Arrow function
const getParticipantName = (participant) => { ... };

// Regular function
function calculateWeightedScore(...) { ... }

// In class
static async submitVote(voteData) { ... }
```

**Recommendation:** Use arrow functions for component-level helpers, regular functions for exported utilities.

---

## 4. Documentation Issues

### 4.1 README.md Outdated
**Issues Found:**
- Project structure doesn't match current structure (no `pages/` directory shown)
- Missing new services (voteQueueService, matchmakingService, authService)
- Missing stage types (ranking, matchmaking) documentation
- Missing new components (AuthModal, PasswordPromptModal, RankingInput, BracketViewer)

### 4.2 DESIGN.md Outdated
**Issues Found:**
- Stage types mention only 'normal', missing 'ranking' and 'matchmaking'
- No mention of lobby/active/archived competition states
- Missing authentication/registration features
- Missing vote queue system

### 4.3 TODO.md Status
**Issue:** TODO.md documents completed features but doesn't indicate project status. Consider:
- Moving to a CHANGELOG.md for completed features
- Keeping TODO.md for pending work only

### 4.4 Missing JSDoc
**Files with insufficient documentation:**
- `src/services/voteQueueService.js`: Good inline comments but missing JSDoc for public methods
- `src/hooks/useStorageSync.js`: Missing file-level documentation

---

## 5. Potential Architecture Improvements

### 5.1 State Management
**Current:** Props drilling and local state throughout
**Consider:** 
- React Context for competition data
- React Query (TanStack Query) for server state management (caching, polling)

### 5.2 API Layer Organization
**Current:** Mixed patterns in `apiClient.js` vs individual services
**Consider:** 
- Create `src/api/` directory with resource-based organization
- Add request/response interceptors for common handling

### 5.3 Component Library Consistency
**Current:** Mix of custom components and MUI
**Consider:**
- Standardize on MUI for complex components (DataGrid, Dialog, etc.)
- Keep custom components for app-specific UI

### 5.4 Testing Coverage
**Current:** Basic unit tests for utilities and components
**Missing:**
- Integration tests for services
- E2E tests for critical user flows
- Tests for bracket generation logic

---

## 6. Specific Refactoring Recommendations (Priority Order)

### High Priority
1. **Extract weight helpers** - Remove duplication between `stage.js` and `scoringService.js`
2. **Move bracket generation** - From `types/stage.js` to `services/`
3. **Create nickname check hook** - Eliminate duplication between pages
4. **Create competition transform utility** - Standardize data transformation

### Medium Priority
5. **Split CompetitionPage** - Into smaller focused components
6. **Standardize service exports** - Pick one pattern
7. **Create storage keys constant** - Prevent typos and standardize naming
8. **Extract participant name helper** - Shared utility

### Low Priority
9. **Standardize import order** - ESLint rule
10. **Standardize error handling** - Utility function
11. **Update documentation** - README, DESIGN.md, AGENTS.md
12. **Consolidate CSS approach** - CSS Modules vs MUI

---

## 7. Files by Size (Lines of Code)

| File | Lines | Concern Level |
|------|-------|---------------|
| `src/pages/CompetitionPage.jsx` | 1,460 | 🔴 High - Break down |
| `src/pages/HomePage.jsx` | 1,093 | 🔴 High - Break down |
| `src/types/stage.js` | 714 | 🔴 High - Separate logic |
| `src/pages/ResultsPage.jsx` | 494 | 🟡 Medium - Could be smaller |
| `src/services/scoringService.js` | 458 | 🟡 Medium - Good size |
| `src/services/voteService.js` | 317 | 🟢 Good |
| `src/services/matchmakingService.js` | 294 | 🟢 Good |
| `src/services/voteQueueService.js` | 265 | 🟢 Good |
| `src/services/competitionService.js` | 252 | 🟢 Good |
| `src/services/storageService.js` | 218 | 🟢 Good |
| `src/services/authService.js` | 204 | 🟢 Good |
| `src/utils/helpers.js` | 201 | 🟢 Good |
| `src/utils/validation.js` | 212 | 🟢 Good |

---

## 8. Summary

The codebase is functional but has grown organically. The main issues are:

1. **Two very large page components** that handle too many responsibilities
2. **Type definitions mixed with business logic** in the types directory
3. **Duplicated helper functions** scattered across files
4. **Inconsistent patterns** for exports, error handling, and styling
5. **Outdated documentation** that doesn't reflect current features

**Estimated refactoring effort:** 2-3 days focused work to address high and medium priority items.

**Risk level:** Low - The code is well-structured enough that refactoring can be done incrementally without breaking functionality.
