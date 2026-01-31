# Injection Manager

## Database Documentation – Version 1 (v1.0)

**Status:** Phase 1 (Offline-Only)  
**Audience:** Developers, future maintainers  
**Storage:** Encrypted local database (SQLite + encryption layer)  
**Sync:** ❌ Not present in v1  
**Accounts:** ❌ Not present in v1

---

## 1. Purpose

This document defines the **Version 1 local database schema** for the Injection Manager application.

The database is designed to:

- Operate **fully offline**
- Store **all data encrypted at rest**
- Support injection scheduling, logging, volume tracking, and lab/biomarker history
- Avoid storing medical advice or interpretation
- Be **sync-ready** for future versions without schema rewrites

---

## 2. Design Principles

### 2.1 Privacy First

- No accounts
- No identifiers beyond local UUIDs
- No analytics or remote storage
- Entire database encrypted

### 2.2 Offline-First

- All features must work with zero network access
- Notifications rely on local scheduling
- No server assumptions

### 2.3 Harm-Reduction Oriented

- Data storage is factual and user-provided
- No recommended doses
- No medical interpretation or diagnosis

### 2.4 Append-Only Where Possible

- Injection logs are immutable
- Historical integrity is preserved
- Safer aggregation and auditing

---

## 3. Identifier & Type Conventions

- **Primary keys:** UUID (string)
- **Foreign keys:** UUID references
- **Dates/times:** ISO-8601 datetime
- **Numeric values:** Stored with explicit units
- **Nullability:** Explicitly defined per field

---

## 4. Core Tables (Phase 1)

### 4.1 injectables

User-defined injectable templates reused across the app.

```
injectables
-----------
id                  UUID (PK)
name                TEXT
concentration_value REAL
concentration_unit  TEXT
dose_unit           TEXT
notes               TEXT (nullable)
created_at          DATETIME
updated_at          DATETIME
```

---

### 4.2 schedules

Defines when injections should occur.

```
schedules
---------
id                  UUID (PK)
injectable_id       UUID (FK → injectables.id)
type                TEXT            // one_time | recurring
start_datetime      DATETIME
recurrence_rule     TEXT (nullable)
reminder_offset_min INTEGER
grace_window_min    INTEGER
is_active           BOOLEAN
created_at          DATETIME
updated_at          DATETIME
```

---

### 4.3 injection_logs

Append-only record of actual injections.

```
injection_logs
--------------
id                  UUID (PK)
injectable_id       UUID (FK → injectables.id)
scheduled_id        UUID (FK → schedules.id, nullable)
timestamp           DATETIME
dose_value          REAL
dose_unit           TEXT
volume_ml           REAL
notes               TEXT (nullable)
created_at          DATETIME
```

---

### 4.4 volume_usage_summary

Pre-aggregated volume totals per injectable.

```
volume_usage_summary
--------------------
injectable_id       UUID (PK, FK → injectables.id)
total_volume_ml     REAL
last_updated        DATETIME
```

---

### 4.5 labs

Tracks lab work events.

```
labs
----
id                  UUID (PK)
lab_name            TEXT
lab_date            DATE
notes               TEXT (nullable)
attachment_uri      TEXT (nullable)
created_at          DATETIME
```

---

### 4.6 biomarkers

Stores individual biomarker values.

```
biomarkers
----------
id                  UUID (PK)
lab_id              UUID (FK → labs.id)
name                TEXT
value               REAL
unit                TEXT
ref_range_min       REAL (nullable)
ref_range_max       REAL (nullable)
created_at          DATETIME
```

---

### 4.7 notifications

Tracks local notification lifecycle.

```
notifications
-------------
id                  UUID (PK)
schedule_id         UUID (FK → schedules.id)
scheduled_time      DATETIME
delivered_time      DATETIME (nullable)
acknowledged_time   DATETIME (nullable)
status              TEXT            // scheduled | delivered | missed
```

---

### 4.8 settings

Single-row application configuration.

```
settings
--------
id                     INTEGER (PK, always = 1)
notifications_enabled  BOOLEAN
biometric_lock         BOOLEAN
export_encrypted       BOOLEAN
created_at             DATETIME
updated_at             DATETIME
```

---

## 5. Relationships Overview

- injectables → schedules (1-to-many)
- injectables → injection_logs (1-to-many)
- schedules → injection_logs (optional)
- labs → biomarkers (1-to-many)
- schedules → notifications (1-to-many)

---

## 6. Explicit Non-Goals (v1)

- User accounts
- Cloud sync
- Social features
- Medical recommendations
- Diagnostic logic
- Server identifiers

---

## 7. Forward Compatibility

The schema is designed so that:

- Sync can be added without modifying existing tables
- Encryption keys can be rotated without schema edits
- Community features remain isolated

---

## 8. Security Considerations

- Entire database encrypted at rest
- No plaintext medical data written to disk
- Push notifications never include sensitive data
- Export operations respect encryption settings

---

## 9. Versioning

- **v1.0** – Initial offline-only schema
- All schema changes must be backward-migratable
