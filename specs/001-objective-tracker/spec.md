# Feature Specification: Annual Review Objective Tracker

**Feature Branch**: `001-objective-tracker`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "Build an annual work review objective tracker web app where you can add review objectives. The review objectives should have the ability to house evidence (e.g. Jira ticket links, Bitbucket pull requests, screenshots etc) that goes toward proving that objective was met. The web app should send a push notification to my phone every work day at 2pm as a reminder to update the objectives with evidence. The user should be able to rate the objective out of 4 in terms of current progression"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and manage review objectives (Priority: P1)

As an employee preparing for my annual review, I want to record my review objectives for the current review year in one place so that I always know what I am working towards and can see them all at a glance.

**Why this priority**: Objectives are the foundation of the app. Without them there is nothing to attach evidence to, rate, or be reminded about.

**Independent Test**: Can be fully tested by creating, viewing, editing and deleting objectives for a review year, and delivers value as a single list of annual objectives.

**Acceptance Scenarios**:

1. **Given** I have no objectives for the current review year, **When** I add an objective with a title and description, **Then** it appears in my objectives list for that year.
2. **Given** an existing objective, **When** I edit its title, description or target date, **Then** the changes are saved and shown immediately.
3. **Given** an existing objective, **When** I choose to delete it and confirm, **Then** it and all of its evidence are removed from the list.
4. **Given** I have objectives in a previous review year, **When** I switch to that year, **Then** I see that year's objectives, evidence and ratings unchanged.

---

### User Story 2 - Attach evidence to an objective (Priority: P1)

As an employee, I want to attach evidence to each objective — links to Jira tickets, Bitbucket pull requests, other web links, screenshots and written notes — so that when my review arrives I can show exactly how I met each objective.

**Why this priority**: Gathering evidence is the core reason for the app; it turns a list of goals into a record that supports the review conversation.

**Independent Test**: Can be tested by adding each evidence type to an objective and confirming it is stored, displayed and openable from that objective.

**Acceptance Scenarios**:

1. **Given** an objective, **When** I add a link to a Jira ticket, **Then** the evidence is saved against that objective, labelled as a Jira ticket, and opens the ticket when selected.
2. **Given** an objective, **When** I add a link to a Bitbucket pull request, **Then** the evidence is saved and labelled as a pull request.
3. **Given** an objective, **When** I add a screenshot from my laptop (by choosing a file, dragging and dropping it, or pasting it from the clipboard), **Then** a preview is shown on the objective and I can open it full size.
4. **Given** an objective, **When** I add a written note describing an achievement (e.g. positive feedback received), **Then** the note is saved as evidence.
5. **Given** a piece of evidence, **When** I edit its title/description or delete it, **Then** the change is reflected on the objective.
6. **Given** an objective with several pieces of evidence, **When** I view it, **Then** evidence is listed newest first with the date each item was added.

---

### User Story 3 - Rate progress on each objective out of 4 (Priority: P2)

As an employee, I want to rate each objective on a 1–4 scale for how far I have progressed so that I can see at a glance which objectives need more attention before my review.

**Why this priority**: Rating adds self-assessment and prioritisation, but the app still has value as an evidence store without it.

**Independent Test**: Can be tested by setting and changing the rating on an objective and confirming it is shown in the objective detail and in the overview list.

**Acceptance Scenarios**:

1. **Given** a newly created objective, **When** I view it, **Then** it shows as "Not yet rated".
2. **Given** an objective, **When** I select a rating from 1 to 4, **Then** the rating and its label are saved and shown on the objective and in the overview list.
3. **Given** a rated objective, **When** I change the rating, **Then** the new rating replaces the old one and the date of the change is recorded.
4. **Given** several objectives, **When** I view the overview, **Then** I can see each objective's current rating and how many pieces of evidence it has.

---

### User Story 4 - Daily work-day reminder on my phone (Priority: P2)

As an employee, I want a push notification on my phone at 2pm every work day reminding me to add evidence so that I build up my evidence continuously rather than scrambling before my review.

**Why this priority**: The reminder drives the habit that makes the evidence record complete, but it depends on objectives and evidence existing first.

**Independent Test**: Can be tested by enabling notifications on an Android phone and confirming a reminder arrives at 2pm on a weekday, does not arrive on a weekend, and opens the reminder screen when tapped.

**Acceptance Scenarios**:

1. **Given** I have not yet enabled reminders, **When** I open the app once on my phone, sign in and choose to enable reminders, **Then** I am asked for notification permission and, once granted, my phone is registered for reminders. This is a one-off setup; I do not need to use the phone for anything else.
2. **Given** reminders are enabled, **When** it is 2:00pm on a Monday to Friday (UK time), **Then** my phone receives a notification reminding me to update my objectives with evidence.
3. **Given** reminders are enabled, **When** it is a Saturday or Sunday, **Then** no reminder is sent.
4. **Given** I receive a reminder, **When** I tap it, **Then** the phone opens the app's reminder screen, which prompts me to add today's evidence on my laptop and shows whether reminders are active.
5. **Given** reminders are enabled, **When** I pause or turn off reminders (e.g. while on annual leave), **Then** no reminders are sent until I turn them back on.
6. **Given** reminders are enabled, **When** I tap "send test reminder", **Then** a reminder arrives on my phone within a minute so I can confirm the setup works.

---

### Edge Cases

- **Invalid link**: If an evidence link is not a valid web address, the user is told and the evidence is not saved.
- **Unrecognised link**: Links that are not Jira or Bitbucket are still accepted and labelled as a general link.
- **Oversized or unsupported upload**: Screenshots larger than the size limit or in unsupported formats are rejected with a clear message stating the limit and accepted formats.
- **Deleting an objective with evidence**: The user is warned how many evidence items will also be deleted before confirming.
- **Phone offline at 2pm**: The reminder is delivered when the phone reconnects; reminders that are more than 4 hours old are not delivered so the user never receives a pile of old reminders.
- **Notification permission denied or revoked**: The app shows that reminders are not active and explains how to re-enable them.
- **Multiple devices**: If reminders are enabled on more than one device, each enabled device receives the reminder.
- **Clock changes (BST/GMT)**: Reminders continue to arrive at 2pm local UK time either side of a clock change.
- **No objectives yet**: The reminder still arrives as normal; the user adds their first objective on the laptop.
- **Duplicate evidence**: Adding the same link twice to the same objective warns the user but allows it if they confirm.

## Requirements *(mandatory)*

### Functional Requirements

**Objectives**

- **FR-001**: Users MUST be able to create an objective with a title (required), description (optional) and target/due date (optional).
- **FR-002**: Each objective MUST belong to a review year; the current review year MUST be selected by default.
- **FR-003**: Users MUST be able to edit and delete objectives; deletion MUST require confirmation.
- **FR-004**: Users MUST be able to view all objectives for a review year in an overview showing title, current rating and evidence count.
- **FR-005**: Users MUST be able to switch between review years to view past years' objectives, which remain available and unchanged.

**Evidence**

- **FR-006**: Users MUST be able to attach any number of evidence items to an objective.
- **FR-007**: The system MUST support these evidence types: web link, uploaded image (screenshot), and written note.
- **FR-008**: The system MUST automatically recognise and label links to Jira tickets and Bitbucket pull requests; all other links MUST be labelled as a general link.
- **FR-009**: Each evidence item MUST have a title (pre-filled where possible, e.g. from the ticket or pull request reference in the link), an optional description, and the date it was added.
- **FR-010**: Users MUST be able to add images in common screenshot formats (PNG, JPEG, GIF, WebP and HEIC) up to 10 MB each from their laptop, by choosing a file, dragging and dropping, or pasting from the clipboard.
- **FR-011**: Users MUST be able to view uploaded images as a thumbnail on the objective and open them full size.
- **FR-012**: Users MUST be able to edit and delete evidence items.
- **FR-013**: Link evidence MUST open the linked page in a new tab/window when selected.

**Progress rating**

- **FR-014**: Users MUST be able to rate each objective's current progress on a scale of 1 to 4, or leave it unrated.
- **FR-015**: Each rating value MUST display a label: 1 – Not started, 2 – In progress, 3 – Achieved, 4 – Exceeded.
- **FR-016**: The system MUST record when the rating was last changed and show this on the objective.

**Reminders**

- **FR-017**: Users MUST be able to opt in to push reminders on their phone from within the app, and opt out at any time. Reminders can also be paused, resumed or tested from the laptop.
- **FR-018**: The system MUST send a push reminder to each opted-in device at 2:00pm UK local time on every Monday to Friday.
- **FR-019**: The system MUST NOT send reminders on Saturdays or Sundays.
- **FR-020**: Users MUST be able to pause reminders (e.g. for annual leave) and resume them later.
- **FR-021**: Tapping a reminder MUST open the app's reminder screen on the phone, which prompts the user to add evidence on their laptop and shows the current reminder status.
- **FR-022**: Users MUST be able to send a test reminder to confirm their device is set up correctly.
- **FR-023**: The app MUST show the user whether reminders are currently active, paused, off (not enabled on this device), or blocked by device permissions.

**Access and data**

- **FR-024**: The app MUST require the user to sign in before any objectives or evidence can be viewed, since they contain private work and review information.
- **FR-025**: The app MUST be designed for use in a laptop browser. On the phone, only sign-in, the reminder setup and the reminder screen need to work; the rest of the app is not required to be phone-friendly.
- **FR-026**: All objectives, evidence, ratings and reminder settings MUST be saved persistently and survive closing the app or switching devices.

### Key Entities

- **Review Year**: An annual review period that groups objectives (e.g. "2026/27"). Has a name and start/end dates.
- **Objective**: A goal the user is working towards in a review year. Has a title, description, optional target date, current progress rating (unrated or 1–4), rating last-changed date, and created/updated dates. Belongs to one review year; has many evidence items.
- **Evidence Item**: Proof supporting an objective. Has a type (Jira ticket, Bitbucket pull request, general link, image, note), title, optional description, the link or image or note content, and date added. Belongs to one objective.
- **Reminder Subscription**: A device that has opted in to reminders. Has the device it targets and when it was registered.
- **Reminder Settings**: The user's reminder preferences. Pausing (with an optional resume date) applies to all of the user's devices at once.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a laptop, a user can add a new piece of link evidence to an existing objective in under 30 seconds, and a screenshot in under 60 seconds.
- **SC-002**: A user can create a new objective in under 1 minute.
- **SC-003**: 99% of work-day reminders arrive on the opted-in phone within 5 minutes of 2:00pm UK time, provided the phone is on and connected.
- **SC-004**: Zero reminders are delivered on Saturdays, Sundays, or while reminders are paused.
- **SC-005**: When preparing for their annual review, a user can see every objective with its rating and all supporting evidence on one screen per objective, with no need to search other tools.
- **SC-006**: Over a review year, a user who receives daily reminders records evidence in at least 3 out of every 5 work weeks.
- **SC-007**: 100% of saved objectives and evidence remain available across sessions and devices with no data loss.

## Assumptions

- The user works on a laptop and does all objective, evidence and rating work there. Their phone is an **Android** phone with Chrome, used only to receive the daily reminder.
- The app is a personal tool for a single user (the requester); multi-user support, sharing objectives with a manager, and team views are out of scope for this version.
- The review year follows the company's annual review cycle; the user can name review years and set their start/end dates, and a new review year can be started when the cycle rolls over.
- "Work day" means Monday to Friday. UK bank holidays are not automatically skipped in this version; the user can pause reminders for holidays and leave.
- 2pm refers to UK local time (GMT/BST), as the user is UK-based.
- Push reminders are delivered as Chrome notifications on Android; a separate native mobile app is out of scope. Adding the app to the home screen is optional on Android. iPhone support is out of scope for this version.
- Jira and Bitbucket links are stored as links only; the app does not connect to Jira or Bitbucket accounts or fetch ticket status automatically.
- The 1–4 rating labels (Not started / In progress / Achieved / Exceeded) are a sensible default and may be renamed to match the company's review scale.
- Evidence will not contain customer personal data; users are responsible for redacting such data from screenshots before upload.
- Exporting or printing a review summary is desirable but out of scope for this version.
