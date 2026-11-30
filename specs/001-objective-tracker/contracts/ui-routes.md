# Contract: UI Routes and Link Classification

## Routes (React Router)

| Path | Screen | Auth | Spec |
|---|---|---|---|
| `/login` | Email and password sign-in. Works at phone width | public | FR-024 |
| `/` | Redirects to `/objectives` | required | |
| `/objectives` | Overview for the current (or selected) review year: title, rating badge, evidence count, and an "Add objective" button. Query string `?year=<reviewYearId>` | required | FR-002, FR-004, FR-005 |
| `/objectives/new` | Create objective form | required | FR-001 |
| `/objectives/:id` | Objective detail: description, target date, 1–4 rating picker, evidence list (newest first), and "Add evidence" with Link, Screenshot (choose a file, drag and drop, or paste) and Note tabs | required | FR-003, FR-006 to FR-016 |
| `/objectives/:id/edit` | Edit objective | required | FR-003 |
| `/years` | Manage review years (create, rename, edit dates) | required | FR-002, FR-005 |
| `/settings` | Reminders: state badge (active, paused, off or blocked), enable or disable on this device, pause with an optional resume date, send test reminder, list of registered devices. Works at phone width | required | FR-017, FR-020, FR-022, FR-023 |
| `/reminder` | Phone landing screen opened by tapping a notification: "Time to add today's evidence on your laptop", the reminder status, and a link to `/settings`. Works at phone width | required | FR-021, FR-023 |

The app is designed for laptop screens, 1024 px wide and up (FR-025). Only `/login`, `/settings` and `/reminder` must also work on a phone at 360 px wide, with tap targets of at least 44 px. Other screens may simply scroll on a phone.

## `classifyLink(input: string): LinkClassification`

This is a pure function in `src/lib/classifyLink.ts`. Unit tests are the source of truth for its behaviour.

```ts
type LinkClassification =
  | { ok: true; kind: 'jira'; reference: string; url: string }          // reference: "ECOM-1234"
  | { ok: true; kind: 'bitbucket_pr'; reference: string; url: string }  // reference: "web-app PR #482"
  | { ok: true; kind: 'link'; reference: string; url: string }          // reference: hostname
  | { ok: false; error: 'invalid-url' | 'unsupported-scheme' };
```

| Input | Result |
|---|---|
| `https://acme.atlassian.net/browse/ECOM-1234` | jira, `ECOM-1234` |
| `https://acme.atlassian.net/jira/software/projects/ECOM/boards/1?selectedIssue=ECOM-77` | jira, `ECOM-77` |
| `https://jira.internal.example.com/browse/OPS-9` | jira, `OPS-9` |
| `https://bitbucket.org/acme/web-app/pull-requests/482` | bitbucket_pr, `web-app PR #482` |
| `https://bitbucket.org/acme/web-app/pull-requests/482/diff` | bitbucket_pr, `web-app PR #482` |
| `https://git.example.com/projects/WEB/repos/web-app/pull-requests/15/overview` | bitbucket_pr, `web-app PR #15` |
| `https://www.figma.com/file/abc` | link, `www.figma.com` |
| `  https://example.com  ` (whitespace) | trimmed → link |
| `example.com/page` (no scheme) | `https://` is added in front → link |
| `not a url` | error `invalid-url` |
| `ftp://x.com/file`, `javascript:alert(1)` | error `unsupported-scheme` |

The default evidence title is `reference` for Jira and Bitbucket links. For general links, the title field is left empty with the hostname as a placeholder.
