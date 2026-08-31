# Gantt date runtime fix

Fixed `Runtime RangeError: Invalid time value` in `lib/gantt-mapper.ts`.

Cause:
`fallbackEnd()` previously called `toISOString()` on a Date created from an invalid/missing PRMS start date.

The mapper now:
- validates every date before using it;
- rejects empty and .NET `0001-01-01...` default dates;
- never calls `toISOString()` on an invalid Date;
- falls back to the current date when a required start date is malformed;
- preserves valid PRMS dates;
- safely omits invalid optional actual-end dates;
- applies the seven-day fallback from a valid expected start date.

This prevents one malformed PRMS Event/Action record from crashing the entire React Gantt.
