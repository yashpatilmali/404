# The Typillar Nursery

**A 404 page where every wrong address lays an egg.**

Entry for the haX.baby 404 Hackathon, theme "the missing page files". World: **Cute**.

- Live site: `https://YOUR-PROJECT.vercel.app` (replace after deploying)
- Try a shallow miss: `/ghost`
- Try a nested miss: `/deep/lost/page`
- Try a typo: `/feild-gide`

## The idea

A dead end is usually the saddest page on a website. Here it is a nursery.

When you ask for a page that doesn't exist, the server still answers with an honest **HTTP 404**, and the page says so in plain words: *This page doesn't exist. A typo or an old link. Not your fault.* That headline and the **Take me home** button stay pinned to the top of the screen the whole time.

Meanwhile, your wrong turn has laid a felt egg. It hatches into a **typillar** (typo + caterpillar) stitched together from the address you typed:

- one round felt segment per path word, each embroidered with that word (six shown, then a "+n" tail),
- colours, pattern, species name and Latin name worked out from a seeded hash of the path,
- so `/ghost` and `/deep/lost/page` grow different creatures, and the same address always grows the same one.

When the egg cracks, the letters of your typo spill out like felt confetti. Feed it three leaves and it gets rounder and squishier, naps in a cocoon, and comes out as a butterfly with wings from the same seed. The butterfly flies over and **perches on the Take me home button**, because it knows the way. You get a collectible card ("/deep/lost/page grew up to be a Greater Puddle Brimstone") and can save it as a PNG.

The lost place, in this world, is a nursery for things that went missing. A broken link isn't a failure. It's something small that needs looking after for a minute before you go home.

### Mini games

After the egg hatches, four optional game cards appear on the same page. There are no new routes. Each win gives the creature a charm that it wears on the stage, on the perched butterfly and on the saved card.

| Game | How to play | Charm |
|---|---|---|
| **Path Home** | Guide the typillar through a 5x5 maze to its house. The maze is carved from the address, so every URL has its own, and it is always solvable. | Hat |
| **Letter Lunch** | Tap leaf letters in order to spell the last word of the address, or HOME if it is longer than 6 letters. The typillar grows a segment per letter. | Scarf |
| **Wing Pairs** | Match 4 pairs of wings. Pairs differ by shape (round, pointed, tailed, wavy), not only by colour. | Crown |
| **Flower Song** | Watch a slow flower pattern, then repeat it. 4 rounds, from 2 to 5 flowers. | Lantern |

The rules are the same for every game. There are no timers and no game over: a wrong move only gives a gentle hint. Every game works by tap and by keyboard, and the maze also has arrow buttons. A close button or Esc returns focus to the game card. Progress is announced through a live region. Reduced motion removes the animations. Sound plays only when it is switched on. The games file loads only when a card is opened.

### Things to find

<details>
<summary>Spoilers for judges</summary>

- **Return visits.** Butterflies you raised are remembered in your browser. On your next wrong turn they sit on the branch and greet the new egg with little hearts. From the third visit on, they knit the egg a striped scarf from their wing colours, and the typillar keeps wearing it.
- **The night garden.** Type `silk` anywhere, or tap the sun three times. The nursery turns into a golden night garden with fireflies and a sleepy moon. Butterflies that hatch at night are golden, and so is their card.
- **Poke things.** Tap the egg (it knocks back), the typillar (it giggles) or the cocoon (it snores).
- **Sound.** Off by default. Turn it on and every address hums its own pentatonic melody. Each stage plays part of it.
- **The way back.** Typos are fuzzy-matched to real rooms: `/feild-gide` offers the field guide, `/abuot` offers About.
- **Your branch.** The home page shows every butterfly you've raised, with links back to their wrong turns.

</details>

## How the 404 works

There is **no redirect, no rewrite and no SPA catch-all**.

- `public/404.html` is a static file. Vercel serves it automatically, with status **404**, for any path that has no file. `/ghost`, `/deep/lost/page` and `/a/b/c` all return a real 404 document.
- Every asset and link in `404.html` is root-absolute (`/assets/app.js`), so nested missing paths load correctly.
- The page works without JavaScript: the message, the explanation, **Take me home** and links to the other rooms are plain HTML. JavaScript adds Go back, the missing path, the suggestion and the nursery.
- `vercel.json` only sets the output folder and two headers. It has no redirects and no rewrites.
- The service worker (`public/sw.js`) is network-first and returns network responses untouched, so a real 404 stays a 404. Only when the network fails does it serve cached real pages, or, for a missing route, the cached nursery page built as `new Response(html, { status: 404 })`. It never turns a 404 into a 200.

Check any deployment yourself:

```bash
curl -I https://YOUR-PROJECT.vercel.app/ghost            # HTTP/2 404
curl -I https://YOUR-PROJECT.vercel.app/deep/lost/page   # HTTP/2 404
node scripts/check-404.mjs https://YOUR-PROJECT.vercel.app
```

## Run it locally

Requires Node.js 20 or newer. There are no dependencies to install.

```bash
node server.js                     # http://localhost:8080
# open http://localhost:8080/deep/lost/page
npm test                           # seed determinism and route matching
node scripts/check-404.mjs         # status-code contract against localhost:8080
```

`server.js` is a zero-dependency server that mirrors the hosting behaviour: real files get 200, everything else gets `404.html` with a 404 status.

## Deploy

**Vercel (dashboard):** import the GitHub repository, keep the framework preset as "Other", and deploy. `vercel.json` already points Vercel at `public/`. Share the production domain (`your-project.vercel.app`), not a preview URL, because preview URLs can sit behind Vercel's login.

**Vercel (CLI):** `npx vercel --prod`

## Files

```
public/
  404.html             the nursery (served for every missing route)
  index.html           home, plus "your branch" of raised butterflies
  field-guide/         how typillars work (a real route the fuzzy matcher can suggest)
  about/               about, disclosure and credits
  sw.js                offline support that never turns a 404 into a 200
  favicon.svg
  assets/
    app.js             life cycle, flight, card, PNG export, secret, game cards, wiring
    games.js           the four mini games (loaded only when a game is opened)
    art.js             all SVG drawing: scene, egg, typillar, cocoon, butterfly
    seed.js            path -> genes (hash, PRNG, colours, names, melody)
    match.js           fuzzy "did you mean" for real routes
    i18n.js            English, Hindi and Spanish strings
    sound.js           Web Audio chimes, off until switched on
    home.js            home page branch
    nursery.css        felt and paper styles, night garden, reduced motion
server.js              local 404-aware server
scripts/check-404.mjs  live status checker
test/                  node --test suites
```

## Accessibility and performance

- Real links and buttons, a skip link and visible focus rings. One primary button changes its label at each stage, so keyboard focus is never lost. The flow can be completed with Enter alone.
- A polite live region announces each stage. A visible field note describes the creature in words at every stage.
- `prefers-reduced-motion`: no wiggle, flight, smooth scrolling or animation at all. The story and content are the same.
- Text is plum on cream or cream on plum (about 13:1). Tap targets are at least 44px. No horizontal scroll at 360px.
- `lang` is set correctly when switching between English, हिन्दी and Español. The language is picked from the browser and can be changed.
- No frameworks, no build step, no web fonts, no images, no external requests. All art is SVG generated in code.
- Size: the 404 page's first load is about 118 KB uncompressed and 37 KB compressed. The games file adds 15 KB, and only when a game is opened. The whole site is 145 KB uncompressed and 48 KB compressed. The code ships unminified so it stays readable.

## Privacy and safety

No trackers, analytics, cookies or third-party requests. Raised butterflies are stored only in your browser's `localStorage`. The missing URL is only ever inserted as text (`textContent` and SVG text nodes), never as HTML.

## AI disclosure

- **Claude (chat):** helped shape the concept and wrote the build prompt.
- **Claude Code:** wrote the code, SVG art generators, the four mini games, copy, Hindi and Spanish translations, tests, status checker and these docs. It also ran the local tests and the browser checks.
- The Hindi and Spanish text was machine-written and has not been reviewed by a native speaker.

## Credits

- All illustrations are original SVG generated by code in this repository. No icon sets, image files or stock art.
- All sounds are synthesised live with the Web Audio API. No audio files.
- System fonts only. No runtime libraries.
- Local browser testing used Playwright (playwright-core) driving Microsoft Edge. It is not part of the site or the repository.

## License

MIT
