# CheckET

Check an Ethiopian company in Amharic or English. Every fact shows its source and date.

![The CheckET landing page](docs/landing-page.png)

Built for the "Ethiopian Company Intelligence" hackathon challenge, 24 to 25 December 2026.

## What works now

- An animated landing page for computers and phones.
- Search over 10 researched companies and the award-winning taxpayers on the Ministry of Revenues list. It treats Amharic letters that sound the same as one and forgives small spelling mistakes.

Company pages and live checks are not built yet.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000. `npm test` checks the search.

## Data

- `data/companies.json`: 10 companies researched from public pages with AI help, then checked.
- `data/taxpayers.json`: platinum and gold award winners for 2017 E.C., from the [ministry newspaper, issue 190](https://t.me/MoREthiopiaOfficial/7884), 22 October 2025. It is an award list, not a ranking. Winners listed under a person's own name are left out.

Company logos belong to their owners and are shown only to identify them.
