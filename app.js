// AgriSort IoT Dashboard — Multi-Page (Dashboard, Laporan, Pengaturan) + Session Lifecycle + PDF/CSV Export
const canvas = document.getElementById('visionCanvas');
const ctx = canvas.getContext('2d');

const STORAGE_REPORTS_KEY = 'agrisort_reports_v1';
const STORAGE_SETTINGS_KEY = 'agrisort_settings_v1';

const defaultSettings = {
  syncMode: 'dual',
  camUrl: 'http://192.168.4.1:81/stream',
  espIp: '192.168.4.2',
  firebaseUrl: 'https://agrisort-iarc2026-default-rtdb.firebaseio.com',
  distanceM: 0.20,
  latencyComp: 45,
  homeAngle: 90,
  idleTimeout: 10,
};

let settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_SETTINGS_KEY) || '{}') };

const seedReports = [
  {
    id: 'SRT-20261227-001',
    startTime: '2026-12-27 09:15:10',
    endTime: '2026-12-27 09:17:42',
    durationSec: 152,
    totalSorted: 15,
    avgConfidence: 0.92,
    yieldRate: 100.0,
    counts: { matang: 5, setengah: 5, mentah: 5, uncertain: 0 },
    threshold: 0.70,
    velocityMs: '0.15',
  },
  {
    id: 'SRT-20261227-002',
    startTime: '2026-12-27 10:02:05',
    endTime: '2026-12-27 10:04:19',
    durationSec: 134,
    totalSorted: 14,
    avgConfidence: 0.89,
    yieldRate: 93.3,
    counts: { matang: 5, setengah: 4, mentah: 5, uncertain: 1 },
    threshold: 0.75,
    velocityMs: '0.18',
  },
];

let reports = JSON.parse(localStorage.getItem(STORAGE_REPORTS_KEY) || 'null') || seedReports;
localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));

const state = {
  activePage: 'dashboard',
  session: {
    id: null,
    startTimeStr: null,
    startMs: null,
    running: false,
    paused: false,
    emergencyStopped: false,
    confSum: 0,
    confCount: 0,
  },
  threshold: 0.70,
  speedPct: 50,
  autoIdle: true,
  counts: { matang: 0, setengah: 0, mentah: 0, uncertain: 0 },
  logs: [],
  balls: [],
  beltOffset: 0,
  servoState: { angle: settings.homeAngle, targetAngle: settings.homeAngle, label: 'Home', timer: 0 },
  lastSpawn: 0,
  selectedReport: null,
};

const CLASSES = [
  { key: 'matang', label: 'matang', color: '#EF4444', bin: 'Wadah 1', binY: 85, angle: 45 },
  { key: 'setengah', label: 'setengah_matang', color: '#F59E0B', bin: 'Wadah 2', binY: 214, angle: 90 },
  { key: 'mentah', label: 'mentah', color: '#34D399', bin: 'Wadah 3', binY: 343, angle: 135 },
];

const el = {
  // Nav & Sidebar
  sidebar: document.getElementById('sidebarNav'),
  sidebarBackdrop: document.getElementById('sidebarBackdrop'),
  btnToggleSidebar: document.getElementById('btnToggleSidebar'),
  navItems: document.querySelectorAll('.nav-item'),
  pages: {
    dashboard: document.getElementById('page-dashboard'),
    laporan: document.getElementById('page-laporan'),
    pengaturan: document.getElementById('page-pengaturan'),
  },
  sidebarReportCount: document.getElementById('sidebarReportCount'),
  sidebarSessionId: document.getElementById('sidebarSessionId'),
  sidebarSessionTime: document.getElementById('sidebarSessionTime'),
  // Dashboard Controls
  statusBadge: document.getElementById('machineStatusBadge'),
  statusDot: document.getElementById('machineStatusDot'),
  statusText: document.getElementById('machineStatusText'),
  activeSessionPill: document.getElementById('activeSessionPill'),
  headerSessionId: document.getElementById('headerSessionId'),
  btnStartOrPause: document.getElementById('btnStartOrPause'),
  btnStartIcon: document.getElementById('btnStartIcon'),
  btnStartLabel: document.getElementById('btnStartLabel'),
  btnFinishSession: document.getElementById('btnFinishSession'),
  btnStop: document.getElementById('btnEmergencyStop'),
  // Telemetry & Vision
  hudThreshold: document.getElementById('hudThreshold'),
  uncertainToast: document.getElementById('uncertainToast'),
  fps: document.getElementById('telemetryFps'),
  latency: document.getElementById('telemetryLatency'),
  encoderDelay: document.getElementById('encoderDelay'),
  velocity: document.getElementById('conveyorVelocity'),
  servoAngle: document.getElementById('servoAngleText'),
  servoTag: document.getElementById('servoTargetTag'),
  avgConfText: document.getElementById('avgConfidenceText'),
  // Counters
  countTotal: document.getElementById('countTotal'),
  yieldRate: document.getElementById('yieldRate'),
  countMatang: document.getElementById('countMatang'),
  pctMatang: document.getElementById('pctMatang'),
  barMatang: document.getElementById('barMatang'),
  countSetengah: document.getElementById('countSetengah'),
  pctSetengah: document.getElementById('pctSetengah'),
  barSetengah: document.getElementById('barSetengah'),
  countMentah: document.getElementById('countMentah'),
  pctMentah: document.getElementById('pctMentah'),
  barMentah: document.getElementById('barMentah'),
  countUncertain: document.getElementById('countUncertain'),
  pctUncertain: document.getElementById('pctUncertain'),
  activityLog: document.getElementById('activityLog'),
  sliderThreshold: document.getElementById('sliderThreshold'),
  valThreshold: document.getElementById('valThreshold'),
  sliderSpeed: document.getElementById('sliderSpeed'),
  valSpeed: document.getElementById('valSpeed'),
  toggleAutoIdle: document.getElementById('toggleAutoIdle'),
  // Laporan Page
  repTotalSessions: document.getElementById('repTotalSessions'),
  repTotalItems: document.getElementById('repTotalItems'),
  repAvgConf: document.getElementById('repAvgConf'),
  repAvgYield: document.getElementById('repAvgYield'),
  reportsTableBody: document.getElementById('reportsTableBody'),
  btnClearReports: document.getElementById('btnClearReports'),
  // Modal
  detailModal: document.getElementById('sessionDetailModal'),
  detailContent: document.getElementById('sessionDetailContent'),
  btnCloseDetail: document.getElementById('btnCloseDetailModal'),
  btnModalCsv: document.getElementById('btnModalCsv'),
  btnModalPdf: document.getElementById('btnModalPdf'),
  // Settings Page
  setSyncMode: document.getElementById('setSyncMode'),
  setCamUrl: document.getElementById('setCamUrl'),
  setEspIp: document.getElementById('setEspIp'),
  setFirebaseUrl: document.getElementById('setFirebaseUrl'),
  setDistanceM: document.getElementById('setDistanceM'),
  setLatencyComp: document.getElementById('setLatencyComp'),
  setHomeAngle: document.getElementById('setHomeAngle'),
  setIdleTimeout: document.getElementById('setIdleTimeout'),
  btnSaveSettings: document.getElementById('btnSaveSettings'),
  btnResetSettings: document.getElementById('btnResetSettings'),
  settingsSavedToast: document.getElementById('settingsSavedToast'),
};

// ---------------- NAVIGATION ----------------
function switchPage(pageName) {
  state.activePage = pageName;
  Object.entries(el.pages).forEach(([key, node]) => {
    node.classList.toggle('hidden', key !== pageName);
    node.classList.toggle('flex', key === pageName);
  });
  el.navItems.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.page === pageName);
  });
  // Close mobile sidebar
  el.sidebar.classList.add('-translate-x-full');
  el.sidebarBackdrop.classList.add('hidden');
  if (pageName === 'laporan') renderReportsPage();
}

el.navItems.forEach((btn) => {
  btn.addEventListener('click', () => switchPage(btn.dataset.page));
});

el.btnToggleSidebar.addEventListener('click', () => {
  el.sidebar.classList.toggle('-translate-x-full');
  el.sidebarBackdrop.classList.toggle('hidden');
});
el.sidebarBackdrop.addEventListener('click', () => {
  el.sidebar.classList.add('-translate-x-full');
  el.sidebarBackdrop.classList.add('hidden');
});

// ---------------- HELPERS ----------------
function formatTimestamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function generateSessionId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const datePart = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const seq = String(reports.length + 1).padStart(3, '0');
  return `SRT-${datePart}-${seq}`;
}

function getVelocityMs() {
  return (0.06 + ((state.speedPct - 20) / 80) * 0.24).toFixed(2);
}

function updateEncoderUI() {
  const v = parseFloat(getVelocityMs());
  const delay = settings.distanceM / v + settings.latencyComp / 1000;
  el.encoderDelay.textContent = `${delay.toFixed(2)} s`;
  el.velocity.textContent = v.toFixed(2);
  el.valSpeed.textContent = `${state.speedPct}% (${v.toFixed(2)} m/s)`;
}

function updateMachineStatusUI(status) {
  const styles = {
    BERJALAN: { cls: 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300', dot: 'bg-emerald-400 animate-pulse' },
    MEMISAHKAN: { cls: 'bg-teal-400/15 border-teal-300/40 text-teal-200', dot: 'bg-teal-300 animate-ping' },
    SIAGA: { cls: 'bg-slate-500/15 border-slate-400/30 text-slate-300', dot: 'bg-slate-400' },
    GALAT: { cls: 'bg-rose-500/15 border-rose-500/40 text-rose-300', dot: 'bg-rose-500 animate-ping' },
  };
  const s = styles[status] || styles.SIAGA;
  el.statusBadge.className = `inline-flex items-center gap-2.5 px-4 py-2 rounded-full border text-sm font-semibold whitespace-nowrap ${s.cls}`;
  el.statusDot.className = `w-2.5 h-2.5 rounded-full ${s.dot}`;
  el.statusText.textContent = status;
}

// ---------------- SESSION LIFECYCLE ----------------
function startNewOrToggleSession() {
  if (!state.session.id) {
    // Create 1 new sorting session ID
    const now = new Date();
    state.session.id = generateSessionId();
    state.session.startTimeStr = formatTimestamp(now);
    state.session.startMs = Date.now();
    state.session.running = true;
    state.session.paused = false;
    state.session.emergencyStopped = false;
    state.session.confSum = 0;
    state.session.confCount = 0;
    state.counts = { matang: 0, setengah: 0, mentah: 0, uncertain: 0 };
    state.logs = [];
    state.balls = [];
    el.activityLog.innerHTML = '<div class="text-emerald-200/50 text-center py-4">Sesi dimulai, menunggu objek...</div>';
    updateCountersUI();

    el.activeSessionPill.classList.remove('hidden');
    el.headerSessionId.textContent = state.session.id;
    el.sidebarSessionId.textContent = state.session.id;
    el.sidebarSessionTime.textContent = `Mulai: ${state.session.startTimeStr.split(' ')[1]}`;
    el.btnFinishSession.disabled = false;
    el.btnStartIcon.textContent = '⏸';
    el.btnStartLabel.textContent = 'Jeda';
    updateMachineStatusUI('BERJALAN');
    spawnBall();
    return;
  }

  // Toggle pause/resume inside active session
  state.session.emergencyStopped = false;
  state.session.running = !state.session.running;
  state.session.paused = !state.session.running;
  el.btnStartIcon.textContent = state.session.running ? '⏸' : '▶';
  el.btnStartLabel.textContent = state.session.running ? 'Jeda' : 'Lanjut';
  updateMachineStatusUI(state.session.running ? 'BERJALAN' : 'SIAGA');
}

function finishAndSaveSession() {
  if (!state.session.id) return;
  const endNow = new Date();
  const endTimeStr = formatTimestamp(endNow);
  const durationSec = Math.max(1, Math.round((Date.now() - state.session.startMs) / 1000));
  const c = { ...state.counts };
  const validTotal = c.matang + c.setengah + c.mentah;
  const grandTotal = validTotal + c.uncertain;
  const avgConf = state.session.confCount > 0 ? +(state.session.confSum / state.session.confCount).toFixed(2) : 0;
  const yieldRate = grandTotal > 0 ? +((validTotal / grandTotal) * 100).toFixed(1) : 100.0;

  const newReport = {
    id: state.session.id,
    startTime: state.session.startTimeStr,
    endTime: endTimeStr,
    durationSec,
    totalSorted: grandTotal,
    avgConfidence: avgConf,
    yieldRate,
    counts: c,
    threshold: state.threshold,
    velocityMs: getVelocityMs(),
  };

  reports.unshift(newReport);
  localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
  el.sidebarReportCount.textContent = reports.length;

  // Reset active session state
  state.session.id = null;
  state.session.running = false;
  state.session.paused = false;
  state.balls = [];
  el.activeSessionPill.classList.add('hidden');
  el.sidebarSessionId.textContent = 'Sesi Disimpan ✓';
  el.sidebarSessionTime.textContent = `${newReport.id} masuk ke Laporan`;
  el.btnFinishSession.disabled = true;
  el.btnStartIcon.textContent = '▶';
  el.btnStartLabel.textContent = 'Mulai Sesi';
  updateMachineStatusUI('SIAGA');
}

el.btnStartOrPause.addEventListener('click', startNewOrToggleSession);
el.btnFinishSession.addEventListener('click', finishAndSaveSession);
el.btnStop.addEventListener('click', () => {
  state.session.running = false;
  state.session.emergencyStopped = true;
  if (state.session.id) {
    el.btnStartIcon.textContent = '▶';
    el.btnStartLabel.textContent = 'Lanjut';
  }
  updateMachineStatusUI('GALAT');
});

// ---------------- SIMULATION & COUNTERS ----------------
function spawnBall() {
  const cls = CLASSES[Math.floor(Math.random() * CLASSES.length)];
  const isAmbiguous = Math.random() < 0.14;
  const conf = isAmbiguous
    ? +(0.54 + Math.random() * 0.15).toFixed(2)
    : +(0.87 + Math.random() * 0.11).toFixed(2);

  state.balls.push({
    x: -35,
    y: 214,
    targetY: 214,
    r: 23,
    cls,
    conf,
    counted: false,
    isUncertain: false,
  });
}

function updateCountersUI() {
  const c = state.counts;
  const validTotal = c.matang + c.setengah + c.mentah;
  const grandTotal = validTotal + c.uncertain;

  el.countTotal.textContent = validTotal;
  el.countMatang.textContent = c.matang;
  el.countSetengah.textContent = c.setengah;
  el.countMentah.textContent = c.mentah;
  el.countUncertain.textContent = c.uncertain;

  const pct = (n) => (validTotal > 0 ? ((n / validTotal) * 100).toFixed(1) + '%' : '0%');
  el.pctMatang.textContent = pct(c.matang);
  el.pctSetengah.textContent = pct(c.setengah);
  el.pctMentah.textContent = pct(c.mentah);
  el.pctUncertain.textContent = grandTotal > 0 ? ((c.uncertain / grandTotal) * 100).toFixed(1) + '%' : '0%';

  el.barMatang.style.width = pct(c.matang);
  el.barSetengah.style.width = pct(c.setengah);
  el.barMentah.style.width = pct(c.mentah);

  const yieldPct = grandTotal > 0 ? ((validTotal / grandTotal) * 100).toFixed(0) : '100';
  el.yieldRate.textContent = `${yieldPct}%`;

  const avgConf = state.session.confCount > 0 ? (state.session.confSum / state.session.confCount) : 0;
  el.avgConfText.textContent = `${avgConf.toFixed(2)} (${(avgConf * 100).toFixed(0)}%)`;
}

function pushLog(ball, isUncertain) {
  const now = new Date().toLocaleTimeString('id-ID', { hour12: false });
  state.logs.unshift({
    time: now,
    label: isUncertain ? 'tidak_pasti' : ball.cls.label,
    conf: ball.conf,
    bin: isUncertain ? 'Ditahan (Home)' : ball.cls.bin,
    color: isUncertain ? '#94A3B8' : ball.cls.color,
  });
  if (state.logs.length > 4) state.logs.pop();

  el.activityLog.innerHTML = state.logs
    .map(
      (item) => `
      <div class="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#040907]/85 border border-emerald-500/15">
        <div class="flex items-center gap-2.5">
          <span class="w-2.5 h-2.5 rounded-full" style="background:${item.color}"></span>
          <span class="font-semibold text-white">${item.label}</span>
          <span class="text-emerald-200/50">(${item.conf.toFixed(2)})</span>
        </div>
        <div class="flex items-center gap-3 text-xs text-emerald-200/70">
          <span>${item.bin}</span>
          <span>${item.time}</span>
        </div>
      </div>`
    )
    .join('');
}

function drawFrame(ts) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#030705';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const diverterX = 505;
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, 120, diverterX, 14);
  ctx.fillRect(0, 294, diverterX, 14);

  ctx.fillStyle = '#0F5132';
  ctx.fillRect(0, 134, diverterX, 160);

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
  ctx.lineWidth = 2;
  const step = 46;
  for (let x = (state.beltOffset % step) - step; x < diverterX; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 134);
    ctx.lineTo(x, 294);
    ctx.stroke();
  }

  CLASSES.forEach((c) => {
    const bx = 635;
    const by = c.binY - 40;
    ctx.fillStyle = 'rgba(10, 24, 18, 0.9)';
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 108, 80, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(c.bin, bx + 14, by + 34);
    ctx.fillStyle = c.color;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(c.key.toUpperCase(), bx + 14, by + 54);
  });

  ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(diverterX, 115);
  ctx.lineTo(diverterX, 315);
  ctx.stroke();
  ctx.setLineDash([]);

  state.servoState.angle += (state.servoState.targetAngle - state.servoState.angle) * 0.25;
  const rad = ((state.servoState.angle - 90) * Math.PI) / 180;
  ctx.save();
  ctx.translate(diverterX, 214);
  ctx.rotate(rad);
  ctx.strokeStyle = '#34D399';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(88, 0);
  ctx.stroke();
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const active = state.session.running && !state.session.emergencyStopped;
  const pxPerFrame = active ? (state.speedPct / 50) * 2.2 : 0;
  if (active) {
    state.beltOffset += pxPerFrame;
    if (ts - state.lastSpawn > Math.max(1200, 2500 - state.speedPct * 12)) {
      spawnBall();
      state.lastSpawn = ts;
    }
  }

  let uncertainActive = false;

  state.balls.forEach((b) => {
    b.x += pxPerFrame;
    if (b.counted && !b.isUncertain) b.y += (b.targetY - b.y) * 0.14;

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fillStyle = b.cls.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x - 7, b.y - 7, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fill();

    if (b.x < 630) {
      const isUncertain = b.conf < state.threshold;
      if (isUncertain) uncertainActive = true;
      const boxColor = isUncertain ? '#94A3B8' : '#34D399';
      const bx = b.x - b.r - 6;
      const by = b.y - b.r - 6;
      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, (b.r + 6) * 2, (b.r + 6) * 2);

      const tagText = isUncertain ? `tidak_pasti ${b.conf.toFixed(2)}` : `${b.cls.label} ${b.conf.toFixed(2)}`;
      ctx.font = '600 12px "JetBrains Mono", monospace';
      const tw = ctx.measureText(tagText).width + 12;
      ctx.fillStyle = boxColor;
      ctx.fillRect(bx, by - 20, tw, 20);
      ctx.fillStyle = '#030705';
      ctx.fillText(tagText, bx + 6, by - 5);
    }

    if (!b.counted && b.x >= diverterX) {
      b.counted = true;
      b.isUncertain = b.conf < state.threshold;
      state.session.confSum += b.conf;
      state.session.confCount += 1;

      if (b.isUncertain) {
        state.counts.uncertain += 1;
        pushLog(b, true);
      } else {
        b.targetY = b.cls.binY;
        state.counts[b.cls.key] += 1;
        pushLog(b, false);
        state.servoState.targetAngle = b.cls.angle;
        state.servoState.label = b.cls.bin;
        state.servoState.timer = 26;
        if (active) updateMachineStatusUI('MEMISAHKAN');
      }
      updateCountersUI();
    }
  });

  state.balls = state.balls.filter((b) => b.x < 680);
  el.uncertainToast.classList.toggle('hidden', !uncertainActive);

  if (state.servoState.timer > 0) {
    state.servoState.timer -= 1;
    el.servoAngle.textContent = `${Math.round(state.servoState.angle)}° (${state.servoState.label})`;
    el.servoTag.textContent = 'Memisah';
    if (state.servoState.timer === 0) {
      state.servoState.targetAngle = settings.homeAngle;
      state.servoState.label = 'Home';
      el.servoAngle.textContent = `${settings.homeAngle}° (Home)`;
      el.servoTag.textContent = 'Kembali Home';
      if (active) updateMachineStatusUI('BERJALAN');
    }
  }

  requestAnimationFrame(drawFrame);
}

// ---------------- REPORTS PAGE & PDF/CSV EXPORT ----------------
function renderReportsPage() {
  el.sidebarReportCount.textContent = reports.length;
  el.repTotalSessions.textContent = reports.length;

  const totalItems = reports.reduce((acc, r) => acc + r.totalSorted, 0);
  const avgConf = reports.length ? reports.reduce((acc, r) => acc + r.avgConfidence, 0) / reports.length : 0;
  const avgYield = reports.length ? reports.reduce((acc, r) => acc + r.yieldRate, 0) / reports.length : 0;

  el.repTotalItems.textContent = totalItems;
  el.repAvgConf.textContent = avgConf.toFixed(2);
  el.repAvgYield.textContent = `${avgYield.toFixed(1)}%`;

  if (reports.length === 0) {
    el.reportsTableBody.innerHTML = '<tr><td colspan="7" class="py-8 text-center text-emerald-200/50 font-mono">Belum ada sesi sortir yang tersimpan.</td></tr>';
    return;
  }

  el.reportsTableBody.innerHTML = reports
    .map(
      (r, idx) => `
      <tr class="hover:bg-emerald-500/5 transition">
        <td class="py-3.5 px-3 font-mono font-semibold text-emerald-400">
          <button onclick="openReportDetail(${idx})" class="hover:underline cursor-pointer">${r.id}</button>
        </td>
        <td class="py-3.5 px-3 font-mono text-xs text-emerald-100/80">${r.startTime}</td>
        <td class="py-3.5 px-3 font-mono text-xs text-emerald-100/80">${r.endTime}</td>
        <td class="py-3.5 px-3 font-mono text-right font-bold text-white">${r.totalSorted}</td>
        <td class="py-3.5 px-3 font-mono text-right text-emerald-300">${r.avgConfidence.toFixed(2)} (${r.yieldRate}%)</td>
        <td class="py-3.5 px-3 font-mono text-xs">
          <span class="text-red-400">M:${r.counts.matang}</span> /
          <span class="text-amber-300">SM:${r.counts.setengah}</span> /
          <span class="text-emerald-400">Mn:${r.counts.mentah}</span> /
          <span class="text-slate-400">TP:${r.counts.uncertain}</span>
        </td>
        <td class="py-3.5 px-3 text-right whitespace-nowrap space-x-1.5">
          <button onclick="downloadCsv(${idx})" class="px-2.5 py-1 rounded-full text-xs font-mono bg-white/5 hover:bg-white/15 text-emerald-100 border border-emerald-500/20 cursor-pointer">CSV</button>
          <button onclick="downloadPdf(${idx})" class="px-2.5 py-1 rounded-full text-xs font-mono bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 border border-emerald-400/30 cursor-pointer">PDF</button>
        </td>
      </tr>`
    )
    .join('');
}

window.openReportDetail = (idx) => {
  const r = reports[idx];
  if (!r) return;
  state.selectedReport = r;
  el.detailContent.innerHTML = `
    <div>ID Sesi Sortir      : <strong class="text-emerald-400">${r.id}</strong></div>
    <div>Waktu Mulai          : ${r.startTime}</div>
    <div>Waktu Selesai        : ${r.endTime}</div>
    <div>Durasi               : ${r.durationSec} detik</div>
    <div>Total Disortir       : ${r.totalSorted} buah</div>
    <div>Rata-rata Keyakinan  : ${r.avgConfidence.toFixed(2)} (${(r.avgConfidence * 100).toFixed(0)}%)</div>
    <div>Quality Yield Rate   : ${r.yieldRate}%</div>
    <div class="pt-1 border-t border-emerald-500/15">Rincian Kategori:</div>
    <div>- Matang (Wadah 1)   : ${r.counts.matang}</div>
    <div>- Setengah (Wadah 2) : ${r.counts.setengah}</div>
    <div>- Mentah (Wadah 3)   : ${r.counts.mentah}</div>
    <div>- Tidak Pasti        : ${r.counts.uncertain}</div>
    <div class="pt-1 border-t border-emerald-500/15">Parameter: Threshold ${r.threshold.toFixed(2)} | Konveyor ${r.velocityMs} m/s</div>
  `;
  el.detailModal.classList.remove('hidden');
};

window.downloadCsv = (idx) => {
  const r = reports[idx];
  if (!r) return;
  const rows = [
    ['Field', 'Nilai'],
    ['ID Sesi', r.id],
    ['Waktu Mulai', r.startTime],
    ['Waktu Selesai', r.endTime],
    ['Durasi (detik)', r.durationSec],
    ['Total Disortir', r.totalSorted],
    ['Rata-rata Keyakinan', r.avgConfidence],
    ['Yield Rate (%)', r.yieldRate],
    ['Matang (Merah)', r.counts.matang],
    ['Setengah Matang (Kuning)', r.counts.setengah],
    ['Mentah (Hijau)', r.counts.mentah],
    ['Tidak Pasti', r.counts.uncertain],
    ['Confidence Threshold', r.threshold],
    ['Kecepatan Konveyor (m/s)', r.velocityMs],
  ];
  const csv = rows.map((row) => row.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${r.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

window.downloadPdf = (idx) => {
  const r = reports[idx];
  if (!r) return;
  if (!window.jspdf || !window.jspdf.jsPDF) {
    window.print();
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AgriSort — Laporan Sesi Sortir Otomatis', 14, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Industrial Automation and Robotic Competition (IARC XII 2026) • Study Case 3', 14, 29);
  doc.line(14, 33, 196, 33);

  doc.setFontSize(11);
  const lines = [
    `ID Sesi Sortir         : ${r.id}`,
    `Waktu Mulai            : ${r.startTime}`,
    `Waktu Selesai          : ${r.endTime}`,
    `Durasi Sesi            : ${r.durationSec} detik`,
    `Total Produk Disortir  : ${r.totalSorted} buah`,
    `Rata-rata Keyakinan    : ${r.avgConfidence.toFixed(2)} (${(r.avgConfidence * 100).toFixed(0)}%)`,
    `Quality Yield Rate     : ${r.yieldRate}%`,
    '',
    'Rincian Jumlah Per Kategori:',
    `  1. Matang (Wadah 1 / Merah)          : ${r.counts.matang}`,
    `  2. Setengah Matang (Wadah 2 / Kuning): ${r.counts.setengah}`,
    `  3. Mentah (Wadah 3 / Hijau)          : ${r.counts.mentah}`,
    `  4. Tidak Pasti (Audit Keyakinan)     : ${r.counts.uncertain}`,
    '',
    `Parameter Operasional: Confidence Threshold = ${r.threshold.toFixed(2)} | Kecepatan = ${r.velocityMs} m/s`,
  ];
  doc.text(lines, 14, 44, { lineHeightFactor: 1.5 });
  doc.save(`${r.id}.pdf`);
};

el.btnCloseDetail.addEventListener('click', () => el.detailModal.classList.add('hidden'));
el.btnModalCsv.addEventListener('click', () => {
  const idx = reports.indexOf(state.selectedReport);
  if (idx >= 0) window.downloadCsv(idx);
});
el.btnModalPdf.addEventListener('click', () => {
  const idx = reports.indexOf(state.selectedReport);
  if (idx >= 0) window.downloadPdf(idx);
});

el.btnClearReports.addEventListener('click', () => {
  reports = [];
  localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
  renderReportsPage();
});

// ---------------- SETTINGS PAGE ----------------
function loadSettingsIntoUI() {
  el.setSyncMode.value = settings.syncMode;
  el.setCamUrl.value = settings.camUrl;
  el.setEspIp.value = settings.espIp;
  el.setFirebaseUrl.value = settings.firebaseUrl;
  el.setDistanceM.value = settings.distanceM;
  el.setLatencyComp.value = settings.latencyComp;
  el.setHomeAngle.value = settings.homeAngle;
  el.setIdleTimeout.value = settings.idleTimeout;
}

el.btnSaveSettings.addEventListener('click', () => {
  settings = {
    syncMode: el.setSyncMode.value,
    camUrl: el.setCamUrl.value,
    espIp: el.setEspIp.value,
    firebaseUrl: el.setFirebaseUrl.value,
    distanceM: parseFloat(el.setDistanceM.value) || 0.20,
    latencyComp: parseInt(el.setLatencyComp.value, 10) || 45,
    homeAngle: parseInt(el.setHomeAngle.value, 10) || 90,
    idleTimeout: parseInt(el.setIdleTimeout.value, 10) || 10,
  };
  localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  updateEncoderUI();
  el.servoAngle.textContent = `${settings.homeAngle}° (Home)`;
  el.settingsSavedToast.classList.remove('opacity-0');
  setTimeout(() => el.settingsSavedToast.classList.add('opacity-0'), 2200);
});

el.btnResetSettings.addEventListener('click', () => {
  settings = { ...defaultSettings };
  localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  loadSettingsIntoUI();
  updateEncoderUI();
});

// ---------------- SLIDERS & TELEMETRY ----------------
el.sliderThreshold.addEventListener('input', (e) => {
  state.threshold = parseFloat(e.target.value);
  el.valThreshold.textContent = state.threshold.toFixed(2);
  el.hudThreshold.textContent = state.threshold.toFixed(2);
});

el.sliderSpeed.addEventListener('input', (e) => {
  state.speedPct = parseInt(e.target.value, 10);
  updateEncoderUI();
});

el.toggleAutoIdle.addEventListener('change', (e) => {
  state.autoIdle = e.target.checked;
});

setInterval(() => {
  if (state.session.running && !state.session.emergencyStopped) {
    el.fps.textContent = (13.9 + Math.random() * 1.0).toFixed(1);
    el.latency.textContent = `${(16.8 + Math.random() * 1.6).toFixed(1)} ms`;
  }
}, 1200);

// Init
el.sidebarReportCount.textContent = reports.length;
loadSettingsIntoUI();
updateEncoderUI();
requestAnimationFrame(drawFrame);
