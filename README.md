# AI Opportunity Scanner

Where should your company use AI? Describe your company or team and get a ranked map of AI opportunities – prioritised by impact, effort, and time to value.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/forkable-factory/ai-opportunity-scanner&env=ANTHROPIC_API_KEY&envDescription=Your%20Anthropic%20API%20key&envLink=https://console.anthropic.com/)

## What It Does

Describe your company: industry, team, key workflows, current tools, and primary goal. Claude analyses the context and returns a ranked list of AI opportunities – each categorised as a Quick Win or Strategic Bet with impact, effort, time to value, and recommended tools. A full executive brief provides a 90-day roadmap.

## Quick Start

1. Click "Deploy with Vercel" above
2. Add your `ANTHROPIC_API_KEY` when prompted
3. Done – your instance is live

## Run Locally

```bash
git clone https://github.com/forkable-factory/ai-opportunity-scanner
cd ai-opportunity-scanner
echo "ANTHROPIC_API_KEY=your-key-here" > .env.local
npx vercel dev
```

## Stack

- Vanilla HTML/CSS/JS (zero dependencies)
- Vercel serverless functions
- Claude API (Anthropic)

## Licence

MIT

---

Part of [Forkable Factory](https://github.com/forkable-factory) – physical products should be developed the way software is.

Built by [Roman Martins](https://romanmartins.com)
