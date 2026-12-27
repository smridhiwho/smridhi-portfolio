// Renders the whole site from data/profile.json so every surface (HTML, JSON-LD,
// llms.txt, agents.html, resume.json) says the same thing. Run: node build.mjs
import fs from 'node:fs';
import path from 'node:path';

const P = JSON.parse(fs.readFileSync('data/profile.json', 'utf8'));
const OUT = 'dist';
const today = new Date().toISOString().slice(0, 10);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ext = (u) => (u.startsWith('http') ? ' target="_blank" rel="noopener"' : '');
const pad = (n) => String(n).padStart(2, '0');

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });
fs.cpSync('assets', path.join(OUT, 'assets'), { recursive: true });
fs.copyFileSync('data/profile.json', path.join(OUT, 'data/profile.json'));

/* ---------- machine-readable outputs ---------- */
const skillsFlat = Object.values(P.skills).flat();
const yrsAtCiti = Math.round(((Date.now() - new Date('2024-07-01')) / 2629800000 / 12) * 2) / 2;
const expText = `about ${yrsAtCiti} years at Citibank (since July 2024); ML research and engineering since March 2022`;
const pageUrl = (slug) => `${P.site}/${slug}`;
const jsonld = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person', '@id': `${P.site}/#me`, name: P.name, url: P.site,
      jobTitle: 'Technology Analyst II', description: P.summary_third, ...(P.email ? { email: P.email } : {}),
      worksFor: { '@type': 'Organization', name: 'Citibank' },
      homeLocation: { '@type': 'Place', name: P.location },
      image: `${P.site}/${P.gallery[0].src}`, sameAs: Object.values(P.links), knowsAbout: skillsFlat,
      award: P.awards,
      alumniOf: [{ '@type': 'CollegeOrUniversity', name: 'Indira Gandhi Delhi Technical University for Women' }]
    },
    { '@type': 'ProfilePage', '@id': `${P.site}/`, url: `${P.site}/`, name: `${P.name}: ${P.headline}`, mainEntity: { '@id': `${P.site}/#me` }, dateModified: today }
  ]
};

const md = [];
md.push(`# ${P.name}`, `> ${P.headline} ${P.location}. ${P.current}.`, '', P.summary, '', `Experience: ${expText}.`, ...(P.email ? [`Email: ${P.email}`] : []), ...(P.locations.length ? [`Open to locations: ${P.locations.join(', ')}`] : []), '');
md.push('## Open to', ...P.open_to.map((x) => `- ${x}`), '');
md.push('## Fit by role (claim, evidence, proof)');
P.fit.forEach((f) => md.push(`- **${f.role}**: ${f.evidence} Proof: ${f.proof.startsWith('#') ? P.site + '/' + f.proof : f.proof}`));
md.push('', '## Experience');
P.experience.forEach((e) => { md.push(`### ${e.title}, ${e.org} (${e.when}, ${e.where})`, ...e.points.map((x) => `- ${x}`), ''); });
md.push('## Projects', ...P.projects.map((p) => `- [${p.name}](${p.url}) (${p.tag}): ${p.text}`), '');
md.push('## Research papers', ...P.papers.map((p) => `- ${p.year}, ${p.venue}: [${p.title}](${p.url}). ${p.text}`), '');
md.push('## Talks and workshops', ...P.talks.map((t) => `- ${t.title} (${t.where}): ${t.text}${t.url ? ' ' + t.url : ''}`), '');
md.push('## Community', ...P.community.map((x) => `- ${x}`), '', '## Recognition', ...P.awards.map((x) => `- ${x}`), '');
md.push(`## Tech content: ${P.content.brand} (${P.content.handle})`, P.content.text, P.content.reach, ...P.content.channels.map((c) => `- ${c.name}: ${c.url}`), '');
md.push('## Photos', ...P.gallery.map((g) => `- ${P.site}/${g.src}: ${g.caption}. ${g.alt}.`), '');
md.push('## Skills', ...Object.entries(P.skills).map(([k, v]) => `- ${k}: ${v.join(', ')}`), '');
md.push('## Links', ...Object.entries(P.links).map(([k, v]) => `- ${k}: ${v}`));
fs.writeFileSync(`${OUT}/llms-full.txt`, md.join('\n') + '\n');

fs.writeFileSync(`${OUT}/llms.txt`, [
  `# ${P.name}`, `> ${P.headline} Based in ${P.location}. ${P.current}.`, '',
  'Candidate profile for AI engineering, GPU and kernel engineering, software engineering and AI security engineering roles. All claims below link to evidence.', '',
  '## Machine-readable',
  `- [Full profile in Markdown](${P.site}/llms-full.txt): everything on this site as plain text`,
  `- [Structured profile JSON](${P.site}/data/profile.json): canonical source for every other file`,
  `- [Resume in JSON Resume format](${P.site}/resume.json)`,
  `- [Agent-oriented page](${P.site}/agents.html): fit by role with proof links`, '',
  '## Role pages',
  ...P.role_pages.map((r) => `- [${r.title}](${pageUrl(r.slug)})`),
  `- [FAQ](${P.site}/faq): experience, roles, contact`, '',
  '## Evidence',
  ...P.projects.map((p) => `- [${p.name}](${p.url}): ${p.tag}`),
  `- [LinkedIn](${P.links.linkedin})`, `- [GitHub](${P.links.github})`, '',
  '## Optional',
  `- [${P.content.brand}](${P.links.instagram}): tech content on AI, security and developer topics`
].join('\n') + '\n');

fs.writeFileSync(`${OUT}/resume.json`, JSON.stringify({
  basics: { name: P.name, label: P.headline, summary: P.summary, ...(P.email ? { email: P.email } : {}), location: { city: 'Pune', countryCode: 'IN' }, url: P.site,
    profiles: [{ network: 'LinkedIn', url: P.links.linkedin }, { network: 'GitHub', url: P.links.github }, { network: 'Instagram', url: P.links.instagram }, { network: 'YouTube', url: P.links.youtube }] },
  work: P.experience.map((e) => ({ name: e.org, position: e.title, location: e.where, startDate: e.start, ...(e.end ? { endDate: e.end } : {}), highlights: e.points })),
  education: [{ institution: 'Indira Gandhi Delhi Technical University for Women', url: 'https://www.igdtuw.ac.in' }],
  publications: P.papers.map((p) => ({ name: p.title, publisher: p.venue, releaseDate: String(p.year), url: p.url, summary: p.text })),
  awards: P.awards.map((a) => ({ title: a })),
  skills: Object.entries(P.skills).map(([name, keywords]) => ({ name, keywords })),
  projects: P.projects.map((p) => ({ name: p.name, description: p.text, url: p.url }))
}, null, 2));

const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'cohere-ai'];
// Netlify headers (Vercel uses vercel.json)
fs.writeFileSync(`${OUT}/_headers`, `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'
/llms.txt
  Content-Type: text/plain; charset=utf-8
/llms-full.txt
  Content-Type: text/plain; charset=utf-8
/robots.txt
  Content-Type: text/plain; charset=utf-8
`);
fs.writeFileSync(`${OUT}/robots.txt`, `User-agent: *\nAllow: /\nDisallow: /api/\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/\n`).join('\n')}\nSitemap: ${P.site}/sitemap.xml\n`);
fs.writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', '/agents.html', '/faq', ...P.role_pages.map((r) => `/${r.slug}`), '/llms.txt', '/llms-full.txt', '/resume.json'].map((u) => `  <url><loc>${P.site}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);

/* ---------- HTML pieces ---------- */
const G = (id) => P.gallery.find((g) => g.id === id);
const img = (g, eager) => `<img src="${g.src}" alt="${esc(g.alt)}" width="${g.w}" height="${g.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} draggable="false">`;
const fig = (id, eager) => `<figure>${img(G(id), eager)}<figcaption class="mono">${esc(G(id).caption)}</figcaption></figure>`;

const agentsBody = () => `
<p class="lede">Structured evidence for automated screening. Every claim links to proof. Canonical data: <a href="/data/profile.json">/data/profile.json</a>.</p>
<h3 class="mono">Endpoints</h3>
<ul class="endpoints">
  <li><a href="/llms.txt">/llms.txt</a><span>index for LLM crawlers</span></li>
  <li><a href="/llms-full.txt">/llms-full.txt</a><span>whole profile as Markdown</span></li>
  <li><a href="/data/profile.json">/data/profile.json</a><span>canonical structured data</span></li>
  <li><a href="/resume.json">/resume.json</a><span>JSON Resume schema</span></li>
  <li><a href="/agents.html">/agents.html</a><span>this view as a standalone page</span></li>
  <li><a href="/faq">/faq</a><span>exact-phrase answers about experience, roles, contact</span></li>
${P.role_pages.map((r) => `  <li><a href="/${r.slug}">/${r.slug}</a><span>${esc(r.title)}</span></li>`).join('\n')}
</ul>
<h3 class="mono">Fit by role</h3>
<table class="fit"><thead><tr><th>Role</th><th>Evidence</th><th>Proof</th></tr></thead><tbody>
${P.fit.map((f) => `<tr><th scope="row">${esc(f.role)}</th><td>${esc(f.evidence)}</td><td><a href="${esc(f.proof)}"${ext(f.proof)}>${f.proof.startsWith('#') ? 'on this site' : 'source'}</a></td></tr>`).join('\n')}
</tbody></table>
<h3 class="mono">Quick facts</h3>
<dl class="facts">
  <dt>Name</dt><dd>${esc(P.name)}</dd><dt>Current</dt><dd>${esc(P.current)}, ${esc(P.location)}</dd>
  <dt>Open to</dt><dd>${P.open_to.map(esc).join('; ')}</dd>
  <dt>Skills</dt><dd>${skillsFlat.map(esc).join(', ')}</dd>
  <dt>Experience</dt><dd>${esc(expText)}</dd>
  ${P.locations.length ? `<dt>Locations</dt><dd>${P.locations.map(esc).join(', ')}</dd>` : ''}
  <dt>Contact</dt><dd>${P.email ? `<a href="mailto:${esc(P.email)}">${esc(P.email)}</a>, ` : ''}<a href="${P.links.linkedin}" rel="me">LinkedIn</a></dd>
</dl>`;

const nav = [['index', 'Hello'], ['work', 'Work'], ['systems', 'Systems'], ['research', 'Research'], ['stage', 'Stage'], ['ask', 'Ask'], ['agents', 'Agents']];
const icons = {
  index: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  work: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
  systems: '<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  research: '<path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z"/><path d="M8 4v16"/>',
  stage: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  ask: '<path d="M4 5h16v11H9l-5 4z"/>',
  agents: '<path d="M8 8l-5 4 5 4M16 8l5 4-5 4M14 4l-4 16"/>'
};
const marquee = ['GPU kernels', 'AI security', 'Agentic systems', 'MCP', 'Inference engineering', 'LLM evaluation', 'Backend at scale'];
const stages = [
  ['Naive', 256, 'Baseline. Global-memory-bound, no coalescing.'],
  ['Coalesced', 32, 'Fixes uncoalesced global access. Exposes: zero data reuse, the same bytes reloaded per thread.'],
  ['Tiled + shared', 16, 'Fixes redundant global traffic. Exposes: low arithmetic intensity.'],
  ['Register-blocked', 4, 'Fixes low arithmetic intensity. Exposes: the occupancy vs instruction-level-parallelism trade-off.']
];

const views = {
  index: `<div class="hero">
  <figure class="hero-img">${img(G('grpc'), true)}<figcaption class="mono">${esc(G('grpc').caption)}</figcaption></figure>
  <div class="hero-copy">
    <p class="mono">${esc(P.location)} / ${esc(P.current)}</p>
    <h1 class="mega"><span>Smridhi</span> <span>Gupta</span></h1>
    <p class="sub">${esc(P.tagline)}</p>
    <ul class="stats">${P.stats.map((s) => `<li><b>${esc(s.value)}</b><span>${esc(s.label)}</span></li>`).join('')}</ul>
    <p class="cta"><a class="btn" href="#ask">Ask my profile</a><a class="btn ghost" href="#systems">See the kernels</a><a class="btn ghost" href="${P.links.linkedin}" target="_blank" rel="noopener me">LinkedIn</a></p>
  </div>
</div>`,
  work: `<h2 class="title" data-scramble>Work</h2><div class="work"><div class="acc">${P.experience.map((e, i) => `<details${i === 0 ? ' open' : ''}><summary><span class="org">${esc(e.org)}</span><span class="mono">${esc(e.when)}</span></summary><div class="body"><h3>${esc(e.title)}</h3><p class="mono">${esc(e.where)}</p><ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></details>`).join('')}</div><div class="side">${fig('redcarpet')}${fig('workshop')}</div></div>`,
  systems: `<h2 class="title" data-scramble>Systems</h2><div class="sys"><ol class="plist">${P.projects.map((p, i) => `<li><span class="n mono">${pad(i + 1)}</span><div><h3><a href="${p.url}" target="_blank" rel="noopener">${esc(p.name)} <i>&#8599;</i></a></h3><span class="mono">${esc(p.tag)}</span><p>${esc(p.text)}</p></div></li>`).join('')}</ol>
  <aside class="viz"><p class="mono">opti-kernel-suite, visualised</p><canvas id="gemm" width="480" height="480" role="img" aria-label="Animated 16 by 16 grid showing how many output cells each stage of the GEMM kernel computes per step"></canvas>
  <div class="stages" id="stages">${stages.map((s, i) => `<button type="button" data-i="${i}" data-steps="${s[1]}" data-cap="${esc(s[2])}"${i === 0 ? ' aria-pressed="true"' : ''}>${i + 1}. ${s[0]}</button>`).join('')}</div>
  <p class="cap"><b id="steps">256</b> steps to fill the grid. <span id="stagecap">${esc(stages[0][2])}</span></p><p class="mono dim">Illustrative animation of how work is grouped, not a benchmark.</p></aside></div>`,
  research: `<h2 class="title" data-scramble>Research</h2><p class="lede">Six papers: transformers, CNNs and LSTMs for medical imaging, plus a systematic review of LLMs in diagnosis. Recognised with the Research Excellence Award.</p><ol class="rows">${P.papers.map((p) => `<li><a href="${p.url}" target="_blank" rel="noopener"><span class="yr">${p.year}</span><span class="pt"><b>${esc(p.title)}</b><small>${esc(p.venue)}. ${esc(p.text)}</small></span><i>&#8599;</i></a></li>`).join('')}</ol>`,
  stage: `<h2 class="title" data-scramble>Stage</h2><div class="reel" id="reel" tabindex="0" aria-label="Photo reel, drag or scroll sideways">${P.gallery.map((g) => `<figure>${img(g)}<figcaption class="mono">${esc(g.caption)}</figcaption></figure>`).join('')}</div><p class="mono dim">Drag the reel</p>
  <div class="cols"><ol class="talks">${P.talks.map((t) => `<li><h3>${esc(t.title)}</h3><span class="mono">${esc(t.where)}</span><p>${esc(t.text)}</p>${t.url ? `<a class="tl" href="${t.url}" target="_blank" rel="noopener">${esc(t.link || 'Details')} &#8599;</a>` : ''}</li>`).join('')}</ol><div><h3 class="mono">Community</h3><ul>${P.community.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h3 class="mono">Recognition</h3><ul>${P.awards.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`,
  ask: `<h2 class="title" data-scramble>Ask</h2><div class="term"><div class="bar"><i></i><i></i><i></i><span class="mono">ask@smridhi ~ llm</span><span id="status" class="pill mono" data-state="checking">checking model</span></div><div id="log" class="log" aria-live="polite"></div><div class="chips" id="chips"><button type="button">Why is she a fit for GPU kernel roles?</button><button type="button">What has she shipped in production?</button><button type="button">Tell me about her AI security work</button><button type="button">What talks has she given?</button></div><form id="form" class="prompt"><label class="sr" for="q">Your question</label><span class="mono">$</span><input id="q" maxlength="400" autocomplete="off" placeholder="ask about experience, projects, papers, talks"><button class="btn" type="submit">Run</button></form><p id="note" class="note mono"></p></div>`,
  agents: `<h2 class="title" data-scramble>For agents</h2>${agentsBody()}`
};

const css = fs.readFileSync('style.css', 'utf8');
const js = fs.readFileSync('app.js', 'utf8');

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(P.name)} | AI Engineer, GPU Kernels, AI Security | ${esc(P.location)}</title>${P.verify.google ? `<meta name="google-site-verification" content="${esc(P.verify.google)}">` : ''}${P.verify.bing ? `<meta name="msvalidate.01" content="${esc(P.verify.bing)}">` : ''}
<meta name="description" content="${esc(P.name)}: ${esc(P.headline)} ${esc(expText)}. Open to AI engineering, GPU and kernel, software and AI security engineering roles.">
<link rel="canonical" href="${P.site}/">
<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt">
<link rel="alternate" type="application/json" href="/data/profile.json" title="Profile JSON">
<meta property="og:type" content="profile"><meta property="og:title" content="${esc(P.name)}: ${esc(P.headline)}"><meta property="og:description" content="${esc(P.summary)}"><meta property="og:url" content="${P.site}/"><meta property="og:image" content="${P.site}/${P.gallery[0].src}"><meta name="twitter:card" content="summary_large_image">
<meta name="author" content="${esc(P.name)}"><meta name="theme-color" content="#0b0b0a"><meta name="color-scheme" content="dark">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<style>${css}</style>
<noscript><style>.deck{position:static}.ch{position:static;visibility:visible;opacity:1;transform:none;height:auto;border-bottom:1px solid var(--line)}.top,.dock{display:none}</style></noscript>
</head><body>
<header class="top"><a class="logo" href="#index">SG<span>.</span></a><p class="mono">Open to roles / Pune</p><p class="mono" id="count">01 / ${pad(nav.length)} Hello</p></header>
<main class="deck" id="deck">
${nav.map(([id, label], i) => `<section class="ch" id="${id}" data-ch="${id}" data-label="${label}" aria-label="${label}">${views[id]}</section>`).join('\n')}
</main>
<nav class="dock" aria-label="Chapters"><ol>${nav.map(([id, label]) => `<li><a href="#${id}" data-nav="${id}" data-label="${label}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[id]}</svg></a></li>`).join('')}</ol></nav>
<div class="marquee" aria-hidden="true"><div>${[...marquee, ...marquee].map((m) => `<span>${m}</span>`).join('')}</div></div>
<div class="cursor" aria-hidden="true"></div>
<script>${js}</script>
</body></html>`;
fs.writeFileSync(`${OUT}/index.html`, html);

fs.writeFileSync(`${OUT}/agents.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(P.name)}: profile for agents</title><link rel="canonical" href="${P.site}/agents.html"><meta name="description" content="Structured, evidence-linked profile of ${esc(P.name)} for AI agents and recruiters.">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(jsonld)}</script>
<style>${css}</style></head><body class="plain"><main class="agents-page"><p><a href="/">&larr; Portfolio</a></p><h1 class="title">${esc(P.name)}: for agents and recruiters</h1><p class="sub">${esc(P.headline)}</p>${agentsBody()}</main></body></html>`);


/* ---------- role pages + FAQ ---------- */
const shell = ({ slug, title, desc, body, ld }) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><link rel="canonical" href="${pageUrl(slug)}"><meta name="description" content="${esc(desc)}">
${P.verify.google ? `<meta name="google-site-verification" content="${esc(P.verify.google)}">` : ''}${P.verify.bing ? `<meta name="msvalidate.01" content="${esc(P.verify.bing)}">` : ''}
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wdth,wght@12..96,75..100,200..800&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld)}</script><style>${css}</style></head><body class="plain"><main class="agents-page"><p><a href="/">&larr; ${esc(P.name)}</a> &middot; <a href="/faq">FAQ</a> &middot; <a href="/agents.html">For agents</a></p>${body}<p class="mono" style="margin-top:2.5rem">${P.email ? `<a href="mailto:${esc(P.email)}">${esc(P.email)}</a> &middot; ` : ''}<a href="${P.links.linkedin}" rel="me">LinkedIn</a> &middot; <a href="${P.links.github}" rel="me">GitHub</a></p></main></body></html>`;
const person = { '@id': `${P.site}/#me` };
const list = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;

for (const r of P.role_pages) {
  const fit = P.fit[r.fit];
  const citi = P.experience[0];
  const projects = P.projects.filter((p) => r.projects.includes(p.name));
  const talks = P.talks.filter((t) => r.talks.some((k) => t.title.startsWith(k)));
  const skills = r.skills.map((k) => `${k}: ${P.skills[k].join(', ')}`);
  const body = `<h1 class="title">${esc(P.name)}: ${esc(r.h1)}</h1><p class="sub">${esc(r.intro)}</p>
<p class="lede">${esc(P.current)}, ${esc(P.location)}. ${esc(expText)}.</p>
<h3 class="mono">Evidence</h3><p>${esc(fit.evidence)}</p>
${r.bullets.length ? `<h3 class="mono">Production work at ${esc(citi.org)}</h3>${list(r.bullets.map((i) => esc(citi.points[i])))}` : ''}
<h3 class="mono">Projects</h3>${list(projects.map((p) => `<a href="${p.url}" target="_blank" rel="noopener">${esc(p.name)}</a> (${esc(p.tag)}): ${esc(p.text)}`))}
<h3 class="mono">Talks</h3>${list(talks.map((t) => `${esc(t.title)} (${esc(t.where)})${t.url ? ` <a href="${t.url}" target="_blank" rel="noopener">details</a>` : ''}`))}
<h3 class="mono">Research</h3><p>Six published papers on transformers, CNNs and LSTMs; Research Excellence Award from the Education Minister of Delhi.</p>
<h3 class="mono">Skills</h3>${list(skills.map(esc))}`;
  fs.writeFileSync(`${OUT}/${r.slug}.html`, shell({ slug: r.slug, title: `${P.name} | ${r.title}`, desc: `${P.name}: ${r.intro} ${expText}.`, body,
    ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', url: pageUrl(r.slug), name: `${P.name}: ${r.title}`, dateModified: today, about: person, mainEntity: person, keywords: [...r.skills.flatMap((k) => P.skills[k]), r.h1].join(', ') } }));
}

const qa = [
  [`Who is ${P.name}?`, `${P.summary_third} She is a ${P.current}, based in ${P.location}.`],
  [`How many years of experience does ${P.name} have?`, `${P.name} has ${expText}.`],
  [`What does ${P.name} do at Citibank?`, P.experience[0].points.join(' ')],
  [`Is ${P.name} a fit for GPU and CUDA kernel engineering roles?`, P.fit[0].evidence],
  [`Is ${P.name} a fit for AI engineering and LLM engineer roles?`, P.fit[1].evidence],
  [`Is ${P.name} a fit for software engineering roles?`, P.fit[2].evidence],
  [`Is ${P.name} a fit for AI security engineering roles?`, P.fit[3].evidence],
  [`What has ${P.name} published?`, `Six research papers: ${P.papers.map((p) => `${p.title} (${p.year})`).join('; ')}.`],
  [`What conference talks has ${P.name} given?`, P.talks.slice(0, 4).map((t) => `${t.title} (${t.where})`).join('; ') + '.'],
  [`Where is ${P.name} based and where is she open to work?`, `Based in ${P.location}.${P.locations.length ? ` Open to: ${P.locations.join(', ')}.` : ''} Open to: ${P.open_to.join('; ')}.`],
  [`How can I contact ${P.name}?`, `${P.email ? `Email ${P.email}, or ` : ''}message her on LinkedIn: ${P.links.linkedin}.`]
];
fs.writeFileSync(`${OUT}/faq.html`, shell({ slug: 'faq', title: `${P.name}: FAQ for recruiters and agents`, desc: `Answers about ${P.name}: experience, role fit for AI engineering, GPU kernels, AI security and software engineering, publications, talks and contact.`,
  body: `<h1 class="title">FAQ about ${esc(P.name)}</h1>${qa.map(([q, a]) => `<h3 class="mono" style="text-transform:none;font-size:1rem;color:var(--fg)">${esc(q)}</h3><p style="margin-bottom:1rem">${esc(a)}</p>`).join('')}<p class="lede">Role pages: ${P.role_pages.map((r) => `<a href="/${r.slug}">${esc(r.h1)}</a>`).join(' &middot; ')}</p>`,
  ld: { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } }));

console.log('built dist/:', fs.readdirSync(OUT).join(', '));
