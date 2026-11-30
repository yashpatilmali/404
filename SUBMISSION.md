# Submission: The Typillar Nursery

Ready to paste into the form.

## Links

- **Live site:** https://404-chi-henna.vercel.app
- **Broken link, shallow:** https://404-chi-henna.vercel.app/ghost
- **Broken link, nested:** https://404-chi-henna.vercel.app/deep/lost/page
- **Public repo:** https://github.com/yashpatilmali/404
- **Demo video (60 seconds, with sound, plays in the browser):** https://cdn.jsdelivr.net/gh/yashpatilmali/404@59b66d5bca518e95d985eef07b70577fd8cc6aeb/docs/typillar-nursery-demo.mp4

## World

Cute.

## Pitch

A 404 page where every wrong address lays an egg.

## Project story

We picked the Cute world because a broken link is a small, sad moment. Something cute and kind fits it better than something scary.

The page tells you the problem first: "This page doesn't exist. A typo or an old link. Not your fault." The headline and a Take me home button stay pinned to the top of the screen. Every missing address returns a real 404 status.

Meanwhile, your wrong address lays a felt egg. When it hatches, the letters of your address spill out, and a typillar (typo + caterpillar) wriggles out with one segment per word of the address. Its colours, pattern and species name come from the address, so every wrong turn grows a different creature. Feed it 3 leaves and it naps in a cocoon. Then a butterfly comes out and flies to the Take me home button, because it knows the way. You can save its card as a picture.

While it grows, 4 optional games appear on the same page:

- **Path Home:** guide it through a 5x5 maze made from the address.
- **Letter Lunch:** spell the address word with leaf letters.
- **Wing Pairs:** match wings by their shape.
- **Flower Song:** repeat a slow flower pattern.

Each win gives the creature a hat, scarf, crown or lantern, which also shows on the saved card. There are no timers and no game over. Every game works by tap and by keyboard.

The nursery is a home for things that got lost. A broken link isn't your failure. It's something small that needs looking after for a minute before you go home.

## How we built it

Plain HTML, CSS and JavaScript, with no frameworks and no build step. Every drawing is SVG made in code. Sounds are made live by the browser and stay off until you turn them on. It works with a keyboard and with screen readers, and it respects reduced motion. It speaks English, हिन्दी and Español, and works offline. Vercel serves `public/404.html` with a real 404 status for every missing address, with no redirects.

## AI disclosure

- **Claude (chat):** shaped the concept and wrote the prompts.
- **Claude Code:** wrote all the code, drawings, games, text, translations, tests and docs. It also ran the tests and browser checks and took the screenshots.
- **No other AI tools** were used.
- The Hindi and Spanish text was written by AI and not checked by a native speaker.

## Credits and team

- **Team:** yashpatilmali
- All drawings are original and made in code. Sounds are made live with the Web Audio API. No images, sound files, fonts or libraries are used.
- Playwright was used only for testing on our computer. It is not part of the site.

## 60-second recording script

| Time | Show | Say |
|---|---|---|
| 0:00 | Type `/deep/lost/page` in the address bar | "This page doesn't exist." |
| 0:05 | The pinned headline and Take me home | "It says so plainly, and the way home is always on screen." |
| 0:10 | DevTools, Network tab, Doc filter, reload | "It's a real 404. No redirect." |
| 0:16 | Tab to Hatch the egg, press Enter | "The wrong address laid an egg. The letters spill out, and out comes a typillar: deep, lost, page." |
| 0:25 | Open Path Home, solve it with the arrow keys, press Esc | "While it grows there are 4 little games. This maze comes from the address. Winning gives it a hat." |
| 0:37 | Press Enter 3 times to feed it | "Keyboard only. It gets rounder with every leaf." |
| 0:44 | Cocoon, then the butterfly flies to Take me home | "A short nap, then a butterfly. It flies to Take me home, because it knows the way." |
| 0:52 | Save my butterfly | "Every address grows its own species, and you can keep the card." |
| 0:57 | Click Take me home | "Then home." |
