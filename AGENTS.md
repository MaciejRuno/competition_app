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