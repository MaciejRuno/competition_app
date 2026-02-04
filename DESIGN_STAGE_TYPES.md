# Stage Types & Creator Controls - Design Document

## Overview

This document outlines the design for two new features:
1. **Stage Types**: Support for different scoring mechanisms (Normal, Ranking, Matchmaking)
2. **Creator-Only Editing**: Configurable restriction for who can input scores

---

## 1. Stage Types

### 1.1 Type Definitions

```typescript
export type StageType = 'normal' | 'ranking' | 'matchmaking';

export interface Stage {
  id: string;
  name: string;
  weight: number;
  order: number;
  type: StageType;
  config: StageConfig;
  allowParticipantScoring: boolean;  // If false, only creator can edit
}

// Union type for stage-specific configurations
export type StageConfig = 
  | NormalStageConfig 
  | RankingStageConfig 
  | MatchmakingStageConfig;
```

### 1.2 Normal Stage (Current Behavior)

Standard voting where all participants rate each other 0-100.

```typescript
export interface NormalStageConfig {
  type: 'normal';
  maxScore: 100;  // Always 100
  minScore: 0;    // Always 0
}
```

**Scoring**: Weighted average of all votes (0-100 scale)

---

### 1.3 Ranking Stage (Race/Placement)

For competitions where participants are ranked by placement (1st, 2nd, 3rd, etc.)

```typescript
export interface RankingStageConfig {
  type: 'ranking';
  scoringMethod: 'points' | 'placement';  // How to convert rank to score
  pointDistribution: number[];  // e.g., [10, 8, 6, 4, 2] for 1st-5th
  allowTies: boolean;           // Can multiple people have same rank?
}
```

**UI Input Methods**:

| Method | Description | Best For |
|--------|-------------|----------|
| `placement` | Enter 1st, 2nd, 3rd directly | Races, timed events |
| `points` | Points are assigned based on rank | Multi-heat competitions |

**Scoring Calculation (placement method)**:
```
// Convert rank to normalized score (0-100)
score = 100 - ((rank - 1) * (100 / totalParticipants))

Example with 5 participants:
1st place = 100
2nd place = 75
3rd place = 50
4th place = 25
5th place = 0
```

**Scoring Calculation (points method)**:
```
// Use configurable point distribution
score = (pointsEarned / maxPossiblePoints) * 100

Example: [10, 8, 6, 4, 2]
1st place = (10/10) * 100 = 100
2nd place = (8/10) * 100 = 80
3rd place = (6/10) * 100 = 60
...
```

---

### 1.4 Matchmaking Stage (1v1/Tournament)

Head-to-head competition bracket system.

```typescript
export interface MatchmakingStageConfig {
  type: 'matchmaking';
  format: 'single_elimination' | 'double_elimination' | 'round_robin';
  bestOf: number;  // Best of 1, 3, 5, etc.
  advanceCount: number;  // How many advance to next round (usually 1 or 2)
}

export interface Match {
  id: string;
  stageId: string;
  round: number;
  matchNumber: number;
  participantA: string | null;  // null = bye/TBD
  participantB: string | null;
  scoreA: number;
  scoreB: number;
  winner: string | null;        // null = not decided, 'tie' for draw
  status: 'pending' | 'in_progress' | 'completed';
  nextMatchId: string | null;   // For bracket advancement
}
```

**Tournament Formats**:

| Format | Description | Use Case |
|--------|-------------|----------|
| `single_elimination` | Lose once = out | Quick tournaments |
| `double_elimination` | Lose twice = out | Fairer tournaments |
| `round_robin` | Everyone plays everyone | Small groups |

**Scoring Calculation**:
```
// Based on tournament placement
1st place = 100
2nd place = 60
3rd-4th place = 30
5th-8th place = 10
...

// Alternative: Win percentage for round-robin
score = (wins / totalMatches) * 100
```

**Bracket Generation**:
- Auto-generate based on participant count
- Handle byes for non-power-of-2 counts
- Support for seeding (random or manual)

---

## 2. Creator-Only Score Editing

### 2.1 Configuration

Each stage can be configured with `allowParticipantScoring`:

```typescript
// Default values by stage type
const defaultParticipantScoring = {
  normal: true,        // Everyone votes (current behavior)
  ranking: false,      // Creator enters race results
  matchmaking: false,  // Creator records match results
};
```

### 2.2 Permission System

```typescript
export interface PermissionCheck {
  canVote: boolean;
  canEditScores: boolean;
  isCreator: boolean;
  reason?: string;  // Why action is not allowed
}

export function getStagePermissions(
  stage: Stage,
  participantId: string,
  competition: Competition
): PermissionCheck {
  const isCreator = competition.createdBy === participantId;
  
  return {
    canVote: stage.allowParticipantScoring && !isCreatorOnlyStage(stage),
    canEditScores: isCreator || stage.allowParticipantScoring,
    isCreator,
    reason: isCreator ? undefined : 'Only the competition creator can edit scores for this stage'
  };
}
```

### 2.3 UI Behavior

| Stage Type | allowParticipantScoring=true | allowParticipantScoring=false |
|------------|------------------------------|-------------------------------|
| Normal | Voting grid visible to all | Creator sees edit grid, others see read-only results |
| Ranking | Participants self-report placement | Creator enters official results |
| Matchmaking | Participants report own match results | Creator records match outcomes |

---

## 3. Data Model Updates

### 3.1 Updated Stage Interface

```typescript
export interface Stage {
  id: string;
  name: string;
  weight: number;
  order: number;
  type: StageType;
  config: StageConfig;
  allowParticipantScoring: boolean;
  isOpen: boolean;  // Can participants still submit/edit?
}
```

### 3.2 Competition-Level Settings

```typescript
export interface Competition {
  id: string;
  name: string;
  createdBy: string;
  createdAt: Date;
  stages: Stage[];
  participants: Participant[];
  votes: Vote[];
  matches?: Match[];  // For matchmaking stages
  // Default for new stages (can override per-stage)
  defaultAllowParticipantScoring: boolean;
}
```

### 3.3 Extended Vote Model

```typescript
export interface Vote {
  id: string;
  stageId: string;
  voterId: string;
  targetId: string;
  score: number;
  createdAt: Date;
  // New fields for ranking/matchmaking
  rank?: number;        // For ranking stages
  matchId?: string;     // For matchmaking stages
  isOfficial?: boolean; // Creator-entered vs participant-entered
}
```

---

## 4. UI/UX Design

### 4.1 Competition Creation Flow

**Stage Configuration Card** (updated):

```
┌─────────────────────────────────────────┐
│ Stage 1                    [×]          │
├─────────────────────────────────────────┤
│ [Stage Name        ]                    │
│                                         │
│ Type: [Normal ▼]                        │
│                                         │
│ Weight: [====●====] 50                  │
│                                         │
│ [✓] Allow participants to score         │
│                                         │
│ ── Type-Specific Settings ──            │
│ Scoring Method: [Points ▼]              │
│ Point Distribution: 10, 8, 6, 4, 2      │
│ [✓] Allow ties                          │
└─────────────────────────────────────────┘
```

**Type Selector Dropdown**:
- Shows icon + description for each type
- Updates config panel based on selection

### 4.2 Voting/Scoring Views by Type

#### Normal Stage (Unchanged)
- Grid of participants × stages
- Input 0-100 for each cell
- Self-voting disabled

#### Ranking Stage

**Creator View**:
```
┌─────────────────────────────────────────┐
│ 🏁 Race Results - Drag to reorder       │
├─────────────────────────────────────────┤
│ Rank │ Participant         │ Time       │
├──────┼─────────────────────┼────────────┤
│  1   │ Alice               │ [2:30.5]   │
│  2   │ Bob                 │ [2:32.1]   │
│  3   │ Charlie             │ [2:35.0]   │
│  4   │ David               │ [2:38.2]   │
├──────┴─────────────────────┴────────────┤
│ [Save Results]                          │
└─────────────────────────────────────────┘
```

**Participant View** (when allowParticipantScoring=false):
```
┌─────────────────────────────────────────┐
│ 🏁 Race Results (Official)              │
├─────────────────────────────────────────┤
│ Rank │ Participant         │ Score      │
├──────┼─────────────────────┼────────────┤
│  🥇  │ Alice               │ 100        │
│  🥈  │ Bob                 │ 75         │
│  🥉  │ Charlie             │ 50         │
│  4th │ David               │ 25         │
└─────────────────────────────────────────┘
```

#### Matchmaking Stage

**Bracket View** (Single Elimination):
```
┌─────────────────────────────────────────────┐
│ ⚔️ Tournament Bracket - Best of 3           │
├─────────────────────────────────────────────┤
│                                             │
│  Quarterfinals      Semifinals     Final   │
│                                             │
│  Alice ─┐                                 │
│         ├─[2-1]──┐                        │
│  Bob ───┘        │                        │
│                  ├─[0-2]──┐               │
│  Charlie ┐       │        │               │
│          ├─[1-2]─┘        ├─[?-?]        │
│  Dave ───┘                │               │
│                          ─┘               │
│                                             │
└─────────────────────────────────────────────┘
```

**Match Edit Modal** (Creator only):
```
┌─────────────────────────────────────────┐
│ Record Match Result           [×]       │
├─────────────────────────────────────────┤
│ Round 1, Match 3 - Best of 3            │
│                                         │
│ Alice               vs      Bob         │
│                                         │
│ Game 1: [2] - [1]                       │
│ Game 2: [1] - [2]                       │
│ Game 3: [2] - [0]                       │
│                                         │
│ Winner: [Alice ▼]                       │
│                                         │
│         [Cancel]  [Save Result]         │
└─────────────────────────────────────────┘
```

### 4.3 Results Page Updates

Show stage type indicator and different breakdowns:

```
┌─────────────────────────────────────────┐
│ 📊 Final Leaderboard                    │
├─────────────────────────────────────────┤
│ #  │ Name   │ Presentation │ 🏁 Race   │
│    │        │ (40%)        │ (60%)     │
├────┼────────┼──────────────┼───────────┤
│ 1  │ Alice  │ 85           │ 100 🥇    │
│ 2  │ Bob    │ 90           │ 75 🥈     │
│ 3  │ Charlie│ 75           │ 50 🥉     │
└────┴────────┴──────────────┴───────────┘
```

---

## 5. API Changes

### 5.1 New Endpoints

```typescript
// Ranking stage
POST /api/competitions/:id/stages/:stageId/rankings
{
  rankings: [
    { participantId: string, rank: number, time?: string }
  ]
}

// Matchmaking - Generate bracket
POST /api/competitions/:id/stages/:stageId/bracket/generate
{
  format: 'single_elimination' | 'double_elimination' | 'round_robin',
  seeding: 'random' | 'manual'
}

// Matchmaking - Record match result
POST /api/competitions/:id/matches/:matchId/result
{
  scoreA: number,
  scoreB: number,
  winner: string | 'tie'
}

// Get bracket data
GET /api/competitions/:id/stages/:stageId/bracket
Response: {
  matches: Match[],
  rounds: number,
  participants: Participant[]
}
```

### 5.2 Updated Endpoints

```typescript
// Create competition - now includes stage types
POST /api/competitions
{
  name: string,
  stages: [
    {
      name: string,
      weight: number,
      type: 'normal' | 'ranking' | 'matchmaking',
      config: StageConfig,
      allowParticipantScoring: boolean
    }
  ]
}
```

---

## 6. Scoring Service Updates

### 6.1 Stage Score Calculation

```typescript
export function calculateStageScore(
  stage: Stage,
  participantId: string,
  votes: Vote[],
  matches: Match[]
): StageScoreResult {
  switch (stage.type) {
    case 'normal':
      return calculateNormalScore(stage, participantId, votes);
    case 'ranking':
      return calculateRankingScore(stage, participantId, votes);
    case 'matchmaking':
      return calculateMatchmakingScore(stage, participantId, matches);
    default:
      throw new Error(`Unknown stage type: ${stage.type}`);
  }
}
```

### 6.2 Final Score Calculation

Unchanged - still weighted average across all stages:
```
final_score = Σ(stage_score × normalized_stage_weight)
```

---

## 7. Implementation Phases

### Phase 1: Foundation
- [ ] Add `StageType` enum and update data models
- [ ] Update competition creation UI with type selector
- [ ] Store and retrieve stage type in backend
- [ ] Add `allowParticipantScoring` flag

### Phase 2: Ranking Stage
- [ ] Implement ranking stage config UI
- [ ] Create ranking input component (drag-to-rank)
- [ ] Implement ranking score calculation
- [ ] Add ranking results display

### Phase 3: Matchmaking Stage
- [ ] Implement bracket generation algorithm
- [ ] Create bracket visualization component
- [ ] Implement match result recording
- [ ] Add tournament score calculation

### Phase 4: Polish
- [ ] Add stage type icons and visual indicators
- [ ] Implement permission checks across all views
- [ ] Add help tooltips for each stage type
- [ ] Test edge cases (ties, byes, withdrawals)

---

## 8. Edge Cases

| Scenario | Handling |
|----------|----------|
| Participant withdraws mid-tournament | Mark remaining matches as forfeits |
| Tie in ranking stage | Assign same rank, next rank skipped (1, 2, 2, 4) |
| Odd number of participants in matchmaking | Grant bye to random/seeded participant |
| Creator tries to edit closed stage | Show error, require reopening stage first |
| Participant tries to vote on creator-only stage | Show read-only view with explanation |
| Mixed stage types in competition | Calculate each according to its type, sum weighted |

---

## 9. Migration Strategy

Existing competitions need migration:

```javascript
// Migration for existing stages
function migrateStage(oldStage) {
  return {
    ...oldStage,
    type: 'normal',
    config: { type: 'normal', maxScore: 100, minScore: 0 },
    allowParticipantScoring: true  // Preserve existing behavior
  };
}
```

---

## Appendix: Icons for Stage Types

| Type | Icon | Color |
|------|------|-------|
| Normal | 🗳️ or 📊 | Blue |
| Ranking | 🏁 or 🥇 | Gold/Yellow |
| Matchmaking | ⚔️ or 🏆 | Purple |
