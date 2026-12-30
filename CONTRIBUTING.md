# Contributing to BetterAtRanked

Thanks for helping! You don't need to be a speedrunner, and there is nothing to install.

## Run it on your computer

1. Fork the repo and download your copy.
2. Start a local server in its folder:
   - **Windows:** `powershell -ExecutionPolicy Bypass -File tools\serve.ps1`
   - **Mac or Linux:** `python3 -m http.server 8080`. Players show a rank logo instead of their 3D head, because this server can't fetch skins.
3. Open http://localhost:8080 and look up any MCSR Ranked player, for example `DevilsDisgu1se`.

Change a file, reload the page, and you see the result. The sign-in button stays hidden on your computer, which is normal: it needs the server part.

## Make a change

1. Pick an open issue and comment that you're taking it. If you have your own idea, open an issue first so we can agree on it.
2. Make a branch in your fork and keep the change to that one issue.
3. Test it (see below), then open a pull request. Say what you changed and how you checked it, and add before and after screenshots if it looks different.

Everything merged into `main` goes live on https://betteratranked.pages.dev, so each pull request is read and tried before it is merged.

## House rules

- **No frameworks, packages or build step.** The site is plain HTML, CSS and JavaScript. The README lists what each file does.
- **Go easy on the MCSR Ranked API.** It allows 500 requests per 10 minutes. Use the functions in `js/api.js`, which save and count every request, and don't call it any other way.
- **Never put text from the API into the page as HTML.** Build elements with `h()` from `js/ui.js`.
- **Keep the look.** Jersey 10 is for headings, buttons and numbers, and the normal font is for sentences. Everything has to stay easy to read, on phones too.
- **Files in `data/` are generated.** Change the script in `tools/` instead.
- **Only add pictures you made or may share,** and list whose they are in `js/credits.js`.
- **Guides need a source.** Link the video or wiki page, and write it in your own words.
- **Never commit passwords, keys or tokens.**

## Test it

There is no test command. With the local server running:

| If you changed | Check |
|---|---|
| Anything people see | The page on a wide window and at 375 pixels wide, with no errors in the browser console |
| `functions/` or `js/account.js` | http://localhost:8080/tools/check-login.html, where every check has to pass |
| `js/coach.js` or `js/splits.js` | http://localhost:8080/tools/check-coach.html |

## Using AI tools

They're welcome, and this project was built with their help. You're still responsible for what you send in: read it, test it, and be ready to explain every line. Pull requests that nobody has read or tried will be closed.
