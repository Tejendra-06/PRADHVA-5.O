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
npm run build  # Build for production
npm run start  # Start the production server after building
```

The project uses Next.js, React, TypeScript, Tailwind CSS and Motion.

## Admin mode and registration forms

On this branch `/` opens admin mode at `/admin`, and the visitor site is at `/user`. **Go to admin** and **Go to site** in the top bars switch between them.

When this branch is deployed at `admin-NAME.vercel.app`, the Go to site button and copied responder links go to `NAME.vercel.app` instead. Both deployments need the same `DATABASE_URL`.

Organisers unlock admin mode with `ADMIN_PASSWORD`. A browser then stays unlocked for 7 days. Everyone shares that password, and all admins have the same access. After 10 wrong tries in 15 minutes, that network address has to wait; students can submit 10 times a minute each (`app/lib/rateLimit.ts`).

- **Create and edit forms** at `/admin`. Changes save automatically and are live at once.
- **Suggested questions:** one click under the questions adds a ready-made one, such as Name, Roll no, House or Team players. House is always offered, except on forms only for staff events. The rest are solo or team questions to suit the linked events (`teamEvents` in `app/data/events.ts`), or both while the form has no event.
- **Table questions:** the editor names the columns and sets the fewest and most rows; the visitor adds rows. In the CSV and Google Sheet every cell gets its own column, such as "Players 2: Roll no".
- **Unique answers:** tick Unique on a short answer, multiple choice, dropdown or table column to reject a value that another response to the same form already has. Capitals and spaces are ignored. Unique fields that accept a Roll no are also checked against each other, so a captain can't play for another team, but can be listed in their own. Responses saved before it was ticked are kept.
- **Responder link** (`/forms/<id>`): anyone signed in with an `@iiitkottayam.ac.in` Google account can fill in the form while it is accepting responses. Their email is saved with the response.
- **Editor link** (`/admin/forms/<edit key>`): opens the editor once admin mode is unlocked. The edit key is a separate random ID, so a responder link can't be turned into an editor link.
- **End time:** set in the form's Settings tab, in Indian time. The form then closes by itself. Turning Accepting responses back on after that removes the old end time.
- **Responses per person:** set in the form's Settings tab: any number, one final response, or one that can be changed while the form is open. People are told apart by their college email. Deleting a response lets that person respond again.
- **Link a form to an event:** the Events tab of `/admin` lists every event; choose its form there, or use Link to event in the form's Settings tab. Boys and Girls are linked separately. The visitor's event card then shows a Register button that opens the form on its own page, with a link back to the event category.
- **Responses:** view them one at a time, delete them or download them all as CSV from the form's Responses tab.
- **Google Sheets:** each form gets its own spreadsheet on its first response, in the Drive of the account that made the refresh token. Share it from Google Sheets with whoever needs it. PostgreSQL stays the main record: the Responses tab is rewritten after every change, so keep notes in another tab. Deleting a form leaves its spreadsheet in Drive.

Links are stored against the category slug and event name in `app/data/events.ts`, so renaming an event there unlinks its form.

To move to Supabase, change `DATABASE_URL` (format in `.env.example`) and run `npm run db:setup` again. This creates empty tables; it doesn't copy local data.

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

The page layout and countdown date are in `app/user/page.tsx`; styles are in `app/globals.css`. Update the displayed dates in the Home and Schedule sections when changing the countdown date. The custom racket cursor is in `app/RacketCursor.tsx`.

Images are stored in `public/`, including event emblems in `public/sport-images/` and contact photos in `public/contact-pics/`. Event emblems use static imports in `app/data/events.ts` so updated files receive new asset URLs. If an image is renamed or moved, update its import or path.

The countdown uses the local DSEG7 Classic font in `app/fonts/`; its licence is included alongside it. Other fonts are configured in `app/layout.tsx`.
