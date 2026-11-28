// MyFitnes — Progressive Home Workout Tracker Engine

const STORAGE_KEY = 'myfitnes_state_v1';
const REST_SECONDS = 60;

function createDefaultTargets() {
  const targets = {};
  Object.values(EXERCISES).forEach((ex) => {
    targets[ex.id] = { sets: ex.defaultSets, target: ex.defaultTarget };
  });
  return targets;
}

function getDefaultState() {
  return {
    onboarded: false,
    soundEnabled: true,
    theme: 'light', // 'light' | 'dark' | 'auto'
    previewDay: 'auto', // 'auto' or '0'..'6'
    targets: createDefaultTargets(),
    history: [], // { id, dateISO, planCode, durationSec, exercises: [{ id, name, unit, targetSets, targetVal, actualSets: [number], passed }] }
    weights: []  // { dateISO, kg }
  };
}

let state = loadState();

// Runtime session state (not persisted until finished, or could be kept in memory)
let activeSession = null; // { planCode, startTimeMs, logs: { [exId]: { sets: [{ value, done }] } } }
let workoutTimerInterval = null;
let restTimerInterval = null;
let restRemaining = 0;
let activeExerciseTimer = null; // { exId, setIdx, remaining, intervalId }

// ---------- Storage ----------
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const def = getDefaultState();
    return {
      ...def,
      ...parsed,
      targets: { ...def.targets, ...(parsed.targets || {}) },
      history: Array.isArray(parsed.history) ? parsed.history : [],
      weights: Array.isArray(parsed.weights) ? parsed.weights : []
    };
  } catch {
    return getDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ---------- Date & Schedule Helpers ----------
function getTodayISO(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getEffectiveDayIndex() {
  if (state.previewDay !== 'auto') {
    return Number(state.previewDay);
  }
  return new Date().getDay();
}

function getScheduleForDay(dayIndex) {
  return WEEKLY_SCHEDULE.find((item) => item.dayIndex === dayIndex) || WEEKLY_SCHEDULE[0];
}

function formatDurationMMSS(totalSec) {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatIndonesianDate(isoStr) {
  const [y, m, d] = isoStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

// ---------- Audio / Toast ----------
function playBeep() {
  if (!state.soundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
  } catch {
    // Ignore audio errors on restricted browsers
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

// ---------- DOM Elements ----------
const els = {
  headerDate: document.getElementById('headerDate'),
  statTotalWorkouts: document.getElementById('statTotalWorkouts'),
  statStreak: document.getElementById('statStreak'),
  statConsistency: document.getElementById('statConsistency'),
  mondayWeightBanner: document.getElementById('mondayWeightBanner'),
  mondayWeightForm: document.getElementById('mondayWeightForm'),
  mondayWeightInput: document.getElementById('mondayWeightInput'),
  todayTypeBadge: document.getElementById('todayTypeBadge'),
  todayTitle: document.getElementById('todayTitle'),
  todaySubtitle: document.getElementById('todaySubtitle'),
  workoutControls: document.getElementById('workoutControls'),
  btnStartWorkout: document.getElementById('btnStartWorkout'),
  activeSessionBar: document.getElementById('activeSessionBar'),
  workoutElapsed: document.getElementById('workoutElapsed'),
  btnCancelWorkout: document.getElementById('btnCancelWorkout'),
  btnFinishWorkout: document.getElementById('btnFinishWorkout'),
  restTimerCard: document.getElementById('restTimerCard'),
  restCountdown: document.getElementById('restCountdown'),
  btnAddRest: document.getElementById('btnAddRest'),
  btnSkipRest: document.getElementById('btnSkipRest'),
  todayExerciseList: document.getElementById('todayExerciseList'),
  btnSwitchDayPreview: document.getElementById('btnSwitchDayPreview'),
  weeklyScheduleList: document.getElementById('weeklyScheduleList'),
  latestWeightVal: document.getElementById('latestWeightVal'),
  deltaWeightVal: document.getElementById('deltaWeightVal'),
  countWeightVal: document.getElementById('countWeightVal'),
  weightChartContainer: document.getElementById('weightChartContainer'),
  strengthExerciseSelect: document.getElementById('strengthExerciseSelect'),
  strengthChartContainer: document.getElementById('strengthChartContainer'),
  allTargetsList: document.getElementById('allTargetsList'),
  historyCountLabel: document.getElementById('historyCountLabel'),
  historyList: document.getElementById('historyList'),
  // Modals
  onboardingModal: document.getElementById('onboardingModal'),
  customTargetsEditor: document.getElementById('customTargetsEditor'),
  btnSaveOnboarding: document.getElementById('btnSaveOnboarding'),
  guideModal: document.getElementById('guideModal'),
  guideBadge: document.getElementById('guideBadge'),
  guideTitle: document.getElementById('guideTitle'),
  guideVideoBox: document.getElementById('guideVideoBox'),
  guideVideoWrapper: document.getElementById('guideVideoWrapper'),
  guideVideoLink: document.getElementById('guideVideoLink'),
  guideStepsList: document.getElementById('guideStepsList'),
  guideTipBox: document.getElementById('guideTipBox'),
  btnCloseGuide: document.getElementById('btnCloseGuide'),
  weightModal: document.getElementById('weightModal'),
  btnOpenWeightModal: document.getElementById('btnOpenWeightModal'),
  btnCloseWeightModal: document.getElementById('btnCloseWeightModal'),
  modalWeightForm: document.getElementById('modalWeightForm'),
  modalWeightDate: document.getElementById('modalWeightDate'),
  modalWeightValue: document.getElementById('modalWeightValue'),
  settingsModal: document.getElementById('settingsModal'),
  btnSettings: document.getElementById('btnSettings'),
  btnThemeToggle: document.getElementById('btnThemeToggle'),
  themeIconSun: document.getElementById('themeIconSun'),
  themeIconMoon: document.getElementById('themeIconMoon'),
  themeSelect: document.getElementById('themeSelect'),
  btnCloseSettings: document.getElementById('btnCloseSettings'),
  toggleSound: document.getElementById('toggleSound'),
  btnOpenCustomTargets: document.getElementById('btnOpenCustomTargets'),
  previewDaySelect: document.getElementById('previewDaySelect'),
  btnExportData: document.getElementById('btnExportData'),
  inputImportData: document.getElementById('inputImportData'),
  btnResetData: document.getElementById('btnResetData'),
  summaryModal: document.getElementById('summaryModal'),
  summaryModalBody: document.getElementById('summaryModalBody'),
  btnCloseSummary: document.getElementById('btnCloseSummary'),
  btnDoneSummary: document.getElementById('btnDoneSummary')
};

// ---------- Navigation ----------
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetId = btn.dataset.tab;
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-view').forEach((v) => v.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(targetId).classList.add('active');

    if (targetId === 'view-progress') renderProgressTab();
    if (targetId === 'view-history') renderHistoryTab();
    if (targetId === 'view-schedule') renderScheduleTab();
  });
});

// ---------- Stats & Consistency ----------
function calculateStats() {
  const total = state.history.length;

  // Consistency: workouts completed in last 14 days vs scheduled workout days (5 days/week -> ~10 sessions in 14 days)
  const now = new Date();
  const twoWeeksAgo = new Date(now);
  twoWeeksAgo.setDate(now.getDate() - 13);
  const cutoffISO = getTodayISO(twoWeeksAgo);

  const recentDates = new Set(
    state.history.filter((h) => h.dateISO >= cutoffISO).map((h) => h.dateISO)
  );
  // Target: 10 active days (A, B, Light) in 14 days
  const consistency = total === 0 ? 0 : Math.min(100, Math.round((recentDates.size / 10) * 100));

  // Streak: consecutive scheduled active days completed (or counting recent active days without missed workout days)
  let streak = 0;
  const completedSet = new Set(state.history.map((h) => h.dateISO));
  const cursor = new Date(now);
  for (let i = 0; i < 90; i++) {
    const iso = getTodayISO(cursor);
    const sched = getScheduleForDay(cursor.getDay());
    if (sched.plan === 'REST') {
      // Rest day doesn't break streak
      cursor.setDate(cursor.getDate() - 1);
      continue;
    }
    if (completedSet.has(iso)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Today hasn't been completed yet, check previous days
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return { total, streak, consistency };
}

// ---------- Render Today Dashboard ----------
function renderTodayTab() {
  const dayIdx = getEffectiveDayIndex();
  const sched = getScheduleForDay(dayIdx);
  const plan = WORKOUT_PLANS[sched.plan];
  const todayISO = getTodayISO();

  // Header subtitle
  const nowStr = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  els.headerDate.textContent = state.previewDay === 'auto' ? nowStr : `Simulasi: ${sched.dayName}`;

  // Stats
  const stats = calculateStats();
  els.statTotalWorkouts.textContent = stats.total;
  els.statStreak.textContent = `${stats.streak} hari`;
  els.statConsistency.textContent = `${stats.consistency}%`;

  // Monday Weight Banner: show on Monday (dayIndex === 1) if weight not logged today
  const hasWeightToday = state.weights.some((w) => w.dateISO === todayISO);
  if (dayIdx === 1 && !hasWeightToday) {
    els.mondayWeightBanner.classList.remove('hidden');
  } else {
    els.mondayWeightBanner.classList.add('hidden');
  }

  // Hero Card
  els.todayTypeBadge.textContent = plan.badge;
  els.todayTypeBadge.className = `badge ${plan.badgeClass}`;
  els.todayTitle.textContent = plan.title;
  els.todaySubtitle.textContent = plan.subtitle;

  if (plan.code === 'REST') {
    els.workoutControls.classList.add('hidden');
    els.activeSessionBar.classList.add('hidden');
    els.todayExerciseList.innerHTML = `
      <div class="card rest-day-box">
        <div class="rest-day-icon">🌿</div>
        <h3>Waktunya Pemulihan</h3>
        <p class="muted-text" style="margin-top:6px;">
          Hari ${sched.dayName} adalah jadwal istirahat. Otot membutuhkan pemulihan agar lebih kuat di sesi berikutnya.
        </p>
      </div>
    `;
    return;
  }

  // Show start button or active session bar
  if (activeSession && activeSession.planCode === plan.code) {
    els.workoutControls.classList.add('hidden');
    els.activeSessionBar.classList.remove('hidden');
  } else {
    els.workoutControls.classList.remove('hidden');
    els.activeSessionBar.classList.add('hidden');
  }

  // Render Exercise Cards
  els.todayExerciseList.innerHTML = '';
  plan.exercises.forEach((exId) => {
    const ex = EXERCISES[exId];
    const t = state.targets[exId] || { sets: ex.defaultSets, target: ex.defaultTarget };
    const isSessionActive = activeSession && activeSession.planCode === plan.code;
    const exLog = isSessionActive ? activeSession.logs[exId] : null;
    const allSetsDone = exLog ? exLog.sets.every((s) => s.done) : false;

    const card = document.createElement('div');
    card.className = `exercise-card ${allSetsDone ? 'completed' : ''}`;

    let setsHtml = '';
    if (isSessionActive && exLog) {
      const isTimed = ex.unit === 'sec';
      setsHtml = `<div class="sets-container">` +
        exLog.sets.map((s, idx) => {
          const isRunning = activeExerciseTimer && activeExerciseTimer.exId === exId && activeExerciseTimer.setIdx === idx;
          const timerBtnHtml = !s.done && isTimed
            ? (isRunning
                ? `<button class="set-start-btn running" data-action="stop-ex-timer" data-ex="${exId}" data-set="${idx}">■ Stop</button>`
                : `<button class="set-start-btn" data-action="start-ex-timer" data-ex="${exId}" data-set="${idx}">▶ Mulai</button>`)
            : '';

          const inputOrCountdownHtml = isRunning
            ? `<span class="ex-countdown-pill" id="ex-countdown-${exId}-${idx}">${activeExerciseTimer.remaining} detik</span>`
            : `<input type="number" class="set-input" min="0" value="${s.value}"
                data-ex="${exId}" data-set="${idx}" ${s.done ? 'disabled' : ''} />
               <span class="set-unit">${ex.unitLabel}</span>`;

          return `
          <div class="set-row">
            <span class="set-label">Set ${idx + 1}</span>
            <div class="set-input-wrap">
              ${inputOrCountdownHtml}
            </div>
            <div class="set-actions">
              ${timerBtnHtml}
              <button class="set-check-btn ${s.done ? 'done' : ''}" data-action="toggle-set" data-ex="${exId}" data-set="${idx}">
                ${s.done ? '✓ Selesai' : 'Selesai'}
              </button>
            </div>
          </div>`;
        }).join('') +
      `</div>`;
    }

    card.innerHTML = `
      <div class="exercise-top">
        <div>
          <div class="exercise-name">${ex.name}</div>
          <div class="exercise-target">Target: ${t.sets} × ${t.target} ${ex.unitLabel}</div>
          <div class="exercise-note">${ex.note}</div>
        </div>
        <button class="btn-guide" data-action="open-guide" data-ex="${exId}">
          ▶ Panduan
        </button>
      </div>
      ${setsHtml}
    `;

    els.todayExerciseList.appendChild(card);
  });
}

// ---------- Active Workout Session ----------
function startWorkout() {
  const dayIdx = getEffectiveDayIndex();
  const sched = getScheduleForDay(dayIdx);
  const plan = WORKOUT_PLANS[sched.plan];
  if (!plan || plan.exercises.length === 0) return;

  const logs = {};
  plan.exercises.forEach((exId) => {
    const ex = EXERCISES[exId];
    const t = state.targets[exId] || { sets: ex.defaultSets, target: ex.defaultTarget };
    logs[exId] = {
      sets: Array.from({ length: t.sets }, () => ({ value: t.target, done: false }))
    };
  });

  activeSession = {
    planCode: plan.code,
    startTimeMs: Date.now(),
    logs
  };

  clearInterval(workoutTimerInterval);
  workoutTimerInterval = setInterval(() => {
    if (!activeSession) return;
    const sec = Math.floor((Date.now() - activeSession.startTimeMs) / 1000);
    els.workoutElapsed.textContent = formatDurationMMSS(sec);
  }, 1000);
  els.workoutElapsed.textContent = '00:00';

  renderTodayTab();
  showToast('Sesi dimulai! Semangat!');
}

function cancelWorkout() {
  if (!activeSession) return;
  activeSession = null;
  clearInterval(workoutTimerInterval);
  stopExerciseTimer();
  stopRestTimer();
  renderTodayTab();
  showToast('Sesi dibatalkan.');
}

function finishWorkout() {
  if (!activeSession) return;
  stopExerciseTimer();
  const durationSec = Math.max(1, Math.floor((Date.now() - activeSession.startTimeMs) / 1000));
  const plan = WORKOUT_PLANS[activeSession.planCode];

  const exerciseResults = [];
  const progressionUpdates = [];

  plan.exercises.forEach((exId) => {
    const ex = EXERCISES[exId];
    const t = state.targets[exId] || { sets: ex.defaultSets, target: ex.defaultTarget };
    const log = activeSession.logs[exId];
    const actualSets = log.sets.map((s) => Number(s.value) || 0);
    const allChecked = log.sets.every((s) => s.done);
    const metTarget = actualSets.length >= t.sets && actualSets.every((v) => v >= t.target);
    const passed = allChecked && metTarget;

    exerciseResults.push({
      id: exId,
      name: ex.name,
      unit: ex.unit,
      unitLabel: ex.unitLabel,
      targetSets: t.sets,
      targetVal: t.target,
      actualSets,
      passed
    });

    // Endless automatic progression
    if (passed && ex.increment > 0) {
      const oldTarget = t.target;
      const newTarget = oldTarget + ex.increment;
      state.targets[exId] = { sets: t.sets, target: newTarget };
      progressionUpdates.push({
        name: ex.name,
        oldText: `${oldTarget} ${ex.unitLabel}`,
        newText: `${newTarget} ${ex.unitLabel}`
      });
    }
  });

  const entry = {
    id: `${Date.now()}`,
    dateISO: getTodayISO(),
    planCode: activeSession.planCode,
    durationSec,
    exercises: exerciseResults
  };

  state.history.unshift(entry);
  saveState();

  activeSession = null;
  clearInterval(workoutTimerInterval);
  stopRestTimer();
  renderTodayTab();
  showSummaryModal(entry, progressionUpdates);
}

function showSummaryModal(entry, progressionUpdates) {
  const totalVolume = entry.exercises.reduce((acc, ex) => {
    return acc + ex.actualSets.reduce((a, b) => a + b, 0);
  }, 0);

  let updatesHtml = '';
  if (progressionUpdates.length > 0) {
    updatesHtml = `
      <h4 style="margin-bottom:8px;">Progres Otomatis Sesi Berikutnya</h4>
      <div class="progress-updates-list">
        ${progressionUpdates.map((u) => `
          <div class="progress-up-item">
            <span>${u.name}</span>
            <span>${u.oldText} → ${u.newText}</span>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    updatesHtml = `<p class="muted-text">Target dipertahankan untuk sesi berikutnya agar teknik semakin solid.</p>`;
  }

  els.summaryModalBody.innerHTML = `
    <div class="summary-grid">
      <div class="summary-box">
        <span class="mini-label">Durasi Aktual</span>
        <strong>${formatDurationMMSS(entry.durationSec)}</strong>
      </div>
      <div class="summary-box">
        <span class="mini-label">Total Rep/Detik</span>
        <strong>${totalVolume}</strong>
      </div>
    </div>
    ${updatesHtml}
  `;
  els.summaryModal.classList.remove('hidden');
}

// ---------- 1-Minute Rest Timer ----------
function startRestTimer(seconds = REST_SECONDS) {
  clearInterval(restTimerInterval);
  restRemaining = seconds;
  els.restCountdown.textContent = formatDurationMMSS(restRemaining);
  els.restTimerCard.classList.remove('hidden');

  restTimerInterval = setInterval(() => {
    restRemaining--;
    if (restRemaining <= 0) {
      stopRestTimer();
      playBeep();
      showToast('Waktu jeda selesai! Lanjut set berikutnya.');
      return;
    }
    els.restCountdown.textContent = formatDurationMMSS(restRemaining);
  }, 1000);
}

function stopRestTimer() {
  clearInterval(restTimerInterval);
  restRemaining = 0;
  els.restTimerCard.classList.add('hidden');
}

// ---------- Timed Exercise Countdown (Plank & Mountain Climber) ----------
function stopExerciseTimer() {
  if (activeExerciseTimer) {
    clearInterval(activeExerciseTimer.intervalId);
    activeExerciseTimer = null;
  }
}

function startExerciseTimer(exId, setIdx) {
  if (!activeSession) return;
  const setObj = activeSession.logs[exId]?.sets[setIdx];
  if (!setObj || setObj.done) return;

  const duration = Math.max(1, Number(setObj.value) || 0);
  stopExerciseTimer();
  stopRestTimer();

  activeExerciseTimer = {
    exId,
    setIdx,
    remaining: duration,
    intervalId: null
  };

  renderTodayTab();

  activeExerciseTimer.intervalId = setInterval(() => {
    if (!activeExerciseTimer || !activeSession) {
      stopExerciseTimer();
      return;
    }

    activeExerciseTimer.remaining--;
    const pill = document.getElementById(`ex-countdown-${exId}-${setIdx}`);
    if (pill) {
      pill.textContent = `${Math.max(0, activeExerciseTimer.remaining)} detik`;
    }

    if (activeExerciseTimer.remaining <= 0) {
      stopExerciseTimer();
      setObj.done = true;
      playBeep();
      startRestTimer(REST_SECONDS);
      renderTodayTab();
      showToast(`${EXERCISES[exId].name} Set ${setIdx + 1} selesai!`);
    }
  }, 1000);
}

// ---------- Exercise List Click & Input Delegation ----------
els.todayExerciseList.addEventListener('input', (e) => {
  if (!e.target.classList.contains('set-input') || !activeSession) return;
  const exId = e.target.dataset.ex;
  const setIdx = Number(e.target.dataset.set);
  activeSession.logs[exId].sets[setIdx].value = Number(e.target.value) || 0;
});

els.todayExerciseList.addEventListener('click', (e) => {
  const guideBtn = e.target.closest('[data-action="open-guide"]');
  if (guideBtn) {
    openGuideModal(guideBtn.dataset.ex);
    return;
  }

  const startTimerBtn = e.target.closest('[data-action="start-ex-timer"]');
  if (startTimerBtn && activeSession) {
    startExerciseTimer(startTimerBtn.dataset.ex, Number(startTimerBtn.dataset.set));
    return;
  }

  const stopTimerBtn = e.target.closest('[data-action="stop-ex-timer"]');
  if (stopTimerBtn && activeSession) {
    stopExerciseTimer();
    renderTodayTab();
    return;
  }

  const checkBtn = e.target.closest('[data-action="toggle-set"]');
  if (checkBtn && activeSession) {
    const exId = checkBtn.dataset.ex;
    const setIdx = Number(checkBtn.dataset.set);
    if (activeExerciseTimer && activeExerciseTimer.exId === exId && activeExerciseTimer.setIdx === setIdx) {
      stopExerciseTimer();
    }
    const setObj = activeSession.logs[exId].sets[setIdx];
    setObj.done = !setObj.done;

    if (setObj.done) {
      // Start 60s rest timer after completing a set
      startRestTimer(REST_SECONDS);
    }
    renderTodayTab();
  }
});

// ---------- Guide Modal (Video) ----------
function openGuideModal(exId) {
  const ex = EXERCISES[exId];
  if (!ex) return;

  els.guideBadge.textContent = 'Video Panduan';
  els.guideTitle.textContent = ex.name;
  els.guideStepsList.innerHTML = ex.steps.map((s) => `<li>${s}</li>`).join('');
  els.guideTipBox.textContent = `Tips: ${ex.tip}`;
  els.guideVideoLink.href = ex.youtubeUrl || `https://youtu.be/${ex.youtubeId}`;

  if (window.location.protocol === 'file:') {
    els.guideVideoWrapper.innerHTML = `
      <div class="video-file-fallback">
        <p>Pemutar video YouTube tidak dapat dimuat jika file dibuka langsung lewat <code>file://</code>.</p>
        <p class="muted-text">Jalankan lewat server lokal (<code>localhost</code>) agar video bisa diputar langsung di sini, atau tonton di YouTube:</p>
        <a href="${ex.youtubeUrl || `https://youtu.be/${ex.youtubeId}`}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
          ▶ Tonton di YouTube
        </a>
      </div>
    `;
  } else {
    els.guideVideoWrapper.innerHTML = `
      <iframe
        src="https://www.youtube.com/embed/${ex.youtubeId}?autoplay=1&mute=1&rel=0&playsinline=1"
        title="Video Panduan ${ex.name}"
        referrerpolicy="strict-origin-when-cross-origin"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen>
      </iframe>
    `;
  }

  els.guideModal.classList.remove('hidden');
}

// ---------- Schedule Tab ----------
function renderScheduleTab() {
  const todayIdx = getEffectiveDayIndex();
  els.weeklyScheduleList.innerHTML = WEEKLY_SCHEDULE.map((item) => {
    const plan = WORKOUT_PLANS[item.plan];
    const isToday = item.dayIndex === todayIdx;
    return `
      <div class="schedule-item ${isToday ? 'today' : ''}">
        <div>
          <div class="schedule-day">${item.dayName} ${isToday ? '• Hari Ini' : ''}</div>
          <div class="schedule-desc">${plan.title}${item.extra ? ` (${item.extra})` : ''}</div>
        </div>
        <span class="badge ${plan.badgeClass}">${plan.badge}</span>
      </div>
    `;
  }).join('');
}

// ---------- Weight Logging & SVG Charts ----------
function addWeightEntry(dateISO, kg) {
  const val = parseFloat(kg);
  if (isNaN(val) || val < 25 || val > 300) return;

  const existingIdx = state.weights.findIndex((w) => w.dateISO === dateISO);
  if (existingIdx >= 0) {
    state.weights[existingIdx].kg = val;
  } else {
    state.weights.push({ dateISO, kg: val });
  }
  state.weights.sort((a, b) => a.dateISO.localeCompare(b.dateISO));
  saveState();
}

function renderSVGLineChart(container, points, unitLabel, color = '#10b981') {
  if (!points || points.length === 0) {
    container.innerHTML = `<p class="muted-text">Belum ada data untuk ditampilkan.</p>`;
    return;
  }

  const width = 420;
  const height = 165;
  const padL = 38;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const values = points.map((p) => p.y);
  let minY = Math.min(...values);
  let maxY = Math.max(...values);
  if (minY === maxY) {
    minY -= 2;
    maxY += 2;
  } else {
    const pad = (maxY - minY) * 0.15;
    minY -= pad;
    maxY += pad;
  }

  const coords = points.map((p, i) => {
    const x = points.length === 1 ? padL + innerW / 2 : padL + (i / (points.length - 1)) * innerW;
    const y = padT + innerH - ((p.y - minY) / (maxY - minY)) * innerH;
    return { x, y, label: p.label, val: p.y };
  });

  const polylinePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const gridStroke = isDark ? '#263244' : '#e2e8f0';
  const axisText = isDark ? '#94a3b8' : '#64748b';
  const valText = isDark ? '#f1f5f9' : '#0f172a';
  const dotStroke = isDark ? '#111827' : '#ffffff';

  const gridLines = [0, 0.5, 1].map((ratio) => {
    const y = padT + innerH * (1 - ratio);
    const val = (minY + (maxY - minY) * ratio).toFixed(1);
    return `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="${gridStroke}" stroke-dasharray="3 3" />
      <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="${axisText}">${val}</text>
    `;
  }).join('');

  const dots = coords.map((c, idx) => {
    const showLabel = coords.length <= 6 || idx === 0 || idx === coords.length - 1 || idx % Math.ceil(coords.length / 4) === 0;
    return `
      <circle cx="${c.x}" cy="${c.y}" r="4.5" fill="${color}" stroke="${dotStroke}" stroke-width="2" />
      <text x="${c.x}" y="${c.y - 9}" text-anchor="middle" font-size="10" font-weight="600" fill="${valText}">${c.val}</text>
      ${showLabel ? `<text x="${c.x}" y="${height - 6}" text-anchor="middle" font-size="9.5" fill="${axisText}">${c.label}</text>` : ''}
    `;
  }).join('');

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" aria-label="Grafik ${unitLabel}">
      ${gridLines}
      ${coords.length > 1 ? `<polyline fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polylinePts}" />` : ''}
      ${dots}
    </svg>
  `;
}

function renderProgressTab() {
  // Weight Summary & Chart
  const wList = state.weights;
  els.countWeightVal.textContent = wList.length;
  if (wList.length > 0) {
    const latest = wList[wList.length - 1].kg;
    const first = wList[0].kg;
    const delta = (latest - first).toFixed(1);
    els.latestWeightVal.textContent = `${latest} kg`;
    els.deltaWeightVal.textContent = wList.length > 1 ? `${delta > 0 ? '+' : ''}${delta} kg` : '—';
  } else {
    els.latestWeightVal.textContent = '— kg';
    els.deltaWeightVal.textContent = '—';
  }

  const weightPoints = wList.slice(-12).map((w) => ({
    label: w.dateISO.slice(5),
    y: w.kg
  }));
  renderSVGLineChart(els.weightChartContainer, weightPoints, 'Berat Badan', '#f59e0b');

  // Populate Strength Select if empty
  if (els.strengthExerciseSelect.options.length === 0) {
    Object.values(EXERCISES).filter((e) => e.increment > 0).forEach((ex) => {
      const opt = document.createElement('option');
      opt.value = ex.id;
      opt.textContent = ex.name;
      els.strengthExerciseSelect.appendChild(opt);
    });
  }

  renderStrengthChart();

  // All Current Targets
  els.allTargetsList.innerHTML = Object.values(EXERCISES)
    .filter((e) => e.increment > 0)
    .map((ex) => {
      const t = state.targets[ex.id] || { sets: ex.defaultSets, target: ex.defaultTarget };
      return `
        <div class="target-row">
          <span><strong>${ex.name}</strong></span>
          <span class="badge badge-green">${t.sets} × ${t.target} ${ex.unitLabel} (+${ex.increment})</span>
        </div>
      `;
    }).join('');
}

function renderStrengthChart() {
  const exId = els.strengthExerciseSelect.value;
  const ex = EXERCISES[exId];
  if (!ex) return;

  const matchingSessions = state.history
    .slice()
    .reverse()
    .filter((h) => h.exercises.some((e) => e.id === exId));

  const points = matchingSessions.slice(-12).map((h) => {
    const exData = h.exercises.find((e) => e.id === exId);
    const avgVal = exData.actualSets.length
      ? Math.round((exData.actualSets.reduce((a, b) => a + b, 0) / exData.actualSets.length) * 10) / 10
      : exData.targetVal;
    return {
      label: h.dateISO.slice(5),
      y: avgVal
    };
  });

  renderSVGLineChart(els.strengthChartContainer, points, ex.name, '#10b981');
}

// ---------- History Tab ----------
function renderHistoryTab() {
  els.historyCountLabel.textContent = `${state.history.length} sesi`;
  if (state.history.length === 0) {
    els.historyList.innerHTML = `
      <div class="card rest-day-box">
        <p class="muted-text">Belum ada riwayat latihan. Mulai sesi pertama Anda hari ini!</p>
      </div>
    `;
    return;
  }

  els.historyList.innerHTML = state.history.map((h) => {
    const plan = WORKOUT_PLANS[h.planCode] || WORKOUT_PLANS.A;
    return `
      <div class="history-card">
        <div class="history-top">
          <span class="history-date">${formatIndonesianDate(h.dateISO)}</span>
          <span class="badge ${plan.badgeClass}">${plan.badge}</span>
        </div>
        <div class="history-meta">Durasi: ${formatDurationMMSS(h.durationSec)}</div>
        <div class="history-exercises">
          ${h.exercises.map((e) => `
            <span class="history-chip">${e.name}: ${e.actualSets.join('/')} ${e.unit}</span>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');
}

// ---------- Onboarding & Custom Targets ----------
function populateCustomTargetsEditor() {
  const editable = Object.values(EXERCISES).filter((e) => e.increment > 0);
  els.customTargetsEditor.innerHTML = editable.map((ex) => {
    const t = state.targets[ex.id] || { sets: ex.defaultSets, target: ex.defaultTarget };
    return `
      <div class="custom-target-item">
        <div>
          <strong>${ex.name}</strong>
          <div class="muted-text">${ex.unitLabel}</div>
        </div>
        <div class="custom-target-inputs">
          <input type="number" min="1" max="10" value="${t.sets}" data-custom-sets="${ex.id}" aria-label="Set ${ex.name}" />
          <span>×</span>
          <input type="number" min="1" max="200" value="${t.target}" data-custom-val="${ex.id}" aria-label="Target ${ex.name}" />
        </div>
      </div>
    `;
  }).join('');
}

function openOnboardingModal(forceCustom = false) {
  populateCustomTargetsEditor();
  const radios = document.querySelectorAll('input[name="setupMode"]');
  radios.forEach((r) => {
    r.checked = forceCustom ? r.value === 'custom' : r.value === 'standard';
  });
  els.customTargetsEditor.classList.toggle('hidden', !forceCustom);
  els.onboardingModal.classList.remove('hidden');
}

document.querySelectorAll('input[name="setupMode"]').forEach((radio) => {
  radio.addEventListener('change', (e) => {
    els.customTargetsEditor.classList.toggle('hidden', e.target.value !== 'custom');
  });
});

els.btnSaveOnboarding.addEventListener('click', () => {
  const mode = document.querySelector('input[name="setupMode"]:checked').value;
  if (mode === 'standard') {
    if (!state.onboarded) {
      state.targets = createDefaultTargets();
    }
  } else {
    document.querySelectorAll('[data-custom-sets]').forEach((input) => {
      const exId = input.dataset.customSets;
      const valInput = document.querySelector(`[data-custom-val="${exId}"]`);
      const sets = Math.max(1, parseInt(input.value, 10) || 2);
      const target = Math.max(1, parseInt(valInput.value, 10) || 10);
      state.targets[exId] = { sets, target };
    });
  }
  state.onboarded = true;
  saveState();
  els.onboardingModal.classList.add('hidden');
  renderTodayTab();
  renderProgressTab();
  showToast('Target latihan tersimpan!');
});

// ---------- Event Listeners ----------
els.btnStartWorkout.addEventListener('click', startWorkout);
els.btnCancelWorkout.addEventListener('click', cancelWorkout);
els.btnFinishWorkout.addEventListener('click', finishWorkout);

els.btnAddRest.addEventListener('click', () => {
  restRemaining += 15;
  els.restCountdown.textContent = formatDurationMMSS(restRemaining);
});
els.btnSkipRest.addEventListener('click', stopRestTimer);

els.btnCloseGuide.addEventListener('click', () => {
  els.guideModal.classList.add('hidden');
  els.guideVideoWrapper.innerHTML = '';
});

els.mondayWeightForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addWeightEntry(getTodayISO(), els.mondayWeightInput.value);
  els.mondayWeightInput.value = '';
  renderTodayTab();
  showToast('Berat badan Senin tersimpan!');
});

els.btnOpenWeightModal.addEventListener('click', () => {
  els.modalWeightDate.value = getTodayISO();
  els.modalWeightValue.value = '';
  els.weightModal.classList.remove('hidden');
});
els.btnCloseWeightModal.addEventListener('click', () => els.weightModal.classList.add('hidden'));
els.modalWeightForm.addEventListener('submit', (e) => {
  e.preventDefault();
  addWeightEntry(els.modalWeightDate.value, els.modalWeightValue.value);
  els.weightModal.classList.add('hidden');
  renderProgressTab();
  renderTodayTab();
  showToast('Catatan berat badan disimpan!');
});

els.strengthExerciseSelect.addEventListener('change', renderStrengthChart);

// Settings & Theme
function resolveTheme(themePref) {
  if (themePref === 'auto') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return themePref === 'dark' ? 'dark' : 'light';
}

function applyTheme() {
  const effective = resolveTheme(state.theme);
  document.documentElement.setAttribute('data-theme', effective);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', effective === 'dark' ? '#0b1120' : '#f8fafc');
  }

  if (els.themeIconSun && els.themeIconMoon) {
    els.themeIconSun.classList.toggle('hidden', effective !== 'dark');
    els.themeIconMoon.classList.toggle('hidden', effective === 'dark');
  }

  if (document.getElementById('view-progress')?.classList.contains('active')) {
    renderProgressTab();
  }
}

els.btnThemeToggle.addEventListener('click', () => {
  const currentEffective = resolveTheme(state.theme);
  state.theme = currentEffective === 'dark' ? 'light' : 'dark';
  saveState();
  applyTheme();
  if (els.themeSelect) els.themeSelect.value = state.theme;
  showToast(state.theme === 'dark' ? 'Dark Mode aktif' : 'Light Mode aktif');
});

els.themeSelect.addEventListener('change', (e) => {
  state.theme = e.target.value;
  saveState();
  applyTheme();
});

if (window.matchMedia) {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.theme === 'auto') applyTheme();
  });
}

els.btnSettings.addEventListener('click', () => {
  els.themeSelect.value = state.theme || 'light';
  els.toggleSound.checked = state.soundEnabled;
  els.previewDaySelect.value = String(state.previewDay);
  els.settingsModal.classList.remove('hidden');
});
els.btnCloseSettings.addEventListener('click', () => els.settingsModal.classList.add('hidden'));
els.btnSwitchDayPreview.addEventListener('click', () => {
  els.settingsModal.classList.remove('hidden');
});

els.toggleSound.addEventListener('change', (e) => {
  state.soundEnabled = e.target.checked;
  saveState();
});

els.previewDaySelect.addEventListener('change', (e) => {
  state.previewDay = e.target.value;
  saveState();
  renderTodayTab();
  renderScheduleTab();
});

els.btnOpenCustomTargets.addEventListener('click', () => {
  els.settingsModal.classList.add('hidden');
  openOnboardingModal(true);
});

els.btnExportData.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `myfitnes-backup-${getTodayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

els.inputImportData.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      state = { ...getDefaultState(), ...imported };
      saveState();
      renderTodayTab();
      renderProgressTab();
      renderHistoryTab();
      els.settingsModal.classList.add('hidden');
      showToast('Data berhasil diimpor!');
    } catch {
      showToast('File JSON tidak valid.');
    }
  };
  reader.readAsText(file);
});

els.btnResetData.addEventListener('click', () => {
  if (confirm('Yakin ingin menghapus semua riwayat dan reset progres ke awal?')) {
    localStorage.removeItem(STORAGE_KEY);
    state = getDefaultState();
    activeSession = null;
    clearInterval(workoutTimerInterval);
    stopRestTimer();
    els.settingsModal.classList.add('hidden');
    renderTodayTab();
    openOnboardingModal(false);
  }
});

els.btnCloseSummary.addEventListener('click', () => els.summaryModal.classList.add('hidden'));
els.btnDoneSummary.addEventListener('click', () => els.summaryModal.classList.add('hidden'));

// ---------- Init ----------
function init() {
  applyTheme();
  renderTodayTab();
  renderScheduleTab();
  if (!state.onboarded) {
    openOnboardingModal(false);
  }
}

init();
