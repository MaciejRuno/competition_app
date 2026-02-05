# Scoring App - Design Document

## 1. Overview

A full-stack web application for organizing competitive scoring events with multiple stage types. Users can create competitions, invite participants, configure weighted scoring stages with different scoring mechanisms (voting, ranking, tournaments), and view live results.

---

## 2. Core Concepts

| Term | Definition |
|------|------------|
| **Competition** | A scoring event with multiple stages and participants |
| **Stage** | A weighted category where participants receive scores. Three types: Normal, Ranking, Matchmaking |
| **Participant** | A user who joined with a nickname and can vote and be voted on |
| **Guest** | A user who joined without a nickname; votes count at reduced weight (configurable, default 0.5) |
| **Vote** | A numeric score (0-100) given by a user/guest to a participant in a specific stage |
| **Creator** | The user who created the competition; has special permissions |

---

## 3. Competition Lifecycle

### 3.1 Status States

Competitions have three states:

| Status | Description | Can Join | Can Vote |
|--------|-------------|----------|----------|
| **lobby** | Initial state, waiting for participants | Yes (participants only) | No |
| **active** | Competition in progress | Guests only | Yes |
| **archived** | Competition complete | No | No (read-only) |

### 3.2 State Transitions

```
┌─────────┐    start()     ┌─────────┐   archive()   ┌──────────┐
│  lobby  │ ─────────────→ │ active  │ ────────────→ │ archived │
└─────────┘                └─────────┘               └──────────┘
     ↑                                                    │
     └────────────────────────────────────────────────────┘
                    (manual reset - not implemented)
```

Only the creator can trigger state transitions.

---

## 4. Stage Types

### 4.1 Normal Stage

Standard voting where participants rate each other 0-100.

```typescript
interface NormalStageConfig {
  type: 'normal';
  maxScore: 100;
  minScore: 0;
}
```

**Scoring**: Weighted average of all votes (0-100 scale)  
**Default `allowParticipantScoring`**: `true` (everyone can vote)

### 4.2 Ranking Stage

For competitions where participants are ranked by placement (1st, 2nd, 3rd, etc.)

```typescript
interface RankingStageConfig {
  type: 'ranking';
  method: 'placement' | 'points';  // How to convert rank to score
  expectedParticipantCount: number; // For score calculation
  points?: number[];               // For points method
}
```

**Scoring Calculation (placement method)**:
```
// Dynamic scoring based on participant count
// 1st place = 100, last place = 0, evenly distributed
stepSize = 100 / (participantCount - 1)
score = 100 - ((placement - 1) * stepSize)

Example with 5 participants:
1st place = 100
2nd place = 75
3rd place = 50
4th place = 25
5th place = 0
```

**Scoring Calculation (points method)**:
```
score = (pointsEarned / maxPossiblePoints) * 100

Example with [10, 8, 6, 4, 2]:
1st place = (10/10) * 100 = 100
2nd place = (8/10) * 100 = 80
3rd place = (6/10) * 100 = 60
...
```

**Default `allowParticipantScoring`**: `false` (creator enters results)

### 4.3 Matchmaking Stage

Head-to-head tournament bracket system.

```typescript
interface MatchmakingStageConfig {
  type: 'matchmaking';
  format: 'single_elimination' | 'double_elimination' | 'round_robin';
  bestOf: number;  // Best of 1, 3, 5, etc.
}

interface Match {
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
  isBye: boolean;
}
```

**Tournament Formats**:

| Format | Description | Use Case |
|--------|-------------|----------|
| `single_elimination` | Lose once = eliminated | Quick tournaments |
| `double_elimination` | Lose twice = eliminated | Fairer tournaments (fallback to single) |
| `round_robin` | Everyone plays everyone | Small groups |

**Scoring Calculation**:
```
// Dynamic placement scoring (same as ranking placement method)
1st place = 100
2nd place = 75 (for 5 participants)
...
last place = 0
```

**Bracket Generation**:
- Auto-generates based on participant count
- Handles byes for non-power-of-2 counts
- Random seeding
- Winner auto-advances to next match
- Bye matches auto-complete

**Default `allowParticipantScoring`**: `false` (creator records match results)

### 4.4 Stage Type Icons

| Type | Icon | Color |
|------|------|-------|
| Normal | 🗳️ | Blue |
| Ranking | 🏁 | Gold/Yellow |
| Matchmaking | ⚔️ | Purple |

---

## 5. Permission System

### 5.1 Stage-Level Permissions

Each stage has `allowParticipantScoring` flag:

| Stage Type | allowParticipantScoring=true | allowParticipantScoring=false |
|------------|------------------------------|-------------------------------|
| Normal | Everyone votes (standard) | Creator enters scores, others view read-only |
| Ranking | Participants self-report placement | Creator enters official results |
| Matchmaking | Participants report match results | Creator records match outcomes |

### 5.2 Permission Check

```typescript
interface PermissionCheck {
  canVote: boolean;
  canEditScores: boolean;
  isCreator: boolean;
  reason?: string;
}

function getStagePermissions(
  stage: Stage,
  participantId: string,
  competition: Competition
): PermissionCheck {
  const isCreator = competition.createdBy === participantId;
  
  return {
    canVote: stage.allowParticipantScoring && !isCreatorOnlyStage(stage),
    canEditScores: isCreator || stage.allowParticipantScoring,
    isCreator,
    reason: isCreator ? undefined : 'Only the competition creator can edit scores'
  };
}
```

---

## 6. User Flows

### 6.1 Create Competition
```
1. User visits homepage
2. Enters their nickname (creator becomes first participant)
3. Enters competition name and optional description
4. Configures guest vote weight (0-1.0)
5. Configures stages:
   - Stage name
   - Weight (can be negative for penalty stages)
   - Stage type (normal/ranking/matchmaking)
   - allowParticipantScoring toggle
   - Type-specific config (ranking method, tournament format)
6. System generates unique competition ID and invite link
7. Competition starts in lobby mode
8. Creator receives participant link: /c/{id}
```

### 6.2 Join Competition (Lobby Mode)
```
1. User clicks invite link /c/{id}
2. System checks if competition is in lobby mode
3. If nickname is reserved, prompts for password
4. User joins as:
   - Participant: if nickname provided
   - Guest: if no nickname (displayed as "Guest #123")
5. User sees lobby view with participant list
6. Voting begins only when creator starts competition
```

### 6.3 Join Competition (Active Mode)
```
1. User clicks invite link /c/{id}
2. System checks if competition is active
3. New participants cannot join (only guests can)
4. User can immediately start voting (if permissions allow)
```

### 6.4 Voting Flow (Normal Stage)
```
1. User sees all stages and participants
2. For each stage, user assigns scores (0-100) to participants
3. Validation:
   - Score must be between 0 and 100
   - User cannot score themselves
   - One vote per user-participant-stage (overwrite allowed)
4. System saves vote with weight multiplier:
   - Participant vote: weight × 1.0
   - Guest vote: weight × configured guest weight (default 0.5)
5. Results update immediately for all viewers
```

### 6.5 Voting Flow (Ranking Stage - Creator Only)
```
1. Creator sees drag-to-rank interface or placement input
2. Creator assigns placements to participants
3. System converts placements to scores
4. Scores are saved as votes with isOfficial flag
```

### 6.6 Voting Flow (Matchmaking Stage - Creator Only)
```
1. Creator generates bracket (if not exists)
2. Bracket displays tournament tree
3. Creator clicks on match to record result
4. Winner auto-advances to next round
5. Tournament placement calculated from final bracket
```

---

## 7. Scoring Algorithm

### 7.1 Stage Score Calculation

For each participant in a stage:

```
stage_score = weighted_sum_of_votes / total_vote_weight

where:
- weighted_sum_of_votes = Σ(vote_score × voter_weight)
- total_vote_weight = Σ(voter_weight)
- voter_weight = 1.0 for participants, guestWeight for guests
```

**For Ranking/Matchmaking stages**: Placement is converted to score using the placement formula, then treated as the stage score.

### 7.2 Normalized Stage Weights

Stage weights are normalized to sum to 1.0:

```
normalized_weight = stage_weight / Σ|all_stage_weights|

Note: Weights can be negative (penalty stages) or positive (bonus stages)
Zero weight stages are informational only
```

### 7.3 Final Score Calculation
```
final_score = Σ(stage_score × normalized_stage_weight)
```

### 7.4 Example Calculation
```
Stages:
- Presentation: weight 40
- Creativity: weight 60
- Penalty: weight -10 (penalty stage)

Normalized weights:
- Presentation: 40 / 110 = 0.364
- Creativity: 60 / 110 = 0.545
- Penalty: -10 / 110 = -0.091

Alice's scores:
- Presentation: 85
- Creativity: 90
- Penalty: 20 (low is good for penalty)

Final score = (85 × 0.364) + (90 × 0.545) + (20 × -0.091)
            = 30.94 + 49.05 - 1.82
            = 78.17
```

---

## 8. Live Results

### 8.1 Real-time Updates
- Results calculate and display immediately after each vote
- All connected users see updates via 3-second polling
- Vote queue ensures no votes are lost during rapid voting

### 8.2 Results Display
- **Leaderboard**: Ranked list of all participants by final score
- **Stage Breakdown**: Expandable view showing per-stage scores
- **Vote Count**: Shows how many votes each participant has received per stage
- **Tournament Placement**: For matchmaking stages, shows final placement

### 8.3 Tie Handling
If two participants have the same final score:
1. Compare number of votes received (more votes wins)
2. If still tied, sort alphabetically by nickname

---

## 9. Vote Queue System

To prevent lost votes during rapid voting, a queue system is implemented:

```
Features:
- Sequential processing (one request at a time)
- Automatic retry on failure with exponential backoff (1s, 2s, 4s)
- Persistence to localStorage for offline scenarios
- Per-field status tracking for UI feedback
- Max 3 retries per vote, then moved to end of queue
- Duplicate vote detection (replaces pending vote for same field)
```

---

## 10. Data Model

```typescript
// Competition Status
export type CompetitionStatus = 'lobby' | 'active' | 'archived';

// Stage Types
export type StageType = 'normal' | 'ranking' | 'matchmaking';

// Competition
interface Competition {
  id: string;                    // Unique identifier (URL-safe hash)
  name: string;
  description?: string;          // Optional description
  createdBy: string;             // Creator's participant ID
  createdAt: Date;
  status: CompetitionStatus;     // 'lobby' | 'active' | 'archived'
  guestWeight: number;           // 0-1.0, default 0.5
  stages: Stage[];
  participants: Participant[];
  votes: Vote[];
  matches?: Match[];             // For matchmaking stages
}

// Stage
interface Stage {
  id: string;
  name: string;
  weight: number;                // Raw weight (normalized on calc)
  order: number;                 // For display ordering
  type: StageType;
  allowParticipantScoring: boolean;  // If false, only creator can edit
  rankingConfig?: RankingStageConfig; // For ranking stages
  matchmakingConfig?: MatchmakingStageConfig; // For matchmaking stages
}

// Participant
interface Participant {
  id: string;
  nickname: string | null;       // null for guests
  joinedAt: Date;
  isGuest: boolean;
  isParticipant?: boolean;       // false for guests
}

// Vote
interface Vote {
  id: string;
  stageId: string;
  voterId: string;               // Who gave the score
  targetId: string;              // Who received the score
  score: number;                 // 0-100 for normal, placement for ranking
  createdAt: Date;
  voterNickname?: string;        // For display
  isOfficial?: boolean;          // Creator-entered vs participant-entered
}

// Match (for matchmaking stages)
interface Match {
  id: string;
  stageId: string;
  round: number;
  matchNumber: number;
  participantA: string | null;
  participantB: string | null;
  scoreA: number;
  scoreB: number;
  winner: string | null;
  status: 'pending' | 'in_progress' | 'completed';
  nextMatchId: string | null;
  isBye: boolean;
}
```

---

## 11. Technical Specifications

### 11.1 URL Structure
| Route | Purpose |
|-------|---------|
| `/` | Home - browse and create competitions |
| `/c/{id}` | Join/view competition and voting |
| `/c/{id}/results` | Live results page |

### 11.2 State Management
- **Storage**: Server-side SQLite database
- **Local Cache**: localStorage for:
  - Current participant ID per competition
  - Authentication token
  - Pending votes (vote queue)
- **Live Updates**: 3-second polling

### 11.3 API Endpoints

#### Competitions
```
GET    /api/competitions              # List competitions
POST   /api/competitions              # Create competition
GET    /api/competitions/:id          # Get competition
POST   /api/competitions/:id/join     # Join competition
POST   /api/competitions/:id/start    # Start competition (creator)
POST   /api/competitions/:id/archive  # Archive competition (creator)
DELETE /api/competitions/:id          # Delete competition (creator)
```

#### Votes
```
GET  /api/votes?competitionId=:id     # Get votes
POST /api/votes                       # Submit vote
```

#### Matchmaking
```
POST /api/competitions/:id/stages/:stageId/bracket/generate
POST /api/competitions/:id/matches/:matchId/result
GET  /api/competitions/:id/stages/:stageId/bracket
```

#### Scores
```
GET /api/scores/competition/:id       # Get leaderboard
```

#### Auth
```
POST /api/auth/register
POST /api/auth/login
GET  /api/auth/check/:nickname
```

### 11.4 Validation Rules
- Nickname: 2-30 characters, alphanumeric + spaces
- Competition name: 3-50 characters
- Stage weight: -100 to 100 (negative for penalty stages)
- Score: 0 to 100 (integer)
- Self-voting: Strictly prohibited
- Guest weight: 0 to 1.0

---

## 12. Edge Cases & Constraints

| Scenario | Handling |
|----------|----------|
| No votes in a stage | Stage score shows "—" (no score) |
| Single participant | Show "Waiting for more participants" message |
| Tied scores | Sort by vote count, then alphabetically |
| Guest majority | Scores valid, weighted accordingly |
| Browser refresh | State restored from server, pending votes from localStorage |
| Duplicate nickname | Allow with suffix ("John", "John #2") |
| Reserved nickname | Require password or login |
| All scores 100 | Normal calculation, all participants tied at 100 |
| Rapid voting | Vote queue ensures all votes are saved |
| Offline voting | Queue persists to localStorage, retry on reconnect |
| Participant withdraws mid-tournament | Mark remaining matches as forfeits |
| Tie in ranking stage | Assign same rank, next rank skipped (1, 2, 2, 4) |
| Odd number in matchmaking | Grant bye to random participant |
| Negative stage weight | Treated as penalty stage in final score |

---

## 13. UI/UX Design

### 13.1 Pages
1. **Home**: Browse existing competitions and create new ones
2. **Competition (Lobby)**: Shows participants, waiting for creator to start
3. **Competition (Active)**: Voting interface with stage-specific inputs
4. **Results**: Live leaderboard with stage breakdown

### 13.2 Key Features
- **Share Button**: Copy invite link to clipboard
- **Progress Indicator**: Show voting completion percentage
- **Real-time Badge**: "Live" indicator on results page
- **Stage Type Icons**: Visual indicators for different stage types
- **Pending Indicator**: ⏳ shown while vote is being saved
- **Archive Button**: Creator can archive competition when complete

---

## 14. Implementation Status

### ✅ Completed
- [x] Create competition with stages
- [x] Join as participant or guest
- [x] Weighted voting system (0-100 scores)
- [x] Live results calculation and display
- [x] Invite link sharing
- [x] Competition lifecycle (lobby → active → archived)
- [x] Stage types (normal, ranking, matchmaking)
- [x] Creator-only editing for ranking/matchmaking
- [x] Tournament bracket generation
- [x] Vote queue for rapid voting
- [x] Guest vote weight configuration
- [x] Penalty stages (negative weights)
- [x] User registration and authentication
- [x] Reserved nickname protection

### 🚧 Partially Implemented
- [ ] Double elimination tournament format (fallback to single)
- [ ] Manual seeding for tournaments (currently random only)
- [ ] Drag-to-rank UI (basic implementation exists)

### 📋 Future Enhancements
- [ ] Export functionality (PDF/CSV results)
- [ ] Admin panel for competition management
- [ ] QR codes for invite links
- [ ] Time-bound competitions (deadlines)
- [ ] Real-time WebSocket updates (replace polling)
- [ ] Participant avatars/profiles
- [ ] Competition templates
