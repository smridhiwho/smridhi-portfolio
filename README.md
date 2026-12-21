# smridhi-portfolio

Dark, photo-forward, chapter-based portfolio (no infinite scroll) with a self-hosted LLM and an agent-readable layer.
Everything is rendered from `data/profile.json`. Edit that file, nothing else, to change content.

## Deploy
**Netlify:** import the repo; `netlify.toml` sets build `node build.mjs`, publish `dist`, and serves the chat function at `/api/chat`. No dashboard settings needed beyond env vars.
**Vercel:** `vercel.json` does the same.

1. Replace the contents of your `smridhi-portfolio` repo with these files, push, import the repo in Vercel.
   Build settings are already in `vercel.json` (`node build.mjs` to `dist/`).
2. Set `site` in `data/profile.json` to your real domain (currently https://www.beyondsystems.xyz).
3. Local preview: `node build.mjs && npx serve dist` (chat runs in retrieval mode locally unless you set env vars).

## Self-hosted LLM
Vercel cannot run a model, so the site proxies `/api/chat` to a model you host.
```bash
ollama pull llama3.2:3b && ollama serve            # or llama.cpp server / vLLM
cloudflared tunnel --url http://localhost:11434    # prints a public https URL
```
Vercel env vars: `LLM_BASE_URL` (the tunnel URL), `LLM_MODEL` (default `llama3.2:3b`),
optional `LLM_API_KEY`, or `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` if the tunnel sits behind Cloudflare Access.
When the model is offline the chat degrades to keyword retrieval over the same facts, so the page never looks broken.
The model is grounded on the profile only, capped at 6 turns and 400 chars, with a best-effort rate limit.

## Agent and GEO layer
`/llms.txt`, `/llms-full.txt`, `/resume.json` (JSON Resume), `/data/profile.json`, `/agents.html` (fit by role with proof links),
schema.org `Person` JSON-LD, `robots.txt` allowing AI crawlers, `sitemap.xml`. All sections exist in the HTML at load,
so crawlers that do not run JS still see everything.

## Before you ship
- Add a proof link for every claim you add to `fit`. Agents and humans both penalise unverifiable claims.
- Update the Instagram follower figure in `content.reach` (it is dated July 2026).
- Optional: add a headshot to `assets/` and an OG image.
