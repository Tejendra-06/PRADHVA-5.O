# Pradhva 5.O

The website for IIIT Kottayam's annual sports meet. It presents the event countdown, houses, sports categories, schedule, leaderboard, rules and contacts in a dark-themed landing page.

The displayed event dates are **29–31 January 2027**. The countdown starts at midnight on 29 January in Indian Standard Time.

## Getting started

You need Node.js and a PostgreSQL server.

1. Run `npm install`.
2. Copy `.env.example` to `.env.local` and fill it in. The comments there say where each value comes from; `npm run google:token` gets the Google refresh token.
3. Run `npm run db:setup` to create the database and tables. It is safe to run again.
4. Run `npm run dev`.

Open [http://localhost:3000](http://localhost:3000).

Other available commands:

```bash
npm run lint   # Run ESLint
npm run test   # Check the form rules
npm run build  # Build for production
npm run start  # Start the production server after building
```

The project uses Next.js, React, TypeScript, Tailwind CSS and Motion.

## Registration

Organisers create forms and link them to events on the `admin` branch, which is deployed separately. This branch is the visitor site and has no admin pages. Both deployments need the same `DATABASE_URL`.

- An event card shows a Register button while its linked form is accepting responses. Boys and Girls can have separate forms.
- `/forms/<id>` is the form itself. Anyone signed in with an `@iiitkottayam.ac.in` Google account can fill it in, and their email is saved with the response.
- Each form allows any number of responses per person, one final response, or one that can be changed while the form is open.
- A table question lets the visitor add rows, within the limits set in the editor. Every cell gets its own column in the spreadsheet.
- Answers marked Unique are rejected if another response to the same form has them. Unique roll numbers are checked across the whole form, so a captain can't also play for another team.
- Every response is saved in PostgreSQL, then copied to the form's Google spreadsheet.

Links are stored against the category slug and event name in `app/data/events.ts`. Keep that file, `app/lib/questions.ts` and `db/schema.sql` the same on both branches.

## Site content

- **Home:** countdown to the event.
- **Houses:** five house cards with a panel for captains, points and WhatsApp links. Points currently show zero.
- **Events:** six sports categories; each event can link to a registration form.
- **Schedule and rules:** placeholders awaiting the final details.
- **Leaderboard:** sample standings and points; official results are coming soon.
- **Contact:** faculty and mentor contact cards.

## Updating the site

Content is grouped in `app/data/`:

| File | Content |
| --- | --- |
| `navigation.ts` | Section names used by the navigation |
| `houses.ts` | House colours, captain details and WhatsApp links |
| `events.ts` | Sports categories and their emblem imports |
| `leaderboard.ts` | Sample standings and points |
| `contacts.ts` | Contact names, roles, photos and contact details |
| `visuals.ts` | Decorative sports icons and title images |

The page layout and countdown date are in `app/page.tsx`; styles are in `app/globals.css`. Update the displayed dates in the Home and Schedule sections when changing the countdown date. The custom racket cursor is in `app/RacketCursor.tsx`.

Images are stored in `public/`, including event emblems in `public/sport-images/` and contact photos in `public/contact-pics/`. Event emblems use static imports in `app/data/events.ts` so updated files receive new asset URLs. If an image is renamed or moved, update its import or path.

The countdown uses the local DSEG7 Classic font in `app/fonts/`; its licence is included alongside it. Other fonts are configured in `app/layout.tsx`.
