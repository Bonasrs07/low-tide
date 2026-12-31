# Low Tide

**Demo with invented accounts:** turns the numbers of a social media account into one plain sentence that says why reach went up or down, or admits that it cannot tell.

![The sentence "Reach fell 51%, mostly because you posted less often" above a chart of twelve weeks, with the change split into four parts](docs/screenshot.png)

**Try it:** https://low-tide-8s3.pages.dev

A dashboard shows that reach fell by half. It does not say whether you posted less, used other formats, had one lucky post the month before, or whether each post really went less far. Those four need four different answers, so Low Tide measures all four and names the one that did most of it.

## Run it

You need Node 22. No key and no account.

```bash
npm install && npm run dev
```

There are six accounts to look at, and you can paste your own numbers. They stay in your browser.

## How it works

```mermaid
flowchart LR
  P[Posts: date, format, reach] --> W[Whole weeks]
  W --> C[Last 4 weeks against the 4 before]
  C --> S[Split into 4 parts that add up]
  S --> L{Could it be luck?}
  L -->|no| E[One sentence, the reason, a next step]
  L -->|yes| N[It says so, and names no cause]
```

| Folder | What it holds |
| --- | --- |
| `engine/` | The rules, with no screen in them. `split.ts` does the arithmetic, `diagnose.ts` decides, `explain.ts` writes the sentences |
| `data/` | The six invented accounts |
| `evals/` | 1,000 generated accounts with a known cause, and the score below |
| `src/` | The page |

**Stack:** TypeScript, React, Vite, Cloudflare Pages, Vitest, Playwright. The chart is plain SVG. There is no server.

This demo runs on Cloudflare. For production apps I use Supabase and Vercel.

## Three decisions

**1. The parts add up to the change.** One post far beyond the others comes out first. The rest is split into how often you posted, which formats you used and how far each post went. Together they give exactly the difference between the two months, also after rounding on the screen, so anyone can check the sentence with a pencil.

**2. It is allowed to say "I cannot tell".** Reach jumps around by itself. Before it blames weaker posts, the code shuffles the posts of both months many times and counts how often chance alone gives a gap this big. In 200 accounts where nothing had changed, that check brought the false alarms from 90 down to 11. For the same reason it needs eight whole weeks, and the week that is not over never counts as a fall.

**3. No language model.** The question has a right answer that arithmetic can give, the same one every time, and a sentence with a wrong number in it would be worse than no sentence. The sentences are templates, and the tests read them.

## Tests

```bash
npm test                 # the split, the decision and the pasted numbers
npm run eval             # the tables below
npx playwright install chromium && npm run test:browser
```

The eval makes accounts where I know what changed, and asks the rules to find it.

| What changed | Found |
| --- | --- |
| Posted half as often | 198 of 200 |
| Each post went less far | 196 of 200 |
| Stopped making videos | 198 of 200 |
| One big post the month before | 200 of 200 |
| Nothing | 186 of 200 |

In those accounts the change is large. A small one is much harder to see, and this is the real limit of the method:

| Each post lost | Found |
| --- | --- |
| 50% | 188 of 200 |
| 35% | 156 of 200 |
| 25% | 97 of 200 |
| 15% | 39 of 200 |

In the rest it mostly answers that the change is small or could be luck. It named a wrong cause in 5 to 8 of each 200. The accounts come from the same project as the rules, so real ones will be messier than this.

## Put it on Cloudflare

```bash
npx wrangler login
npx wrangler pages project create low-tide --production-branch main
npm run deploy
```

## Left out

- **A connection to a social network.** That needs an approved app and people's accounts. A pasted table shows the same idea.
- **Why each post went less far.** The numbers do not hold that answer. The page suggests what to try and does not pretend to know.
- **Likes, saves, followers and ads.** One measure explained well first.
- **Sign-in and saved accounts.**

Built by me with AI coding agents.

Typeface: [Literata](https://github.com/googlefonts/literata), under the SIL Open Font License.
