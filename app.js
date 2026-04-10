/* ─────────────────────────────────────────────────────────────
   AI Opportunity Scanner
   Built by Roman Martins · romanmartins.com
   Uses the Anthropic Claude API via Vercel serverless function
───────────────────────────────────────────────────────────── */

/* ─── DOM refs ────────────────────────────────────────────── */
const $ = id => document.getElementById(id);

const inputSection     = $('input-section');
const scanForm         = $('scan-form');
const loadingEl        = $('loading');
const loadingText      = $('loading-text');
const resultsSection   = $('results-section');
const resultsTitle     = $('results-title');
const summaryBadges    = $('summary-badges');
const opportunityCards = $('opportunity-cards');
const fullBrief        = $('full-brief');
const copyBtn          = $('copy-btn');
const rescanBtn        = $('rescan-btn');
const rescanBtn2       = $('rescan-btn-2');

/* ─── Init ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  scanForm.addEventListener('submit', handleScan);
  copyBtn.addEventListener('click', handleCopy);
  rescanBtn.addEventListener('click', handleRescan);
  rescanBtn2.addEventListener('click', handleRescan);
});

/* ─── Scan ────────────────────────────────────────────────── */
async function handleScan(e) {
  e.preventDefault();

  const company = $('f-company').value.trim();
  const tasks   = $('f-tasks').value.trim();
  const tools   = $('f-tools').value.trim();
  const goal    = $('f-goal').value;
  const aiLevel = $('f-ai').value;

  if (company.length < 20) {
    $('f-company').focus();
    return;
  }

  const context = buildContext(company, tasks, tools, goal, aiLevel);

  inputSection.classList.add('hidden');
  showLoading('Scanning for opportunities...');

  try {
    // Phase 1: structured opportunity list
    const opportunities = await scanOpportunities(context);
    loadingText.textContent = 'Writing full analysis...';

    // Phase 2: full markdown brief
    const brief = await generateBrief(context, opportunities);

    hideLoading();
    showResults(company, opportunities, brief);
  } catch (err) {
    hideLoading();
    inputSection.classList.remove('hidden');
    alert(`Error: ${err.message}\n\nPlease try again.`);
  }
}

function buildContext(company, tasks, tools, goal, aiLevel) {
  const goalLabels = {
    efficiency: 'Save time / reduce manual work',
    revenue:    'Grow revenue / improve conversion',
    quality:    'Improve output quality / reduce errors',
    cost:       'Reduce costs / headcount',
    cx:         'Improve customer experience',
    speed:      'Move faster / ship quicker',
  };
  const aiLabels = {
    none:      'None — starting from scratch',
    exploring: 'Exploring — some ad-hoc use',
    pilot:     'Pilot — one or two tools in use',
    scaling:   'Scaling — AI deployed, want more',
  };

  return [
    `Company/team: ${company}`,
    tasks   ? `Most time-consuming tasks: ${tasks}` : '',
    tools   ? `Current tools & stack: ${tools}` : '',
    `Primary goal: ${goalLabels[goal] || goal}`,
    `Current AI usage: ${aiLabels[aiLevel] || aiLevel}`,
  ].filter(Boolean).join('\n\n');
}

/* ─── Phase 1: Opportunity List ───────────────────────────── */
async function scanOpportunities(context) {
  const system = `You are a senior AI strategy consultant. Analyse the company context and identify the top AI opportunities.

Return ONLY a valid JSON array of 5–8 opportunity objects. No preamble, no explanation — just the JSON array.

Each object must have exactly these fields:
{
  "title": "short opportunity name (5-8 words)",
  "category": "one of: Content & Comms | Customer Experience | Data & Analytics | Operations & Workflow | Sales & Revenue | Product & Development",
  "tier": "quick-win or strategic-bet",
  "impact": "High | Medium | Low",
  "effort": "Low | Medium | High",
  "time_to_value": "e.g. 1-2 weeks or 2-3 months",
  "ai_type": "e.g. LLM text generation, RAG, classification, summarisation, agentic workflow, voice AI",
  "tools": ["Tool1", "Tool2"],
  "description": "1-2 sentence plain-English description of what this automates and why it matters"
}

Tier rules:
- quick-win: Low or Medium effort, visible value within 4 weeks
- strategic-bet: Higher effort or longer runway, but transformational impact

Rank quick-wins first (sorted by impact DESC), then strategic-bets.
Tools should be specific (e.g. "Claude API", "Zapier", "Make", "n8n", "Intercom Fin", "HubSpot AI", "Notion AI") not generic.`;

  const raw = await callClaude(
    [{ role: 'user', content: context }],
    system,
    2400
  );

  const list = parseJsonArray(raw);
  if (!list || list.length === 0) throw new Error('No opportunities returned. Please try again.');

  return list;
}

/* ─── Phase 2: Full Brief ─────────────────────────────────── */
async function generateBrief(context, opportunities) {
  const oppSummary = opportunities.map((o, i) =>
    `${i + 1}. ${o.title} [${o.tier}] — ${o.description}`
  ).join('\n');

  const system = `You are a senior AI strategy consultant writing an executive opportunity brief. Based on the company context and identified opportunities below, write a comprehensive but action-oriented analysis in markdown.

Use this structure:

## AI Opportunity Brief

### Executive Summary
[3-4 sentence summary: where AI will create most value for this company, what to do first, expected business impact]

### Where to Start
[Identify the single highest-priority first action. Be specific about what to build, what tool to use, and what to measure.]

### Opportunity Deep-Dives

For each of the top 3 most impactful opportunities, write a brief section:

#### [Opportunity Name]
**What it does:** [1 sentence]
**How to implement:** [2-3 concrete steps]
**Success metric:** [specific KPI]
**Recommended tool:** [specific tool with brief reason]

### Risks to Watch
- [Risk 1 and brief mitigation]
- [Risk 2 and brief mitigation]

### 90-Day Roadmap

| Weeks | Focus | Deliverable |
|-------|-------|-------------|
| 1–2   | [action] | [output] |
| 3–6   | [action] | [output] |
| 7–12  | [action] | [output] |

---
*Generated by AI Opportunity Scanner · [romanmartins.com](https://romanmartins.com)*

Write in a direct, confident tone. Be specific. No filler. Avoid generic AI buzzwords.`;

  return await callClaude(
    [{ role: 'user', content: `${context}\n\nIdentified opportunities:\n${oppSummary}` }],
    system,
    2000
  );
}

/* ─── Render Results ──────────────────────────────────────── */
function showResults(company, opportunities, brief) {
  // Title
  const companyName = company.split(/[,.\n]/)[0].trim().slice(0, 60);
  resultsTitle.textContent = companyName;

  // Summary badges
  const quickWins     = opportunities.filter(o => o.tier === 'quick-win').length;
  const strategic     = opportunities.filter(o => o.tier === 'strategic-bet').length;
  const highImpact    = opportunities.filter(o => o.impact === 'High').length;

  summaryBadges.innerHTML = '';
  addBadge(summaryBadges, '⚡', `${quickWins} Quick Win${quickWins !== 1 ? 's' : ''}`, 'badge-green');
  addBadge(summaryBadges, '◎', `${strategic} Strategic Bet${strategic !== 1 ? 's' : ''}`, 'badge-purple');
  addBadge(summaryBadges, '▲', `${highImpact} High Impact`, 'badge-amber');
  addBadge(summaryBadges, '◈', `${opportunities.length} Total Opportunities`, 'badge-blue');

  // Opportunity cards
  opportunityCards.innerHTML = '';

  const quickOps = opportunities.filter(o => o.tier === 'quick-win');
  const stratOps = opportunities.filter(o => o.tier === 'strategic-bet');

  if (quickOps.length) {
    const section = makeTierSection('Quick Wins', 'tier-quick');
    quickOps.forEach((opp, i) => section.appendChild(makeOppCard(opp, i + 1, 'quick-win')));
    opportunityCards.appendChild(section);
  }

  if (stratOps.length) {
    const section = makeTierSection('Strategic Bets', 'tier-strategic');
    stratOps.forEach((opp, i) => section.appendChild(makeOppCard(opp, quickOps.length + i + 1, 'strategic-bet')));
    opportunityCards.appendChild(section);
  }

  // Full brief
  fullBrief.innerHTML = marked.parse(brief);

  // Show
  resultsSection.classList.remove('hidden');
  resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function makeTierSection(label, cls) {
  const section = document.createElement('div');
  section.className = `tier-section ${cls}`;

  const tierLabel = document.createElement('div');
  tierLabel.className = 'tier-label';
  tierLabel.innerHTML = `<span class="tier-dot"></span>${label}`;
  section.appendChild(tierLabel);

  return section;
}

function makeOppCard(opp, rank, cls) {
  const card = document.createElement('div');
  card.className = `opp-card ${cls}`;

  const impactColor = { High: '#3ecf8e', Medium: '#f5a623', Low: '#666' }[opp.impact] || '#666';
  const effortColor = { Low: '#3ecf8e', Medium: '#f5a623', High: '#e05a5a' }[opp.effort] || '#666';

  const tools = Array.isArray(opp.tools)
    ? opp.tools.slice(0, 4).map(t => `<span class="tool-tag">${esc(t)}</span>`).join('')
    : '';

  card.innerHTML = `
    <div class="opp-header">
      <div>
        <div class="opp-title">${esc(opp.title)}</div>
        <div class="opp-category">${esc(opp.category || '')}</div>
      </div>
      <div class="opp-rank">#${rank}</div>
    </div>
    <div class="opp-meta">
      <span class="opp-pill"><span class="pill-label">Impact</span> <span style="color:${impactColor};font-weight:700">${esc(opp.impact)}</span></span>
      <span class="opp-pill"><span class="pill-label">Effort</span> <span style="color:${effortColor};font-weight:700">${esc(opp.effort)}</span></span>
      <span class="opp-pill"><span class="pill-label">Time to value</span> ${esc(opp.time_to_value)}</span>
      <span class="opp-pill">${esc(opp.ai_type)}</span>
    </div>
    ${opp.description ? `<div class="opp-description">${esc(opp.description)}</div>` : ''}
    ${tools ? `<div class="opp-tools">${tools}</div>` : ''}
  `;

  return card;
}

function addBadge(container, icon, text, cls) {
  const badge = document.createElement('span');
  badge.className = `badge ${cls}`;
  badge.innerHTML = `${icon} ${esc(text)}`;
  container.appendChild(badge);
}

function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

/* ─── Copy & Rescan ───────────────────────────────────────── */
function handleCopy() {
  const text = fullBrief.innerText;
  navigator.clipboard.writeText(text).then(() => {
    copyBtn.textContent = 'Copied!';
    setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000);
  });
}

function handleRescan() {
  resultsSection.classList.add('hidden');
  summaryBadges.innerHTML = '';
  opportunityCards.innerHTML = '';
  fullBrief.innerHTML = '';
  scanForm.reset();
  inputSection.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ─── Claude API ──────────────────────────────────────────── */
/* ─── JSON Helpers ────────────────────────────────────────── */
function parseJsonArray(raw) {
  // Strip markdown code fences if present
  let s = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '');
  // Extract the outermost array
  const start = s.indexOf('[');
  const end   = s.lastIndexOf(']');
  if (start === -1 || end === -1) throw new Error('Could not find JSON array in response. Please try again.');
  s = s.slice(start, end + 1);
  try {
    return JSON.parse(s);
  } catch {
    // Last-ditch: strip control characters that break JSON
    s = s.replace(/[\x00-\x1F\x7F]/g, ' ');
    return JSON.parse(s);
  }
}

async function callClaude(messages, system, max_tokens = 1024) {
  const response = await fetch('/api/claude', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages, system, max_tokens }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    if (response.status === 429) throw new Error('Rate limit reached. Please wait a moment and try again.');
    throw new Error(err?.error ?? `Server error ${response.status}. Please try again.`);
  }

  const data = await response.json();
  return data.content?.[0]?.text ?? '';
}

/* ─── Loading ─────────────────────────────────────────────── */
function showLoading(text) {
  loadingText.textContent = text;
  loadingEl.classList.remove('hidden');
}

function hideLoading() {
  loadingEl.classList.add('hidden');
}
