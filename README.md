# BetterAtRanked

Looks up MCSR Ranked players, compares their splits with any rank from Coal to Netherite, and finds the one change that would win them the most matches.

**Live at https://betteratranked.pages.dev.** Want to help? Read [CONTRIBUTING.md](CONTRIBUTING.md).

**Run it:** open `index.html`. There is nothing to install or build, and any static host can serve the folder.
To run it on a local address instead, use `powershell -ExecutionPolicy Bypass -File tools\serve.ps1` and open http://localhost:8080.

| File | What it does |
|---|---|
| `js/splits.js` | Ranks, split times, fail rates and the weakness score |
| `js/coach.js` | Finds "the one thing" by simulating matches |
| `js/grades.js` | D to S grades for matches, splits and players, against their own rank |
| `js/guides.js` | Advice and links for each split, seed and bastion |
| `js/library.js` | Everything written on the Guides pages, and which guide to suggest for each problem |
| `js/speed-guides.js` | Keybinds, search crafting and what to pack, with the food and wood sums |
| `js/guide-pages.js` | Draws the Guides pages |
| `js/goals.js` | The sums for "Did it work?" and rank goals |
| `js/advancements.js` | Every advancement, fails included, and who has earned them |
| `js/goals-page.js` | Draws the Goals page and the advancement pop-ups |
| `js/share.js` | Draws the share card as a 1200 by 630 picture |
| `js/match-log.js` | Shows where time was lost in one match, from its full log |
| `js/credits.js` | The Credits page. Add everyone whose work is used |
| `js/account.js` | Discord sign-in, linking a player, and the account and privacy pages |
| `functions/api/[[path]].js` | The server part: sign-in, verified marks, saved goals and player skins. The only code that runs on a server (`tools/serve.ps1` has its own copy of the skin part for testing) |
| `js/api.js` | MCSR Ranked API calls, the saved searches and matches, and the request limit |
| `js/ui.js` | Shared page parts: formatting, tooltip, charts |
| `js/skin.js` | Players' heads in 3D, built from their skins, and the flat face in the header |
| `js/header.js` | The header that stays on screen: the player, the tabs and the search bar |
| `js/network.js` | The player network: finds how two players are linked, and draws the chain |
| `js/art.js` | Pixel art icons, drawn in code |
| `js/app.js` | Pages |
| `images/` | Seed and bastion pictures. The shipwreck, ruined portal and buried treasure are our own renders. The rest are listed under Licence |
| `images/logo/` | The logo with a clear background, the tab icon cut from it, and the original file |
| `images/scenes/` | Pictures behind "the one thing", rendered from real 1.16.1 worlds |
| `images/guides/` | Bastion comparison pictures, rendered from real generated bastions with the terrain removed |
| `images/ranks/` | The logo of every rank and division, cut from the sheet on mcsrranked.com |
| `data/averages.js` | Sampled matches behind the rank times. Generated, don't edit |
| `data/steps.js` | When each rank usually reaches the small steps, such as lava or the first blaze rod. Generated, don't edit |
| `data/rarity.js` | How rare each advancement is. Generated, don't edit |
| `data/crafts.js` | Search crafts in 8 languages. Generated, don't edit |
| `tools/build-crafts.ps1` | Makes `data/crafts.js` from `crafts.txt`, testing each search with `crafts.cs`, which acts like the 1.16.1 recipe book |
| `tools/collect.ps1` | Collects matches and makes `data/averages.js` and `data/steps.js` from them. GitHub runs it every night |
| `tools/download-matches.ps1` | Downloads a few hundred matches for `build-rarity.ps1` |
| `tools/build-rarity.ps1` | Makes `data/rarity.js`: samples players from every rank (about 14 minutes), then `rarity.html` runs the site's own advancement code on them. Run it after adding advancements |
| `tools/check-login.html` | Checks the sign-in server code with a pretend database, Discord and MCSR Ranked |
| `tools/render-scenes.ps1` | Makes `images/scenes` and `images/guides`: cuts places out of local worlds (`world.cs`) and path traces them in the browser (`scenes.html`). Needs PrismLauncher with 1.16.1 |
| `tools/builds.js` | Four scenes we designed ourselves (village, shipwreck, ruined portal, buried treasure), built in code for the scene renderer |
| `tools/check-coach.html` | Tests the coach's predictions against real matches |

## Putting it online

The code is on GitHub and Cloudflare Pages publishes it. Every push to the `main` branch goes live by itself after about a minute. Settings of the Pages project:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `mkdir -p dist && cp -r index.html css js data images dist/` |
| Build output directory | `dist` |

Only the files in that command go online, so `docs`, `tools` and this file stay off the site. If the site ever needs a new folder, add it there too. To undo a bad update, open the project's Deployments in Cloudflare and roll back to an older one.

Secret keys belong in the project's settings on Cloudflare, never in these files.

## Signing in with Discord

Cloudflare runs everything in `functions/` as well. The sign-in needs three things in the Pages project's settings, once for Production and once for Preview:

| Kind | Name | Value |
|---|---|---|
| D1 database binding | `DB` | `betteratranked` for Production, `betteratranked-test` for Preview |
| Variable | `DISCORD_CLIENT_ID` | The application's Client ID |
| Secret | `DISCORD_CLIENT_SECRET` | The application's Client Secret |

The tables are made at the first sign-in. If anything is missing, the sign-in button stays hidden and the rest of the site works. Discord only sends people back to addresses listed under OAuth2 > Redirects: `https://betteratranked.pages.dev/api/callback`, and `https://discord-login.betteratranked.pages.dev/api/callback` for testing.

A player is verified when MCSR Ranked's public profile shows the same Discord ID as the person signed in. If you save anything new about people, add it to the Privacy page in `js/account.js`.

## The request limit

The MCSR Ranked API allows 500 requests per 10 minutes for each IP address. Visitors call it from their own browser, so each connection has its own limit.

- Finished matches never change, so each one is saved in the browser and only downloaded once.
- The full log of a match is saved with it. Matches saved before this was added take one request when they are opened.
- Player searches are saved for 10 minutes, season history for a day. The Refresh button and reloading the page skip both. The API also tells browsers to reuse answers for 4 hours, so requests are sent with `cache: 'no-cache'`.
- The player network searches from both players at once and stops after 60 requests. The match lists it reads are kept until the page is closed.
- The site counts its own requests and stops at 470, then shows what it has.

If a shared server is ever added in front of the API, all visitors would share that server's one limit. It would need its own saved copy of matches, and probably an API key with a higher limit.

## Goals, fixes and advancements

These are saved in the visitor's browser, one entry for each player (`goals:<player id>`). For people who sign in with Discord, their own player's entry is also saved on the server, so it follows them to other devices. The first time a player is opened, everything they already earned is saved without pop-ups.

"Did it work?" compares the matches before and after starting on a fix. The answer only changes every 20 matches. On random matches where nothing had changed, a check still said "It worked" 10 to 13% of the time, which the page tells visitors. Test it again if you change the numbers at the top of `js/goals.js`.

Copying and downloading the share card needs a web address. Browsers block it when `index.html` is opened from a folder.

## The guides

The text is in `js/library.js`, in our own words. Sources and open questions are in `docs/guide-library.md`. Bastion measurements were read from the 1.16.1 game files and checked against 30 generated bastions. Routes change often, so update `CHECKED` in `js/library.js` when you go through them again.

## Updating the rank times

GitHub does this by itself (`.github/workflows/collect.yml`). Every night at 05:17 UTC it collects matches for 55 minutes:

- It uses at most 35 requests a minute, 70% of what the MCSR Ranked API allows, and stops when the API says it is too much. Visitors have their own limits, so they notice nothing.
- It asks for the divisions with the fewest runs first, and leaves a division alone once it has 1,500 runs in a season.
- All matches are kept on the branch `matches`, without names. Visitors download a sample of about 250 runs for each division.
- The site changes when there are 10% more matches than last time. That commit goes straight to `main`, so **pull before you start working**.
- A new season takes over once every rank has enough runs. Until then the site shows the season before.

To collect more at once, open Actions > Collect matches > Run workflow on GitHub and pick up to 300 minutes. GitHub pauses the schedule when nothing in the project changes for 60 days, and one click there turns it on again.

## Licence

The code is under the [MIT licence](LICENSE). These belong to other people, so the licence doesn't cover them:

| What | Whose |
|---|---|
| Rank logos in `images/ranks/` | MCSR Ranked |
| `images/desert_temple.webp` | Rexel Bartolome |
| `images/village.jpg` | Unknown artist |
| `images/housing.png`, `stables.png`, `treasure.png` and `bridge.png` | Minecraft Wiki |
| Minecraft textures in our renders | Mojang |
| Match data behind `data/` | MCSR Ranked's public API |
| Search crafts in `tools/crafts.txt` and `data/crafts.js` | The sheet authors named in those files |

The BetterAtRanked name and logo aren't covered either, so please use your own if you run your own version.

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft, and not affiliated with MCSR Ranked.

## Later

- Live matches on the home page
