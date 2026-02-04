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
│   │   ├── ui/                 # Reusable UI components
│   │   │   ├── Button.jsx      # Button with variants and states
│   │   │   ├── Card.jsx        # Content container component
│   │   │   ├── Input.jsx       # Form input with validation
│   │   │   └── Modal.jsx       # Modal dialog with animations
│   │   └── layout/             # Layout components
│   │       ├── Header.js       # Navigation header
│   │       └── Footer.js       # Page footer
│   ├── services/               # API service layer
│   │   ├── competitionService.js  # Competition CRUD operations
│   │   ├── voteService.js      # Voting operations
│   │   └── index.js            # Service exports
│   ├── types/                  # TypeScript/JSDoc type definitions
│   │   ├── competition.js      # Competition types
│   │   ├── stage.js            # Stage types
│   │   ├── vote.js             # Vote types
│   │   └── index.js            # Type exports
│   ├── utils/                  # Utility functions
│   │   ├── helpers.js          # General utilities (debounce, format, etc.)
│   │   └── validation.js       # Input validation functions
│   ├── App.css                 # Global styles
│   ├── App.jsx                 # Main application component
│   ├── index.css               # Global CSS reset and utilities
│   └── main.jsx                # React entry point
├── tests/                      # Test files
│   ├── components/             # Component tests
│   │   ├── Button.test.jsx
│   │   ├── Card.test.jsx
│   │   ├── Input.test.jsx
│   │   ├── Modal.test.jsx
│   │   ├── Header.test.jsx
│   │   └── Footer.test.jsx
│   ├── utils/                  # Utility tests
│   │   ├── helpers.test.js
│   │   └── validation.test.js
│   ├── services/               # Service tests
│   │   ├── competitionService.test.js
│   │   └── voteService.test.js
│   └── setup.js                # Test configuration
├── package.json
├── vite.config.js              # Vite configuration
├── vitest.config.js            # Vitest test configuration
├── eslint.config.js            # ESLint configuration
├── TODO.md                     # Project progress tracking
├── AGENTS.md                   # Development guidelines
└── README.md                   # Project documentation
```

## Features

### Core Functionality
- **Competitive Voting System**: Users can vote on participants across multiple stages
- **Stage-based Scoring**: Configurable stages with weighted averages
- **Real-time Score Calculations**: Automatic score computation as votes are submitted
- **User Join System**: Simple nickname-based participation
- **Rate Limiting**: Prevents vote spam and abuse

### UI Components
- **Button**: Multiple variants (primary, secondary, outline, danger), loading states, icon support
- **Card**: Content containers with headers, images, footers, and hover effects
- **Input**: Form inputs with labels, validation, error messages, and icons
- **Modal**: Accessible dialogs with backdrop click, ESC key handling, and animations
- **Header**: Responsive navigation with mobile menu
- **Footer**: Copyright, links, and social media sections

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
- `joinCompetition(competitionId, nickname)` - Join existing competition
- `leaveCompetition(competitionId)` - Leave a competition
- `updateCompetition(competitionId, data)` - Update competition settings
- `deleteCompetition(competitionId)` - Delete competition (creator only)
- `calculateFinalScores(competitionId)` - Calculate weighted final scores
- `getParticipationStatus(competitionId)` - Check user's participation status

### VoteService
- `submitVote(voteData)` - Submit a new vote with rate limiting
- `deleteVote(voteId)` - Remove existing vote
- `getVotesByCompetition(competitionId, options)` - Get competition votes
- `getUserVotes(userId, competitionId)` - Get user's voting history
- `calculateUserScore(userId, competitionId, stageWeights)` - Calculate user's score
- `calculateAllScores(competitionId, stageWeights)` - Calculate all participants' scores
- `getVotingStatistics(competitionId)` - Get voting analytics
- `hasUserVoted(userId, targetUserId, competitionId, stageId)` - Check voting status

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
