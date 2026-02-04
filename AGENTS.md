# AGENTS.md for Scoring App

## Project Type
Full-stack React-based scoring application with competitive voting system. No authentication or payment required.

## Build / Test / Lint Commands

### Development
```bash
npm run dev
```

### Build for Production
```bash
npm run build
```

### Run Tests
```bash
npm test
```

### Run a Single Test File
```bash
npm test -- --testPathPattern=your-test-file.test.js
```

### Run Linter
```bash
npm run lint
```

### Type Checking (if applicable)
```bash
npm run typecheck
```

## Code Style Guidelines

### Imports
- Place React imports first
- Place third-party library imports second
- Place local imports last and alphabetically sorted
```jsx
import React from 'react';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import CompetitionService from '@/services/competitionService';
import CompetitionForm from '@/components/CompetitionForm';
import CompetitionTable from '@/components/CompetitionTable';
```

### Naming Conventions
- **Components**: PascalCase with suffix unless helper/utility
  - Valid: `UserProfile`, `Scoreboard`, `StageInput`
  - Invalid: `user-profile`, `scoreBoard`
- **Variables/Functions**: camelCase
- **Constants**: UPPER_SNAKE_CASE
- **Types/Interfaces**: PascalCase (TypeScript)
- **Event Handlers**: `handle*` prefix
- **Custom Hooks**: `use*` prefix

### Code Formatting
```javascript
// Single quotes for JSX and strings
const title = ' Competition Name ';

// Consistent spacing around operators
const total = a + b * c - d / e;

// No trailing spaces
function example() {
    const x = 1;
}

// Multiple arguments per line if needed
function renderUserList(
    users,
    onVote,
    disabled
) {
    return (
        <ul>
            {users.map(user => (
                <li key={user.id}>
                    {user.name}
                </li>
            ))}
        </ul>
    );
}
```

### Component Structure
```jsx
import React, { useEffect, useState } from 'react';

// Types
import type { Competition, Stage, User } from '@/types';

// Styles
import './CompetitionView.css';

// Components
import StageCard from './StageCard';

/**
 * Main competition view component
 * handles stage display, voting, and score calculations
 */
const CompetitionView = ({ competitionId }) => {
    const [competition, setCompetition] = useState(null);
    const [votes, setVotes] = useState({});
    const [selectedStage, setSelectedStage] = useState(null);

    useEffect(() => {
        fetchData();
    }, [competitionId]);

    const handleVote = (voterId, targetUserId, score, stageId) => {
        // Update vote state and recompute scores
    };

    const calculateUserScore = (user, stage) => {
        // Weighted average calculation
    };

    return (
        <div className="competition-view">
            <h1>{competition?.name}</h1>
            {/* Stage cards */}
        </div>
    );
};

export default CompetitionView;
```

### TypeScript Usage (if applicable)
```typescript
interface Vote {
    id: string;
    voterId: string;
    targetUserId?: string;
    stageId: string;
    score: number;
    createdAt: Date;
}

type CompetitionType = 'public' | 'private' | 'tournament';

interface StageConfig {
    id: string;
    name: string;
    weight: number;
    maxScore: number;
    description?: string;
}
```

### React Best Practices
- Always pass `key` prop to lists
- Use `useCallback` for memoizing functions passed to children
- Use `useMemo` for expensive calculations
- Handle side effects in `useEffect`, not in render
- Avoid direct mutation of state/directly modifying props
- Use React hooks at the top level, never inside loops or conditions

### Event Handling
```javascript
const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
        ...prev,
        [name]: value
    }));
};

const handleSubmit = async (e) => {
    e.preventDefault();
    try {
        await createCompetition(formData);
        navigate('/competitions');
    } catch (error) {
        console.error('Creation failed:', error);
    }
};
```

### Error Handling
```javascript
try {
    const voted = await voteOnUser(voterId, targetUserId, score, stageId);
    setVotes(prev => ({
        ...prev,
        [stageId]: voted
    }));
} catch (error) {
    // Log error to system
    console.error('Vote failed:', error);
    
    // Show user-friendly error
    setStatus(prev => ({
        ...prev,
        error: 'Failed to submit vote. Please try again.'
    }));
}
```

### State Management Patterns
```javascript
// Local state for component-specific data
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

// Derived state for calculations
const sortedUsers = useMemo(() => {
    return users.sort((a, b) => b.finalScore - a.finalScore);
}, [users]);

// Lifted state for shared data
const handleUpdateScore = (userId, newScore) => {
    setUpdatedScores(prev => ({
        ...prev,
        [userId]: newScore
    }));
};
```

### CSS Modules / Scoped Styles
```css
/* CompetitionView.css */
.competition-view {
    max-width: 1200px;
    margin: 0 auto;
    padding: 20px;
}

.stage-card {
    background: white;
    border-radius: 8px;
    padding: 16px;
    margin-bottom: 16px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.stage-card:hover {
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

/* Media queries for responsive design */
@media (max-width: 768px) {
    .stage-card {
        padding: 12px;
    }
}
```

### API Service Structure
```javascript
class CompetitionService {
    static async getCompetition(id) {
        // API call with error handling
    }

    static async getAllCompetitions() {
        // Pagination, error handling
    }

    static async createCompetition(data) {
        // Validation, API call
    }

    static async joinCompetition(competitionId, nickname) {
        // Check existing users, return user or guest
    }

    static async submitVote(voteData) {
        // Rate limiting, duplicate prevention
    }
}

export default CompetitionService;
```

### Styling Guidelines
- Use semantic CSS classes
- Avoid inline styles
- Use flexbox and grid for layouts
- Set explicit widths, margins, and padding where needed
- Maintain consistent spacing (8px grid system)
- Ensure responsive design for mobile and desktop

### Testing Guidelines
```javascript
// Component tests
describe('CompetitionView', () => {
    it('renders competition title', () => {
        const { getByText } = render(<CompetitionView competitionId="123" />);
        expect(getByText(mockCompetition.name)).toBeInTheDocument();
    });

    it('calculates weighted scores correctly', () => {
        const { container } = render(<CompetitionView {...props} />);
        expect(container).toHaveTextContent('Final Score');
    });
});

// Service tests
describe('CompetitionService', () => {
    it('calculates weighted average across stages', () => {
        const result = CompetitionService.calculateFinalScore(
            stageScores,
            stageWeights
        );
        expect(result).toBeCloseTo(expected);
    });
});
```

## Deployment Notes
- Frontend can be served with Vite or create-react-app
- Consider adding HTTPS for production
- If using localStorage, handle quota exceeded errors
- Disable caching for voting operations
- Provide export functionality for competition results

## Database Schema (in-memory representation)
```javascript
{
    id: 'uuid',
    name: string,
    description: string,
    stages: [
        {
            id: 'uuid',
            name: string,
            weight: number,
            maxScore: number,
            results: {
                targetUserId: averageScore
            }
        }
    ],
    users: [
        {
            id: 'uuid',
            nickname: string,
            joinedAt: Date,
            votes: {
                [voterId]: [scores]
            }
        }
    ],
    createdBy: string,
    createdAt: Date
}
```

## Performance Considerations
- Filter users/stages before rendering
- Use virtual scrolling for large user lists
- Debounce rapid voting operations
- Cache computed scores to avoid recalculation on re-renders
- Lazy load images if user avatars are added

### Context Management Strategies

**1. Work Incrementally**
- Make one focused change at a time
- Don't read entire large files at once
- Process files section by section if they're large

**2. Targeted Search**
- Use `glob` and `grep` to find specific files/sections first
- Read only the relevant files, not the whole project
- Example: `grep` to find where a function is used, then read only that function

**3. Use Explore Agents**
- Delegate large codebase exploration tasks to explore agents
- Give them clear, specific instructions
- They return focused information in smaller chunks

**4. Context Awareness**
- Remember what you've read in current session
- Don't re-read files unnecessarily
- Save context by closing sessions or using new sessions for different tasks

**5. Focused Editing**
- Make minimal, targeted changes
- Avoid adding excessive comments or explanations while working
- Separate context-heavy planning from execution

**6. Review Before Writing**
- Always read relevant files before editing them
- Use `git diff` to see exactly what's changing
- Don't guess what a file contains - verify first

**7. Session Management**
- Start small - tackle one feature/bug at a time
- Resume with fresh context for large refactors
- Use separate sessions for different code areas

### Practical Workflow

1. **Search** → Find exact location
2. **Read** → Targeted file reading only what's needed
3. **Plan** → Break into tiny steps
4. **Edit** → Make single change
5. **Commit** → Save progress (when ready)

### Task Management

**1. Use todo.md File**
- Create and maintain a todo.md file to track current progress
- List tasks at the top, check off completed items
- Keep the task list simple and actionable

**2. TODO.md Workflow**
- When working on tasks from `TODO.md`:
  - Commit changes after completing each section/task
  - Keep `TODO.md` updated by marking tasks as done after committing
  - Use descriptive commit messages that reference the task being completed

**3. One Task at a Time**
- Work on exactly one task from todo.md per session
- Complete the task fully before moving to the next
- Don't multitask or switch between unrelated tasks

**4. Git Commits**
- Commit changes to git with short, descriptive messages
- Keep commit messages one to two sentences focused on the "why" rather than "what"
- Example: "Add user authentication flow" or "Fix voting calculation bug"
- Use `git status`, `git diff`, and `git log` before committing to review changes
- Only commit when explicitly asked - never proactively commit without permission
- Never force push to main/master unless requested - avoid git rebase during regular development

## User Communication Guidelines

### When to Ask for Opinion or Approval

Always consult the user and ask for their opinion and approval in the following situations:

**1. Ambiguous Requirements**
- When requirements are unclear or can be interpreted in multiple ways
- When the user's request lacks sufficient detail to proceed confidently
- Example: "Should the voting system allow users to vote for themselves?"

**2. Significant Implementation Decisions**
- When choosing between different architectural approaches
- When selecting third-party libraries or frameworks
- When making decisions that affect the overall project structure
- Example: "Should we use Context API or Redux for state management?"

**3. UI/UX Design Choices**
- When designing new user interfaces or workflows
- When making changes to existing visual designs
- When the design significantly impacts user experience
- Example: "Should we display scores in a table or a card layout?"

**4. Breaking Changes**
- When modifications may affect existing functionality
- When changes could break existing tests or data formats
- When removing or deprecating existing features
- Example: "This change will require updating all existing competitions. Should we proceed?"

**5. Performance vs. Simplicity Trade-offs**
- When optimization comes at the cost of code complexity
- When choosing between quick fixes and proper solutions
- Example: "We can optimize this now with caching, but it adds complexity. Should we do it?"

**6. Security-Related Decisions**
- When handling sensitive data or authentication
- When implementing access controls or permissions
- Example: "Should guest users be able to see all competition results?"

### How to Ask

When asking for user input:

1. **Present the Context**
   - Briefly explain the situation
   - Describe the options being considered

2. **Explain the Trade-offs**
   - List pros and cons of each option
   - Highlight potential risks or impacts

3. **Provide a Recommendation**
   - State your preferred approach if you have one
   - Explain why you recommend it

4. **Wait for Approval**
   - Do not proceed until you receive clear direction
   - If the user is unavailable, document the decision point

### Example Communication

```
I'm about to implement the voting feature and need your input on the scoring calculation:

Option A: Simple average of all votes
  - Pros: Easy to understand, straightforward implementation
  - Cons: One extreme vote can significantly impact results

Option B: Weighted average with outlier removal
  - Pros: More robust results, less susceptible to manipulation
  - Cons: More complex, harder for users to understand

My recommendation: Option A for now since it's simpler and we can enhance it later.

What would you prefer?
```