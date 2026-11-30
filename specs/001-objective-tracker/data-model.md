# Data Model: Annual Review Objective Tracker

**Feature**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

All tables live in the Supabase Postgres `public` schema. Every table has `user_id uuid not null references auth.users(id) on delete cascade` and **Row Level Security turned on**, with one policy for all operations: `user_id = auth.uid()`. Timestamps are `timestamptz`, and `updated_at` is maintained by a shared trigger.

```text
auth.users ─1──*─ review_years ─1──*─ objectives ─1──*─ evidence_items
     │                                                   (image files in Storage bucket `evidence`)
     ├─1──1─ reminder_settings
     └─1──*─ push_subscriptions
reminder_runs (system table, no user_id, service-role access only)
```

---

## review_years

A review period that groups objectives (FR-002, FR-005).

| Field | Type | Rules |
|---|---|---|
| id | uuid PK | default `gen_random_uuid()` |
| user_id | uuid FK | owner |
| name | text | required, 1–40 characters, e.g. `2026/27`; unique per user |
| starts_on | date | required |
| ends_on | date | required, must be after `starts_on` |
| created_at / updated_at | timestamptz | |

- **Current year** (worked out on the client, R10): the year whose range contains today. If none does, the year with the latest `starts_on`.
- Ranges for the same user should not overlap. The client checks this, and a Postgres exclusion constraint on `daterange(starts_on, ends_on, '[]')` per `user_id` enforces it.

## objectives

(FR-001 to FR-004, FR-014 to FR-016)

| Field | Type | Rules |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | owner |
| review_year_id | uuid FK → review_years(id) on delete cascade | required |
| title | text | required, 1–200 characters, trimmed |
| description | text | optional, up to 5,000 characters |
| target_date | date | optional |
| rating | smallint | nullable. `null` = "Not yet rated", otherwise `check (rating between 1 and 4)` |
| rating_updated_at | timestamptz | nullable. Set by a trigger whenever `rating` changes (FR-016) |
| position | integer | sort order in the overview. Defaults to append at the end |
| created_at / updated_at | timestamptz | |

**Rating labels** (FR-015) are a constant on the client, not stored:

| Value | Label |
|---|---|
| null | Not yet rated |
| 1 | Not started |
| 2 | In progress |
| 3 | Achieved |
| 4 | Exceeded |

**Overview query** (FR-004): the `objective_overview` view returns the objective's columns plus `evidence_count` (a `count(*)` over `evidence_items`). The view is declared with `security_invoker = true` so that RLS applies.

**Delete** (FR-003): deleting an objective cascades to its `evidence_items` rows. Image files in Storage are removed by the client before the row is deleted. A Storage cleanup step in the delete flow lists and removes everything under the prefix `{user_id}/{objective_id}/`.

## evidence_items

(FR-006 to FR-013)

| Field | Type | Rules |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | owner |
| objective_id | uuid FK → objectives(id) on delete cascade | required |
| kind | text | `check (kind in ('jira','bitbucket_pr','link','image','note'))` |
| title | text | required, 1–200 characters. Pre-filled from `classifyLink` reference for links |
| description | text | optional, up to 5,000 characters |
| url | text | required when kind is `jira`, `bitbucket_pr` or `link`, otherwise null. Must be http/https |
| note_body | text | required when kind is `note`, up to 10,000 characters, otherwise null |
| image_path | text | required when kind is `image`, otherwise null. Storage object path |
| thumb_path | text | optional when kind is `image`, otherwise null |
| image_width / image_height | integer | optional, used to lay out without jumping |
| created_at / updated_at | timestamptz | `created_at` is the "date added" shown in the UI (FR-009) |

- A table `check` constraint enforces which content field is required for each kind.
- Items are listed in `created_at desc` order, newest first (US2 scenario 6).
- **Duplicate link warning** (edge case): before inserting, the client queries `evidence_items` where `objective_id = ? and url = ?`. If a row exists, the user is asked to confirm. There's no unique constraint, because the duplicate is allowed once confirmed.
- **Kind is re-derived** when a link is edited, by running `classifyLink` again.

### Storage: bucket `evidence` (private)

- Object paths: `{user_id}/{objective_id}/{evidence_id}.{jpg|png|webp|gif}` and `{user_id}/{objective_id}/{evidence_id}.thumb.webp`
- Storage RLS: `(storage.foldername(name))[1] = auth.uid()::text` for select, insert, update and delete.
- Bucket settings: `file_size_limit = 10MB`, allowed MIME types `image/png, image/jpeg, image/gif, image/webp`. HEIC is converted on the client before upload (R5).

## reminder_settings

One row per user (FR-017, FR-020, FR-023).

| Field | Type | Rules |
|---|---|---|
| user_id | uuid PK/FK | owner |
| paused | boolean | default false |
| paused_until | date | optional. If set, reminders resume automatically after this date |
| updated_at | timestamptz | |

**Effective state** (shown in the UI, FR-023):

```text
blocked  ← the browser's Notification.permission is 'denied' (client-side check)
off      ← this device has no push_subscriptions row
paused   ← reminder_settings.paused = true AND (paused_until IS NULL OR paused_until >= today London)
           (a user with no reminder_settings row counts as not paused)
active   ← otherwise
```

Transitions: `off → active` (enable on device) · `active ↔ paused` (pause/resume, which applies to every device) · `active/paused → off` (disable on device, or subscription expired/410) · `* → blocked` (OS permission revoked).

## push_subscriptions

One row per opted-in device (multi-device edge case).

| Field | Type | Rules |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | owner |
| endpoint | text | required, **unique** (re-subscribing upserts on endpoint) |
| p256dh | text | required, from `PushSubscription.toJSON().keys` |
| auth | text | required |
| device_label | text | optional, e.g. "Android – Chrome" from the user agent, for the settings list |
| created_at | timestamptz | |
| last_success_at | timestamptz | updated by the send function |
| failure_count | integer | default 0. The row is deleted on 404/410, or after 5 failures in a row |

## reminder_runs (system)

Stops the same day being sent twice (R4).

| Field | Type | Rules |
|---|---|---|
| run_date | date PK | London local date |
| started_at | timestamptz | |
| sent_count / failed_count | integer | |

RLS is on with **no** policies, so only the service role (Edge Function) can read or write it.

## Validation (client-side zod mirrors DB constraints)

- `ObjectiveInput`: title 1–200 (trimmed), description up to 5,000, targetDate an optional ISO date.
- `RatingInput`: `null | 1 | 2 | 3 | 4`.
- `LinkEvidenceInput`: url (http/https, valid URL), title 1–200, description up to 5,000.
- `NoteEvidenceInput`: title 1–200, body 1–10,000.
- `ImageEvidenceInput`: file of type png/jpeg/gif/webp/heic/heif and **10 MB or less before compression** (FR-010), title 1–200.
- `ReviewYearInput`: name 1–40, startsOn < endsOn.
