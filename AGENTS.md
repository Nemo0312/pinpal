# PinPal - Agent Development Guide

This file contains essential information for agentic coding agents working on the PinPal (Injection Manager) React Native application.

## Project Overview

PinPal is a privacy-first, offline-only injection tracking app built for both mobile and web platforms. The project follows Domain-Driven Design (DDD) principles with a clean architecture separating business logic from UI and data persistence.

**Tech Stack:** React Native 0.74.3 (mobile), React 18.2.0 (web), TypeScript, Node.js 20, SQLite (mobile), IndexedDB (web), Docker

## Build & Development Commands

### Core Development

```bash
# Start Metro bundler for React Native development
npm start

# Docker-based development (recommended)
docker-compose up metro

# Web development (when web platform is added)
npm run web:start  # (to be implemented)
```

### Testing

```bash
# Run the full Jest suite (react-native preset, no tests yet)

# Run a single test file
npm test -- path/to/file.test.ts

# Watch mode for local development
npm run test:watch
```

### Linting & Formatting

```bash
# Lint TypeScript/JavaScript with ESLint
npm run lint

# Auto-fix lint issues where possible
npm run lint:fix

# Format all files with Prettier
npm run format

# Check formatting without writing changes
npm run format:check

# Project-wide type checking
npm run typecheck
```

### Building

**Note:** Build configuration is minimal. For production builds:

1. Configure React Native build scripts
2. Add platform-specific build commands (iOS/Android)
3. Set up code signing and deployment pipelines

## Code Architecture & Patterns

### Directory Structure

```
src/
├── domain/           # Business logic layer (DDD)
│   ├── injectables/  # Injectable management
│   ├── schedules/    # Injection scheduling
│   ├── injections/   # Injection logging
│   ├── labs/         # Lab/biomarker tracking
│   ├── settings/     # App configuration
│   └── notifications/ # Notification management
├── storage/          # Data persistence layer
│   └── repositories/ # Repository pattern implementations
├── state/            # State management
├── utils/            # Utility functions
└── types/            # Shared type definitions

app/
├── components/       # Reusable UI components
├── screens/          # App screens
├── navigation/       # Navigation setup
├── hooks/            # UI-specific hooks
├── theme/            # Theme definitions
└── App.tsx           # Entry point
```

### Domain-Driven Design Patterns

#### Repository Pattern

All data access follows the repository pattern with interfaces first:

```typescript
// Repository interface (in storage/repositories/)
export interface InjectableRepository {
  create(input: CreateInjectableInput): Promise<Injectable>;
  getById(id: string): Promise<Injectable | null>;
  getAll(): Promise<Injectable[]>;
  update(id: string, updates: Partial<CreateInjectableInput>): Promise<Injectable>;
  delete(id: string): Promise<void>;
}

// Service layer (in domain/)
export class InjectableService {
  constructor(private repo: InjectableRepository) {}

  async createInjectable(input: CreateInjectableInput): Promise<Injectable> {
    return this.repo.create(input);
  }
}
```

#### File Organization per Domain

Each domain module follows this pattern:

- `*.model.ts` - Core entity interfaces
- `*.types.ts` - Input/output types for operations
- `*.service.ts` - Business logic service class
- `index.ts` - Barrel exports for the module

## Code Style Guidelines

### TypeScript Conventions

- **Strict typing**: All functions have explicit return types
- **Interfaces**: Use `interface` for object shapes, `type` for unions/primitives
- **Nullability**: Use explicit `?` for optional properties
- **Imports**: Group imports: 1) React/React Native, 2) Third-party, 3) Internal modules

### Naming Conventions

- **Files**: camelCase (e.g., `injectable.service.ts`)
- **Directories**: kebab-case (e.g., `injectables/`)
- **Interfaces**: PascalCase (e.g., `Injectable`, `CreateInjectableInput`)
- **Methods**: camelCase with verb-noun pattern (e.g., `createInjectable`, `getById`)
- **Variables**: camelCase, descriptive names
- **Constants**: UPPER_SNAKE_CASE for exported constants

### Data Modeling Standards

- **Primary Keys**: Always UUID strings (`id: string`)
- **Timestamps**: ISO-8601 datetime strings (`createdAt`, `updatedAt`)
- **Numeric Values**: Store with explicit units in separate field
- **Optional Fields**: Mark with `?` and handle as `undefined`, not `null`

### Example Domain Entity

```typescript
export interface Injectable {
  id: string; // UUID
  name: string;
  concentrationValue: number; // e.g. 200
  concentrationUnit: string; // e.g. "mg/mL"
  doseUnit: string; // e.g. "mg", "IU"
  notes?: string;
  createdAt: string; // ISO datetime
  updatedAt: string; // ISO datetime
}
```

## Error Handling

### Promise-based Operations

- Always handle both success and error cases
- Use try/catch for async operations
- Return domain-specific error types where appropriate

```typescript
async createInjectable(input: CreateInjectableInput): Promise<Injectable> {
  try {
    return await this.repo.create(input);
  } catch (error) {
    // Log and rethrow with context
    console.error('Failed to create injectable:', error);
    throw new Error('Injectable creation failed');
  }
}
```

## Security & Privacy Requirements

### Data Protection

- **No PII**: Never store personally identifiable information
- **Encryption**: All data at rest must be encrypted (planned feature)
- **Local Only**: No network requests or cloud storage in v1
- **No Analytics**: No tracking or analytics libraries

### Harm Reduction Principles

- Store only factual, user-provided data
- No medical recommendations or interpretations
- No diagnostic logic
- Focus on tracking and logging, not advice

## Development Workflow

### When Adding New Features

1. **Domain First**: Define models, types, and services in `/src/domain/`
2. **Repository Interface**: Create repository interface in `/src/storage/repositories/`
3. **Service Layer**: Implement business logic in service classes
4. **UI Layer**: Create components and screens last
5. **Type Safety**: Ensure all operations are fully typed

### When Modifying Existing Code

1. **Preserve Architecture**: Maintain the domain/storage separation
2. **Follow Patterns**: Use existing naming and organization conventions
3. **Update Types**: Keep type definitions in sync with implementations
4. **Test Thoroughly**: Ensure changes don't break existing functionality

## Database Schema (v1)

The app uses platform-specific storage with an append-only logging approach:

- **Mobile**: SQLite database
- **Web**: IndexedDB with similar structure

### Core Tables

- `injectables` - User-defined injectable templates
- `schedules` - Injection scheduling rules
- `injection_logs` - Immutable injection history
- `labs` - Lab work events
- `biomarkers` - Individual biomarker values
- `notifications` - Local notification tracking
- `settings` - App configuration (single row)

### Key Principles

- **UUIDs** for all primary keys
- **ISO datetime** strings for timestamps
- **Explicit units** for all numeric values
- **Append-only** for audit trails (injection logs)

## Database Layer Implementation

- **Adapter:** `react-native-sqlite-storage` with promise API enabled
- **Fallback:** In-memory adapter for Jest/web until IndexedDB backend ships
- **Entry Point:** `src/storage/database.ts`
  - `getDatabaseClient()` returns a singleton `DatabaseClient`
  - Helpers for filtering (`WhereCondition`), ordering, and migrations
  - Automatic migrations tracked in a `migrations` table (see `MIGRATIONS` array)
- **Tables:** Created via SQL statements that mirror `docs/db_v1.md`
- **Data Access:** Repositories call `DatabaseClient.insert/update/delete/find`
- **UUIDs:** Generated through `src/utils/id.ts` (uses `uuid` with graceful fallback)
- **Timestamps:** Use `nowIsoString()` helper for consistency

### Repository Implementations

- Each file in `src/storage/repositories/` now exports both the **interface** and a concrete `SQLite*Repository`
- Repositories enforce validation before persisting (e.g., schedule/injection guards)
- Tables with boolean columns (settings, schedules) serialize to integers
- Volume summaries automatically recompute from `injection_logs`
- Notification repository handles lifecycle transitions and cascade cleanup

## Configuration Files to Add

When setting up the development environment, add these missing configs:

1. **TypeScript**: `tsconfig.json` with strict mode
2. **ESLint**: `.eslintrc.js` with React Native rules
3. **Prettier**: `.prettierrc` for consistent formatting
4. **Testing**: Jest/Vitest configuration
5. **Metro**: `metro.config.js` for bundling configuration

## Important Notes

- **Early Development**: Many interfaces are defined but implementations are missing
- **Docker Development**: Use `docker-compose up metro` for consistent environment
- **State Management**: Not yet implemented - likely will use Zustand or similar
- **Encryption Layer**: Planned but not yet implemented
- **Platform Specific**: Follow React Native patterns for mobile, React patterns for web
- **Cross-Platform**: Business logic in domain layer works on both platforms

## Testing Commands (When Implemented)

```bash
# Run all tests
npm test

# Run single test file
npm test -- injectable.service.test.ts

# Run tests in watch mode
npm test -- --watch
```

## Development Roadmap (Current Status)

### Phase 1: Foundation Infrastructure (In Progress)

1. **Development Tooling Setup** ✅
   - TypeScript strict mode, ESLint, Prettier, Jest scripts, and CI-ready npm tasks are in place.

2. **Database Layer Implementation** ✅
   - `src/storage/database.ts` opens SQLite (mobile) with automatic migrations and falls back to in-memory storage for tests/web.
   - Shared `DatabaseClient` API supports insert/update/delete/find + query helpers.

3. **Repository Implementation** ✅
   - All repositories in `src/storage/repositories/` now export concrete SQLite-backed classes with validation and timestamp/id helpers.

### Phase 2: Business Logic Layer

- Service layer implementation with proper error handling
- State management: Zustand (chosen)
- Domain validation and business rules
- Transaction management

### Phase 3: Advanced Features

- Local notification system
- Data import/export with encryption
- Cross-platform synchronization (future)

### Technical Decisions Made

- **Database:** react-native-sqlite-storage
- **State Management:** Zustand
- **Testing:** Jest + React Native Testing Library
- **Platform Priority:** Mobile first, web later

Remember: This is a privacy-focused, offline-first application. Always prioritize user privacy and data security in all implementations.
