// ============================================================
// MAIN APP CONTROLLER — Emotional Mirror
// SPA navigation, page rendering, event handling
// ============================================================

let currentPage = 'home';
let logStep = 0;
let pendingLog = {};
let allLogs = [];

// ---- INIT ----
document.addEventListener('DOMContentLoaded', () => {
  allLogs = getLogs();

  if (!isOnboarded()) {
    showOnboarding();
  } else {
    showPage('home');
  }

  setupNavigation();
  setupThemeToggle();
});

function setupNavigation() {
  // Use event delegation on document for maximum reliability
  document.addEventListener('click', e => {
    const target = e.target.closest('[data-page]');
    if (target) {
      const page = target.dataset.page;
      if (page) showPage(page);
    }
  });
}

function setupThemeToggle() {
  const toggle = document.getElementById('themeToggle');
  if (toggle) toggle.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    const settings = getSettings();
    updateSettings({ lightMode: document.body.classList.contains('light-mode') });
  });
  if (getSettings().lightMode) document.body.classList.add('light-mode');
}

// ---- ONBOARDING ----
function showOnboarding() {
  document.getElementById('onboarding').style.display = 'flex';
  document.getElementById('app').style.display = 'none';
}

function finishOnboarding() {
  seedDemoData();
  allLogs = getLogs();
  setOnboarded();
  document.getElementById('onboarding').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  showPage('home');
  animateIn(document.getElementById('app'));
}

function skipOnboarding() {
  setOnboarded();
  document.getElementById('onboarding').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  showPage('home');
}

// ---- NAVIGATION ----
function showPage(page) {
  currentPage = page;
  allLogs = getLogs();

  // Update nav
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.page === page);
  });

  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Show target page
  const pageEl = document.getElementById(`page-${page}`);
  if (pageEl) {
    pageEl.classList.add('active');
    animateIn(pageEl);
    renderPage(page);
  }

  // Update header title
  const titles = {
    home: 'Emotional Mirror',
    timeline: 'Today\'s Timeline',
    dashboard: 'Emotional Map',
    analytics: 'Deep Analytics',
    patterns: 'Pattern Discovery',
    journal: 'Reflection Journal',
    report: 'Weekly Report',
    ai: 'AI Observer'
  };
  const headerTitle = document.getElementById('headerTitle');
  if (headerTitle) headerTitle.textContent = titles[page] || 'Emotional Mirror';
}

function renderPage(page) {
  switch(page) {
    case 'home':      renderHome(); break;
    case 'timeline':  renderTimelinePage(); break;
    case 'dashboard': renderDashboard(); break;
    case 'analytics': renderAnalytics(); break;
    case 'patterns':  renderPatterns(); break;
    case 'journal':   renderJournal(); break;
    case 'report':    renderReport(); break;
    case 'ai':        renderAI(); break;
  }
}

// ---- HOME PAGE — Quick Emotion Log ----
function renderHome() {
  resetLogFlow();
  showLogStep(0);

  // Recent entries preview
  const recent = allLogs.slice(-5).reverse();
  const recentEl = document.getElementById('recentLogs');
  if (!recentEl) return;
  if (!recent.length) {
    recentEl.innerHTML = '<p class="no-data">Your emotion logs will appear here.</p>';
    return;
  }
  recentEl.innerHTML = recent.map(log => {
    const from = EMOTIONS[log.from];
    const to = EMOTIONS[log.to];
    const cat = TRANSITION_CATEGORY[`${log.from}-${log.to}`] || 'neutral';
    const timeStr = new Date(log.timestamp).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
    const dateStr = isToday(log.timestamp) ? timeStr : new Date(log.timestamp).toLocaleDateString('en', { month:'short', day:'numeric' }) + ' ' + timeStr;
    return `
    <div class="recent-log-card cat-border-${cat}">
      <div class="recent-log-states">
        <span style="color:${from.color}">${from.icon} ${from.label}</span>
        <span class="arrow-sm">→</span>
        <span style="color:${to.color}">${to.icon} ${to.label}</span>
      </div>
      <div class="recent-log-action">${log.action}</div>
      <div class="recent-log-time">${dateStr}</div>
    </div>`;
  }).join('');
}

function isToday(ts) {
  return new Date(ts).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
}

function resetLogFlow() {
  logStep = 0;
  pendingLog = {};
}

function showLogStep(step) {
  logStep = step;
  document.querySelectorAll('.log-step').forEach(el => el.classList.remove('active'));
  const stepEl = document.getElementById(`log-step-${step}`);
  if (stepEl) { stepEl.classList.add('active'); animateIn(stepEl); }

  // Update progress dots (3 dots total)
  document.querySelectorAll('.log-prog-dot').forEach((dot, i) => {
    dot.classList.toggle('active', i <= step);
  });

  // Step 0: Ensure UI is reset to categories
  if (step === 0) {
    hideSubEmotions();
    const customInp = document.getElementById('customEmotionInput');
    if (customInp) customInp.value = '';
  }

  // Step 1: show context hint "You currently feel: X"
  if (step === 1 && pendingLog.to) {
    const toEm = EMOTIONS[pendingLog.to];
    const hint = document.getElementById('currentStateHint');
    if (hint && toEm) {
      hint.innerHTML = `<span class="current-hint-text">You are feeling <span style="color:${toEm.color}">${toEm.icon} ${toEm.label}</span> now.</span>`;
    }
    const whyInput = document.getElementById('whyInput');
    if (whyInput) whyInput.value = '';
    setTimeout(() => whyInput?.focus(), 100);
  }
}

function showSubEmotions(categoryId) {
  document.getElementById('categoryGrid').style.display = 'none';
  document.getElementById('customEmotionInput').style.display = 'none';
  document.getElementById('customEmotionBtn').style.display = 'none';
  
  const container = document.getElementById('subEmotionContainer');
  const list = document.getElementById('subEmotionList');
  
  container.style.display = 'block';
  animateIn(container);

  const options = SUB_EMOTIONS[categoryId] || [];
  list.innerHTML = options.map(opt => `
    <button class="suggestion-chip" onclick="selectSubEmotion('${categoryId}', '${opt.replace(/'/g, "\\'")}')" style="margin-bottom:0.4rem; font-size: 0.95rem; white-space: normal; height: auto; text-align: left; line-height: 1.3;">
      ${opt}
    </button>
  `).join('');
}

function hideSubEmotions() {
  document.getElementById('subEmotionContainer').style.display = 'none';
  document.getElementById('categoryGrid').style.display = 'grid';
  document.getElementById('customEmotionInput').style.display = 'block';
  animateIn(document.getElementById('categoryGrid'));
}

function selectSubEmotion(categoryId, desc) {
  pendingLog.to = categoryId;
  pendingLog.note = desc; // We store the specific emotion in the note so the user can see it later if they want
  showLogStep(1); // Proceed to "Why"
}

function submitCustomEmotion() {
  const custom = document.getElementById('customEmotionInput');
  const text = custom ? custom.value.trim() : '';
  if (!text) { shakeElement(custom); return; }

  // NLP Try
  const extracted = AI.extractStateAndAction(text);
  if (!extracted.needsFollowUp && extracted.fromState) {
    pendingLog.to = extracted.fromState;
  } else {
    // If we absolutely can't figure it out, just default to IS (Internal struggle) 
    // or tell user to pick from list. Let's map it firmly to BS since it's the most common baseline.
    pendingLog.to = 'BS';
  }
  pendingLog.note = text;
  showLogStep(1);
}

function submitStep1() {
  const whyInput = document.getElementById('whyInput');
  const text = whyInput ? whyInput.value.trim() : '';
  if (!text) { shakeElement(whyInput); return; }

  // NLP extraction
  const result = AI.extractStateAndAction(text);
  
  // Since we only want 2 steps, we must guess or assign 'from' if it fails
  if (result.needsFollowUp) {
    // We didn't find the starting emotion in text.
    // Default to 'BS' (Physical Discomfort/Restless) since people often act out of discomfort
    pendingLog.from = 'BS'; 
    pendingLog.action = text;
  } else {
    // Got both!
    pendingLog.from = result.fromState;
    pendingLog.action = result.action;
  }
  
  submitLog(); // Done in 2 steps
}


function submitLog() {
  if (!pendingLog.from || !pendingLog.action || !pendingLog.to) return;

  const log = addLog(pendingLog);
  allLogs = getLogs();

  // Show reflection
  const reflection = AI.getPostLogReflection(pendingLog);
  const reflEl = document.getElementById('logReflection');
  if (reflEl) reflEl.textContent = reflection;

  // Prediction
  const prediction = AI.predictNextAction(pendingLog.to, allLogs);
  const predEl = document.getElementById('logPrediction');
  if (predEl && prediction) {
    predEl.textContent = prediction;
    predEl.parentElement.style.display = 'block';
  }

  showLogStep(3);
}

function startNewLog() {
  resetLogFlow();
  renderHome();
}

// ---- TIMELINE PAGE ----
function renderTimelinePage() {
  renderTimeline('timelineContainer', allLogs);
}

function confirmDeleteLog(id) {
  if (confirm('Delete this log entry?')) {
    deleteLog(id);
    allLogs = getLogs();
    renderTimelinePage();
  }
}

// ---- DASHBOARD PAGE ----
function renderDashboard() {
  const logs = allLogs;
  
  // Stat cards
  const summary = computeStateSummary(logs);
  const total = Object.values(summary).reduce((a, b) => a + b, 0) || 1;
  ['BH', 'BS', 'IH', 'IS'].forEach(s => {
    const el = document.getElementById(`stat-${s}`);
    if (el) el.textContent = Math.round((summary[s] / total) * 100) + '%';
  });

  // Total logs
  const totalEl = document.getElementById('totalLogsCount');
  if (totalEl) totalEl.textContent = logs.length;

  // Charts
  renderPieChart('pieChart', logs);
  renderTransitionMatrix('matrixContainer', logs);
  renderEscapeGrowthChart('escapeGrowthChart', logs);

  // Escape/Growth summary labels
  const evg = computeEscapeVsGrowth(logs);
  const evgTotal = Object.values(evg).reduce((a, b) => a + b, 0) || 1;
  const summaryEl = document.getElementById('evgSummary');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <span class="evg-tag growth">🌱 Growth ${Math.round(evg.growth/evgTotal*100)}%</span>
      <span class="evg-tag escape">⚡ Escape ${Math.round(evg.escape/evgTotal*100)}%</span>
      <span class="evg-tag maintenance">✨ Maintenance ${Math.round(evg.maintenance/evgTotal*100)}%</span>
    `;
  }
}

// ---- ANALYTICS PAGE ----
function renderAnalytics() {
  renderJourneyChart('journeyChart', allLogs);
  renderHeatmap('heatmapContainer', allLogs);
  renderNetworkGraph('networkCanvas', allLogs);
}

// ---- PATTERNS PAGE ----
function renderPatterns() {
  const logs = allLogs;
  const patterns = detectPatterns(logs);
  const topActions = computeTopActions(logs);

  // Patterns list
  const patternsEl = document.getElementById('patternsList');
  if (patternsEl) {
    if (!patterns.length) {
      patternsEl.innerHTML = '<p class="no-data">Log at least 5 emotions to discover your patterns.</p>';
    } else {
      patternsEl.innerHTML = patterns.slice(0, 8).map(p => {
        const from = EMOTIONS[p.from];
        const to = EMOTIONS[p.to];
        const catIcons = { growth: '🌱', escape: '🌀', maintenance: '✨', neutral: '○' };
        return `
        <div class="pattern-card cat-${p.category}">
          <div class="pattern-header">
            <span class="pattern-cat-icon">${catIcons[p.category]}</span>
            <span class="pattern-count">${p.count}×</span>
          </div>
          <div class="pattern-transition">
            <span style="color:${from.color}">${from.icon} ${from.label}</span>
            <span class="arrow-sm">→</span>
            <span style="color:${to.color}">${to.icon} ${to.label}</span>
          </div>
          <div class="pattern-text">${p.text}</div>
        </div>`;
      }).join('');
    }
  }

  // Triggers
  const triggersEl = document.getElementById('triggersList');
  if (triggersEl) {
    if (!topActions.length) {
      triggersEl.innerHTML = '<p class="no-data">No trigger data yet.</p>';
    } else {
      triggersEl.innerHTML = topActions.slice(0, 6).map((a, i) => {
        const escPct = a.count ? Math.round(a.escapes / a.count * 100) : 0;
        const growPct = a.count ? Math.round(a.growths / a.count * 100) : 0;
        return `
        <div class="trigger-card">
          <div class="trigger-rank">#${i+1}</div>
          <div class="trigger-info">
            <div class="trigger-name">${a.action}</div>
            <div class="trigger-stats">
              <span class="ts-count">${a.count}× total</span>
              <span class="ts-escape">🌀 ${escPct}% escape</span>
              <span class="ts-growth">🌱 ${growPct}% growth</span>
            </div>
          </div>
        </div>`;
      }).join('');
    }
  }
}

// ---- JOURNAL PAGE ----
function renderJournal() {
  const journal = getJournal();
  const journalEl = document.getElementById('journalList');
  if (!journalEl) return;

  if (!journal.length) {
    journalEl.innerHTML = '<p class="no-data">Your reflections will appear here.</p>';
    return;
  }
  journalEl.innerHTML = journal.map(e => {
    const dt = new Date(e.timestamp);
    const dateStr = dt.toLocaleDateString('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `
    <div class="journal-card">
      <div class="journal-header">
        <div>
          ${e.prompt ? `<div class="journal-prompt">${e.prompt}</div>` : ''}
          <div class="journal-date">${dateStr}</div>
        </div>
        <button class="delete-btn" onclick="deleteJournalEntryUI('${e.id}')">×</button>
      </div>
      <div class="journal-text">${e.text.replace(/\n/g, '<br>')}</div>
    </div>`;
  }).join('');
}

function submitJournalEntry() {
  const promptEl = document.getElementById('journalPromptSelect');
  const textEl = document.getElementById('journalTextarea');
  const text = textEl?.value.trim();
  if (!text) { shakeElement(textEl); return; }

  addJournalEntry({
    prompt: promptEl?.value || '',
    text
  });

  textEl.value = '';
  renderJournal();
  showToast('Reflection saved 🌿');
}

function deleteJournalEntryUI(id) {
  if (confirm('Delete this reflection?')) {
    deleteJournalEntry(id);
    renderJournal();
  }
}

// ---- WEEKLY REPORT ----
function renderReport() {
  const report = AI.generateWeeklyReport(allLogs);
  const reportEl = document.getElementById('reportContainer');
  if (!reportEl) return;

  if (!report) {
    reportEl.innerHTML = '<p class="no-data">Log for at least a few days to generate your weekly report.</p>';
    return;
  }

  const dom = report.dominantState;
  reportEl.innerHTML = `
  <div class="report-hero" style="border-color:${dom.color}22">
    <div class="report-hero-icon">${dom.icon}</div>
    <h2 class="report-hero-title">Dominant State: ${dom.label}</h2>
    <p class="report-hero-sub">${report.dominantPct}% of your emotional time this week</p>
  </div>

  <div class="report-stats-grid">
    <div class="report-stat">
      <div class="report-stat-num growth-color">${report.growthRatio}%</div>
      <div class="report-stat-label">Growth transitions</div>
    </div>
    <div class="report-stat">
      <div class="report-stat-num escape-color">${report.escapeRatio}%</div>
      <div class="report-stat-label">Escape transitions</div>
    </div>
    <div class="report-stat">
      <div class="report-stat-num">${report.totalLogs}</div>
      <div class="report-stat-label">Logs this week</div>
    </div>
  </div>

  ${report.escapePath ? `
  <div class="report-section">
    <div class="report-section-title">🌀 Most common escape pattern</div>
    <div class="report-section-value">${report.escapePath}</div>
  </div>` : ''}

  ${report.growthPath ? `
  <div class="report-section">
    <div class="report-section-title">🌱 Most common growth pattern</div>
    <div class="report-section-value">${report.growthPath}</div>
  </div>` : ''}

  ${report.topTrigger ? `
  <div class="report-section">
    <div class="report-section-title">⚡ Most frequent trigger</div>
    <div class="report-section-value">${report.topTrigger}</div>
  </div>` : ''}

  ${report.timePatterns?.blocks ? `
  <div class="report-section">
    <div class="report-section-title">🕐 Time-based patterns</div>
    <div class="time-blocks">
      ${Object.entries({ Morning: report.timePatterns.blocks.morning, Afternoon: report.timePatterns.blocks.afternoon, Evening: report.timePatterns.blocks.evening, Night: report.timePatterns.blocks.night }).map(([time, state]) => {
        const em = state ? EMOTIONS[state] : null;
        return `<div class="time-block">
          <div class="tb-label">${time}</div>
          <div class="tb-state" style="color:${em?.color || '#6b7280'}">${em ? em.icon + ' ' + em.label : '—'}</div>
        </div>`;
      }).join('')}
    </div>
  </div>` : ''}
  `;
}

// ---- AI PAGE ----
function renderAI() {
  const report = AI.generateWeeklyReport(allLogs);
  const insightsEl = document.getElementById('aiInsightsList');
  const currentStateEl = document.getElementById('currentStatePrediction');

  if (!insightsEl) return;

  if (!report || !report.insights.length) {
    insightsEl.innerHTML = '<p class="no-data">Log at least 5 emotions to activate the AI Observer.</p>';
  } else {
    insightsEl.innerHTML = report.insights.map(ins => `
    <div class="ai-insight-card">
      <span class="ai-insight-icon">${ins.icon}</span>
      <p class="ai-insight-text">${ins.text}</p>
    </div>
    `).join('');
  }

  // Current state prediction
  if (currentStateEl) {
    const lastLog = allLogs[allLogs.length - 1];
    if (lastLog) {
      const pred = AI.predictNextAction(lastLog.to, allLogs);
      if (pred) {
        currentStateEl.innerHTML = `<div class="ai-prediction"><span class="ai-pred-icon">🔮</span><p>${pred}</p></div>`;
      } else {
        currentStateEl.innerHTML = '';
      }
    }
  }

  // Pattern insights in AI page
  const patterns = detectPatterns(allLogs);
  const patEl = document.getElementById('aiPatternInsights');
  if (patEl) {
    patEl.innerHTML = patterns.slice(0, 5).map(p => `
      <div class="ai-pattern-tag cat-${p.category}">
        ${p.count}× ${p.text}
      </div>
    `).join('') || '<p class="no-data">More patterns will emerge with more logs.</p>';
  }
}

// ---- UTILITY ----
function animateIn(el) {
  el.style.opacity = '0';
  el.style.transform = 'translateY(12px)';
  requestAnimationFrame(() => {
    el.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
  });
}

function shakeElement(el) {
  if (!el) return;
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 600);
}

function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = 'toast show';
  setTimeout(() => toast.classList.remove('show'), 3000);
}

// Action text areas — submit on cmd/ctrl + Enter
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    if (document.getElementById('whyInput') === document.activeElement) {
      submitStep1();
    }
  }
  if (e.key === 'Enter' && !e.shiftKey && document.getElementById('customEmotionInput') === document.activeElement) {
    submitCustomEmotion();
  }
});

// Show the Next button when user starts typing in custom input
document.addEventListener('input', e => {
  if (e.target.id === 'customEmotionInput') {
    const btn = document.getElementById('customEmotionBtn');
    if (btn) {
      btn.style.display = e.target.value.trim() ? 'block' : 'none';
    }
  }
});
