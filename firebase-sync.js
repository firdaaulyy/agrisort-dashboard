// AgriSort Firebase Realtime Database Connector (Modular SDK v11 via CDN)
// Works seamlessly with offline localStorage fallback when Firebase is not yet configured.

const STORAGE_FB_CONFIG_KEY = 'agrisort_firebase_config_v1';

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAEtNAYhexn7M-PNc60EkjYGvQ57ldf6pE",
  authDomain: "agrishort-iarc2026.firebaseapp.com",
  databaseURL: "https://agrishort-iarc2026-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "agrishort-iarc2026",
  storageBucket: "agrishort-iarc2026.firebasestorage.app",
  messagingSenderId: "762212219193",
  appId: "1:762212219193:web:e55d32ec70402f35b150e8",
  measurementId: "G-MMP064KVEN"
};

class AgriSortFirebase {
  constructor() {
    this.app = null;
    this.db = null;
    this.sdk = null;
    this.connected = false;
    this.deviceId = 'agrisort-01';
    this.listeners = [];
  }

  getSavedConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_FB_CONFIG_KEY) || 'null');
      if (saved && saved.databaseURL) return saved;
      return DEFAULT_FIREBASE_CONFIG;
    } catch {
      return DEFAULT_FIREBASE_CONFIG;
    }
  }

  saveConfig(cfg) {
    localStorage.setItem(STORAGE_FB_CONFIG_KEY, JSON.stringify(cfg));
  }

  async init(onStatusChange, onRemoteSessions) {
    const cfg = this.getSavedConfig();
    if (!cfg || !cfg.databaseURL) {
      this.connected = false;
      onStatusChange?.(false, 'Mode Lokal (Belum dikonfigurasi)');
      return false;
    }

    try {
      onStatusChange?.(false, 'Menghubungkan ke Firebase...');
      const [{ initializeApp, getApps, deleteApp }, { getDatabase, ref, set, push, onValue, serverTimestamp }] = await Promise.all([
        import('https://www.gstatic.com/firebasejs/11.1.0/firebase-app.js'),
        import('https://www.gstatic.com/firebasejs/11.1.0/firebase-database.js'),
      ]);

      this.sdk = { ref, set, push, onValue, serverTimestamp };
      for (const oldApp of getApps()) {
        await deleteApp(oldApp);
      }
      this.app = initializeApp(cfg);
      this.db = getDatabase(this.app, cfg.databaseURL);

      // Monitor .info/connected for real-time connection status
      const connRef = ref(this.db, '.info/connected');
      onValue(connRef, (snap) => {
        this.connected = snap.val() === true;
        onStatusChange?.(
          this.connected,
          this.connected ? 'Firebase RTDB Terhubung' : 'Menghubungkan ke Firebase...'
        );
      });

      // Listen for sorting_sessions updates
      if (onRemoteSessions) {
        const sessionsRef = ref(this.db, 'sorting_sessions');
        onValue(sessionsRef, (snap) => {
          const data = snap.val();
          if (data) {
            const list = Object.values(data).sort((a, b) =>
              (b.started_at || '').localeCompare(a.started_at || '')
            );
            onRemoteSessions(list);
          }
        });
      }

      return true;
    } catch (err) {
      console.error('Firebase init error:', err);
      this.connected = false;
      onStatusChange?.(false, 'Gagal terhubung (Cek Config)');
      return false;
    }
  }

  async updateDeviceStatus(machineStatus, activeSessionId = null) {
    if (!this.db || !this.sdk) return;
    const { ref, set } = this.sdk;
    try {
      await set(ref(this.db, `devices/${this.deviceId}`), {
        machine_status: machineStatus,
        active_session_id: activeSessionId,
        last_heartbeat: Date.now(),
      });
    } catch (e) {
      console.warn('updateDeviceStatus failed:', e);
    }
  }

  async pushSettings(settingsObj) {
    if (!this.db || !this.sdk) return;
    const { ref, set } = this.sdk;
    try {
      await set(ref(this.db, `settings/${this.deviceId}`), {
        ...settingsObj,
        updated_at: Date.now(),
      });
    } catch (e) {
      console.warn('pushSettings failed:', e);
    }
  }

  async pushLiveCommand(targetClass, servoId, servoAngle, encoderDelayMs) {
    if (!this.db || !this.sdk) return;
    const { ref, set } = this.sdk;
    try {
      await set(ref(this.db, `live_command/${this.deviceId}`), {
        target_class: targetClass,
        servo_id: servoId,
        servo_angle: servoAngle,
        encoder_delay_ms: Math.round(encoderDelayMs),
        updated_at: Date.now(),
      });
    } catch (e) {
      console.warn('pushLiveCommand failed:', e);
    }
  }

  async logDetectionEvent(sessionId, eventData) {
    if (!this.db || !this.sdk || !sessionId) return;
    const { ref, push } = this.sdk;
    try {
      await push(ref(this.db, `detection_events/${sessionId}`), {
        ...eventData,
        detected_at: Date.now(),
      });
    } catch (e) {
      console.warn('logDetectionEvent failed:', e);
    }
  }

  async saveSessionReport(report) {
    if (!this.db || !this.sdk) return;
    const { ref, set } = this.sdk;
    try {
      await set(ref(this.db, `sorting_sessions/${report.id}`), {
        id: report.id,
        started_at: report.startTime,
        ended_at: report.endTime,
        duration_sec: report.durationSec,
        total_sorted: report.totalSorted,
        avg_confidence: report.avgConfidence,
        yield_rate: report.yieldRate,
        counts: report.counts,
        threshold: report.threshold,
        velocity_ms: report.velocityMs,
      });
    } catch (e) {
      console.warn('saveSessionReport failed:', e);
    }
  }
}

window.agriFirebase = new AgriSortFirebase();
