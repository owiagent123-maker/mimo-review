/* MiMo Review - client-only AI code review dashboard. */
const API_BASE = 'https://token-plan-sgp.xiaomimimo.com/v1/chat/completions';
const $ = (id) => document.getElementById(id);

const els = {
  code: $('codeInput'), lines: $('lineNumbers'), hl: $('highlightCode'), lang: $('languageSelect'),
  review: $('reviewBtn'), sample: $('sampleBtn'), clear: $('clearBtn'), spinner: document.querySelector('.spinner'),
  modal: $('settingsModal'), settings: $('settingsBtn'), save: $('saveSettings'), apiKey: $('apiKeyInput'), model: $('modelSelect'), depth: $('depthSelect'),
  dashboard: $('dashboard'), empty: $('emptyState'), loading: $('loadingState'), status: $('statusPill'),
  scoreRing: $('scoreRing'), scoreValue: $('scoreValue'), scoreLabel: $('scoreLabel'), critical: $('criticalCount'), warning: $('warningCount'), info: $('infoCount'),
  issues: $('issuesList'), summary: $('summaryContent'), historyToggle: $('historyToggle'), historyPanel: $('historyPanel'), historyList: $('historyList'), historyCount: $('historyCount'), closeHistory: $('closeHistory')
};

let metricsChart;
let settings = JSON.parse(localStorage.getItem('mimo-review-settings') || '{}');
let history = JSON.parse(localStorage.getItem('mimo-review-history') || '[]');

const samples = {
  javascript: `const express = require('express');
const app = express();
app.get('/user', (req, res) => {
  const id = req.query.id;
  const sql = "SELECT * FROM users WHERE id = " + id;
  db.query(sql, (err, rows) => {
    if (err) console.log(err);
    res.send(rows[0]);
  });
});
function calculate(items) {
  let total = 0;
  for (var i = 0; i <= items.length; i++) total += items[i].price;
  return total;
}`,
  python: `import pickle

def load_user(raw):
    user = pickle.loads(raw)
    password = user.get('password')
    print('password:', password)
    return user

def average(values):
    total = 0
    for i in range(len(values)+1):
        total += values[i]
    return total / len(values)`
};

function init() {
  els.apiKey.value = settings.apiKey || ''; els.model.value = settings.model || 'mimo-v2.5-pro'; els.depth.value = settings.depth || 'standard';
  updateHistoryUI(); updateEditor();
  els.code.addEventListener('input', updateEditor); els.code.addEventListener('scroll', syncScroll); els.lang.addEventListener('change', updateEditor);
  els.review.addEventListener('click', reviewCode); els.sample.addEventListener('click', loadSample); els.clear.addEventListener('click', clearAll);
  els.settings.addEventListener('click', () => els.modal.showModal()); els.save.addEventListener('click', saveSettings);
  els.historyToggle.addEventListener('click', () => els.historyPanel.classList.toggle('open')); els.closeHistory.addEventListener('click', () => els.historyPanel.classList.remove('open'));
}

function updateEditor() {
  const text = els.code.value || '';
  els.lines.textContent = Array.from({ length: Math.max(1, text.split('\n').length) }, (_, i) => i + 1).join('\n');
  els.hl.className = `language-${els.lang.value}`;
  els.hl.textContent = text + '\n';
  if (window.hljs) hljs.highlightElement(els.hl);
}
function syncScroll(){ document.querySelector('.highlight-preview').scrollTop = els.code.scrollTop; els.lines.scrollTop = els.code.scrollTop; }
function loadSample(){ els.code.value = samples[els.lang.value] || samples.javascript; updateEditor(); }
function clearAll(){ els.code.value=''; updateEditor(); els.dashboard.hidden=true; els.empty.hidden=false; els.status.textContent='Ready'; }
function saveSettings(){ settings={ apiKey: els.apiKey.value.trim(), model: els.model.value, depth: els.depth.value }; localStorage.setItem('mimo-review-settings', JSON.stringify(settings)); }

function systemPrompt(depth) {
  const depthText = { quick:'Be concise and prioritize only the highest-impact findings.', standard:'Provide balanced coverage across correctness, security, performance, readability, and maintainability.', deep:'Perform a rigorous senior-engineer review, include subtle bugs, edge cases, exploitability, and architecture-level improvements.' }[depth];
  return `${depthText}\nAnalyze the submitted code. Return ONLY valid JSON, no fences, with this exact shape: {"score":0-100,"metrics":{"readability":0-10,"maintainability":0-10,"performance":0-10,"security":0-10,"bestPractices":0-10},"issues":[{"severity":"critical|warning|info","line":number,"message":"clear description","fix":"specific suggested fix"}],"summary":"markdown overall assessment"}. Severity critical means security/data loss/crash, warning means bug/performance/maintainability risk, info means style or minor improvement.`;
}

async function reviewCode() {
  const code = els.code.value.trim();
  if (!code) return toast('Paste code or load a sample first.');
  saveSettings(); if (!settings.apiKey) { els.modal.showModal(); return toast('Add your MiMo API key to continue.'); }
  setLoading(true);
  const body = { model: settings.model || 'mimo-v2.5-pro', stream: true, temperature: 0.2, messages: [
    { role:'system', content: systemPrompt(settings.depth || 'standard') },
    { role:'user', content: `Language: ${els.lang.value}\n\nCode:\n${code}` }
  ]};
  try {
    const res = await fetch(API_BASE, { method:'POST', headers:{ 'Content-Type':'application/json', 'Authorization':`Bearer ${settings.apiKey}` }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(`MiMo API error ${res.status}: ${await res.text()}`);
    const raw = await readStream(res);
    const data = parseJson(raw);
    renderDashboard(data); addHistory({ code, language: els.lang.value, result: data, at: Date.now() });
  } catch (err) {
    console.error(err); toast(err.message || 'Review failed');
    // Keep app demonstrable if API fails: render deterministic local analysis clearly marked.
    const fallback = localReview(code); renderDashboard(fallback); els.status.textContent = 'Offline demo';
  } finally { setLoading(false); }
}

async function readStream(res) {
  const reader = res.body.getReader(); const decoder = new TextDecoder(); let full='';
  while (true) { const {done,value}=await reader.read(); if(done) break; const chunk=decoder.decode(value,{stream:true});
    for (const line of chunk.split('\n')) { if (!line.startsWith('data:')) continue; const data=line.slice(5).trim(); if(data==='[DONE]') continue;
      try { full += JSON.parse(data).choices?.[0]?.delta?.content || ''; } catch {}
    }
  } return full;
}
function parseJson(raw){ const cleaned=raw.trim().replace(/^```json|```$/g,'').trim(); const match=cleaned.match(/\{[\s\S]*\}/); if(!match) throw new Error('MiMo returned no JSON payload'); return JSON.parse(match[0]); }

function renderDashboard(data) {
  els.empty.hidden=true; els.loading.hidden=true; els.dashboard.hidden=false; els.status.textContent='Reviewed';
  const score = Number(data.score || 0); const color = score>=80?'var(--green)':score>=55?'var(--yellow)':'var(--red)';
  els.scoreRing.style.setProperty('--score', score); els.scoreRing.style.setProperty('--score-color', color); els.scoreValue.textContent=score;
  els.scoreLabel.textContent = score>=80?'Production-ready with minor polish':score>=55?'Needs targeted improvements':'High-risk code requiring fixes';
  const counts = {critical:0, warning:0, info:0}; (data.issues||[]).forEach(i=>counts[i.severity] = (counts[i.severity]||0)+1);
  els.critical.textContent=counts.critical; els.warning.textContent=counts.warning; els.info.textContent=counts.info;
  renderChart(data.metrics || {}); renderIssues(data.issues || []);
  els.summary.innerHTML = marked.parse(data.summary || 'No summary returned.');
}
function renderChart(m){ const labels=['Readability','Maintainability','Performance','Security','Best Practices']; const values=[m.readability,m.maintainability,m.performance,m.security,m.bestPractices].map(v=>Number(v||0));
  if(metricsChart) metricsChart.destroy(); metricsChart=new Chart($('metricsChart'),{ type:'radar', data:{ labels, datasets:[{ label:'Quality', data:values, borderColor:'#FF6900', backgroundColor:'rgba(255,105,0,.22)', pointBackgroundColor:'#FF6900' }]}, options:{ scales:{ r:{ min:0,max:10,grid:{color:'rgba(255,255,255,.12)'},angleLines:{color:'rgba(255,255,255,.12)'},pointLabels:{color:'#c9d1d9'},ticks:{display:false}}}, plugins:{legend:{labels:{color:'#c9d1d9'}}}} }); }
function renderIssues(issues){ els.issues.innerHTML = issues.length ? issues.map((i,idx)=>`<details class="issue-card ${i.severity}" ${idx===0?'open':''}><summary><strong>${icon(i.severity)} ${i.severity.toUpperCase()}</strong><span>Line ${i.line || '?'}</span><span>${escapeHtml(i.message||'Issue detected')}</span></summary><div class="issue-body">Suggested fix:<div class="fix">${escapeHtml(i.fix||'Refactor this section following language best practices.')}</div></div></details>`).join('') : '<p class="hint">No issues found. Great work.</p>'; }
function icon(s){ return s==='critical'?'⛔':s==='warning'?'⚠️':'ℹ️'; }
function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c])); }
function setLoading(on){ els.review.disabled=on; els.spinner.hidden=!on; document.querySelector('.btn-text').textContent=on?'Reviewing':'Review Code'; els.loading.hidden=!on; if(on){els.empty.hidden=true;els.dashboard.hidden=true;els.status.textContent='Streaming from MiMo…';} }
function toast(msg){ els.status.textContent=msg; setTimeout(()=>{ if(els.status.textContent===msg) els.status.textContent='Ready'; },3500); }

function addHistory(item){ history.unshift(item); history=history.slice(0,10); localStorage.setItem('mimo-review-history',JSON.stringify(history)); updateHistoryUI(); }
function updateHistoryUI(){ els.historyCount.textContent=history.length; els.historyList.innerHTML = history.length ? history.map((h,i)=>`<div class="history-item" data-i="${i}"><strong>${h.language} · Score ${h.result.score}</strong><small>${new Date(h.at).toLocaleString()} · ${h.code.split('\n')[0].slice(0,52)}</small></div>`).join('') : '<p class="hint">No reviews yet.</p>'; document.querySelectorAll('.history-item').forEach(el=>el.onclick=()=>loadHistory(Number(el.dataset.i))); }
function loadHistory(i){ const h=history[i]; if(!h) return; els.code.value=h.code; els.lang.value=h.language; updateEditor(); renderDashboard(h.result); els.historyPanel.classList.remove('open'); }

function localReview(code){ const issues=[]; if(/SELECT .*\+|query\(/i.test(code)) issues.push({severity:'critical',line:code.split('\n').findIndex(l=>/SELECT|query\(/i.test(l))+1,message:'Potential SQL injection or unsafe database query composition.',fix:'Use parameterized queries/prepared statements and validate inputs.'}); if(/pickle\.loads|eval\(|innerHTML\s*=/.test(code)) issues.push({severity:'critical',line:code.split('\n').findIndex(l=>/pickle\.loads|eval\(|innerHTML\s*=/.test(l))+1,message:'Unsafe deserialization or code/HTML execution can lead to remote code execution or XSS.',fix:'Avoid unsafe APIs for untrusted data; use safe parsers and output encoding.'}); if(/console\.log\(|print\(/.test(code)) issues.push({severity:'info',line:code.split('\n').findIndex(l=>/console\.log\(|print\(/.test(l))+1,message:'Debug logging may leak sensitive information in production.',fix:'Use structured logging with redaction and environment-based log levels.'}); if(/<=\s*\w+\.length|range\(len\(.+\)\+1\)/.test(code)) issues.push({severity:'warning',line:code.split('\n').findIndex(l=>/<=\s*\w+\.length|range\(len\(.+\)\+1\)/.test(l))+1,message:'Likely off-by-one loop can access outside array bounds.',fix:'Iterate with < length or direct iteration over collection items.'}); return { score: Math.max(35, 86 - issues.length*14), metrics:{readability:7,maintainability:6,performance:6,security:issues.some(i=>i.severity==='critical')?3:7,bestPractices:6}, issues, summary:'**Offline demo review:** MiMo API was unreachable or not configured, so a local heuristic review was rendered to keep the dashboard usable. Configure a valid API key for full MiMo analysis.'}; }

init();
