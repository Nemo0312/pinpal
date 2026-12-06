// Imported first in main.tsx, before any module that validates data while loading. Zod's faster
// validators compile code at runtime, which the content security policy forbids; this keeps it
// from even trying.
import { z } from 'zod';

z.config({ jitless: true });
