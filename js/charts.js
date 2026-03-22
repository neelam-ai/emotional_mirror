// ============================================================
// CHARTS — Emotional Mirror
// All chart rendering via Chart.js
// ============================================================

let chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

const STATE_COLORS = {
  BH: '#f59e0b',
  BS: '#6b7280',
  IH: '#10b981',
  IS: '#8b5cf6'
};

const STATE_COLORS_ALPHA = {
  BH: 'rgba(245, 158, 11, 0.2)',
  BS: 'rgba(107, 114, 128, 0.2)',
  IH: 'rgba(16, 185, 129, 0.2)',
  IS: 'rgba(139, 92, 246, 0.2)'
};

// ---- 1. Emotion State Pie Chart ----
function renderPieChart(canvasId, logs) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const summary = computeStateSummary(logs);
  const total = Object.values(summary).reduce((a, b) => a + b, 0);
  if (!total) { canvas.parentElement.innerHTML = '<p class="no-data">Log some emotions to see your map.</p>'; return; }

  chartInstances[canvasId] = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: ['Pleasure (BH)', 'Bored (BS)', 'Inspired (IH)', 'Empty (IS)'],
      datasets: [{
        data: [summary.BH, summary.BS, summary.IH, summary.IS],
        backgroundColor: [STATE_COLORS.BH, STATE_COLORS.BS, STATE_COLORS.IH, STATE_COLORS.IS],
        borderWidth: 0,
        hoverBorderWidth: 2,
        hoverBorderColor: '#fff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const pct = Math.round((ctx.raw / total) * 100);
              return ` ${ctx.label}: ${pct}%`;
            }
          }
        }
      }
    }
  });
}

// ---- 2. Transition Matrix Heatmap ----
function renderTransitionMatrix(containerId, logs) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const matrix = computeTransitionMatrix(logs);
  const states = ['BH', 'BS', 'IH', 'IS'];
  const labels = { BH: 'Pleasure', BS: 'Bored', IH: 'Inspired', IS: 'Empty' };
  
  // Find max value for intensity
  let max = 0;
  states.forEach(f => states.forEach(t => { if (matrix[f][t] > max) max = matrix[f][t]; }));
  if (!max) max = 1;

  let html = '<div class="matrix-grid">';
  html += '<div class="matrix-corner">From ↓ To →</div>';
  states.forEach(t => { html += `<div class="matrix-header">${labels[t]}</div>`; });

  states.forEach(from => {
    html += `<div class="matrix-row-label">${labels[from]}</div>`;
    states.forEach(to => {
      const val = matrix[from]?.[to] || 0;
      const intensity = max > 0 ? val / max : 0;
      const cat = TRANSITION_CATEGORY[`${from}-${to}`] || 'neutral';
      const colors = { growth: '#10b981', escape: '#f59e0b', maintenance: '#8b5cf6', neutral: '#374151' };
      const bg = val > 0 ? colors[cat] : 'transparent';
      const opacity = val > 0 ? 0.2 + intensity * 0.7 : 0.05;
      html += `<div class="matrix-cell" style="background:${bg};opacity:${opacity}" title="${labels[from]}→${labels[to]}: ${val} times">${val > 0 ? val : ''}</div>`;
    });
  });
  html += '</div>';
  container.innerHTML = html;
}

// ---- 3. Escape vs Growth Bar Chart ----
function renderEscapeGrowthChart(canvasId, logs) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const evg = computeEscapeVsGrowth(logs);
  const total = Object.values(evg).reduce((a, b) => a + b, 0) || 1;

  chartInstances[canvasId] = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: ['Growth', 'Escape', 'Maintenance', 'Neutral'],
      datasets: [{
        data: [
          Math.round((evg.growth / total) * 100),
          Math.round((evg.escape / total) * 100),
          Math.round((evg.maintenance / total) * 100),
          Math.round((evg.neutral / total) * 100)
        ],
        backgroundColor: ['#10b981', '#f59e0b', '#8b5cf6', '#374151'],
        borderRadius: 8,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => ` ${ctx.raw}%` } } },
      scales: {
        y: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.06)' }, ticks: { color: '#9ca3af', callback: v => v + '%' } },
        x: { grid: { display: false }, ticks: { color: '#9ca3af' } }
      }
    }
  });
}

// ---- 4. Emotional Journey Line Graph ----
function renderJourneyChart(canvasId, logs) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const stateScore = { IH: 3, BH: 2, BS: 1, IS: 0 };
  const grouped = logsGroupedByDate(logs, 14);
  const sortedDates = Object.keys(grouped).sort();

  if (sortedDates.length < 2) {
    canvas.parentElement.innerHTML = '<p class="no-data">Log for multiple days to see your journey.</p>';
    return;
  }

  const dataPoints = sortedDates.map(d => {
    const dayLogs = grouped[d];
    const avg = dayLogs.reduce((s, l) => s + (stateScore[l.to] || 0), 0) / dayLogs.length;
    return { x: d, y: Math.round(avg * 100) / 100 };
  });

  chartInstances[canvasId] = new Chart(canvas, {
    type: 'line',
    data: {
      labels: sortedDates.map(d => {
        const dd = new Date(d);
        return dd.toLocaleDateString('en', { month: 'short', day: 'numeric' });
      }),
      datasets: [{
        label: 'Emotional Score',
        data: dataPoints.map(p => p.y),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.08)',
        borderWidth: 2.5,
        pointBackgroundColor: '#10b981',
        pointRadius: 5,
        pointHoverRadius: 8,
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => {
              const v = ctx.raw;
              const label = v >= 2.5 ? 'Mostly Inspired' : v >= 1.5 ? 'Mostly Pleasure' : v >= 0.5 ? 'Mostly Bored' : 'Mostly Empty';
              return ` ${label} (${v.toFixed(1)})`;
            }
          }
        }
      },
      scales: {
        y: {
          min: 0, max: 3,
          grid: { color: 'rgba(255,255,255,0.06)' },
          ticks: {
            color: '#9ca3af',
            callback: v => ['Empty', 'Bored', 'Pleasure', 'Inspired'][v] || ''
          }
        },
        x: { grid: { display: false }, ticks: { color: '#9ca3af', maxRotation: 45 } }
      }
    }
  });
}

// ---- 5. Weekly Heatmap ----
function renderHeatmap(containerId, logs) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const heatmapData = computeHeatmap(logs);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const blocks = ['Morning', 'Afternoon', 'Evening', 'Night'];
  const blockKeys = [0, 1, 2, 3];

  let html = '<div class="heatmap-grid">';
  html += '<div class="heatmap-corner"></div>';
  blocks.forEach(b => { html += `<div class="heatmap-block-label">${b}</div>`; });

  days.forEach((day, di) => {
    html += `<div class="heatmap-day-label">${day}</div>`;
    blockKeys.forEach(bk => {
      const key = `${di}-${bk}`;
      const data = heatmapData[key];
      let dominantState = null;
      let maxVal = 0;
      if (data) {
        Object.entries(data).forEach(([s, v]) => { if (v > maxVal) { maxVal = v; dominantState = s; } });
      }
      const color = dominantState ? STATE_COLORS[dominantState] : '#1f2937';
      const opacity = dominantState ? 0.3 + Math.min(maxVal / 5, 1) * 0.7 : 0.08;
      const label = dominantState ? EMOTIONS[dominantState]?.label : '—';
      html += `<div class="heatmap-cell" style="background:${color};opacity:${opacity}" title="${day} ${blocks[bk]}: ${label}">${dominantState || ''}</div>`;
    });
  });
  html += '</div>';
  container.innerHTML = html;
}

// ---- 6. Timeline (Today's emotional states) ----
function renderTimeline(containerId, logs) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const today = new Date().toISOString().slice(0, 10);
  const todayLogs = logs.filter(l => l.timestamp.slice(0, 10) === today)
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  if (!todayLogs.length) {
    container.innerHTML = '<p class="no-data">No entries today. Log your first emotion above.</p>';
    return;
  }

  let html = '<div class="timeline">';
  todayLogs.forEach((log, i) => {
    const dt = new Date(log.timestamp);
    const time = dt.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
    const from = EMOTIONS[log.from];
    const to = EMOTIONS[log.to];
    const cat = TRANSITION_CATEGORY[`${log.from}-${log.to}`] || 'neutral';
    const catColors = { growth: '#10b981', escape: '#f59e0b', maintenance: '#8b5cf6', neutral: '#6b7280' };

    html += `
    <div class="timeline-item" data-id="${log.id}">
      <div class="timeline-time">${time}</div>
      <div class="timeline-dot" style="background:${catColors[cat]}"></div>
      <div class="timeline-content">
        <div class="timeline-states">
          <span class="state-tag" style="color:${from.color}">${from.icon} ${from.label}</span>
          <span class="timeline-arrow">→</span>
          <span class="state-tag" style="color:${to.color}">${to.icon} ${to.label}</span>
        </div>
        <div class="timeline-action">${log.action}</div>
        <span class="timeline-cat cat-${cat}">${cat}</span>
      </div>
      <button class="delete-log-btn" onclick="confirmDeleteLog('${log.id}')" title="Delete">×</button>
    </div>`;
  });
  html += '</div>';
  container.innerHTML = html;
}

// ---- 7. Network Graph (behavior patterns) ----
function renderNetworkGraph(canvasId, logs) {
  destroyChart(canvasId);
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const matrix = computeTransitionMatrix(logs);
  const states = ['BH', 'BS', 'IH', 'IS'];

  // Node positions (arranged in square)
  const W = canvas.width = canvas.offsetWidth;
  const H = canvas.height = 320;
  const cx = W / 2, cy = H / 2;
  const r = Math.min(W, H) * 0.3;
  const angles = { BH: -Math.PI/4, BS: Math.PI + Math.PI/4, IH: Math.PI/4, IS: Math.PI - Math.PI/4 };

  const positions = {};
  states.forEach(s => {
    positions[s] = {
      x: cx + Math.cos(angles[s]) * r,
      y: cy + Math.sin(angles[s]) * r
    };
  });

  // Find max for normalizing
  let maxEdge = 0;
  states.forEach(f => states.forEach(t => { if (matrix[f]?.[t] > maxEdge) maxEdge = matrix[f][t]; }));

  // Draw frame
  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Draw edges
    states.forEach(from => {
      states.forEach(to => {
        const val = matrix[from]?.[to] || 0;
        if (!val) return;
        const cat = TRANSITION_CATEGORY[`${from}-${to}`] || 'neutral';
        const catCol = { growth: '#10b981', escape: '#f59e0b', maintenance: '#8b5cf6', neutral: '#6b7280' };
        const alpha = 0.15 + (val / (maxEdge || 1)) * 0.7;
        const lw = 1 + (val / (maxEdge || 1)) * 5;

        const sx = positions[from].x, sy = positions[from].y;
        const ex = positions[to].x, ey = positions[to].y;

        // Slight curve for self-loops
        if (from === to) {
          ctx.save();
          ctx.strokeStyle = catCol[cat] + Math.round(alpha * 255).toString(16).padStart(2, '0');
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(sx + 35, sy - 20, 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = catCol[cat];
          ctx.lineWidth = lw;
          ctx.beginPath();
          // Curve offset
          const mx = (sx + ex) / 2 + (ey - sy) * 0.15;
          const my = (sy + ey) / 2 - (ex - sx) * 0.15;
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(mx, my, ex, ey);
          ctx.stroke();
          
          // Arrowhead
          const angle = Math.atan2(ey - my, ex - mx);
          const nodeR = 30;
          const ax = ex - Math.cos(angle) * nodeR;
          const ay = ey - Math.sin(angle) * nodeR;
          ctx.globalAlpha = alpha * 1.5;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax - 8 * Math.cos(angle - 0.4), ay - 8 * Math.sin(angle - 0.4));
          ctx.lineTo(ax - 8 * Math.cos(angle + 0.4), ay - 8 * Math.sin(angle + 0.4));
          ctx.fillStyle = catCol[cat];
          ctx.fill();
          ctx.restore();
        }
      });
    });

    // Draw nodes
    states.forEach(s => {
      const { x, y } = positions[s];
      const em = EMOTIONS[s];
      ctx.save();

      // Glow
      const grd = ctx.createRadialGradient(x, y, 5, x, y, 40);
      grd.addColorStop(0, em.color + '33');
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(x, y, 40, 0, Math.PI * 2);
      ctx.fill();

      // Circle
      ctx.beginPath();
      ctx.arc(x, y, 28, 0, Math.PI * 2);
      ctx.fillStyle = em.color + '22';
      ctx.fill();
      ctx.strokeStyle = em.color;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Emoji
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(em.icon, x, y - 2);

      // Label
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(em.label, x, y + 42);

      ctx.restore();
    });
  }

  draw();
}
