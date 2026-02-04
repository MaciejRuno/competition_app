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
├── public/
├── src/
│   ├── components/       # React components
│   │   ├── ui/           # Reusable UI components (Button, Card, Input, Modal)
│   │   └── layout/       # Layout components (Header, Footer)
│   ├── services/         # API service layer (CompetitionService, VoteService)
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions and helpers
│   ├── App.css           # Global styles
│   ├── App.jsx           # Main application component
│   ├── index.css         # Global CSS reset and utilities
│   └── main.jsx          # React entry point
├── tests/                # Test files
├── package.json
├── vite.config.js
├── vitest.config.js
├── TODO.md
├── AGENTS.md
└── README.md
```

## Features

- Competitive voting system
- Stage-based scoring with weighted averages
- Real-time score calculations
- User join system with nicknames
- Responsive design with CSS Modules
- Comprehensive test coverage

## Code Style Guidelines

Follow these conventions for code consistency:

- Imports order: React → libraries → local imports
- Components: PascalCase
- Variables/Functions: camelCase
- Constants: UPPER_SNAKE_CASE
- Type definitions: PascalCase
- Use JSDoc comments for public functions

## Testing

Components are tested using Vitest and React Testing Library. Mocking is handled automatically with jsdom environment.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes following code style guidelines
4. Run tests: `npm test`
5. Submit a pull request