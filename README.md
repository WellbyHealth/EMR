# Arrow marketing website

Arrow (formerly ARIYA). Everything under one roof for medical practices.

- `website/` – the deployed static site (generated) plus `api/lead.js` (Vercel function for demo/trial forms; emails each lead to team@runonarrow.com when `SMTP_USER`/`SMTP_PASS` are set, and adds it to Lightfield) and `vercel.json`.
- `website-src/` – the generator. Edit content in `content.py`, product mockups in `ui.py`, pages in `build.py`, styles and scripts in `assets/`.
- `app/` – the Arrow product prototype (Next.js). See `app/README.md`.

Rebuild after any change:

```
python3 website-src/build.py website
```

Copy: follow `docs/copy-style.md` (plain sentences, no taglines or fragment pairs).

Images: `website/img/<slug>.jpg` overrides the generated `.svg` placeholder for that slug on the next build.
Product screens show sample data only.

## Arrow for Surgery (surgery.runonarrow.com)

- `surgery/` – the deployed one-page surgery site (generated), its own Vercel project with Root Directory `surgery`.
- `surgery-src/` – the generator (`build.py`) and its styles (`surgery.css`). It reuses `website-src/` parts and copies only the main site files the page uses.

Rebuild after any change to either site's shared parts:

```
python3 surgery-src/build.py
```
