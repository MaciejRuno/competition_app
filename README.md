# Scoring App

A full-stack React-based scoring application with competitive voting system. No authentication or payment required.

## Installation

```bash
npm install
```

## Development

Start the development server with hot module replacement:

```bash
npm run dev
```

## Build

Build for production:

```bash
npm run build
```

## Testing

Run all tests:

```bash
npm test
```

Run tests in watch mode with UI:

```bash
npm run test:ui
```

Generate test coverage:

```bash
npm run test:coverage
```

Run a single test file:

```bash
npm test -- --testPathPattern=your-test-file.test.js
```

## Project Structure

```
scoring-app2/
├── public/                     # Static assets
├── src/                        # Source code
│   ├── components/             # React components
│   │   ├── auth/               # Authentication components
│   │   │   ├── AuthModal.jsx
│   │   │   └── PasswordPromptModal.jsx
│   │   ├── layout/             # Layout components
│   │   │   ├── Header.jsx
│   │   │   ├── Header.module.css
│   │   │   ├── Footer.jsx
│   │   │   └── Footer.module.css
│   │   ├── stages/             # Stage-specific components
│   │   │   ├── BracketViewer.jsx
│   │   │   ├── MatchResultModal.jsx
│   │   │   ├── MatchmakingStageConfig.jsx
│   │   │   ├── RankingInput.jsx
│   │   │   └── RankingStageConfig.jsx
│   │   └── ui/                 # Reusable UI components
│   │       ├── Button.jsx
│   │       ├── Button.module.css
│   │       ├── Card.jsx
│   │       ├── Card.module.css
│   │       ├── Input.jsx
│   │       ├── Input.module.css
│   │       ├── Modal.jsx
│   │       ├── Modal.module.css
│   │       └── WeightSlider.jsx
│   ├── hooks/                  # Custom React hooks
│   │   └── useStorageSync.js
│   ├── pages/                  # Page components
│   │   ├── CompetitionPage.jsx
│   │   ├── CompetitionPage.module.css
│   │   ├── HomePage.jsx
│   │   ├── HomePage.module.css
│   │   ├── ResultsPage.jsx
│   │   └── ResultsPage.module.css
│   ├── services/               # API service layer
│   │   ├── apiClient.js        # HTTP client
│   │   ├── authService.js      # Authentication
│   │   ├── competitionService.js
│   │   ├── index.js            # Service exports
│   │   ├── matchmakingService.js
│   │   ├── scoringService.js
│   │   ├── storageService.js
│   │   ├── voteQueueService.js # Vote queue for rapid voting
│   │   └── voteService.js
│   ├── types/                  # TypeScript/JSDoc type definitions
│   │   ├── competition.js      # Competition types
│   │   ├── index.js            # Type exports
│   │   ├── stage.js            # Stage types (normal, ranking, matchmaking)
│   │   └── vote.js             # Vote types
│   ├── utils/                  # Utility functions
│   │   ├── helpers.js          # General utilities
│   │   └── validation.js       # Input validation
│   ├── App.css                 # Global styles
│   ├── App.jsx                 # Main application component
│   ├── index.css               # Global CSS reset
│   ├── main.jsx                # React entry point
│   └── theme.js                # MUI theme configuration
├── tests/                      # Test files
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── setup.js
├── server/                     # Backend API
│   ├── db.js                   # Database configuration
│   ├── index.js                # Server entry point
│   └── routes/                 # API routes
│       ├── auth.js
│       ├── competitions.js
│       ├── matchmaking.js
│       ├── scores.js
│       └── votes.js
├── CODEBASE_ANALYSIS_REPORT.md # Codebase analysis & refactoring guide
├── TODO.md                     # Project progress tracking
├── AGENTS.md                   # Development guidelines
├── DESIGN.md                   # Architecture design document
├── DESIGN_STAGE_TYPES.md       # Stage types design document
└── README.md                   # Project documentation
```

## Features

### Core Functionality
- **Competitive Voting System**: Users can vote on participants across multiple stages
- **Stage-based Scoring**: Configurable stages with weighted averages
- **Multiple Stage Types**:
  - **Normal**: Standard 0-100 voting between participants
  - **Ranking**: Placement-based scoring (1st, 2nd, 3rd)
  - **Matchmaking**: 1v1 tournament brackets (single elimination, round robin)
- **Real-time Score Calculations**: Automatic score computation as votes are submitted
- **User Join System**: Simple nickname-based participation with optional authentication
- **Rate Limiting**: Prevents vote spam and abuse
- **Vote Queue**: Ensures no votes are lost during rapid voting

### Competition Lifecycle
- **Lobby Mode**: Competitions start in lobby mode allowing participants to join
- **Active Mode**: Creator can start the competition to enable voting
- **Archived Mode**: Competitions can be archived when complete (read-only)
- **Guest Support**: Guests can join with reduced voting weight

### UI Components
- **Button**: Multiple variants (primary, secondary, outline, danger), loading states, icon support
- **Card**: Content containers with headers, images, footers, and hover effects
- **Input**: Form inputs with labels, validation, error messages, and icons
- **Modal**: Accessible dialogs with backdrop click, ESC key handling, and animations
- **Header**: Responsive navigation with mobile menu
- **Footer**: Copyright, links, and social media sections
- **BracketViewer**: Tournament bracket visualization with interactive match recording

### Technical Features
- **CSS Modules**: Scoped component styling
- **Responsive Design**: Mobile-first approach
- **Accessibility**: ARIA labels, keyboard navigation, focus management
- **Error Handling**: Comprehensive error boundaries and user feedback
- **Test Coverage**: Unit tests for components, utilities, and services

## API Services

### CompetitionService
- `getCompetitions(options)` - Fetch all competitions with pagination/filtering
- `getCompetitionById(id)` - Get specific competition details
- `createCompetition(data)` - Create new competition
- `joinCompetition(competitionId, nickname, isGuest, password, registeredUserId)` - Join existing competition
- `leaveCompetition(competitionId)` - Leave a competition
- `updateCompetition(competitionId, data)` - Update competition settings
- `deleteCompetition(competitionId)` - Delete competition (creator only)
- `calculateFinalScores(competitionId)` - Calculate weighted final scores
- `getParticipationStatus(competitionId)` - Check user's participation status
- `startCompetition(competitionId, userId)` - Start competition from lobby mode
- `archiveCompetition(competitionId, userId)` - Archive competition (read-only)

### VoteService
- `submitVote(voteData)` - Submit a new vote with rate limiting
- `deleteVote(voteId)` - Remove existing vote
- `getVotesByCompetition(competitionId, options)` - Get competition votes
- `getUserVotes(userId, competitionId)` - Get user's voting history
- `calculateUserScore(userId, competitionId, stageWeights)` - Calculate user's score
- `calculateAllScores(competitionId, stageWeights)` - Calculate all participants' scores
- `getVotingStatistics(competitionId)` - Get voting analytics
- `hasUserVoted(userId, targetUserId, competitionId, stageId)` - Check voting status

### AuthService
- `register(nickname, password, email)` - Register a new user
- `login(nickname, password)` - Login with credentials
- `logout()` - Logout current user
- `getCurrentUser()` - Get current logged-in user
- `checkNickname(nickname)` - Check if nickname is registered
- `onAuthStateChange(callback)` - Subscribe to auth state changes

### MatchmakingService
- `generateBracket(competitionId, stageId, format)` - Generate tournament bracket
- `getBracket(competitionId, stageId)` - Get bracket data
- `recordMatchResult(competitionId, matchId, result)` - Record match outcome
- `calculatePlacement(matches, participantId, format)` - Calculate tournament placement
- `getTournamentProgress(matches)` - Get tournament completion stats
- `isTournamentComplete(matches, format)` - Check if tournament is finished

### VoteQueueService
- `add(request)` - Add vote to processing queue
- `isPending(stageId, targetId)` - Check if vote is pending
- `subscribe(callback)` - Subscribe to queue status changes
- `retryAll()` - Retry all failed votes
- `clear()` - Clear the queue

## Utility Functions

### Helpers (`src/utils/helpers.js`)
- `debounce(func, wait)` - Limit function execution rate
- `throttle(func, limit)` - Control function call frequency
- `formatScore(score, precision)` - Format scores with decimal precision
- `formatRelativeDate(dateString)` - Human-readable relative dates
- `formatDate(dateString)` - Format dates for display
- `formatLargeNumber(number)` - Compress large numbers (K, M, B)
- `generateId()` - Generate unique identifiers
- `calculateWeightedScore(scores, weights)` - Calculate weighted averages
- `groupBy(array, key)` - Group array items by key
- `shuffleArray(array)` - Randomize array order
- `isEmpty(value)` - Check if value is empty
- `safeJsonParse(jsonString)` - Safe JSON parsing with error handling
- `canVote(userId, userVotes, maxVotes)` - Check voting eligibility

### Validation (`src/utils/validation.js`)
- `isValidEmail(email)` - Email format validation
- `isValidNickname(nickname)` - Nickname format validation (2-20 chars, alphanumeric)
- `isValidScore(score, min, max)` - Score range validation
- `isStrongPassword(password)` - Password strength validation
- `isValidCompetitionName(name)` - Competition name validation (3-100 chars)
- `isValidStageName(name)` - Stage name validation (2-50 chars)
- `validateStageConfig(config)` - Complete stage configuration validation
- `validateVoteData(vote)` - Vote data validation
- `sanitizeInput(input)` - XSS prevention

## Code Style Guidelines

Follow these conventions for code consistency:

### Import Order
1. React imports first
2. Third-party library imports second
3. Local imports last, alphabetically sorted

```jsx
import React from 'react';
import { useState, useEffect } from 'react';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
```

### Naming Conventions
- **Components**: PascalCase (e.g., `UserProfile`, `Scoreboard`)
- **Variables/Functions**: camelCase (e.g., `handleClick`, `userData`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_SCORE`, `API_URL`)
- **Event Handlers**: `handle*` prefix (e.g., `handleSubmit`)
- **Custom Hooks**: `use*` prefix (e.g., `useCompetition`)

### CSS Modules
All component styles use CSS Modules for scoped styling:
- Files named `[ComponentName].module.css`
- BEM naming convention for classes

```css
/* Button.module.css */
.btn { /* base styles */ }
.btn--primary { /* variant styles */ }
.btn__icon { /* element styles */ }
```

## Testing

Components are tested using Vitest and React Testing Library with jsdom environment.

### Test Structure
```javascript
describe('ComponentName', () => {
    it('describes what is being tested', () => {
        // Arrange
        render(<Component {...props} />);
        
        // Act
        fireEvent.click(screen.getByRole('button'));
        
        // Assert
        expect(screen.getByText('Expected')).toBeInTheDocument();
    });
});
```

### Running Tests
- `npm test` - Run all tests in watch mode
- `npm run test:ui` - Run tests with UI
- `npm run test:coverage` - Generate coverage report

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes following code style guidelines
4. Add tests for new functionality
5. Run tests: `npm test`
6. Commit your changes (`git commit -m 'Add amazing feature'`)
7. Push to the branch (`git push origin feature/amazing-feature`)
8. Submit a pull request

### Development Workflow
1. Start development server: `npm run dev`
2. Make changes and see hot reload in action
3. Write tests alongside your code
4. Run linter: `npm run lint`
5. Build for production: `npm run build`

## Technology Stack

- **Framework**: React 19
- **Build Tool**: Vite 7
- **Testing**: Vitest + React Testing Library
- **Linting**: ESLint
- **Styling**: CSS Modules
- **Icons**: Inline SVG

## License

This project is licensed under the MIT License.

## Support

For issues, questions, or contributions, please refer to the project repository or contact the development team.
