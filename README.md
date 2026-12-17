# Visual Production

A streaming-style storefront for Visual Print Sdn. Bhd.: original stories and short films on the billboard, and every row ends in something a visitor can buy or brief the studio to make.

Live demo: https://visualproduction.vercel.app/ (Vercel) · mirror: https://naim3097.github.io/VisualProduction/ (GitHub Pages)

This is a demo build. No payment is taken, and briefs are sent from the visitor's own email app.

## Run it locally

It is a static site with no build step. Serve the folder with any static server, for example:

```
npx serve .
```

## Publishing a change

Vercel deploys the `main` branch; GitHub Pages serves the `gh-pages` branch. After committing on `main`, publish both with:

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
| The two films | `assets/film/` (see below), played by `js/video.js` |
| The short drawn YUSUF trailer, shown on the billboard only if the film excerpt cannot load | `js/film.js` |
| Reels: the short vertical clips, what each says and what its button does | `js/reels.js` |

## Films

YUSUF (4:03) and Istimewa (10:29, presented by Triple Ace Studio) play in full on their title pages and from the Films shelf. Each has two files in `assets/film/`, both 720p H.264 MP4:

| File | Size | Used for |
| --- | --- | --- |
| `yusuf.mp4`, `istimewa.mp4` | 44 MB, 81 MB | The whole film. Downloads only when someone opens the title |
| `yusuf-preview.mp4`, `istimewa-preview.mp4` | 5 MB each | The excerpt on the billboard |

- The `video` block of each title in `js/catalog.js` points to these files. To replace a cut, keep the file name and update `dur` (seconds), the running time in `meta`, and for Istimewa the `at` second of each chapter.
- GitHub refuses any file over 100 MB. For longer films, higher quality or a large audience, put the files on a video host and paste the full addresses into `src` and `preview`.
- Keys on a film page: Space or K plays and pauses, left and right skip 10 seconds, F is full screen, M is sound.

## Reels

The Reels shelf and the full-screen feed (nav link, or the red button on phones) play short vertical clips cut from the same artwork as the trailers. Each reel carries one action: add to bag, add to a brief, read a preview or start a project. A reel has its own link, `#reel-<id>`, which opens the feed on that reel. To add one, define its film in `js/reels.js` and list it in `REELS` at the bottom of that file.

## Going live for real

- Paste a payment link (Billplz, toyyibPay, Stripe or similar) into `STORE.paymentUrl`.
- Remove the `noindex` line in `index.html` so search engines can list the site.
- Istimewa: confirm Triple Ace Studio and the cast, including the child's parents or guardians, agree to public streaming, and replace the test cut with the final one.
- Sahabat Yang Setia is © Institut Integriti Malaysia. Get IIM's written permission before a public launch.
