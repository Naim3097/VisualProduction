# Visual Production

A streaming-style storefront for Visual Print Sdn. Bhd.: original stories and short films on the billboard, and every row ends in something a visitor can buy or brief the studio to make.

Live demo: https://naim3097.github.io/VisualProduction/

This is a demo build. No payment is taken, and briefs are sent from the visitor's own email app.

## Run it locally

It is a static site with no build step. Serve the folder with any static server, for example:

```
npx serve .
```

## Publishing a change

GitHub Pages serves the `gh-pages` branch. After committing on `main`, publish with:

```
git push origin main
git push origin main:gh-pages
```

## Where things are

| What | Where |
| --- | --- |
| Page | `index.html`, `css/vp.css`, `js/app.js` |
| Titles, services, shop items, profiles, quiz, all copy (English + Bahasa Melayu) | `js/catalog.js` |
| Price, currency, payment link, brief email | `STORE` at the top of `js/catalog.js` |
| Trailers for Sahabat Yang Setia and Budak Bola | `js/trailer.js` |
| YUSUF film | `js/film.js` |

## Going live for real

- Paste a payment link (Billplz, toyyibPay, Stripe or similar) into `STORE.paymentUrl`.
- Remove the `noindex` line in `index.html` so search engines can list the site.
- Sahabat Yang Setia is © Institut Integriti Malaysia. Get IIM's written permission before a public launch.
