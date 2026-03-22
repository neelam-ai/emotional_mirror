// ============================================================
// AI BEHAVIOR ANALYSIS AGENT — Emotional Mirror
// Pure JS pattern analysis — no external API needed
// Design: neutral observer, no judgment, no pressure
// ============================================================

const AI = {

  // NLP: Extract internal state and action from a free-text sentence
  extractStateAndAction(text) {
    if (!text || text.trim().length < 3) return { needsFollowUp: true };
    const lower = text.toLowerCase().trim();
    
    // 1. Find emotion keyword
    let foundState = null;
    let foundWord = null;
    
    for (const [state, words] of Object.entries(EMOTION_KEYWORDS)) {
      for (const word of words) {
        // match whole word only
        const regex = new RegExp(`\\b${word}\\b`, 'i');
        if (regex.test(lower)) {
          foundState = state;
          foundWord = word;
          break;
        }
      }
      if (foundState) break;
    }

    if (!foundState) {
      return { needsFollowUp: true, action: text }; // Could not pinpoint start emotion
    }

    // 2. Extract action (very basic NLP chunking)
    // If they wrote "I was stressed so I watched netflix", we want "watched netflix"
    let action = text;
    const splitters = [' so i ', ' so ', ' because ', ' and i ', ' and ', ' then i ', ' but i '];
    
    let splitFound = false;
    for (const splitter of splitters) {
      if (lower.includes(splitter)) {
        const parts = lower.split(splitter);
        // If the emotion word is in the first part, the action is likely the second part
        if (parts[0].includes(foundWord)) {
          action = text.substring(lower.indexOf(splitter) + splitter.length);
          splitFound = true;
          break;
        }
      }
    }

    if (!splitFound) {
      // Fallback: just remove the phrase with the feeling word if possible
      action = lower.replace(new RegExp(`.*\\b${foundWord}\\b.*?(?:to|and|by)?\\s+`, 'i'), '').trim();
      if (!action || action === lower) {
          action = text; // Just use the whole text if we can't cleanly split it
      }
    }

    // Capitalize first letter of action
    if (action.length > 0) {
      action = action.charAt(0).toUpperCase() + action.slice(1);
    }

    return {
      needsFollowUp: false,
      fromState: foundState,
      action: action.trim() || 'Unknown action'
    };
  },

  // Generate a complete weekly insight report
  generateWeeklyReport(logs) {
    if (!logs.length) return null;

    const week = logs.filter(l => {
      const d = new Date(l.timestamp);
      const oneWeekAgo = new Date(); oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      return d >= oneWeekAgo;
    });

    if (!week.length) return null;

    const summary = computeStateSummary(week);
    const total = Object.values(summary).reduce((a, b) => a + b, 0) || 1;
    const evg = computeEscapeVsGrowth(week);
    const totalEvg = Object.values(evg).reduce((a, b) => a + b, 0) || 1;
    const patterns = detectPatterns(week);
    const topActions = computeTopActions(week);
    const matrix = computeTransitionMatrix(week);

    // Dominant state
    const dominantEntry = Object.entries(summary).sort((a, b) => b[1] - a[1])[0];
    const dom = EMOTIONS[dominantEntry[0]];

    // Escape ratio
    const escapeRatio = Math.round((evg.escape / totalEvg) * 100);
    const growthRatio = Math.round((evg.growth / totalEvg) * 100);

    // Top escape path
    const states = ['BH', 'BS', 'IH', 'IS'];
    let maxEscape = 0; let escapePath = null;
    states.forEach(f => states.forEach(t => {
      const cat = TRANSITION_CATEGORY[`${f}-${t}`];
      if (cat === 'escape' && matrix[f][t] > maxEscape) {
        maxEscape = matrix[f][t];
        escapePath = `${EMOTIONS[f].label} → ${EMOTIONS[t].label}`;
      }
    }));

    // Top growth path
    let maxGrowth = 0; let growthPath = null;
    states.forEach(f => states.forEach(t => {
      const cat = TRANSITION_CATEGORY[`${f}-${t}`];
      if (cat === 'growth' && matrix[f][t] > maxGrowth) {
        maxGrowth = matrix[f][t];
        growthPath = `${EMOTIONS[f].label} → ${EMOTIONS[t].label} (${maxGrowth}×)`;
      }
    }));

    // Time patterns
    const timePatterns = this.analyzeTimePatterns(week);

    return {
      dominantState: dom,
      dominantPct: Math.round((dominantEntry[1] / total) * 100),
      escapeRatio, growthRatio,
      escapePath, growthPath,
      totalLogs: week.length,
      timePatterns,
      topPatterns: patterns.slice(0, 3),
      topTrigger: topActions[0]?.action || null,
      insights: this.buildInsights(week, patterns, topActions, escapeRatio, growthRatio, timePatterns)
    };
  },

  // Generate conversational AI observer insights (bullet list)
  buildInsights(logs, patterns, topActions, escapeRatio, growthRatio, timePatterns) {
    const insights = [];

    // Pattern-based insights
    patterns.forEach(p => {
      if (p.count >= 3) {
        insights.push({ type: 'pattern', icon: '🔄', text: p.text });
      }
    });

    // Escape vs growth
    if (escapeRatio > 60) {
      insights.push({ type: 'observe', icon: '🪞', text: `${escapeRatio}% of your transitions moved toward stimulation this week. This is your current pattern — simply observe it.` });
    } else if (growthRatio > 40) {
      insights.push({ type: 'observe', icon: '🌱', text: `${growthRatio}% of your transitions moved toward meaningful activity. This reflects your tendency this week.` });
    }

    // Time-based insights
    if (timePatterns.morningState) {
      insights.push({ type: 'time', icon: '🌅', text: `Your mornings often begin in a ${timePatterns.morningState} state.` });
    }
    if (timePatterns.nightEscape) {
      insights.push({ type: 'time', icon: '🌙', text: `Late evenings show a tendency to seek stimulation — a recurring cycle in your data.` });
    }
    if (timePatterns.afternoonCreative) {
      insights.push({ type: 'time', icon: '☀️', text: `Afternoon hours tend to have more Inspired activity in your logs.` });
    }

    // Top trigger
    if (topActions[0]) {
      insights.push({ type: 'trigger', icon: '⚡', text: `"${topActions[0].action}" appears ${topActions[0].count} times — your most frequent behavioral response.` });
    }

    // Observer state hint
    if (logs.length >= 10) {
      insights.push({ type: 'observer', icon: '👁', text: `You have logged ${logs.length} transitions. The simple act of logging is the beginning of the Observer State.` });
    }

    return insights.slice(0, 6);
  },

  // Analyze time-of-day patterns
  analyzeTimePatterns(logs) {
    const blocks = { morning: {}, afternoon: {}, evening: {}, night: {} };
    logs.forEach(l => {
      const h = new Date(l.timestamp).getHours();
      let block = h < 6 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
      if (!blocks[block][l.from]) blocks[block][l.from] = 0;
      blocks[block][l.from]++;
      if (!blocks[block][l.to]) blocks[block][l.to] = 0;
      blocks[block][l.to]++;
    });

    const dominant = (block) => {
      const b = blocks[block];
      if (!Object.keys(b).length) return null;
      return Object.entries(b).sort((a, b) => b[1] - a[1])[0][0];
    };

    const morningDom = dominant('morning');
    const nightEntries = Object.entries(blocks.night);
    const eveningBH = (blocks.evening['BH'] || 0) + (blocks.night['BH'] || 0);
    const eveningTotal = nightEntries.reduce((s, [, v]) => s + v, 0) +
      Object.values(blocks.evening).reduce((s, v) => s + v, 0);

    return {
      morningState: morningDom ? EMOTIONS[morningDom]?.label : null,
      nightEscape: eveningTotal > 0 && (eveningBH / eveningTotal) > 0.5,
      afternoonCreative: (blocks.afternoon['IH'] || 0) > 2,
      blocks: {
        morning: morningDom,
        afternoon: dominant('afternoon'),
        evening: dominant('evening'),
        night: dominant('night')
      }
    };
  },

  // Real-time suggestion after a log entry
  getPostLogReflection(entry) {
    const cat = TRANSITION_CATEGORY[`${entry.from}-${entry.to}`] || 'neutral';
    const from = EMOTIONS[entry.from];
    const to = EMOTIONS[entry.to];

    const reflections = {
      escape: [
        `Notice: ${from?.label} led to ${to?.label} through "${entry.action}". This is a familiar pattern.`,
        `"${entry.action}" moved you from ${from?.label} to ${to?.label}. Stimulation as a response to ${from?.label}.`,
        `You were ${from?.label?.toLowerCase()} and chose "${entry.action}". Simply noticing this is enough.`
      ],
      growth: [
        `"${entry.action}" shifted you from ${from?.label} to ${to?.label}. A movement toward meaning.`,
        `${from?.label} → "${entry.action}" → ${to?.label}. This is a growth pattern in your data.`,
        `You found a path toward ${to?.label} through "${entry.action}".`
      ],
      maintenance: [
        `You remained in ${to?.label}. "${entry.action}" maintained your current state.`,
        `A moment of ${to?.label} extended through "${entry.action}".`
      ],
      neutral: [
        `${from?.label} → ${to?.label} via "${entry.action}". Logged and observed.`,
        `Your state shifted from ${from?.label} to ${to?.label}.`
      ]
    };

    const arr = reflections[cat] || reflections.neutral;
    return arr[Math.floor(Math.random() * arr.length)];
  },

  // Predict likely next action given current state
  predictNextAction(currentState, logs) {
    if (!logs.length) return null;
    const recent = logs.filter(l => l.from === currentState).slice(-20);
    if (!recent.length) return null;

    const actionCount = {};
    recent.forEach(l => {
      const a = l.action.trim();
      if (!a) return;
      actionCount[a] = (actionCount[a] || 0) + 1;
    });
    const top = Object.entries(actionCount).sort((a, b) => b[1] - a[1]);
    if (!top.length) return null;

    const label = EMOTIONS[currentState]?.label || currentState;
    return `When ${label.toLowerCase()}, your most common response is "${top[0][0]}"${top[1] ? ` followed by "${top[1][0]}"` : ''}.`;
  }
};
