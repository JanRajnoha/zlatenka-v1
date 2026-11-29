# Chata Zlatěnka – web

Static one-page website for Chata Zlatěnka (Zlatý Potok, Dolní Morava). Plain HTML, CSS and JavaScript with no build step, hosted on **GitHub Pages**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole page (all sections and text) |
| `css/style.css` | Styles |
| `js/main.js` | Menu, availability calendar, inquiry form, photo lightbox |
| `js/obsazenost.js` | Occupancy data. **Generated automatically from e-chalupy.cz, don't edit by hand** |
| `scripts/sync-obsazenost.mjs` | Script that downloads the occupancy from e-chalupy.cz |
| `.github/workflows/site.yml` | GitHub Action: syncs occupancy every hour and deploys the site |
| `images/foto/` | Photos, full size (max 1600 px), used in the lightbox |
| `images/foto/sm/` | The same photos at 800 px, used on the page |

## Languages (CZ, SK, PL, EN)

Czech is written directly in `index.html`. Slovak, Polish and English translations are in `js/i18n.js`:

- `TEXT` holds the page texts, keyed by the **exact Czech text** from `index.html`. If you change a Czech sentence in `index.html`, change its key in all three languages too. Otherwise that sentence stays Czech in the other languages.
- `UI` holds texts that JavaScript generates: calendar months and days, form messages and the e-mail the form prepares.

Visitors switch languages with the globe button in the menu. The page picks a language in this order:

1. `?lang=cs|sk|pl|en` in the address, so you can share a link in a given language, e.g. `…/?lang=pl`.
2. The visitor's last choice.
3. The browser language. Visitors whose browser isn't set to Czech, Slovak or Polish get English.

Inquiries sent through Web3Forms always reach you in Czech, with the visitor's language in the subject (e.g. `[PL]`).

## Occupancy calendar (e-chalupy.cz)

Bookings are managed in the e-chalupy.cz client section, as before. Every hour, a GitHub Action reads the public e-chalupy occupancy calendar for object **5878**, separately for **Vchod A** (unit 269) and **Vchod B** (unit 270). It writes the result to `js/obsazenost.js`, commits the change and redeploys the site. Changes made on e-chalupy appear on the web within about an hour.

- To sync immediately: **Actions → "Obsazenost + nasazení webu" → Run workflow**.
- Visitors can switch the calendar between *Celá chata*, *Vchod A* and *Vchod B*.
- If e-chalupy is down, the sync keeps the last known data and the site still deploys.
- GitHub pauses hourly workflows in repositories with no activity for 60 days. The sync commits whenever bookings change, which normally keeps it running. If it is ever paused, GitHub sends an e-mail; re-enable it under **Actions**.

To run the sync locally: `node scripts/sync-obsazenost.mjs` (Node 18+).

## Inquiry form (sending e-mail securely)

GitHub Pages can't send e-mail itself, so the form posts to [Web3Forms](https://web3forms.com), a free service (250 e-mails per month) that forwards each inquiry to your mailbox. No password or secret goes into this public repository: the Web3Forms *access key* is designed to be public. It can only send messages to the address you registered, never to anyone else.

Setup (one time):

1. Go to [web3forms.com](https://web3forms.com), enter `chatazlatenka@email.cz` (or wherever inquiries should go) and confirm the e-mail. You'll receive an access key.
2. In `index.html`, find `<input type="hidden" name="access_key" value="">` and paste the key into `value`.
3. Commit and push. Done: the "Reply" button in the received e-mail answers the guest directly.

Spam protection: a hidden honeypot field catches bots. If spam becomes a problem, Web3Forms can also add hCaptcha.

Until a key is filled in, the form falls back to opening the visitor's e-mail app with a pre-filled message.

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow runs on every push to `master`. The site appears at `https://<username>.github.io/<repo>/`.

To use the domain `chatazlatenka.cz`, enter it under **Settings → Pages → Custom domain**. Then point the domain's DNS records to GitHub Pages: `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, plus a `CNAME` record for `www` pointing to `<username>.github.io`.

## Running locally

Any static file server works, for example:

```
npx serve .
```
