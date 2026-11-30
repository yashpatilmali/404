# The Typillar Nursery

**A 404 page where every wrong address lays an egg.**

## Try it

- Live site: https://404-chi-henna.vercel.app
- A shallow broken link: https://404-chi-henna.vercel.app/ghost
- A nested broken link: https://404-chi-henna.vercel.app/deep/lost/page
- A 60-second demo video with sound: [watch online](https://cdn.jsdelivr.net/gh/yashpatilmali/404@698b5167532aa13ac7853df09f48120c2f091184/docs/typillar-nursery-demo.mp4)

Any address that doesn't exist works. Each one grows a different creature.

## Screenshots

![Desktop: a typillar stitched from /deep/lost/page, with game cards below](docs/screenshot-desktop.png)

![Phone: the Path Home maze game](docs/screenshot-phone.png)

## What happens

1. **You see the problem first.** "This page doesn't exist. A typo or an old link. Not your fault." The headline and a **Take me home** button stay pinned to the top of the screen.
2. **Hatch the egg.** The letters of your address spill out, and a typillar (typo + caterpillar) wriggles out. It has one felt segment per word, so `/deep/lost/page` has segments saying "deep", "lost" and "page".
3. **Feed it 3 leaves.** It grows rounder each time, then naps in a cocoon.
4. **A butterfly comes out** and flies to the Take me home button, because it knows the way. You get a card you can save as a picture.

Colours, pattern and species name come from the address itself. The same address always grows the same creature.

## Games

After the egg hatches, 4 optional games appear. Each win gives the creature a charm: a hat, scarf, crown or lantern. The charm also shows on the saved card. There are no timers and no game over.

- **Path Home:** guide the typillar through a 5x5 maze to its house. The maze is made from the address. Tap a square next to it or use the arrow buttons. On a keyboard, press the arrow keys.
- **Letter Lunch:** spell the last word of the address with leaf letters, or HOME if the word is long. Tap the leaves, or Tab to one and press Enter.
- **Wing Pairs:** match 4 pairs of wings by their shape. Tap cards, or Tab and press Enter.
- **Flower Song:** watch a slow flower pattern, then repeat it, over 4 rounds. Tap flowers, or Tab and press Enter.
- Close any game with the ✕ button or the Esc key. Focus goes back to the game card.

Small secrets: type `silk` or tap the sun 3 times. Come back through other broken links and your earlier butterflies visit.

## Story

We picked the **Cute** world because a broken link is a small, sad moment. Something cute and kind fits it better than something scary.

The nursery is a home for things that got lost. A broken link isn't your failure. It's something small that needs looking after for a minute before you go home.

We built it with plain HTML, CSS and JavaScript, with no frameworks. Every drawing is made in code as SVG, a format for drawing shapes. Sounds are made live by the browser and stay off until you turn them on. It speaks English, हिन्दी and Español.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer. There is nothing to install.

```bash
git clone https://github.com/yashpatilmali/404.git
cd 404
node server.js
```

Then open http://localhost:8080/deep/lost/page. In a second terminal:

```bash
npm test                     # unit tests
node scripts/check-404.mjs   # checks the status codes
```

## How the real 404 works

Every web page comes with a status code. 200 means "found" and 404 means "not found".

- `public/404.html` is an ordinary file. Vercel, our host, serves it with status **404** for any address that has no page.
- There are no redirects or tricks, so the address you typed stays in the address bar.
- The page still explains the problem and offers Take me home when JavaScript is off.
- The offline helper, `public/sw.js`, never turns a 404 into a 200.

Check it yourself:

```bash
curl -I https://404-chi-henna.vercel.app/ghost          # first line says 404
node scripts/check-404.mjs https://404-chi-henna.vercel.app
```

## Folder guide

- `public/404.html`: the page shown for every missing address
- `public/assets/app.js`: hatching, feeding, flight, card, game cards
- `public/assets/games.js`: the 4 games, loaded only when you open one
- `public/assets/art.js`: all the drawings, made in code
- `public/assets/seed.js`: turns an address into a creature
- `public/assets/match.js`: the "Did you mean" suggestions for typos
- `public/assets/i18n.js`: the text in 3 languages
- `public/assets/sound.js`: the chimes, off by default
- `public/sw.js`: offline support
- `server.js`: a local server that also returns real 404s
- `scripts/check-404.mjs`: the status-code checker
- `test/`: the unit tests

## Accessibility, tests and known limits

- Everything works with a keyboard. The main button keeps focus as its label changes.
- Screen readers hear each step through a live region. A written field note describes the creature.
- With reduced motion turned on, nothing moves, but the story is the same.
- Text contrast is high, tap targets are at least 44px, and the page fits a 360px-wide phone.
- 12 unit tests check that each address always makes the same creature, and that typos find the right page.
- We also checked the page in Microsoft Edge with Playwright, a browser-testing tool: the full flow, all 4 games, keyboard use, offline mode and an automatic accessibility scan.
- **Known limits:** the site is 145 KB uncompressed. That's 48 KB after compression, which is what you download. We didn't test on real phones, Safari, Firefox or real screen readers. The Hindi and Spanish text was written by AI and not checked by a native speaker.

## AI disclosure

- **Claude (chat):** shaped the concept and wrote the prompts.
- **Claude Code:** wrote all the code, drawings, games, text, translations, tests and these docs. It also ran the tests and browser checks and took the screenshots.
- **No other AI tools** were used.

## Credits and team

- Team: yashpatilmali
- All drawings are original and made in code. Sounds are made live with the Web Audio API. No images, sound files, fonts or libraries are used.
- Playwright was used only for testing on our computer. It is not part of the site.
- Made for the haX.baby 404 Hackathon. MIT License.
