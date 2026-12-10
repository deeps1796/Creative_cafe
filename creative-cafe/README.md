# Creative Cafe

This is the full source for the published Hyderabad café website, including the public menu, table and occasion forms, QR codes, and private reservation dashboard.

## Run on your computer

Install Node.js 24 with npm. Extract the entire ZIP, open a terminal in the folder containing package.json, then run these commands in order.

```sh
npm ci
npm run build
npm test
npm run dev
```

Open http://localhost:4173 in your browser. Press Ctrl+C in the terminal to stop the preview. Run the build again and restart the preview after editing the source.

The preview saves bookings in a local SQLite file at `.runtime/preview.sqlite`. QR codes use the address of the site serving them. The published site provides owner sign-in. The automated tests exercise owner-only access and booking updates locally with test identities.

## Where to edit

| File or directory | What it contains |
| --- | --- |
| src/views.js | Page content, menu offerings, reservation forms, and dashboard layout |
| public/style.css | Desktop and mobile styling |
| public/app.js | Menu filters, form submission, and live dashboard updates |
| src/worker.js | Request validation, QR generation, owner authorization, and database operations |
| public/images and public/fonts | Website images, fonts, and font licenses |
| db/schema.js and drizzle | Reservation schema and SQL migrations |
| scripts | Build, preview, local database, and reservation tests |
| .openai/hosting.json | Sites project and database binding |

## Hosting

The production Worker uses the D1 binding `DB`. Sites supplies authenticated identity headers, and `OWNER_EMAIL` is configured as a hosted environment secret. To use the dashboard on the published site, visit `/owner` and sign in with the account that owns the site.

This source snapshot matches published commit `bb1be0d455b9c03c1e0bbfc91f5262a811bbc975`.
