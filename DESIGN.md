# Scoring App - Design Document

## 1. Overview

A lightweight, login-free web application for organizing competitive scoring events. Users can create competitions, invite participants, configure weighted scoring stages, and view live results.

---

## 2. Core Concepts

| Term | Definition |
|------|------------|
| **Competition** | A scoring event with multiple stages and participants |
| **Stage** | A weighted category where participants receive scores |
| **Participant** | A user who joined with a nickname and can vote and be voted on |
| **Guest** | A user who joined without a nickname; votes count at half weight |
| **Vote** | A numeric score (0-100) given by a user/guest to a participant in a specific stage |

---

## 3. User Flows

### 3.1 Create Competition
```
1. User visits homepage
2. Enters their nickname (creator becomes first participant)
3. Enters competition name
4. Configures stages:
   - Stage name (e.g., "Presentation", "Creativity")
   - Weight (e.g., 40%, 30%)
   - Max score: hardcoded to 100
5. System generates unique competition ID and invite link
6. Creator receives participant link: /c/{id}
```

### 3.2 Join Competition
```
1. User clicks invite link /c/{id}
2. System prompts for nickname (optional)
3. User joins as:
   - Participant: if nickname provided
   - Guest: if no nickname (displayed as "Guest #123")
4. User can immediately start voting
```

### 3.3 Voting Flow
```
1. User sees all stages and participants
2. For each stage, user assigns scores (0-100) to participants
3. Validation:
   - Score must be between 0 and 100
   - User cannot score themselves
   - One vote per user-participant-stage (overwrite allowed)
4. System saves vote with weight multiplier:
   - Participant vote: weight × 1.0
   - Guest vote: weight × 0.5
5. Results update immediately for all viewers
```

---

## 4. Scoring Algorithm

### 4.1 Stage Score Calculation
For each participant in a stage:

```
stage_score = weighted_sum_of_votes / total_vote_weight

where:
- weighted_sum_of_votes = Σ(vote_score × voter_weight)
- total_vote_weight = Σ(voter_weight)
- voter_weight = 1.0 for participants, 0.5 for guests
```

### 4.2 Final Score Calculation
```
final_score = Σ(stage_score × stage_weight)

where:
- stage_weight is normalized (sum of all stage weights = 100% or 1.0)
```

### 4.3 Example
```
Stages:
- Presentation: weight 40%
- Creativity: weight 60%

Votes for Alice in Presentation:
- Bob (participant): 80
- Guest #1 (guest): 90

Alice's Presentation score:
= (80×1.0 + 90×0.5) / (1.0 + 0.5)
= (80 + 45) / 1.5
= 125 / 1.5
= 83.33

If Alice gets 70 in Creativity:
Final score = (83.33 × 0.4) + (70 × 0.6) = 33.33 + 42 = 75.33
```

---

## 5. Live Results

### 5.1 Real-time Updates
- Results calculate and display immediately after each vote
- All connected users see updates in real-time
- No waiting for "all" votes to be submitted

### 5.2 Results Display
- **Leaderboard**: Ranked list of all participants by final score
- **Stage Breakdown**: Expandable view showing per-stage scores
- **Vote Count**: Shows how many votes each participant has received per stage

### 5.3 Tie Handling
If two participants have the same final score:
1. Compare number of votes received (more votes wins)
2. If still tied, sort alphabetically by nickname

---

## 6. Data Model

```typescript
interface Competition {
  id: string;                    // Unique identifier (URL-safe hash)
  name: string;
  createdBy: string;             // Creator's participant ID
  createdAt: Date;
  stages: Stage[];
  participants: Participant[];
  votes: Vote[];
}

interface Stage {
  id: string;
  name: string;
  weight: number;                // Raw weight (normalized on calc)
  order: number;                 // For display ordering
}

interface Participant {
  id: string;
  nickname: string | null;       // null for guests
  joinedAt: Date;
  isGuest: boolean;
}

interface Vote {
  id: string;
  stageId: string;
  voterId: string;               // Who gave the score
  targetId: string;              // Who received the score
  score: number;                 // 0-100
  createdAt: Date;
}
```

---

## 7. Technical Specifications

### 7.1 URL Structure
| Route | Purpose |
|-------|---------|
| `/` | Home - create new competition |
| `/c/{id}` | Join/view competition and voting |
| `/c/{id}/results` | Live results page |

### 7.2 State Management
- **Storage**: localStorage for MVP
- **Live Updates**: React state updates immediately after vote submission
- **Persistence**: Auto-save votes to localStorage

### 7.3 Validation Rules
- Nickname: 2-30 characters, alphanumeric + spaces
- Competition name: 3-50 characters
- Stage weight: Positive number (normalized automatically)
- Score: 0 to 100 (integer)
- Self-voting: Strictly prohibited

---

## 8. Edge Cases & Constraints

| Scenario | Handling |
|----------|----------|
| No votes in a stage | Stage score shows "—" (no score) |
| Single participant | Show "Waiting for more participants" message |
| Tied scores | Sort by vote count, then alphabetically |
| Guest majority | Scores valid, weighted accordingly |
| Browser refresh | State restored from localStorage |
| Duplicate nickname | Allow with suffix ("John", "John #2") |
| All scores 100 | Normal calculation, all participants tied at 100 |

---

## 9. UI/UX Design

### 9.1 Pages
1. **Home**: Create competition form
2. **Competition Lobby**: Shows participants, stages, invite link
3. **Voting View**: Grid/table for entering scores (0-100 sliders/inputs)
4. **Results View**: Live leaderboard with stage breakdown

### 9.2 Key Features
- **Share Button**: Copy invite link to clipboard
- **Progress Indicator**: Show voting completion % per stage
- **Real-time Badge**: "Live" indicator on results page
- **Score Validation**: Visual feedback on invalid scores

---

## 10. MVP Scope

### Must Have
- [ ] Create competition with stages
- [ ] Join as participant or guest
- [ ] Weighted voting system (0-100 scores)
- [ ] Live results calculation and display
- [ ] Invite link sharing

### Out of Scope (Future)
- [ ] Export functionality
- [ ] Admin panel
- [ ] Competition closure
- [ ] QR codes
- [ ] Time-bound competitions
