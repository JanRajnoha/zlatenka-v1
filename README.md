# Chata Zlatěnka – web

Static one-page website for Chata Zlatěnka (Zlatý Potok, Dolní Morava). Plain HTML, CSS and JavaScript with no build step, made to be hosted on **GitHub Pages**.

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The whole page (all sections and text) |
| `css/style.css` | Styles |
| `js/main.js` | Menu, availability calendar, inquiry form, photo lightbox |
| `js/obsazenost.js` | **Booked dates for the calendar: edit this file to update availability** |
| `images/foto/` | Photos, full size (max 1600 px), used in the lightbox |
| `images/foto/sm/` | The same photos at 800 px, used on the page |

## Updating availability

Open `js/obsazenost.js` and add one line per booking:

```js
{ od: "2027-07-03", do: "2027-07-10" },              // whole chalet
{ od: "2027-08-14", do: "2027-08-21", vchod: "A" },  // only entrance A
```

`od` is the arrival day and `do` is the departure day. Commit the change and GitHub Pages republishes the site within a minute or two.

## Inquiry form

GitHub Pages can't send e-mail, so by default the form opens the visitor's e-mail app with a pre-filled message to `chatazlatenka@email.cz`.

To have the form send messages directly instead, create a free form on a service such as [Formspree](https://formspree.io) and put its URL in the form's `data-endpoint` attribute in `index.html`:

```html
<form ... data-endpoint="https://formspree.io/f/xxxxxxx">
```

## Publishing on GitHub Pages

1. Push this repository to GitHub.
2. In the repository, go to **Settings → Pages** and set **Source** to *Deploy from a branch*, branch `master`, folder `/ (root)`.
3. The site appears at `https://<username>.github.io/<repo>/`.

To use the domain `chatazlatenka.cz`, enter it under **Settings → Pages → Custom domain**. Then point the domain's DNS records to GitHub Pages: `A` records for `185.199.108.153`, `185.199.109.153`, `185.199.110.153` and `185.199.111.153`, plus a `CNAME` record for `www` pointing to `<username>.github.io`.

## Running locally

Any static file server works, for example:

```
npx serve .
```

You can also open `index.html` directly in a browser.
