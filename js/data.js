// ============================================================
// DATA LAYER — Emotional Mirror
// All data stored in localStorage for privacy
// ============================================================

const STORAGE_KEYS = {
  LOGS: 'em_logs',
  JOURNAL: 'em_journal',
  SETTINGS: 'em_settings',
  ONBOARDED: 'em_onboarded'
};

// Emotion state definitions
const EMOTIONS = {
  BH: { id: 'BH', label: 'Pleasure',            color: '#f59e0b', desc: 'Stimulated / Satisfied',    icon: '✨' },
  BS: { id: 'BS', label: 'Physical Discomfort',  color: '#6b7280', desc: 'Restless / Drained',        icon: '😶' },
  IH: { id: 'IH', label: 'Inner Happiness',      color: '#10b981', desc: 'Meaningful / Creative',     icon: '🌱' },
  IS: { id: 'IS', label: 'Emotional Pain',       color: '#8b5cf6', desc: 'Heavy / Lost',              icon: '🌑' }
};

// Human-friendly option → state mapping
const EMOTION_MAP = {
  'Pleasure':            'BH',
  'Physical Discomfort': 'BS',
  'Inner Happiness':     'IH',
  'Emotional Pain':      'IS'
};

// Two-level emotion categorization
const SUB_EMOTIONS = {
  IH: [
    'Inspired (working on ideas / creating)', 'Creative (writing / designing / building)', 
    'Peaceful (meditation / quiet reflection)', 'Calm', 'Proud (after completing something meaningful)', 
    'Accomplished (finishing a goal / project)', 'Focused (deep work / studying)', 
    'Curious (learning something new)', 'Grateful (thinking about blessings)', 'Hopeful (planning future)', 
    'Motivated (starting meaningful work)', 'Connected (deep conversation / helping someone)', 
    'Fulfilled (meaningful progress)', 'Content', 'Satisfied with life', 'Meaningful (doing purposeful work)', 
    'Purposeful (working toward goals)', 'Inner Satisfaction (self-reflection)', 
    'At Peace (acceptance / stillness)', 'Mentally Clear', 'Balanced', 'Confident', 'Optimistic'
  ],
  BH: [
    'Happy', 'Excited (fun activity / adventure)', 'Relaxed (lying down / resting)', 
    'Comfortable (warm bed / cozy place)', 'Entertained (watching videos / Netflix)', 'Amused (memes / funny videos)', 
    'Playful (games / fun activity)', 'Energetic', 'Satisfied (after food)', 'Pleasant', 'Cheerful', 'Delighted', 
    'Content', 'Refreshed (after shower / rest)', 'Enjoying (music / entertainment)', 
    'Stimulated (social media / gaming)', 'Social (chatting / hanging out)', 'Carefree', 
    'Relieved (after finishing work)', 'Cozy (blanket / warm place)', 'Calm after smoking', 
    'Nicotine Pleasure (smoking)', 'Sexual Pleasure'
  ],
  IS: [
    'Sad', 'Lonely (no connection / isolation)', 'Empty (lack of meaning)', 
    'Lost (uncertain about life direction)', 'Confused (big decisions / life questions)', 
    'Guilty (thinking about mistakes)', 'Regretful (past decisions)', 'Hopeless', 'Discouraged (after failure)', 
    'Insecure (self-doubt)', 'Rejected (relationship problems)', 'Heartbroken (breakup / emotional loss)', 
    'Emotionally Hurt', 'Mentally Drained (after intense stress)', 'Disconnected (no emotional connection)', 
    'Overwhelmed (too many responsibilities)', 'Anxious (future worries)', 'Stuck (life not moving forward)', 
    'Pressured (work / study pressure)'
  ],
  BS: [
    'Bored (nothing interesting to do)', 'Restless (need stimulation)', 'Tired (lack of sleep)', 
    'Sleepy (late night / low energy)', 'Hungry (need food)', 'Exhausted (after physical effort)', 
    'Impatient (waiting / delays)', 'Irritated (small annoyances)', 'Distracted (phone notifications)', 
    'Unfocused (difficulty concentrating)', 'Stressed (work pressure / deadlines)', 
    'Frustrated (something not working)', 'Low Energy (lazy feeling)', 'Burned Out (too much work)', 
    'Physically Tense (body stress)', 'Overstimulated (too much screen / noise)', 'Craving Nicotine (want cigarette)', 
    'Craving Stimulation (want entertainment)'
  ]
};

// NLP Emotion Keyword Mapping
const EMOTION_KEYWORDS = {
  BH: ['happy', 'excited', 'pleased', 'good', 'great', 'fun', 'entertained', 'stimulated', 'satisfied', 'joy', 'joyful', 'amused', 'relieved', 'relaxed', 'chill', 'chilling'],
  BS: ['bored', 'tired', 'exhausted', 'restless', 'drained', 'sick', 'lazy', 'sluggish', 'unmotivated', 'agitated', 'irritated', 'annoyed', 'frustrated', 'stressed', 'anxious', 'nervous'],
  IH: ['inspired', 'creative', 'productive', 'focused', 'meaningful', 'fulfilled', 'peaceful', 'content', 'proud', 'accomplished', 'aligned', 'clear', 'calm', 'present'],
  IS: ['sad', 'empty', 'heavy', 'lost', 'depressed', 'lonely', 'miserable', 'hopeless', 'overwhelmed', 'guilty', 'ashamed', 'regret', 'worthless', 'disconnected', 'numb']
};

// Transition categories
const TRANSITION_CATEGORY = {
  // Growth
  'BS-IH': 'growth', 'IS-IH': 'growth', 'IH-IH': 'growth',
  // Escape
  'BS-BH': 'escape', 'IS-BH': 'escape', 'IS-BS': 'escape',
  // Maintenance
  'BH-BH': 'maintenance', 'IH-BH': 'maintenance',
  // Neutral / Other
  'BH-IH': 'growth',  'BH-BS': 'neutral', 'BH-IS': 'neutral',
  'BS-BS': 'neutral', 'BS-IS': 'neutral',
  'IH-IS': 'neutral', 'IS-IS': 'neutral'
};

// Common action suggestions per starting state
const ACTION_SUGGESTIONS = {
  BH: ['Ate something', 'Watched videos', 'Browsed social media', 'Rested', 'Chatted with someone'],
  BS: ['Scrolled reels', 'Started working', 'Went for a walk', 'Started learning', 'Opened YouTube'],
  IH: ['Kept creating', 'Helped someone', 'Journaled', 'Read', 'Took a break'],
  IS: ['Watched Netflix', 'Scrolled social media', 'Journaled', 'Started a project', 'Meditated']
};

// ---- CRUD ----------------------------------------

function getLogs() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOGS) || '[]');
  } catch { return []; }
}

function saveLogs(logs) {
  localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
}

function addLog(entry) {
  const logs = getLogs();
  const log = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    from: entry.from,       // 'BH' | 'BS' | 'IH' | 'IS'
    action: entry.action,   // string
    to: entry.to,           // 'BH' | 'BS' | 'IH' | 'IS'
    note: entry.note || ''  // optional journal note
  };
  logs.push(log);
  saveLogs(logs);
  return log;
}

function deleteLog(id) {
  const logs = getLogs().filter(l => l.id !== id);
  saveLogs(logs);
}

// Journal entries
function getJournal() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.JOURNAL) || '[]');
  } catch { return []; }
}

function addJournalEntry(entry) {
  const journal = getJournal();
  journal.unshift({ id: Date.now().toString(), timestamp: new Date().toISOString(), ...entry });
  localStorage.setItem(STORAGE_KEYS.JOURNAL, JSON.stringify(journal));
}

function deleteJournalEntry(id) {
  const journal = getJournal().filter(e => e.id !== id);
  localStorage.setItem(STORAGE_KEYS.JOURNAL, JSON.stringify(journal));
}

// Settings
function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
  } catch { return {}; }
}

function updateSettings(patch) {
  const s = { ...getSettings(), ...patch };
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
}

function isOnboarded() {
  return localStorage.getItem(STORAGE_KEYS.ONBOARDED) === 'true';
}

function setOnboarded() {
  localStorage.setItem(STORAGE_KEYS.ONBOARDED, 'true');
}

// ---- ANALYTICS COMPUTATIONS ----------------------

function computeStateSummary(logs) {
  const counts = { BH: 0, BS: 0, IH: 0, IS: 0 };
  if (!logs.length) return counts;
  logs.forEach(l => {
    if (counts[l.from] !== undefined) counts[l.from]++;
    if (counts[l.to] !== undefined) counts[l.to]++;
  });
  return counts;
}

function computeTransitionMatrix(logs) {
  const states = ['BH', 'BS', 'IH', 'IS'];
  const matrix = {};
  states.forEach(from => {
    matrix[from] = {};
    states.forEach(to => { matrix[from][to] = 0; });
  });
  logs.forEach(l => {
    if (matrix[l.from] && matrix[l.from][l.to] !== undefined) {
      matrix[l.from][l.to]++;
    }
  });
  return matrix;
}

function computeEscapeVsGrowth(logs) {
  const result = { growth: 0, escape: 0, maintenance: 0, neutral: 0 };
  logs.forEach(l => {
    const key = `${l.from}-${l.to}`;
    const cat = TRANSITION_CATEGORY[key] || 'neutral';
    result[cat]++;
  });
  return result;
}

// Returns last N days of logs grouped by date
function logsGroupedByDate(logs, days = 7) {
  const byDate = {};
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  logs.filter(l => new Date(l.timestamp) >= cutoff).forEach(l => {
    const d = l.timestamp.slice(0, 10);
    if (!byDate[d]) byDate[d] = [];
    byDate[d].push(l);
  });
  return byDate;
}

// Heatmap: day × hour → dominant state
function computeHeatmap(logs) {
  // Returns object keyed by "dayOfWeek-hourBlock" (hourBlock = 0=morning, 1=afternoon, 2=evening, 3=night)
  const data = {};
  logs.forEach(l => {
    const dt = new Date(l.timestamp);
    const day = dt.getDay(); // 0=Sun
    const h = dt.getHours();
    const block = h < 6 ? 3 : h < 12 ? 0 : h < 17 ? 1 : h < 21 ? 2 : 3;
    const key = `${day}-${block}`;
    if (!data[key]) data[key] = { BH: 0, BS: 0, IH: 0, IS: 0 };
    data[key][l.from]++;
    data[key][l.to]++;
  });
  return data;
}

// Top actions as triggers
function computeTopActions(logs) {
  const counts = {};
  logs.forEach(l => {
    const a = l.action.trim().toLowerCase();
    if (!a) return;
    if (!counts[a]) counts[a] = { count: 0, escapes: 0, growths: 0, action: l.action };
    counts[a].count++;
    const cat = TRANSITION_CATEGORY[`${l.from}-${l.to}`] || 'neutral';
    if (cat === 'escape') counts[a].escapes++;
    if (cat === 'growth') counts[a].growths++;
  });
  return Object.values(counts).sort((a, b) => b.count - a.count);
}

// Pattern detection — runs repeated sequence detection
function detectPatterns(logs) {
  const patterns = [];
  const transitionCounts = {};
  logs.forEach(l => {
    const key = `${l.from}-${l.to}`;
    if (!transitionCounts[key]) transitionCounts[key] = { count: 0, actions: {} };
    transitionCounts[key].count++;
    const a = l.action.trim().toLowerCase() || 'something';
    transitionCounts[key].actions[a] = (transitionCounts[key].actions[a] || 0) + 1;
  });
  Object.entries(transitionCounts)
    .filter(([, v]) => v.count >= 2)
    .sort((a, b) => b[1].count - a[1].count)
    .forEach(([key, v]) => {
      const [from, to] = key.split('-');
      const topAction = Object.entries(v.actions).sort((a, b) => b[1] - a[1])[0];
      const fLabel = EMOTIONS[from]?.label || from;
      const tLabel = EMOTIONS[to]?.label || to;
      const aLabel = topAction ? topAction[0] : 'something';
      const cat = TRANSITION_CATEGORY[key] || 'neutral';
      patterns.push({
        key, from, to, count: v.count, topAction: aLabel, category: cat,
        text: `When ${fLabel.toLowerCase()}, you often ${aLabel} → feeling ${tLabel.toLowerCase()}.`
      });
    });
  return patterns;
}

// Generate seed/demo data so the app has something to show on first open
function seedDemoData() {
  const now = Date.now();
  const day = 86400000;
  const demoLogs = [
    // 7 days ago
    { from: 'BS', action: 'Scrolled Instagram', to: 'BH', ts: now - 7*day + 8*3600000 },
    { from: 'BH', action: 'Ate lunch', to: 'BH', ts: now - 7*day + 13*3600000 },
    { from: 'BS', action: 'Started coding', to: 'IH', ts: now - 7*day + 16*3600000 },
    { from: 'IH', action: 'Kept working', to: 'IH', ts: now - 7*day + 18*3600000 },
    // 6 days ago
    { from: 'IS', action: 'Watched Netflix', to: 'BH', ts: now - 6*day + 10*3600000 },
    { from: 'BH', action: 'Browsed social media', to: 'BH', ts: now - 6*day + 14*3600000 },
    { from: 'BS', action: 'Started journaling', to: 'IH', ts: now - 6*day + 19*3600000 },
    // 5 days ago
    { from: 'BS', action: 'Scrolled reels', to: 'BH', ts: now - 5*day + 9*3600000 },
    { from: 'IS', action: 'Scrolled reels', to: 'BH', ts: now - 5*day + 11*3600000 },
    { from: 'BH', action: 'Started learning', to: 'IH', ts: now - 5*day + 15*3600000 },
    { from: 'IS', action: 'Meditated', to: 'IH', ts: now - 5*day + 20*3600000 },
    // 4 days ago
    { from: 'BS', action: 'Scrolled Instagram', to: 'BH', ts: now - 4*day + 8*3600000 },
    { from: 'BH', action: 'Ate something nice', to: 'BH', ts: now - 4*day + 12*3600000 },
    { from: 'IS', action: 'Watched YouTube', to: 'BH', ts: now - 4*day + 16*3600000 },
    { from: 'BS', action: 'Read a book', to: 'IH', ts: now - 4*day + 21*3600000 },
    // 3 days ago
    { from: 'IS', action: 'Watched Netflix', to: 'BH', ts: now - 3*day + 9*3600000 },
    { from: 'BS', action: 'Scrolled reels', to: 'BH', ts: now - 3*day + 13*3600000 },
    { from: 'BS', action: 'Started creative work', to: 'IH', ts: now - 3*day + 17*3600000 },
    { from: 'IH', action: 'Deep focused work', to: 'IH', ts: now - 3*day + 19*3600000 },
    // 2 days ago
    { from: 'BS', action: 'Scrolled Instagram', to: 'BH', ts: now - 2*day + 8*3600000 },
    { from: 'IS', action: 'Scrolled reels', to: 'BH', ts: now - 2*day + 11*3600000 },
    { from: 'BH', action: 'Helped a friend', to: 'IH', ts: now - 2*day + 15*3600000 },
    { from: 'IH', action: 'Journaling thoughts', to: 'IH', ts: now - 2*day + 21*3600000 },
    // Yesterday
    { from: 'IS', action: 'Switched to learning', to: 'IH', ts: now - 1*day + 9*3600000 },
    { from: 'IH', action: 'Built something', to: 'IH', ts: now - 1*day + 14*3600000 },
    { from: 'BS', action: 'Scrolled reels', to: 'BH', ts: now - 1*day + 19*3600000 },
    { from: 'IS', action: 'Watched Netflix', to: 'BH', ts: now - 1*day + 22*3600000 },
    // Today
    { from: 'BS', action: 'Scrolled Instagram', to: 'BH', ts: now - 3*3600000 },
    { from: 'BH', action: 'Started this app', to: 'IH', ts: now - 1*3600000 },
  ];

  const logs = demoLogs.map(l => ({
    id: l.ts.toString(),
    timestamp: new Date(l.ts).toISOString(),
    from: l.from,
    action: l.action,
    to: l.to,
    note: ''
  }));
  saveLogs(logs);
}
