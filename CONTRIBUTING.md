# Contributing to Code Feng-Shui

Thank you for your interest in contributing. This document outlines how to participate effectively.

## Commit Message Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/). Each commit message must have a type prefix:

- `feat:` A new feature
- `fix:` A bug fix
- `docs:` Documentation changes (README, guides, examples)
- `chore:` Build process, dependency updates, CI/CD configuration
- `refactor:` Code refactoring without feature changes
- `perf:` Performance improvements
- `test:` Test additions or modifications

Examples:
```
feat: add Bagua compass component
fix: correct score calculation for cyclomatic complexity
docs: update ARCHITECTURE.md with data flow diagram
chore: upgrade Vite to 5.0
```

## Pull Request Size Limit

Keep pull requests focused and manageable:

- A single PR should contain **fewer than 400 lines of changes** (including tests)
- If your work exceeds this, split it into multiple PRs
- Aim for clear, logical commits with descriptive messages

This keeps reviews efficient and makes it easier to identify regressions.

## Development Setup

### Prerequisites
- Node.js 20+ (matches `engines.node` in `package.json` and the version pinned in CI)
- npm

### Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Run tests with coverage (what CI actually gates on)
npm run test:coverage

# Run end-to-end smoke test
npm run test:e2e

# Lint code
npm run lint

# Type check
npm run typecheck

# Build for production
npm run build
```

## CI Pipeline

All pull requests must pass four gates before merging:

1. **Lint** (`npm run lint`) - ESLint style checks
2. **Type Check** (`npm run typecheck`) - TypeScript strict mode validation
3. **Unit Tests** (`npm run test:coverage`) - Vitest test suite with the `packages/engine/src/**` coverage threshold (85% lines) enforced
4. **Build** (`npm run build`) - Production build and bundle size validation

All four gates must be green. If any gate fails, the PR cannot be merged.

## Code Style

- Follow ESLint configuration in the repository
- Use TypeScript strict mode (`strict: true`)
- See `docs/BRAND.md` for language tone and visual conventions

For code in `packages/engine/`:
- Must be pure functions (no side effects)
- Cannot import from DOM, React, or network APIs
- Input and output must be plain objects (serializable)

## Before Submitting a PR

1. Create a feature branch from `main`
2. Make your changes in focused commits
3. Run the full test suite: `npm run lint && npm run typecheck && npm run test:coverage && npm run build`
4. Ensure your PR is under 400 lines
5. Write a clear PR description explaining what and why

## Questions?

Open an issue for questions or discussion. We're here to help.
