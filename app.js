// AgriSort IoT Dashboard — Multi-Page (Dashboard, Laporan, Pengaturan) + Session Lifecycle + PDF/CSV Export
window.addEventListener('error', (ev) => {
  const fb = document.getElementById('fbConnectFeedback');
  if (fb) fb.textContent = `JS Error: ${ev.message} (L${ev.lineno})`;
});
const canvas = document.getElementById('visionCanvas');
const ctx = canvas.getContext('2d');

const STORAGE_REPORTS_KEY = 'agrisort_reports_v1';
const STORAGE_SETTINGS_KEY = 'agrisort_settings_v1';

const defaultSettings = {
  syncMode: 'dual',
  camUrl: 'http://192.168.4.1:81/stream',
  espIp: '192.168.4.2',
  firebaseUrl: 'https://agrishort-iarc2026-default-rtdb.asia-southeast1.firebasedatabase.app',
  distanceM: 0.20,
  latencyComp: 45,
  homeAngle: 90,
  idleTimeout: 10,
};

let settings = { ...defaultSettings, ...JSON.parse(localStorage.getItem(STORAGE_SETTINGS_KEY) || '{}') };

const seedReports = [
  {
    "id": "SRT-20270101-003",
    "startTime": "2027-01-01 09:50:36",
    "endTime": "2027-01-01 10:59:48",
    "durationSec": 4152,
    "totalSorted": 460,
    "avgConfidence": 0.91,
    "yieldRate": 97.2,
    "counts": {
      "matang": 175,
      "setengah": 82,
      "mentah": 190,
      "uncertain": 13
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20270101-001",
    "startTime": "2027-01-01 07:30:14",
    "endTime": "2027-01-01 08:43:59",
    "durationSec": 4425,
    "totalSorted": 586,
    "avgConfidence": 0.9,
    "yieldRate": 95.9,
    "counts": {
      "matang": 226,
      "setengah": 176,
      "mentah": 160,
      "uncertain": 24
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261229-002",
    "startTime": "2026-12-29 13:30:17",
    "endTime": "2026-12-29 14:42:24",
    "durationSec": 4327,
    "totalSorted": 713,
    "avgConfidence": 0.93,
    "yieldRate": 98.7,
    "counts": {
      "matang": 369,
      "setengah": 190,
      "mentah": 145,
      "uncertain": 9
    },
    "threshold": 0.7,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261229-001",
    "startTime": "2026-12-29 08:00:22",
    "endTime": "2026-12-29 09:06:05",
    "durationSec": 3943,
    "totalSorted": 810,
    "avgConfidence": 0.9,
    "yieldRate": 98.4,
    "counts": {
      "matang": 302,
      "setengah": 251,
      "mentah": 244,
      "uncertain": 13
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261227-003",
    "startTime": "2026-12-27 15:20:48",
    "endTime": "2026-12-27 16:27:53",
    "durationSec": 4025,
    "totalSorted": 813,
    "avgConfidence": 0.89,
    "yieldRate": 98.8,
    "counts": {
      "matang": 421,
      "setengah": 180,
      "mentah": 202,
      "uncertain": 10
    },
    "threshold": 0.75,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261227-002",
    "startTime": "2026-12-27 11:40:05",
    "endTime": "2026-12-27 13:53:06",
    "durationSec": 7981,
    "totalSorted": 807,
    "avgConfidence": 0.93,
    "yieldRate": 97.6,
    "counts": {
      "matang": 276,
      "setengah": 237,
      "mentah": 275,
      "uncertain": 19
    },
    "threshold": 0.7,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261227-001",
    "startTime": "2026-12-27 08:15:10",
    "endTime": "2026-12-27 10:22:54",
    "durationSec": 7664,
    "totalSorted": 743,
    "avgConfidence": 0.95,
    "yieldRate": 98.8,
    "counts": {
      "matang": 423,
      "setengah": 147,
      "mentah": 164,
      "uncertain": 9
    },
    "threshold": 0.7,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261224-001",
    "startTime": "2026-12-24 09:05:15",
    "endTime": "2026-12-24 10:12:27",
    "durationSec": 4032,
    "totalSorted": 580,
    "avgConfidence": 0.92,
    "yieldRate": 98.1,
    "counts": {
      "matang": 201,
      "setengah": 216,
      "mentah": 152,
      "uncertain": 11
    },
    "threshold": 0.65,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261222-003",
    "startTime": "2026-12-22 16:20:31",
    "endTime": "2026-12-22 17:05:13",
    "durationSec": 2682,
    "totalSorted": 634,
    "avgConfidence": 0.88,
    "yieldRate": 97.3,
    "counts": {
      "matang": 218,
      "setengah": 237,
      "mentah": 162,
      "uncertain": 17
    },
    "threshold": 0.65,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261222-002",
    "startTime": "2026-12-22 11:45:08",
    "endTime": "2026-12-22 14:02:51",
    "durationSec": 8263,
    "totalSorted": 814,
    "avgConfidence": 0.93,
    "yieldRate": 98.2,
    "counts": {
      "matang": 400,
      "setengah": 135,
      "mentah": 264,
      "uncertain": 15
    },
    "threshold": 0.75,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261222-001",
    "startTime": "2026-12-22 07:30:42",
    "endTime": "2026-12-22 09:06:36",
    "durationSec": 5754,
    "totalSorted": 809,
    "avgConfidence": 0.9,
    "yieldRate": 98.8,
    "counts": {
      "matang": 336,
      "setengah": 226,
      "mentah": 237,
      "uncertain": 10
    },
    "threshold": 0.65,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261220-002",
    "startTime": "2026-12-20 14:00:19",
    "endTime": "2026-12-20 15:50:52",
    "durationSec": 6633,
    "totalSorted": 773,
    "avgConfidence": 0.91,
    "yieldRate": 99,
    "counts": {
      "matang": 248,
      "setengah": 257,
      "mentah": 260,
      "uncertain": 8
    },
    "threshold": 0.7,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261220-001",
    "startTime": "2026-12-20 08:45:11",
    "endTime": "2026-12-20 09:50:16",
    "durationSec": 3905,
    "totalSorted": 767,
    "avgConfidence": 0.93,
    "yieldRate": 98.6,
    "counts": {
      "matang": 406,
      "setengah": 182,
      "mentah": 168,
      "uncertain": 11
    },
    "threshold": 0.7,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261217-003",
    "startTime": "2026-12-17 16:05:05",
    "endTime": "2026-12-17 17:12:05",
    "durationSec": 4020,
    "totalSorted": 507,
    "avgConfidence": 0.92,
    "yieldRate": 97.8,
    "counts": {
      "matang": 200,
      "setengah": 128,
      "mentah": 168,
      "uncertain": 11
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261217-002",
    "startTime": "2026-12-17 12:15:40",
    "endTime": "2026-12-17 13:16:30",
    "durationSec": 3650,
    "totalSorted": 655,
    "avgConfidence": 0.96,
    "yieldRate": 97.4,
    "counts": {
      "matang": 231,
      "setengah": 137,
      "mentah": 270,
      "uncertain": 17
    },
    "threshold": 0.7,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261217-001",
    "startTime": "2026-12-17 07:25:14",
    "endTime": "2026-12-17 09:27:46",
    "durationSec": 7352,
    "totalSorted": 661,
    "avgConfidence": 0.92,
    "yieldRate": 99.4,
    "counts": {
      "matang": 213,
      "setengah": 222,
      "mentah": 222,
      "uncertain": 4
    },
    "threshold": 0.7,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261214-001",
    "startTime": "2026-12-14 09:30:30",
    "endTime": "2026-12-14 11:45:36",
    "durationSec": 8106,
    "totalSorted": 828,
    "avgConfidence": 0.95,
    "yieldRate": 98.1,
    "counts": {
      "matang": 372,
      "setengah": 189,
      "mentah": 251,
      "uncertain": 16
    },
    "threshold": 0.7,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261210-002",
    "startTime": "2026-12-10 13:40:25",
    "endTime": "2026-12-10 14:25:45",
    "durationSec": 2720,
    "totalSorted": 770,
    "avgConfidence": 0.95,
    "yieldRate": 97.7,
    "counts": {
      "matang": 335,
      "setengah": 209,
      "mentah": 208,
      "uncertain": 18
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261210-001",
    "startTime": "2026-12-10 08:10:10",
    "endTime": "2026-12-10 09:52:14",
    "durationSec": 6124,
    "totalSorted": 686,
    "avgConfidence": 0.93,
    "yieldRate": 97.2,
    "counts": {
      "matang": 326,
      "setengah": 168,
      "mentah": 173,
      "uncertain": 19
    },
    "threshold": 0.65,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261207-003",
    "startTime": "2026-12-07 15:30:22",
    "endTime": "2026-12-07 16:45:39",
    "durationSec": 4517,
    "totalSorted": 775,
    "avgConfidence": 0.94,
    "yieldRate": 98.3,
    "counts": {
      "matang": 323,
      "setengah": 179,
      "mentah": 260,
      "uncertain": 13
    },
    "threshold": 0.65,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261207-002",
    "startTime": "2026-12-07 11:20:09",
    "endTime": "2026-12-07 12:17:02",
    "durationSec": 3413,
    "totalSorted": 779,
    "avgConfidence": 0.95,
    "yieldRate": 97.8,
    "counts": {
      "matang": 320,
      "setengah": 163,
      "mentah": 279,
      "uncertain": 17
    },
    "threshold": 0.7,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261207-001",
    "startTime": "2026-12-07 07:15:18",
    "endTime": "2026-12-07 07:57:47",
    "durationSec": 2549,
    "totalSorted": 636,
    "avgConfidence": 0.91,
    "yieldRate": 96.2,
    "counts": {
      "matang": 236,
      "setengah": 171,
      "mentah": 205,
      "uncertain": 24
    },
    "threshold": 0.75,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261204-001",
    "startTime": "2026-12-04 08:50:45",
    "endTime": "2026-12-04 10:25:11",
    "durationSec": 5666,
    "totalSorted": 588,
    "avgConfidence": 0.94,
    "yieldRate": 98.5,
    "counts": {
      "matang": 209,
      "setengah": 191,
      "mentah": 179,
      "uncertain": 9
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261201-002",
    "startTime": "2026-12-01 13:45:33",
    "endTime": "2026-12-01 15:11:45",
    "durationSec": 5172,
    "totalSorted": 651,
    "avgConfidence": 0.89,
    "yieldRate": 96.3,
    "counts": {
      "matang": 295,
      "setengah": 136,
      "mentah": 196,
      "uncertain": 24
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261201-001",
    "startTime": "2026-12-01 07:35:12",
    "endTime": "2026-12-01 09:43:12",
    "durationSec": 7680,
    "totalSorted": 756,
    "avgConfidence": 0.94,
    "yieldRate": 99.5,
    "counts": {
      "matang": 307,
      "setengah": 158,
      "mentah": 287,
      "uncertain": 4
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261128-003",
    "startTime": "2026-11-28 16:10:12",
    "endTime": "2026-11-28 17:23:42",
    "durationSec": 4410,
    "totalSorted": 448,
    "avgConfidence": 0.93,
    "yieldRate": 98.4,
    "counts": {
      "matang": 169,
      "setengah": 115,
      "mentah": 157,
      "uncertain": 7
    },
    "threshold": 0.65,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261128-002",
    "startTime": "2026-11-28 12:30:50",
    "endTime": "2026-11-28 14:18:56",
    "durationSec": 6486,
    "totalSorted": 498,
    "avgConfidence": 0.88,
    "yieldRate": 98.8,
    "counts": {
      "matang": 182,
      "setengah": 168,
      "mentah": 142,
      "uncertain": 6
    },
    "threshold": 0.65,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261128-001",
    "startTime": "2026-11-28 07:45:05",
    "endTime": "2026-11-28 09:43:08",
    "durationSec": 7083,
    "totalSorted": 522,
    "avgConfidence": 0.93,
    "yieldRate": 96.7,
    "counts": {
      "matang": 194,
      "setengah": 127,
      "mentah": 184,
      "uncertain": 17
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261125-001",
    "startTime": "2026-11-25 10:15:19",
    "endTime": "2026-11-25 10:56:31",
    "durationSec": 2472,
    "totalSorted": 440,
    "avgConfidence": 0.94,
    "yieldRate": 96.8,
    "counts": {
      "matang": 150,
      "setengah": 176,
      "mentah": 100,
      "uncertain": 14
    },
    "threshold": 0.7,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261121-002",
    "startTime": "2026-11-21 14:30:27",
    "endTime": "2026-11-21 16:09:15",
    "durationSec": 5928,
    "totalSorted": 493,
    "avgConfidence": 0.94,
    "yieldRate": 95.1,
    "counts": {
      "matang": 187,
      "setengah": 105,
      "mentah": 177,
      "uncertain": 24
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261121-001",
    "startTime": "2026-11-21 07:50:00",
    "endTime": "2026-11-21 09:38:31",
    "durationSec": 6511,
    "totalSorted": 468,
    "avgConfidence": 0.91,
    "yieldRate": 97.6,
    "counts": {
      "matang": 216,
      "setengah": 133,
      "mentah": 108,
      "uncertain": 11
    },
    "threshold": 0.7,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261118-001",
    "startTime": "2026-11-18 08:40:12",
    "endTime": "2026-11-18 09:59:02",
    "durationSec": 4730,
    "totalSorted": 511,
    "avgConfidence": 0.92,
    "yieldRate": 97.8,
    "counts": {
      "matang": 154,
      "setengah": 152,
      "mentah": 194,
      "uncertain": 11
    },
    "threshold": 0.7,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261116-002",
    "startTime": "2026-11-16 14:10:44",
    "endTime": "2026-11-16 15:35:23",
    "durationSec": 5079,
    "totalSorted": 565,
    "avgConfidence": 0.92,
    "yieldRate": 99.3,
    "counts": {
      "matang": 249,
      "setengah": 151,
      "mentah": 161,
      "uncertain": 4
    },
    "threshold": 0.7,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261116-001",
    "startTime": "2026-11-16 08:20:11",
    "endTime": "2026-11-16 10:24:15",
    "durationSec": 7444,
    "totalSorted": 522,
    "avgConfidence": 0.93,
    "yieldRate": 96,
    "counts": {
      "matang": 253,
      "setengah": 117,
      "mentah": 131,
      "uncertain": 21
    },
    "threshold": 0.7,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261112-003",
    "startTime": "2026-11-12 15:50:08",
    "endTime": "2026-11-12 16:46:36",
    "durationSec": 3388,
    "totalSorted": 412,
    "avgConfidence": 0.95,
    "yieldRate": 97.6,
    "counts": {
      "matang": 132,
      "setengah": 184,
      "mentah": 86,
      "uncertain": 10
    },
    "threshold": 0.75,
    "velocityMs": "0.18"
  },
  {
    "id": "SRT-20261112-002",
    "startTime": "2026-11-12 11:30:30",
    "endTime": "2026-11-12 13:32:27",
    "durationSec": 7317,
    "totalSorted": 407,
    "avgConfidence": 0.9,
    "yieldRate": 96.1,
    "counts": {
      "matang": 159,
      "setengah": 137,
      "mentah": 95,
      "uncertain": 16
    },
    "threshold": 0.75,
    "velocityMs": "0.25"
  },
  {
    "id": "SRT-20261112-001",
    "startTime": "2026-11-12 07:40:15",
    "endTime": "2026-11-12 08:22:00",
    "durationSec": 2505,
    "totalSorted": 500,
    "avgConfidence": 0.91,
    "yieldRate": 96.4,
    "counts": {
      "matang": 206,
      "setengah": 105,
      "mentah": 171,
      "uncertain": 18
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261109-001",
    "startTime": "2026-11-09 09:45:40",
    "endTime": "2026-11-09 11:25:58",
    "durationSec": 6018,
    "totalSorted": 515,
    "avgConfidence": 0.91,
    "yieldRate": 95.7,
    "counts": {
      "matang": 221,
      "setengah": 133,
      "mentah": 139,
      "uncertain": 22
    },
    "threshold": 0.65,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261105-002",
    "startTime": "2026-11-05 13:15:05",
    "endTime": "2026-11-05 15:03:08",
    "durationSec": 6483,
    "totalSorted": 553,
    "avgConfidence": 0.93,
    "yieldRate": 97.6,
    "counts": {
      "matang": 263,
      "setengah": 137,
      "mentah": 140,
      "uncertain": 13
    },
    "threshold": 0.7,
    "velocityMs": "0.15"
  },
  {
    "id": "SRT-20261105-001",
    "startTime": "2026-11-05 07:30:22",
    "endTime": "2026-11-05 08:16:23",
    "durationSec": 2761,
    "totalSorted": 555,
    "avgConfidence": 0.89,
    "yieldRate": 97.3,
    "counts": {
      "matang": 280,
      "setengah": 127,
      "mentah": 133,
      "uncertain": 15
    },
    "threshold": 0.65,
    "velocityMs": "0.22"
  },
  {
    "id": "SRT-20261102-001",
    "startTime": "2026-11-02 08:00:10",
    "endTime": "2026-11-02 09:31:28",
    "durationSec": 5478,
    "totalSorted": 470,
    "avgConfidence": 0.9,
    "yieldRate": 95.3,
    "counts": {
      "matang": 166,
      "setengah": 119,
      "mentah": 163,
      "uncertain": 22
    },
    "threshold": 0.7,
    "velocityMs": "0.15"
  }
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
  servoA: { angle: 0, targetAngle: 0, timer: 0 },
  servoB: { angle: 0, targetAngle: 0, timer: 0 },
  lastSpawn: 0,
  selectedReport: null,
};

const CLASSES = [
  { key: 'mentah', label: 'matang_hijau', display: 'mentah', color: '#34D399', bin: 'Titik A (Servo A)', servoId: 'A', gateX: 300, binX: 300, binY: 66, angle: 90 },
  { key: 'setengah', label: 'setengah_matang', display: 'setengah_matang', color: '#F59E0B', bin: 'Titik B (Servo B)', servoId: 'B', gateX: 465, binX: 465, binY: 66, angle: 90 },
  { key: 'matang', label: 'matang', display: 'matang', color: '#EF4444', bin: 'Ujung (Tanpa Servo)', servoId: 'NONE', gateX: 615, binX: 685, binY: 270, angle: 0 },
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
    chatbot: document.getElementById('page-chatbot'),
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
  setFirebaseConfigJson: document.getElementById('setFirebaseConfigJson'),
  btnConnectFirebase: document.getElementById('btnConnectFirebase'),
  fbConnectFeedback: document.getElementById('fbConnectFeedback'),
  fbStatusDot: document.getElementById('fbStatusDot'),
  fbStatusText: document.getElementById('fbStatusText'),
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
  // Hide floating chat button & drawer when already on chatbot page
  const fab = document.getElementById('btnFloatingChat');
  const drawer = document.getElementById('floatingChatDrawer');
  if (fab) fab.classList.toggle('hidden', pageName === 'chatbot');
  if (drawer && pageName === 'chatbot') drawer.classList.add('hidden');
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
  window.agriFirebase?.updateDeviceStatus(status, state.session.id);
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
  window.agriFirebase?.saveSessionReport(newReport);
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
    y: 270,
    targetX: 685,
    targetY: 270,
    r: 22,
    cls,
    conf,
    counted: false,
    diverted: false,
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
    label: isUncertain ? 'tidak_pasti' : ball.cls.display,
    conf: ball.conf,
    bin: isUncertain ? 'Tidak Dipilah' : ball.cls.bin,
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

  const beltEndX = 610;
  const beltTop = 200;
  const beltH = 140;

  // Conveyor rails & green belt (left to right, matching physical prototype)
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, beltTop - 12, beltEndX, 12);
  ctx.fillRect(0, beltTop + beltH, beltEndX, 12);

  ctx.fillStyle = '#0F5132';
  ctx.fillRect(0, beltTop, beltEndX, beltH);

  // Moving belt segments
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.14)';
  ctx.lineWidth = 2;
  const step = 46;
  for (let x = (state.beltOffset % step) - step; x < beltEndX; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, beltTop);
    ctx.lineTo(x, beltTop + beltH);
    ctx.stroke();
  }

  // Camera zone indicator (left side, matching red ESP32-CAM mount)
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(45, beltTop + 6, 130, beltH - 12);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(248, 113, 113, 0.85)';
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.fillText('AREA KAMERA', 70, beltTop + 20);

  // Draw 3 Output Bins matching physical layout:
  // Bin A (Mentah) & Bin B (Setengah) above conveyor; Bin Matang at the right end
  const bins = [
    { x: 245, y: 20, w: 110, h: 92, title: 'Wadah A', sub: 'MENTAH', color: '#34D399' },
    { x: 410, y: 20, w: 110, h: 92, title: 'Wadah B', sub: 'SETENGAH', color: '#F59E0B' },
    { x: 632, y: 214, w: 110, h: 112, title: 'Wadah Ujung', sub: 'MATANG', color: '#EF4444' },
  ];
  bins.forEach((bin) => {
    ctx.fillStyle = 'rgba(10, 24, 18, 0.92)';
    ctx.strokeStyle = bin.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bin.x, bin.y, bin.w, bin.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(bin.title, bin.x + 14, bin.y + 40);
    ctx.fillStyle = bin.color;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(bin.sub, bin.x + 14, bin.y + 62);
  });

  // Draw Servo A (Titik A = 300) and Servo B (Titik B = 465) on bottom rail pushing upward
  const drawServo = (sx, label, servoObj, accent) => {
    servoObj.angle += (servoObj.targetAngle - servoObj.angle) * 0.25;
    // Gate dashed line
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.32)';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(sx, beltTop - 16);
    ctx.lineTo(sx, beltTop + beltH + 16);
    ctx.stroke();
    ctx.setLineDash([]);

    // Servo arm
    const rad = (-servoObj.angle * Math.PI) / 180; // 0° rests along bottom rail, 90° swings up across belt
    ctx.save();
    ctx.translate(sx, beltTop + beltH + 6);
    ctx.rotate(rad);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(74, 0);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(label, sx - 24, beltTop + beltH + 34);
  };

  drawServo(300, 'Titik A', state.servoA, '#34D399');
  drawServo(465, 'Titik B', state.servoB, '#F59E0B');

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
    if (!b.diverted) {
      b.x += pxPerFrame;
    } else {
      b.x += (b.targetX - b.x) * 0.16;
      b.y += (b.targetY - b.y) * 0.16;
    }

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

    if (!b.diverted && b.x < beltEndX) {
      const isUncertain = b.conf < state.threshold;
      if (isUncertain) uncertainActive = true;
      const boxColor = isUncertain ? '#94A3B8' : '#34D399';
      const bx = b.x - b.r - 6;
      const by = b.y - b.r - 6;
      ctx.strokeStyle = boxColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, (b.r + 6) * 2, (b.r + 6) * 2);

      const tagText = isUncertain ? `tidak_pasti ${b.conf.toFixed(2)}` : `${b.cls.display} ${b.conf.toFixed(2)}`;
      ctx.font = '600 11px "JetBrains Mono", monospace';
      const tw = ctx.measureText(tagText).width + 12;
      ctx.fillStyle = boxColor;
      ctx.fillRect(bx, by - 20, tw, 20);
      ctx.fillStyle = '#030705';
      ctx.fillText(tagText, bx + 6, by - 5);
    }

    // Trigger at each item's respective gate (Titik A, Titik B, or End of Belt)
    if (!b.counted) {
      const checkUncertain = b.conf < state.threshold;
      const triggerX = checkUncertain ? beltEndX : b.cls.gateX;

      if (b.x >= triggerX) {
        b.counted = true;
        b.isUncertain = checkUncertain;
        state.session.confSum += b.conf;
        state.session.confCount += 1;

        if (b.isUncertain) {
          state.counts.uncertain += 1;
          pushLog(b, true);
          window.agriFirebase?.logDetectionEvent(state.session.id, {
            predicted_class: 'tidak_pasti',
            confidence: b.conf,
            is_uncertain: true,
            target_bin: 'Tidak Dipilah',
            servo_id: 'NONE',
          });
        } else {
          state.counts[b.cls.key] += 1;
          pushLog(b, false);
          const v = parseFloat(getVelocityMs());
          const delayMs = (settings.distanceM / v) * 1000 + settings.latencyComp;
          window.agriFirebase?.pushLiveCommand(b.cls.display, b.cls.servoId, b.cls.angle, delayMs);
          window.agriFirebase?.logDetectionEvent(state.session.id, {
            predicted_class: b.cls.display,
            confidence: b.conf,
            is_uncertain: false,
            target_bin: b.cls.bin,
            servo_id: b.cls.servoId,
            servo_angle: b.cls.angle,
            encoder_delay_ms: Math.round(delayMs),
          });

          if (b.cls.servoId === 'A') {
            b.diverted = true;
            b.targetX = b.cls.binX;
            b.targetY = b.cls.binY;
            state.servoA.targetAngle = 90;
            state.servoA.timer = 24;
            if (active) updateMachineStatusUI('MEMISAHKAN');
          } else if (b.cls.servoId === 'B') {
            b.diverted = true;
            b.targetX = b.cls.binX;
            b.targetY = b.cls.binY;
            state.servoB.targetAngle = 90;
            state.servoB.timer = 24;
            if (active) updateMachineStatusUI('MEMISAHKAN');
          } else {
            // Matang: No servo rotates, continues straight to end bin
            b.diverted = true;
            b.targetX = b.cls.binX;
            b.targetY = b.cls.binY;
          }
        }
        updateCountersUI();
      }
    }
  });

  state.balls = state.balls.filter((b) => b.x < 730 && b.y > 40);
  el.uncertainToast.classList.toggle('hidden', !uncertainActive);

  // Servo A & B return to Home (0° resting) after pushing
  if (state.servoA.timer > 0) {
    state.servoA.timer -= 1;
    if (state.servoA.timer === 0) {
      state.servoA.targetAngle = 0;
      if (active) updateMachineStatusUI('BERJALAN');
    }
  }
  if (state.servoB.timer > 0) {
    state.servoB.timer -= 1;
    if (state.servoB.timer === 0) {
      state.servoB.targetAngle = 0;
      if (active) updateMachineStatusUI('BERJALAN');
    }
  }

  const aTxt = state.servoA.timer > 0 ? 'Aktif' : 'Home';
  const bTxt = state.servoB.timer > 0 ? 'Aktif' : 'Home';
  el.servoAngle.textContent = `A: ${aTxt} | B: ${bTxt}`;
  el.servoTag.textContent = state.servoA.timer > 0 ? 'Servo A' : state.servoB.timer > 0 ? 'Servo B' : 'Siap';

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

// Custom Date-Range Report Export (PDF / CSV)
function handleCustomReportExport(type) {
  const startInput = document.getElementById('customReportStartDate')?.value || '';
  const endInput = document.getElementById('customReportEndDate')?.value || '';
  const feedback = document.getElementById('customReportFeedback');
  const exporter = window.agriReportExporter;
  if (!exporter) return;

  const sessionsWithDate = reports.map((r) => ({ ...r, datePart: (r.startTime || '').slice(0, 10) }));
  const filtered = exporter.filterSessionsByDateRange(sessionsWithDate, startInput || null, endInput || null);
  if (filtered.length === 0) {
    if (feedback) feedback.textContent = 'Tidak ada sesi pada rentang tanggal tersebut.';
    return;
  }

  const label = startInput && endInput
    ? `${startInput} s/d ${endInput}`
    : startInput
      ? `Mulai ${startInput}`
      : endInput
        ? `Hingga ${endInput}`
        : 'Seluruh Periode';

  if (type === 'csv') {
    exporter.generateCustomReportCsv(filtered, label);
  } else {
    exporter.generateCustomReportPdf(filtered, label);
  }
  if (feedback) feedback.textContent = `✓ Rekap ${type.toUpperCase()} (${filtered.length} sesi) berhasil diunduh.`;
}

document.getElementById('btnExportCustomPdf')?.addEventListener('click', () => handleCustomReportExport('pdf'));
document.getElementById('btnExportCustomCsv')?.addEventListener('click', () => handleCustomReportExport('csv'));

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
  window.agriFirebase?.pushSettings({
    confidence_threshold: state.threshold,
    conveyor_pwm_pct: state.speedPct,
    auto_idle_enabled: state.autoIdle,
    ...settings,
  });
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

// Initialize Firebase RTDB if configured
function handleFirebaseStatus(isConnected, message) {
  if (el.fbStatusDot && el.fbStatusText) {
    el.fbStatusDot.className = `w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`;
    el.fbStatusText.className = isConnected ? 'text-emerald-400' : 'text-amber-300';
    el.fbStatusText.textContent = isConnected ? 'RTDB OK' : 'Lokal';
  }
  if (el.fbConnectFeedback) {
    el.fbConnectFeedback.textContent = message;
  }
}

function initFirebaseBridge() {
  let savedFb = window.agriFirebase?.getSavedConfig();
  if (!savedFb && el.setFirebaseConfigJson && !el.setFirebaseConfigJson.value.trim()) {
    const prefill = {
      apiKey: "AIzaSyAEtNAYhexn7M-PNc60EkjYGvQ57ldf6pE",
      authDomain: "agrishort-iarc2026.firebaseapp.com",
      projectId: "agrishort-iarc2026",
      storageBucket: "agrishort-iarc2026.firebasestorage.app",
      messagingSenderId: "762212219193",
      appId: "1:762212219193:web:e55d32ec70402f35b150e8",
      measurementId: "G-MMP064KVEN"
    };
    el.setFirebaseConfigJson.value = JSON.stringify(prefill, null, 2);
  }
  if (savedFb && el.setFirebaseConfigJson) {
    el.setFirebaseConfigJson.value = JSON.stringify(savedFb, null, 2);
    if (savedFb.databaseURL) el.setFirebaseUrl.value = savedFb.databaseURL;
  }
  window.agriFirebase?.init(handleFirebaseStatus, (remoteList) => {
    if (Array.isArray(remoteList) && remoteList.length > 0) {
      reports = remoteList.map((r) => ({
        id: r.id,
        startTime: r.started_at,
        endTime: r.ended_at,
        durationSec: r.duration_sec || 0,
        totalSorted: r.total_sorted || 0,
        avgConfidence: r.avg_confidence || 0,
        yieldRate: r.yield_rate || 100,
        counts: r.counts || { matang: 0, setengah: 0, mentah: 0, uncertain: 0 },
        threshold: r.threshold || 0.70,
        velocityMs: r.velocity_ms || '0.15',
      }));
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
      el.sidebarReportCount.textContent = reports.length;
      if (state.activePage === 'laporan') renderReportsPage();
    }
  });
}

document.addEventListener('click', async (e) => {
  if (!e.target.closest('#btnConnectFirebase')) return;
  try {
    let rawJson = el.setFirebaseConfigJson.value.trim();
    const urlVal = el.setFirebaseUrl.value.trim();
    let cfg = null;
    if (rawJson) {
      try {
        cfg = JSON.parse(rawJson);
      } catch {
        try {
          const match = rawJson.match(/\{[\s\S]*\}/);
          if (match) {
            const normalized = match[0].replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":').replace(/,\s*}/g, '}');
            cfg = JSON.parse(normalized);
          }
        } catch {
          cfg = null;
        }
        if (!cfg) {
          el.fbConnectFeedback.textContent = 'Format config tidak valid!';
          return;
        }
      }
    } else {
      cfg = {};
    }
    if (!cfg.databaseURL && urlVal) {
      cfg.databaseURL = urlVal;
    }
    if (!cfg.databaseURL) {
      el.fbConnectFeedback.textContent = 'Isi Firebase Realtime Database URL dulu!';
      return;
    }
    el.setFirebaseUrl.value = cfg.databaseURL;
    el.setFirebaseConfigJson.value = JSON.stringify(cfg, null, 2);
    window.agriFirebase.saveConfig(cfg);
    await window.agriFirebase.init(handleFirebaseStatus);
    window.agriFirebase.pushSettings({
      confidence_threshold: state.threshold,
      conveyor_pwm_pct: state.speedPct,
      auto_idle_enabled: state.autoIdle,
      ...settings,
    });
  } catch (err) {
    el.fbConnectFeedback.textContent = `Error: ${err.message}`;
  }
});

window.getAgriSortData = () => ({ reports, state, settings });

initFirebaseBridge();
requestAnimationFrame(drawFrame);
