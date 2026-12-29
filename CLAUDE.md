# Notes for anyone editing this repo

- **Copy:** before writing or changing any site, blog or app marketing text, read `docs/copy-style.md`. Plain, specific sentences only: no clipped fragment pairs ("Every call answered. Booked on the same record."), slogan triplets, buzzwords or em-dash flourishes.
- Rebuild the sites after a change (see `README.md`).
- **Vercel costs:** every build and stored copy is billed. Finish and check a change locally, then push once; group small related changes into one pull request instead of one each. The `ignoreCommand` in each site's `vercel.json` builds a site only when its own folder changed, and builds previews only for branches with an open pull request. If you need a preview, open the pull request first and then push.
