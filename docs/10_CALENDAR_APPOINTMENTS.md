# Calendar and Appointments

## Event capabilities

- title and description,
- date/time or all-day,
- timezone,
- location,
- participants and RSVP,
- visibility,
- reminders,
- recurrence,
- related tasks, discussion, files, and album,
- cancellation.

## Appointment extension

- provider/contact,
- phone/address,
- confirmation number,
- preparation,
- documents to bring,
- transport responsibility,
- follow-up date.

Do not model diagnoses or clinical records.

## Recurrence

Use a standards-compatible design with:

- recurrence rule,
- recurrence timezone,
- exclusions,
- parent series,
- overridden occurrence.

Test daylight saving transitions.

## Today query

Use a bounded permission-aware aggregate. Never fetch the entire Circle history
to construct the dashboard.
