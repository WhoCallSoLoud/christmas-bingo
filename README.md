# Christmas Movie Bingo

A static site (plain HTML/CSS/JS, no build step). Host it with GitHub Pages.

## Leaderboard setup (Google Sheets + Apps Script, about 5 minutes)

1. Create a new Google Sheet (https://sheets.new) and name it "Bingo leaderboard".
2. Choose **Extensions → Apps Script**. Delete the starter code and paste in everything from `apps-script/Code.gs`. Click Save.
3. Choose **Deploy → New deployment**. Click the gear next to "Select type" and pick **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Click **Deploy**, approve the permissions prompt, and copy the **Web app URL** (it ends in `/exec`).
5. Paste that URL into `config.js` as `window.LEADERBOARD_URL`, commit, and push.

The script creates a `Scores` tab in the sheet the first time someone posts. Open the sheet any time to see or delete rows.

### Updating the script
`Code.gs` now also stores each player's card and marked squares (columns `card`, `marks`, `pid`), which powers the card thumbnails and `view.html`. Older rows without those columns still work and simply show no thumbnail until that player posts again.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the same URL keeps working.

### Rooms
Add `?room=name` to the site URL (letters, numbers, `-`, `_`) to give a group its own leaderboard. The default room is `main`.

### Limits
There are no logins, so the board runs on trust. The script recomputes lines from the squares sent, caps field lengths, ignores bad links, and never exposes card ids, but anyone could still post a made-up set of squares. Delete rows in the sheet to clean up.

## Fonts
The site title uses Fraunces. Other headings and the B-I-N-G-O letters use Bricolage Grotesque, and body and tile text use Atkinson Hyperlegible. Both are self-hosted in `fonts/` under the SIL Open Font License (license files included).

The optional themes add Vintage (IM Fell English, Libre Caslon Text), Nordic (Young Serif, Work Sans) and Quirky (Jost). All are self-hosted in `fonts/` under their open licenses (license files included).

## Themes
Bingo is the default. Vintage, Nordic and Quirky are picked with the buttons under the title and saved in the browser (`bingo:theme`). Each is a block of CSS variables plus rules scoped to `:root[data-theme="..."]` in `style.css`; the share image reads the same variables.

Tile text uses shorter wording for the longest squares (see `TILE_LABELS` in `shared.js`). The full text stays in `bingo-items.json` and is what shares and the leaderboard card view use.
