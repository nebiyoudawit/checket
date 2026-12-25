# CheckET

Check an Ethiopian company in Amharic or English. Every fact shows its source and date.

![The CheckET landing page](docs/landing-page.png)

![How Habesha Breweries became Dutch-owned](docs/who-owns-it.gif)

[See a full company page](docs/company-page.png)

Built for the "Ethiopian Company Intelligence" hackathon challenge, 24 to 25 December 2026.

## What it does

- **Search** in Amharic or English over the companies we researched and the award-winning taxpayers on the Ministry of Revenues list. It treats Amharic letters that sound the same as one and forgives small spelling mistakes.
- **Company pages** with the same 20 main facts for each company. Each fact links to its source and date. When sources disagree, both answers are shown. When we found nothing, the page says "Not found".
- **Pictures that move**: 100 threads show who owns each company, 1% per thread, and shift when ownership changed. A test checks that every figure in a picture is in a sourced fact.
- **One-page check** to print or save as a PDF before doing business.
- **Compare** companies side by side, see **who owns whom**, and read **news and jobs**.
- **Live check** of a company we have not researched. It shows the main details and the logo first, then fills in the rest. It needs the two keys below.

## How a live check works

1. Look the name up on the ministry list, and search the web for public pages. Facebook, LinkedIn and other sites that need a login are left out.
2. Work out exactly which company is meant. If the name fits several, such as "Awash", we ask "Which one did you mean?" and collect nothing until someone picks.
3. Read the company's own website first and take the logo from there, then search once for each main detail with the full name. A logo must stand where a site puts its own, or carry the company's name, and the AI looks at it, so a donor's or partner's logo is not shown. Pages about a similarly named company are left out. An address that now belongs to someone else gives no logo.
4. Ask an AI model to pick out facts, each with an exact quote from a page. The eight main details (names, what it does, owner, leader, head office, start year, company type) get their own question.
5. Ordinary code checks that the quote and its numbers really are on that page. "See the proof" under each live fact shows the quote.
6. A second AI check asks whether the quote proves the fact and is about the same company.
7. Search again for main details that are missing, or for an owner that looks out of date.
8. Facts that fail are thrown out and listed with the reason. Most checks take 5 to 60 seconds. One stops after two and a half minutes at the latest and says what it could not finish.

If one AI model is busy or has reached its free limit, the next one is asked.

## AI mistakes we caught

| What the AI did | How we caught it | What we changed |
|---|---|---|
| Threw out 21 facts about Kadisco Paint, because it took "Kadisco Asian Paints" for a different company | A test of the live site on a company nobody had researched, and its "Thrown out" list | The second check now gets the company's other names and its own website. The same check went from 2 facts to 13 |
| Listed another employer's job on Dangote's page | Opening the job's own page | Code now requires the advert to name the company |
| Said BGI's ownership of Raya Brewery might be out of date, when the reported sale was to BGI itself | A test of the live site on Raya Brewery | Code now recognises the buyer in a sale |
| Gave the founders of Dashen Bank as its owner | Reading a live check of ዳሸን ባንክ ourselves | Code now throws out an owner when the quote only says who started the company |

Each of these has a test in `test/check.test.mjs`.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000. `npm test` runs the tests.

Live checks need two keys, in a `.env.local` file or in the host's settings: one for the AI, and one for web search from either [Exa](https://exa.ai) or [Tavily](https://tavily.com). With both search keys, Exa steps in when Tavily fails. Never commit them.

```
GEMINI_API_KEY=
EXA_API_KEY=       # or TAVILY_API_KEY
```

Without the keys, everything else works and the live check says it is switched off.

## Data

- `data/companies.json`: the companies researched from public pages with AI help, then checked.
- `data/profiles/`: the facts, sources and dates behind each company page.
- `lib/pictures.mjs`: what each company page draws, and which facts it draws from.
- `data/map.json`: the shape of Ethiopia as dots, made from [Natural Earth](https://www.naturalearthdata.com/) through the [world-atlas](https://github.com/topojson/world-atlas) package. Town positions are approximate.
- `data/taxpayers.json`: platinum and gold award winners for 2017 E.C., from the [ministry newspaper, issue 190](https://t.me/MoREthiopiaOfficial/7884), 22 October 2025. It is an award list, not a ranking. Winners listed under a person's own name are left out.

Company logos belong to their owners and are shown only to identify them.
