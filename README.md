# Pradhva 5.O

The website for IIIT Kottayam's annual sports meet. It presents the event countdown, houses, sports categories, schedule, leaderboard, rules and contacts in a dark-themed landing page.

The displayed event dates are **29–31 January 2027**. The countdown starts at midnight on 29 January in Indian Standard Time.

## Getting started

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other available commands:

```bash
npm run lint   # Run ESLint
npm run build  # Build for production
npm run start  # Start the production server after building
```

The project uses Next.js, React, TypeScript, Tailwind CSS and Motion.

## Site content

- **Home:** countdown to the event.
- **Houses:** five house cards with a panel for captains, points and WhatsApp links. Points currently show zero.
- **Events:** six sports categories; individual event pages are planned.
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
