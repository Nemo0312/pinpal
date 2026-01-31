# Backend Integration Guide

This document explains how the PinPal backend layers fit together and how frontend code should interact with them. It focuses on the domain services and state stores that provide stable APIs.

## Quick Start

The main integration surface is the domain services backed by SQLite repositories. For UI usage, prefer calling the Zustand stores in `src/state/` (these already wire services + repositories).

High-level flow:

1. Create repositories (SQLite-backed).
2. Create services from repositories.
3. Use services directly or through Zustand stores.

## Backend Feature List

Current backend features:

- Injectable templates: create/read/update/delete with validation and timestamps.
- Injection logging: append-only injection log entries with filtering by injectable and date range.
- Schedule management: recurring/one-time schedules with active flag and reminder offsets.
- Notification tracking: schedule, deliver, acknowledge, miss, and cleanup by schedule.
- Volume usage summaries: recompute totals from injection logs per injectable.
- Lab tracking: lab events + biomarker entries with reference ranges.
- Settings: single-row app configuration with defaults and updates.
- Repository pattern: consistent CRUD interfaces across domains.
- SQLite migrations: schema setup, indexes, and foreign key enforcement.
- In-memory fallback: non-SQLite runtime for tests and future web.
- Domain validation: consistent `ValidationError` across services.
- Storage error handling: repository failures wrapped as `StorageError`.

Potential future backend features:

- Encryption layer for data at rest (key management + rotation).
- Data export/import with encryption and schema versioning.
- Background scheduling engine for notification generation.
- State persistence and hydration with retry policies.
- Advanced querying: pagination, full-text search, and filters.
- Analytics-free usage insights (local-only summaries).
- Audit trails and soft delete for non-append-only tables.
- Sync-ready change log tables for future offline sync.
- Cross-platform IndexedDB backend for web.
- Schema diagnostics and migration health checks.

## Layers and Responsibilities

### Domain Layer (`src/domain/`)

Purpose: Business logic, validation rules, and errors.

- **Models**: `*.model.ts`
- **Types**: `*.types.ts`
- **Services**: `*.service.ts`

Services validate inputs and wrap storage errors into `StorageError` or `ValidationError` from `src/domain/errors.ts`.

### Storage Layer (`src/storage/`)

Purpose: Data persistence and database operations.

- `src/storage/database.ts` provides the `DatabaseClient` abstraction and migrations.
- `src/storage/repositories/*Repo.ts` implement the repository interfaces and SQLite-backed persistence.
- In-memory fallback is used when SQLite is unavailable (tests/web).

### State Layer (`src/state/`)

Purpose: UI-ready state management with Zustand, using domain services behind the scenes.

If you are working on UI screens, prefer state stores for CRUD and data selection. If you need low-level control, use services directly.

## Database and Migrations

Database schema is defined in `src/storage/database.ts` and documented in `docs/db_v1.md`.

The `MIGRATIONS` array runs in order. Each migration has a unique ID and is recorded in a `migrations` table.

Tables:

- `injectables`
- `schedules`
- `injection_logs`
- `volume_usage_summary`
- `labs`
- `biomarkers`
- `notifications`
- `settings`

Indexes and foreign keys are created in migration `002_constraints_indexes` to improve performance and data integrity.

## Error Handling

Services throw:

- `ValidationError` when inputs are invalid.
- `StorageError` when repository/database access fails.

Frontend should catch these errors and present user-friendly messages.

## Domain Services and APIs

Below is a reference for each domain service. Parameters and return types are defined in the corresponding `*.types.ts` files.

### InjectableService

File: `src/domain/injectables/injectable.service.ts`

Methods:

- `createInjectable(input)`
- `listInjectables()`
- `getInjectable(id)`
- `updateInjectable(id, updates)`
- `deleteInjectable(id)`

Validation:

- `name` non-empty
- `concentrationValue > 0`
- `concentrationUnit` non-empty
- `doseUnit` non-empty

### ScheduleService

File: `src/domain/schedules/schedule.service.ts`

Methods:

- `createSchedule(input)`
- `getSchedule(id)`
- `listSchedulesForInjectable(injectableId)`
- `listActiveSchedules()`
- `updateSchedule(id, updates)`
- `deleteSchedule(id)`

Validation:

- `injectableId` required
- `type` required (`one_time | recurring`)
- `startDatetime` required
- `reminderOffsetMin >= 0`
- `graceWindowMin >= 0`
- `recurring` schedules require `recurrenceRule`

### InjectionService

File: `src/domain/injections/injection.service.ts`

Methods:

- `logInjection(input)`
- `getInjection(id)`
- `listInjectionsForInjectable(injectableId, from?, to?)`
- `listAllInjections(from?, to?)`

Validation:

- `injectableId` required
- `timestamp` required
- `doseUnit` non-empty
- `doseValue > 0`
- `volumeMl > 0`

Filtering behavior:

- If `from` and `to` are provided, between filter is applied.
- If only one bound is provided, `>= from` or `<= to` is used.

### VolumeUsageService

File: `src/domain/injections/volumeUsage.service.ts`

Methods:

- `getUsage(injectableId)`
- `recomputeUsage(injectableId)`

### LabService

File: `src/domain/labs/lab.service.ts`

Methods:

- `createLab(input)`
- `addBiomarker(input)`
- `getLabs()`
- `getBiomarkersForLab(labId)`
- `deleteLab(id)`

Validation:

- Lab: `labName` non-empty, `labDate` non-empty
- Biomarker: `labId` required, `name` non-empty, `unit` non-empty, `value` finite, reference range valid

### NotificationService

File: `src/domain/notifications/notification.service.ts`

Methods:

- `scheduleNotification(input)`
- `markDelivered(id, deliveredTime)`
- `markAcknowledged(id, acknowledgedTime)`
- `markMissed(id)`
- `getForSchedule(scheduleId)`
- `deleteForSchedule(scheduleId)`

Validation:

- `scheduleId` required
- `scheduledTime` non-empty
- `deliveredTime` non-empty
- `acknowledgedTime` non-empty

### SettingsService

File: `src/domain/settings/settings.service.ts`

Methods:

- `getSettings()`
- `updateSettings(updates)`

Initialization:

- `getSettings()` will auto-initialize the single-row settings record if missing.

## State Stores (Zustand)

State stores live in `src/state/` and should be the primary UI integration surface.

Stores:

- `injectableStore.ts`
- `scheduleStore.ts`
- `injectionStore.ts`
- `labStore.ts`
- `notificationStore.ts`
- `settingsStore.ts`

Each store typically exposes:

- collection state (arrays)
- loading and error flags
- async actions that call the domain services

If you need to know exact APIs for a store, open its file to see the exported hook and actions.

## Example Integration (Service)

```ts
import { SQLiteInjectableRepository } from '../storage/repositories/injectableRepo';
import { InjectableService } from '../domain/injectables/injectable.service';

const repo = new SQLiteInjectableRepository();
const service = new InjectableService(repo);

const created = await service.createInjectable({
  name: 'Test',
  concentrationValue: 200,
  concentrationUnit: 'mg/mL',
  doseUnit: 'mg',
});
```

## Example Integration (Store)

```ts
import { useInjectableStore } from '../state/injectableStore';

const injectables = useInjectableStore((state) => state.injectables);
const createInjectable = useInjectableStore((state) => state.createInjectable);

await createInjectable({
  name: 'Test',
  concentrationValue: 200,
  concentrationUnit: 'mg/mL',
  doseUnit: 'mg',
});
```

## Testing the Backend

- Unit tests for validation and errors: `src/domain/__tests__/service.validation.test.ts`
- Repository tests: `src/storage/__tests__/repositories.test.ts`
- Service integration tests: `src/domain/__tests__/service.integration.test.ts`

Commands:

```bash
npm test
npm test -- src/storage/__tests__/repositories.test.ts
npm test -- src/domain/__tests__/service.integration.test.ts
```
