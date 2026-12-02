# ARIYA marketing website

Placeholder brand name: **ARIYA**. Everything under one roof for medical practices.

- `website/` – the deployed static site (generated) plus `api/lead.js` (Vercel function for demo/trial forms) and `vercel.json`.
- `website-src/` – the generator. Edit content in `content.py`, product mockups in `ui.py`, pages in `build.py`, styles and scripts in `assets/`.
- `app/` – the ARIYA product prototype (Next.js). See `app/README.md`.

Rebuild after any change:

```
python3 website-src/build.py website
```

Images: `website/img/<slug>.jpg` overrides the generated `.svg` placeholder for that slug on the next build.
Product screens show sample data only.
