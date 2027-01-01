// AgriSort Chatbot — Asisten Analisis Deteksi Buah, Simpan Sesi Chat & Rekap Laporan PDF/CSV Custom

(function () {
  const STORAGE_CHAT_SESSIONS_KEY = 'agrisort_chat_sessions_v1';
  const STORAGE_ACTIVE_CHAT_KEY = 'agrisort_active_chat_id_v1';

  const MONTH_NAMES_ID = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const MONTH_ALIASES = {
    januari: 1, jan: 1, january: 1,
    februari: 2, feb: 2, peb: 2, february: 2,
    maret: 3, mar: 3, march: 3,
    april: 4, apr: 4,
    mei: 5, may: 5,
    juni: 6, jun: 6, june: 6,
    juli: 7, jul: 7, july: 7,
    agustus: 8, agu: 8, agt: 8, aug: 8, august: 8,
    september: 9, sep: 9, sept: 9,
    oktober: 10, okt: 10, oct: 10, october: 10,
    november: 11, nov: 11, nop: 11,
    desember: 12, des: 12, dec: 12, december: 12,
  };

  const CATEGORY_META = {
    matang: { key: 'matang', label: 'Matang', badgeClass: 'text-red-400 bg-red-500/15 border-red-500/30' },
    setengah: { key: 'setengah', label: 'Setengah Matang', badgeClass: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
    mentah: { key: 'mentah', label: 'Mentah', badgeClass: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30' },
    uncertain: { key: 'uncertain', label: 'Tidak Pasti', badgeClass: 'text-slate-300 bg-slate-500/15 border-slate-500/30' },
    total: { key: 'total', label: 'Semua Buah', badgeClass: 'text-white bg-emerald-500/20 border-emerald-400/30' },
  };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateId(dateStr) {
    const parts = (dateStr || '').split('-');
    if (parts.length !== 3) return dateStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    return `${d} ${MONTH_NAMES_ID[m - 1] || m} ${y}`;
  }

  function formatMonthId(ymStr) {
    const parts = (ymStr || '').split('-');
    if (parts.length !== 2) return ymStr;
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    return `${MONTH_NAMES_ID[m - 1] || m} ${y}`;
  }

  function formatDurationId(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}j ${m}m`;
    if (m > 0) return `${m}m ${s % 60}d`;
    return `${s}d`;
  }

  // Ambil seluruh data sesi (riwayat tersimpan + sesi aktif jika sedang berjalan)
  function getAllSessions() {
    const data = window.getAgriSortData ? window.getAgriSortData() : { reports: [], state: null };
    const list = Array.isArray(data.reports) ? [...data.reports] : [];

    const active = data.state?.session;
    const activeCounts = data.state?.counts;
    if (active && active.id && activeCounts) {
      const totalActive =
        (activeCounts.matang || 0) +
        (activeCounts.setengah || 0) +
        (activeCounts.mentah || 0) +
        (activeCounts.uncertain || 0);
      if (totalActive > 0 && !list.some((r) => r.id === active.id)) {
        list.unshift({
          id: `${active.id} (Sesi Aktif)`,
          startTime: active.startTimeStr || '',
          endTime: 'Berlangsung',
          durationSec: active.startMs ? Math.round((Date.now() - active.startMs) / 1000) : 0,
          totalSorted: totalActive,
          avgConfidence: active.confCount ? active.confSum / active.confCount : 0,
          yieldRate: totalActive ? (((totalActive - (activeCounts.uncertain || 0)) / totalActive) * 100) : 100,
          counts: { ...activeCounts },
          isLive: true,
        });
      }
    }

    return list.map((r) => {
      const start = r.startTime || '';
      const datePart = start.slice(0, 10);
      const monthPart = start.slice(0, 7);
      const timePart = start.slice(11, 19);
      const counts = r.counts || { matang: 0, setengah: 0, mentah: 0, uncertain: 0 };
      const total = typeof r.totalSorted === 'number'
        ? r.totalSorted
        : (counts.matang || 0) + (counts.setengah || 0) + (counts.mentah || 0) + (counts.uncertain || 0);
      return {
        ...r,
        datePart,
        monthPart,
        timePart,
        counts: {
          matang: counts.matang || 0,
          setengah: counts.setengah || 0,
          mentah: counts.mentah || 0,
          uncertain: counts.uncertain || 0,
        },
        totalSorted: total,
      };
    });
  }

  function detectCategory(text) {
    const q = (text || '').toLowerCase();
    if (/setengah\s*matang|semi\s*matang/.test(q)) return 'setengah';
    if (/tidak\s*pasti|uncertain|ragu|audit/.test(q)) return 'uncertain';
    if (/\bmentah\b|matang_hijau|hijau/.test(q)) return 'mentah';
    if (/\bmatang\b|masak|merah/.test(q)) return 'matang';
    return 'total';
  }

  function parseDateQuery(text) {
    const q = text.toLowerCase();
    const now = new Date();

    if (/\bhari ini\b|\bsekarang\b/.test(q)) {
      return { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear(), hasDay: true, hasMonth: true };
    }
    if (/\bkemarin\b/.test(q)) {
      const yest = new Date(now.getTime() - 86400000);
      return { day: yest.getDate(), month: yest.getMonth() + 1, year: yest.getFullYear(), hasDay: true, hasMonth: true };
    }

    const isoMatch = q.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
    if (isoMatch) {
      return {
        year: parseInt(isoMatch[1], 10),
        month: parseInt(isoMatch[2], 10),
        day: parseInt(isoMatch[3], 10),
        hasDay: true,
        hasMonth: true,
      };
    }

    const slashMatch = q.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}))?\b/);
    if (slashMatch) {
      return {
        day: parseInt(slashMatch[1], 10),
        month: parseInt(slashMatch[2], 10),
        year: slashMatch[3] ? parseInt(slashMatch[3], 10) : null,
        hasDay: true,
        hasMonth: true,
      };
    }

    const tglBlnMatch = q.match(/(?:tanggal|tgl)\s*(\d{1,2})\s*(?:bulan|bln)?\s*(\d{1,2})(?:\s*(?:tahun|thn)?\s*(20\d{2}))?/);
    if (tglBlnMatch) {
      return {
        day: parseInt(tglBlnMatch[1], 10),
        month: parseInt(tglBlnMatch[2], 10),
        year: tglBlnMatch[3] ? parseInt(tglBlnMatch[3], 10) : null,
        hasDay: true,
        hasMonth: true,
      };
    }

    const monthRegexPart = Object.keys(MONTH_ALIASES).join('|');
    const namedMonthWithDay = q.match(new RegExp(`(?:tanggal|tgl)?\\s*(\\d{1,2})\\s*(?:bulan|bln)?\\s*(${monthRegexPart})(?:\\s*(20\\d{2}))?\\b`));
    if (namedMonthWithDay) {
      return {
        day: parseInt(namedMonthWithDay[1], 10),
        month: MONTH_ALIASES[namedMonthWithDay[2]],
        year: namedMonthWithDay[3] ? parseInt(namedMonthWithDay[3], 10) : null,
        hasDay: true,
        hasMonth: true,
      };
    }

    const namedMonthOnly = q.match(new RegExp(`(?:bulan|bln|di)\\s*(${monthRegexPart})(?:\\s*(20\\d{2}))?\\b`));
    if (namedMonthOnly) {
      return {
        day: null,
        month: MONTH_ALIASES[namedMonthOnly[1]],
        year: namedMonthOnly[2] ? parseInt(namedMonthOnly[2], 10) : null,
        hasDay: false,
        hasMonth: true,
      };
    }

    const numMonthOnly = q.match(/(?:bulan|bln)\s*(\d{1,2})(?:\s*(20\d{2}))?\b/);
    if (numMonthOnly) {
      return {
        day: null,
        month: parseInt(numMonthOnly[1], 10),
        year: numMonthOnly[2] ? parseInt(numMonthOnly[2], 10) : null,
        hasDay: false,
        hasMonth: true,
      };
    }

    return null;
  }

  // ---------------- DATE RANGE PARSER FOR CUSTOM REPORTS ----------------
  function inferYearForMonth(sessions, monthNum) {
    // Cari tahun terbaru yang memiliki data pada bulan tersebut, default 2026/2027
    const years = sessions
      .map((s) => s.datePart)
      .filter(Boolean)
      .filter((d) => parseInt(d.slice(5, 7), 10) === monthNum)
      .map((d) => parseInt(d.slice(0, 4), 10));
    if (years.length > 0) return Math.max(...years);
    return monthNum === 1 ? 2027 : 2026;
  }

  function lastDayOfMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function parseDateRangeQuery(text, sessions) {
    const q = text.toLowerCase();
    const monthRegexPart = Object.keys(MONTH_ALIASES).join('|');

    // 1. Rentang ISO: 2026-11-01 sampai/hingga/- 2026-12-15
    const isoRange = q.match(/\b(20\d{2}-\d{1,2}-\d{1,2})\s*(?:sampai|hingga|sd|s\/d|-|to)\s*(20\d{2}-\d{1,2}-\d{1,2})\b/);
    if (isoRange) {
      const normalize = (s) => {
        const [y, m, d] = s.split('-').map(Number);
        return `${y}-${pad2(m)}-${pad2(d)}`;
      };
      const startDate = normalize(isoRange[1]);
      const endDate = normalize(isoRange[2]);
      return {
        startDate,
        endDate,
        label: `${formatDateId(startDate)} – ${formatDateId(endDate)}`,
      };
    }

    // 2. Rentang tanggal dalam 1 bulan: "tanggal 1-15 bulan desember [2026]" / "1 sampai 15 desember"
    const dayRangeNamed = q.match(
      new RegExp(`(?:tanggal|tgl)?\\s*(\\d{1,2})\\s*(?:-|sampai|hingga|sd|s\\/d)\\s*(\\d{1,2})\\s*(?:bulan|bln)?\\s*(${monthRegexPart})(?:\\s*(20\\d{2}))?\\b`)
    );
    if (dayRangeNamed) {
      const d1 = Math.min(parseInt(dayRangeNamed[1], 10), parseInt(dayRangeNamed[2], 10));
      const d2 = Math.max(parseInt(dayRangeNamed[1], 10), parseInt(dayRangeNamed[2], 10));
      const m = MONTH_ALIASES[dayRangeNamed[3]];
      const y = dayRangeNamed[4] ? parseInt(dayRangeNamed[4], 10) : inferYearForMonth(sessions, m);
      const startDate = `${y}-${pad2(m)}-${pad2(d1)}`;
      const endDate = `${y}-${pad2(m)}-${pad2(Math.min(d2, lastDayOfMonth(y, m)))}`;
      return {
        startDate,
        endDate,
        label: `${d1}–${d2} ${MONTH_NAMES_ID[m - 1]} ${y}`,
      };
    }

    // 3. Rentang tanggal numerik: "tanggal 1-15 bulan 12 [2026]"
    const dayRangeNum = q.match(/(?:tanggal|tgl)\s*(\d{1,2})\s*(?:-|sampai|hingga|sd|s\/d)\s*(\d{1,2})\s*(?:bulan|bln)\s*(\d{1,2})(?:\s*(20\d{2}))?\b/);
    if (dayRangeNum) {
      const d1 = Math.min(parseInt(dayRangeNum[1], 10), parseInt(dayRangeNum[2], 10));
      const d2 = Math.max(parseInt(dayRangeNum[1], 10), parseInt(dayRangeNum[2], 10));
      const m = parseInt(dayRangeNum[3], 10);
      const y = dayRangeNum[4] ? parseInt(dayRangeNum[4], 10) : inferYearForMonth(sessions, m);
      const startDate = `${y}-${pad2(m)}-${pad2(d1)}`;
      const endDate = `${y}-${pad2(m)}-${pad2(Math.min(d2, lastDayOfMonth(y, m)))}`;
      return {
        startDate,
        endDate,
        label: `${d1}–${d2} ${MONTH_NAMES_ID[m - 1]} ${y}`,
      };
    }

    // 4. Rentang bulan: "bulan november hingga desember [2026]" / "november sampai desember"
    const monthRange = q.match(
      new RegExp(`(?:bulan|bln|dari)?\\s*(${monthRegexPart})(?:\\s*(20\\d{2}))?\\s*(?:hingga|sampai|sd|s\\/d|-)\\s*(?:bulan|bln)?\\s*(${monthRegexPart})(?:\\s*(20\\d{2}))?\\b`)
    );
    if (monthRange) {
      const m1 = MONTH_ALIASES[monthRange[1]];
      const m2 = MONTH_ALIASES[monthRange[3]];
      const y1 = monthRange[2] ? parseInt(monthRange[2], 10) : inferYearForMonth(sessions, m1);
      const y2 = monthRange[4] ? parseInt(monthRange[4], 10) : inferYearForMonth(sessions, m2);
      const startDate = `${y1}-${pad2(m1)}-01`;
      const endDate = `${y2}-${pad2(m2)}-${pad2(lastDayOfMonth(y2, m2))}`;
      return {
        startDate,
        endDate,
        label: `${MONTH_NAMES_ID[m1 - 1]} ${y1} – ${MONTH_NAMES_ID[m2 - 1]} ${y2}`,
      };
    }

    // 5. Satu tanggal atau satu bulan via parseDateQuery
    const single = parseDateQuery(text);
    if (single && single.hasMonth) {
      const y = single.year || inferYearForMonth(sessions, single.month);
      if (single.hasDay) {
        const dStr = `${y}-${pad2(single.month)}-${pad2(single.day)}`;
        return { startDate: dStr, endDate: dStr, label: formatDateId(dStr) };
      }
      const startDate = `${y}-${pad2(single.month)}-01`;
      const endDate = `${y}-${pad2(single.month)}-${pad2(lastDayOfMonth(y, single.month))}`;
      return { startDate, endDate, label: `Bulan ${MONTH_NAMES_ID[single.month - 1]} ${y}` };
    }

    // 6. Semua sesi
    return { startDate: null, endDate: null, label: 'Seluruh Periode Tercatat' };
  }

  function filterSessionsByDateRange(sessions, startDate, endDate) {
    return sessions
      .filter((s) => {
        if (!s.datePart) return false;
        if (startDate && s.datePart < startDate) return false;
        if (endDate && s.datePart > endDate) return false;
        return true;
      })
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
  }

  // ---------------- CUSTOM PDF & CSV EXPORTER ----------------
  function generateCustomReportPdf(filteredSessions, rangeLabel = 'Seluruh Periode') {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.print();
      return false;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const count = filteredSessions.length;

    const totals = filteredSessions.reduce(
      (acc, s) => {
        acc.total += s.totalSorted || 0;
        acc.matang += s.counts?.matang || 0;
        acc.setengah += s.counts?.setengah || 0;
        acc.mentah += s.counts?.mentah || 0;
        acc.uncertain += s.counts?.uncertain || 0;
        acc.duration += s.durationSec || 0;
        acc.confSum += s.avgConfidence || 0;
        acc.yieldSum += s.yieldRate || 0;
        return acc;
      },
      { total: 0, matang: 0, setengah: 0, mentah: 0, uncertain: 0, duration: 0, confSum: 0, yieldSum: 0 }
    );

    const avgConf = count ? (totals.confSum / count).toFixed(2) : '0.00';
    const avgYield = count ? (totals.yieldSum / count).toFixed(1) : '0.0';

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('AgriSort — Rekap Laporan Sortir Buah', 14, 18);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Periode Laporan : ${rangeLabel}`, 14, 25);
    doc.text(`Dicetak pada    : ${new Date().toLocaleString('id-ID')}`, 14, 30);
    doc.line(14, 34, 196, 34);

    // Summary Box
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text('Ringkasan Hasil Deteksi', 14, 41);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Jumlah Sesi Sortir : ${count} sesi  |  Total Durasi: ${formatDurationId(totals.duration)}`, 14, 47);
    doc.text(`Total Buah Masuk   : ${totals.total.toLocaleString('id-ID')} buah`, 14, 52);
    doc.text(
      `Rincian Kategori   : Matang = ${totals.matang.toLocaleString('id-ID')}  |  Setengah Matang = ${totals.setengah.toLocaleString('id-ID')}  |  Mentah = ${totals.mentah.toLocaleString('id-ID')}  |  Tidak Pasti = ${totals.uncertain.toLocaleString('id-ID')}`,
      14,
      57
    );
    doc.text(`Rata-rata Keyakinan: ${avgConf}  |  Rata-rata Yield Rate: ${avgYield}%`, 14, 62);
    doc.line(14, 66, 196, 66);

    // Table Header
    let y = 73;
    const drawTableHeader = () => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.text('ID Sesi', 14, y);
      doc.text('Waktu Mulai', 48, y);
      doc.text('Durasi', 84, y);
      doc.text('Total', 105, y, { align: 'right' });
      doc.text('Matang', 124, y, { align: 'right' });
      doc.text('1/2 Mtg', 144, y, { align: 'right' });
      doc.text('Mentah', 164, y, { align: 'right' });
      doc.text('TP', 178, y, { align: 'right' });
      doc.text('Yield', 196, y, { align: 'right' });
      y += 2.5;
      doc.line(14, y, 196, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
    };

    drawTableHeader();

    filteredSessions.forEach((s) => {
      if (y > 278) {
        doc.addPage();
        y = 18;
        drawTableHeader();
      }
      doc.setFontSize(8.2);
      doc.text(String(s.id || '').slice(0, 19), 14, y);
      doc.text(String(s.startTime || '').slice(0, 16), 48, y);
      doc.text(formatDurationId(s.durationSec), 84, y);
      doc.text(String(s.totalSorted || 0), 105, y, { align: 'right' });
      doc.text(String(s.counts?.matang || 0), 124, y, { align: 'right' });
      doc.text(String(s.counts?.setengah || 0), 144, y, { align: 'right' });
      doc.text(String(s.counts?.mentah || 0), 164, y, { align: 'right' });
      doc.text(String(s.counts?.uncertain || 0), 178, y, { align: 'right' });
      doc.text(`${Number(s.yieldRate || 0).toFixed(1)}%`, 196, y, { align: 'right' });
      y += 5.5;
    });

    const slug = rangeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rekap';
    doc.save(`AgriSort-Rekap-${slug}.pdf`);
    return true;
  }

  function generateCustomReportCsv(filteredSessions, rangeLabel = 'Seluruh Periode') {
    const header = ['ID_Sesi', 'Waktu_Mulai', 'Waktu_Selesai', 'Durasi_Detik', 'Total_Buah', 'Matang', 'Setengah_Matang', 'Mentah', 'Tidak_Pasti', 'Avg_Confidence', 'Yield_Rate_%'];
    const rows = filteredSessions.map((s) => [
      s.id,
      s.startTime,
      s.endTime,
      s.durationSec,
      s.totalSorted,
      s.counts?.matang || 0,
      s.counts?.setengah || 0,
      s.counts?.mentah || 0,
      s.counts?.uncertain || 0,
      Number(s.avgConfidence || 0).toFixed(2),
      Number(s.yieldRate || 0).toFixed(1),
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const slug = rangeLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'rekap';
    a.href = url;
    a.download = `AgriSort-Rekap-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  window.agriReportExporter = {
    generateCustomReportPdf,
    generateCustomReportCsv,
    filterSessionsByDateRange,
  };

  function getCategoryValue(session, catKey) {
    if (catKey === 'total') return session.totalSorted;
    return session.counts[catKey] || 0;
  }

  // ---------------- INTENT HANDLERS ----------------
  let pendingReportCounter = 0;
  const pendingReports = {};

  function handleReportRequest(sessions, text) {
    if (sessions.length === 0) {
      return {
        html: `<p>Belum ada data sesi sortir yang tersedia untuk dibuatkan laporan.</p>`,
      };
    }

    const range = parseDateRangeQuery(text, sessions);
    const matched = filterSessionsByDateRange(sessions, range.startDate, range.endDate);

    if (matched.length === 0) {
      return {
        html: `<p>Tidak ada sesi deteksi yang ditemukan untuk periode <strong>${escapeHtml(range.label)}</strong>, sehingga laporan PDF tidak dapat dibuat.</p>`,
      };
    }

    const totals = matched.reduce(
      (acc, s) => {
        acc.total += s.totalSorted;
        acc.matang += s.counts.matang;
        acc.setengah += s.counts.setengah;
        acc.mentah += s.counts.mentah;
        acc.uncertain += s.counts.uncertain;
        acc.duration += s.durationSec || 0;
        return acc;
      },
      { total: 0, matang: 0, setengah: 0, mentah: 0, uncertain: 0, duration: 0 }
    );

    const reportKey = `rep_${++pendingReportCounter}`;
    pendingReports[reportKey] = { sessions: matched, label: range.label };

    // Langsung picu unduh PDF (atau CSV jika user menyebut csv)
    const isCsvOnly = /\bcsv\b/.test(text.toLowerCase()) && !/\bpdf\b/.test(text.toLowerCase());
    if (isCsvOnly) {
      generateCustomReportCsv(matched, range.label);
    } else {
      generateCustomReportPdf(matched, range.label);
    }

    return {
      html: `
        <div class="space-y-2.5">
          <p>Rekap laporan untuk periode <strong class="text-emerald-400">${escapeHtml(range.label)}</strong> berhasil disiapkan dan mulai diunduh!</p>
          <div class="rounded-xl bg-[#040907]/90 border border-emerald-500/25 p-3 text-xs font-mono space-y-1">
            <div class="flex justify-between"><span class="text-emerald-300/70">Jumlah Sesi:</span><strong class="text-white">${matched.length} sesi (${formatDurationId(totals.duration)})</strong></div>
            <div class="flex justify-between"><span class="text-emerald-300/70">Total Buah:</span><strong class="text-emerald-400">${totals.total.toLocaleString('id-ID')} buah</strong></div>
            <div class="text-emerald-100/80 pt-1 border-t border-emerald-500/15">
              M: <strong>${totals.matang.toLocaleString('id-ID')}</strong> • SM: <strong>${totals.setengah.toLocaleString('id-ID')}</strong> • Mn: <strong>${totals.mentah.toLocaleString('id-ID')}</strong> • TP: <strong>${totals.uncertain.toLocaleString('id-ID')}</strong>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button type="button" data-report-key="${reportKey}" data-export-type="pdf" class="chat-export-btn px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-[#050A08] cursor-pointer">
              ⬇ Unduh PDF
            </button>
            <button type="button" data-report-key="${reportKey}" data-export-type="csv" class="chat-export-btn px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-emerald-500/25 cursor-pointer">
              ⬇ Unduh CSV
            </button>
          </div>
        </div>
      `,
    };
  }

  function handlePeakQuery(sessions, text) {
    if (sessions.length === 0) {
      return {
        html: `<p>Belum ada data sesi sortir yang tersimpan. Silakan tekan <strong>Mulai Sesi</strong> di Dashboard untuk mulai merekam deteksi buah.</p>`,
      };
    }

    const q = text.toLowerCase();
    const isMin = /paling\s*sedikit|terendah|minimum|minimal|terkecil/.test(q);
    const catKey = detectCategory(q);
    const catMeta = CATEGORY_META[catKey];

    const byDate = {};
    sessions.forEach((s) => {
      if (!s.datePart) return;
      if (!byDate[s.datePart]) {
        byDate[s.datePart] = { date: s.datePart, value: 0, total: 0, sessions: [] };
      }
      byDate[s.datePart].value += getCategoryValue(s, catKey);
      byDate[s.datePart].total += s.totalSorted;
      byDate[s.datePart].sessions.push(s);
    });

    const dateList = Object.values(byDate).sort((a, b) => (isMin ? a.value - b.value : b.value - a.value));
    const bestDate = dateList[0];

    const sortedSessions = [...sessions].sort((a, b) =>
      isMin
        ? getCategoryValue(a, catKey) - getCategoryValue(b, catKey)
        : getCategoryValue(b, catKey) - getCategoryValue(a, catKey)
    );
    const bestSession = sortedSessions[0];
    const bestSessionVal = getCategoryValue(bestSession, catKey);

    const adj = isMin ? 'paling sedikit' : 'paling banyak';

    return {
      html: `
        <div class="space-y-2.5">
          <p>Berdasarkan <strong>${sessions.length} sesi</strong> yang tercatat, jumlah <strong>${catMeta.label}</strong> ${adj} terdeteksi pada:</p>
          <div class="rounded-xl bg-[#040907]/90 border border-emerald-500/25 p-3 space-y-1.5 text-xs font-mono">
            <div class="flex items-center justify-between gap-2">
              <span class="text-emerald-300/70">Tanggal ${isMin ? 'Terendah' : 'Puncak'}:</span>
              <span class="text-white font-bold">${bestDate ? formatDateId(bestDate.date) : '-'} (${bestDate ? bestDate.value.toLocaleString('id-ID') : 0} buah)</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-emerald-300/70">Sesi ${isMin ? 'Terendah' : 'Tertinggi'}:</span>
              <span class="text-emerald-400 font-bold">${escapeHtml(bestSession.id)}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-emerald-300/70">Waktu Deteksi:</span>
              <span class="text-emerald-100">${escapeHtml(bestSession.startTime)} – ${escapeHtml(bestSession.endTime.slice(11) || bestSession.endTime)}</span>
            </div>
            <div class="flex items-center justify-between gap-2">
              <span class="text-emerald-300/70">Jumlah ${catMeta.label}:</span>
              <span class="px-2 py-0.5 rounded-full border ${catMeta.badgeClass} font-bold">${bestSessionVal.toLocaleString('id-ID')} buah</span>
            </div>
          </div>
          ${bestDate && bestDate.sessions.length > 1 ? `<p class="text-xs text-emerald-200/70">Pada tanggal ${formatDateId(bestDate.date)} terdapat ${bestDate.sessions.length} sesi dengan total ${bestDate.total.toLocaleString('id-ID')} buah tersortir.</p>` : ''}
        </div>
      `,
    };
  }

  function handleDateQuery(sessions, dateInfo, text) {
    if (sessions.length === 0) {
      return {
        html: `<p>Belum ada data sesi sortir yang tersimpan untuk tanggal tersebut.</p>`,
      };
    }

    const catKey = detectCategory(text);
    const catMeta = CATEGORY_META[catKey];

    if (dateInfo.month < 1 || dateInfo.month > 12 || (dateInfo.hasDay && (dateInfo.day < 1 || dateInfo.day > 31))) {
      return {
        html: `<p>Format tanggal atau bulan kurang tepat. Contoh yang bisa Anda tanyakan: <em>"Berapa jumlah buah mentah pada tanggal 27 bulan 12?"</em> atau <em>"27 Desember 2026"</em>.</p>`,
      };
    }

    const matched = sessions.filter((s) => {
      if (!s.datePart) return false;
      const [y, m, d] = s.datePart.split('-').map((n) => parseInt(n, 10));
      if (dateInfo.year && y !== dateInfo.year) return false;
      if (m !== dateInfo.month) return false;
      if (dateInfo.hasDay && d !== dateInfo.day) return false;
      return true;
    });

    const targetLabel = dateInfo.hasDay
      ? `${dateInfo.day} ${MONTH_NAMES_ID[dateInfo.month - 1]}${dateInfo.year ? ' ' + dateInfo.year : ''}`
      : `bulan ${MONTH_NAMES_ID[dateInfo.month - 1]}${dateInfo.year ? ' ' + dateInfo.year : ''}`;

    if (matched.length === 0) {
      const availableDates = [...new Set(sessions.map((s) => s.datePart).filter(Boolean))].slice(0, 6);
      return {
        html: `
          <div class="space-y-2">
            <p>Tidak ditemukan data deteksi buah pada <strong>${escapeHtml(targetLabel)}</strong> (0 buah).</p>
            ${availableDates.length ? `<p class="text-xs text-emerald-200/70">Tanggal yang memiliki data tercatat: <span class="font-mono text-emerald-300">${availableDates.map(formatDateId).join(', ')}</span>.</p>` : ''}
          </div>
        `,
      };
    }

    const sum = matched.reduce(
      (acc, s) => {
        acc.matang += s.counts.matang;
        acc.setengah += s.counts.setengah;
        acc.mentah += s.counts.mentah;
        acc.uncertain += s.counts.uncertain;
        acc.total += s.totalSorted;
        return acc;
      },
      { matang: 0, setengah: 0, mentah: 0, uncertain: 0, total: 0 }
    );

    const requestedVal = catKey === 'total' ? sum.total : sum[catKey];

    return {
      html: `
        <div class="space-y-2.5">
          <p>Pada <strong>${escapeHtml(targetLabel)}</strong>, jumlah <strong>${catMeta.label}</strong> yang masuk adalah <strong class="text-emerald-400 font-mono text-base">${requestedVal.toLocaleString('id-ID')} buah</strong> (dari ${matched.length} sesi).</p>
          <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
            <div class="rounded-lg bg-[#040907]/80 border border-emerald-500/20 px-2.5 py-1.5 flex justify-between">
              <span class="text-red-400">Matang</span>
              <strong class="text-white">${sum.matang.toLocaleString('id-ID')}</strong>
            </div>
            <div class="rounded-lg bg-[#040907]/80 border border-emerald-500/20 px-2.5 py-1.5 flex justify-between">
              <span class="text-amber-300">1/2 Matang</span>
              <strong class="text-white">${sum.setengah.toLocaleString('id-ID')}</strong>
            </div>
            <div class="rounded-lg bg-[#040907]/80 border border-emerald-500/20 px-2.5 py-1.5 flex justify-between">
              <span class="text-emerald-400">Mentah</span>
              <strong class="text-white">${sum.mentah.toLocaleString('id-ID')}</strong>
            </div>
            <div class="rounded-lg bg-[#040907]/80 border border-emerald-500/20 px-2.5 py-1.5 flex justify-between">
              <span class="text-slate-400">Tidak Pasti</span>
              <strong class="text-white">${sum.uncertain.toLocaleString('id-ID')}</strong>
            </div>
          </div>
          <div class="text-xs font-mono text-emerald-200/70">
            Sesi terkait: ${matched.map((s) => `<span class="text-emerald-300">${escapeHtml(s.id)}</span>`).join(', ')}
          </div>
        </div>
      `,
    };
  }

  function handleMonthlySupplyQuery(sessions, text) {
    if (sessions.length === 0) {
      return {
        html: `<p>Belum ada data pasokan buah yang tercatat.</p>`,
      };
    }

    const q = text.toLowerCase();
    const isMin = /paling\s*sedikit|terendah|minimum|minimal|terkecil/.test(q);
    const catKey = detectCategory(q);
    const catMeta = CATEGORY_META[catKey];

    const byMonth = {};
    sessions.forEach((s) => {
      if (!s.monthPart) return;
      if (!byMonth[s.monthPart]) {
        byMonth[s.monthPart] = {
          ym: s.monthPart,
          total: 0,
          matang: 0,
          setengah: 0,
          mentah: 0,
          uncertain: 0,
          sessionsCount: 0,
        };
      }
      const m = byMonth[s.monthPart];
      m.total += s.totalSorted;
      m.matang += s.counts.matang;
      m.setengah += s.counts.setengah;
      m.mentah += s.counts.mentah;
      m.uncertain += s.counts.uncertain;
      m.sessionsCount += 1;
    });

    const monthList = Object.values(byMonth).sort((a, b) => {
      const va = catKey === 'total' ? a.total : a[catKey];
      const vb = catKey === 'total' ? b.total : b[catKey];
      return isMin ? va - vb : vb - va;
    });

    const top = monthList[0];
    const topVal = catKey === 'total' ? top.total : top[catKey];
    const adj = isMin ? 'paling sedikit' : 'paling banyak';

    const rowsHtml = monthList
      .map(
        (m, idx) => `
        <div class="flex items-center justify-between gap-2 py-1.5 ${idx > 0 ? 'border-t border-emerald-500/10' : ''}">
          <div>
            <span class="font-semibold text-white">${idx + 1}. ${formatMonthId(m.ym)}</span>
            <span class="text-[11px] text-emerald-300/60 ml-1">(${m.sessionsCount} sesi)</span>
          </div>
          <div class="text-right">
            <span class="font-bold text-emerald-400">${(catKey === 'total' ? m.total : m[catKey]).toLocaleString('id-ID')} buah</span>
            <span class="block text-[10px] text-emerald-200/60">M:${m.matang.toLocaleString('id-ID')} • SM:${m.setengah.toLocaleString('id-ID')} • Mn:${m.mentah.toLocaleString('id-ID')}</span>
          </div>
        </div>`
      )
      .join('');

    return {
      html: `
        <div class="space-y-2.5">
          <p>Bulan yang mendapatkan pasokan <strong>${catMeta.label}</strong> ${adj} adalah <strong class="text-emerald-400">${formatMonthId(top.ym)}</strong> dengan total <strong class="font-mono text-white">${topVal.toLocaleString('id-ID')} buah</strong>.</p>
          <div class="rounded-xl bg-[#040907]/90 border border-emerald-500/20 p-3 text-xs font-mono">
            <div class="text-[11px] uppercase tracking-wider text-emerald-300/60 mb-1.5">Rekapitulasi Per Bulan</div>
            ${rowsHtml}
          </div>
        </div>
      `,
    };
  }

  function handleSummaryQuery(sessions, text = '') {
    if (sessions.length === 0) {
      return {
        html: `<p>Belum ada data deteksi buah yang tersimpan. Mulai sesi sortir terlebih dahulu di halaman <strong>Dashboard</strong>.</p>`,
      };
    }

    const catKey = detectCategory(text);
    const catMeta = CATEGORY_META[catKey];

    const totals = sessions.reduce(
      (acc, s) => {
        acc.total += s.totalSorted;
        acc.matang += s.counts.matang;
        acc.setengah += s.counts.setengah;
        acc.mentah += s.counts.mentah;
        acc.uncertain += s.counts.uncertain;
        acc.confSum += s.avgConfidence || 0;
        acc.yieldSum += s.yieldRate || 0;
        return acc;
      },
      { total: 0, matang: 0, setengah: 0, mentah: 0, uncertain: 0, confSum: 0, yieldSum: 0 }
    );

    const avgConf = (totals.confSum / sessions.length).toFixed(2);
    const avgYield = (totals.yieldSum / sessions.length).toFixed(1);
    const requestedVal = catKey === 'total' ? totals.total : totals[catKey];

    const leadLine = catKey === 'total'
      ? `Ringkasan seluruh proses deteksi AgriSort dari <strong>${sessions.length} sesi</strong>:`
      : `Total buah <strong>${catMeta.label}</strong> selama <strong>${sessions.length} sesi</strong> adalah <strong class="text-emerald-400 font-mono text-base">${requestedVal.toLocaleString('id-ID')} buah</strong>:`;

    return {
      html: `
        <div class="space-y-2.5">
          <p>${leadLine}</p>
          <div class="grid grid-cols-2 gap-2 text-xs font-mono">
            <div class="rounded-lg bg-[#040907]/85 border border-emerald-500/20 p-2.5">
              <div class="text-emerald-300/60">${catKey === 'total' ? 'Total Buah' : `Total ${catMeta.label}`}</div>
              <div class="text-lg font-bold text-white">${requestedVal.toLocaleString('id-ID')}</div>
            </div>
            <div class="rounded-lg bg-[#040907]/85 border border-emerald-500/20 p-2.5">
              <div class="text-emerald-300/60">Akurasi / Conf</div>
              <div class="text-lg font-bold text-emerald-400">${avgYield}% <span class="text-xs text-emerald-200/70">(${avgConf})</span></div>
            </div>
          </div>
          <div class="text-xs font-mono text-emerald-100/80 bg-[#040907]/70 rounded-lg p-2.5 border border-emerald-500/15">
            Semua: <strong>${totals.total.toLocaleString('id-ID')}</strong> • Matang: <strong>${totals.matang.toLocaleString('id-ID')}</strong> • 1/2 Matang: <strong>${totals.setengah.toLocaleString('id-ID')}</strong> • Mentah: <strong>${totals.mentah.toLocaleString('id-ID')}</strong> • Tidak Pasti: <strong>${totals.uncertain.toLocaleString('id-ID')}</strong>
          </div>
        </div>
      `,
    };
  }

  function handleLiveStatusQuery() {
    const data = window.getAgriSortData ? window.getAgriSortData() : null;
    if (!data || !data.state) {
      return { html: `<p>Status sistem tidak tersedia saat ini.</p>` };
    }
    const { state } = data;
    const active = state.session;
    const c = state.counts || { matang: 0, setengah: 0, mentah: 0, uncertain: 0 };
    const total = c.matang + c.setengah + c.mentah + c.uncertain;
    const statusText = active.emergencyStopped
      ? 'STOP DARURAT'
      : active.running
        ? 'BERJALAN'
        : active.id
          ? 'JEDA (SIAGA)'
          : 'SIAGA';

    return {
      html: `
        <div class="space-y-2">
          <p>Status mesin saat ini: <strong class="font-mono text-emerald-400">${statusText}</strong>${active.id ? ` (ID: <span class="font-mono text-white">${escapeHtml(active.id)}</span>)` : ''}.</p>
          <div class="text-xs font-mono bg-[#040907]/85 border border-emerald-500/20 rounded-xl p-3 space-y-1">
            <div>Threshold YOLO: <strong class="text-white">${state.threshold.toFixed(2)}</strong> • Kecepatan PWM: <strong class="text-white">${state.speedPct}%</strong></div>
            <div>Terdeteksi sesi ini: <strong class="text-emerald-400">${total} buah</strong> (M:${c.matang} | SM:${c.setengah} | Mn:${c.mentah} | TP:${c.uncertain})</div>
          </div>
        </div>
      `,
    };
  }

  function processQuestion(rawText) {
    const text = (rawText || '').trim();
    if (!text) return null;

    const q = text.toLowerCase();
    const sessions = getAllSessions();

    // 0. Cek permintaan membuat/unduh laporan PDF/CSV custom
    if (/(buat|buatin|buatkan|cetak|unduh|download|ekspor|export|bikin)\s*(rekap\s*)?(laporan|pdf|csv|rekap)/.test(q) || /\blaporan\s*pdf\b|\brekap\s*(laporan|buah|pdf)\b/.test(q)) {
      return handleReportRequest(sessions, text);
    }

    // 1. Cek pertanyaan bulan dengan pasokan terbanyak/tersedikit
    if (
      (/bulan\s*(apa|mana|berapa)/.test(q) || /pasokan\s*(terbanyak|paling\s*banyak|tertinggi|terendah|sedikit)/.test(q)) &&
      !/(tanggal|tgl)\s*\d/.test(q)
    ) {
      return handleMonthlySupplyQuery(sessions, text);
    }

    // 2. Cek pertanyaan jumlah pada tanggal/bulan tertentu
    const dateInfo = parseDateQuery(text);
    if (dateInfo && (/berapa|jumlah|total|masuk|ada|deteksi|data|rekap/.test(q) || dateInfo.hasDay)) {
      return handleDateQuery(sessions, dateInfo, text);
    }

    // 3. Cek pertanyaan kapan paling banyak / paling sedikit
    if (/kapan|paling\s*banyak|terbanyak|puncak|tertinggi|maksimum|paling\s*sedikit|terendah|minimum/.test(q)) {
      return handlePeakQuery(sessions, text);
    }

    // 4. Cek pertanyaan status mesin / sesi aktif sekarang
    if (/status|sekarang|berjalan|sesi\s*aktif|live|realtime|real-time/.test(q)) {
      return handleLiveStatusQuery();
    }

    // 5. Cek ringkasan / total keseluruhan
    if (/ringkasan|semua\s*data|total|keseluruhan|selama\s*\d*\s*sesi|berapa\s*(banyak\s*)?(buah|sesi|matang|mentah|setengah)|statistik|rata-rata|akurasi/.test(q)) {
      return handleSummaryQuery(sessions, text);
    }

    // 6. Cek bantuan
    if (/bantu|help|halo|hai|hi|apa\s*saja|bisa\s*apa/.test(q)) {
      return {
        html: `
          <div class="space-y-2">
            <p>Halo! Saya <strong>Asisten AgriSort</strong>. Anda dapat bertanya atau membuat laporan PDF, seperti:</p>
            <ul class="list-disc pl-4 space-y-1 text-xs text-emerald-100/85">
              <li><em>"Kapan jumlah buah matang paling banyak dideteksi?"</em></li>
              <li><em>"Berapa jumlah buah mentah yang masuk pada tanggal 27 bulan 12?"</em></li>
              <li><em>"Bulan apa yang paling banyak mendapatkan pasokan buah?"</em></li>
              <li><em>"Buat laporan PDF tanggal 1-15 bulan Desember"</em></li>
              <li><em>"Buat laporan PDF bulan November hingga Desember"</em></li>
            </ul>
          </div>
        `,
      };
    }

    // Fallback
    return {
      html: `
        <div class="space-y-2">
          <p>Maaf, saya belum memahami pertanyaan tersebut sepenuhnya. Coba tanyakan dengan pola seperti:</p>
          <ul class="list-disc pl-4 space-y-1 text-xs text-emerald-100/85">
            <li><strong>Waktu puncak:</strong> "Kapan jumlah buah matang paling banyak dideteksi?"</li>
            <li><strong>Tanggal spesifik:</strong> "Berapa jumlah buah mentah pada tanggal 27 bulan 12?"</li>
            <li><strong>Pasokan bulanan:</strong> "Bulan apa yang banyak mendapatkan pasokan buah?"</li>
            <li><strong>Buat PDF custom:</strong> "Buat laporan PDF tanggal 1-15 bulan Desember"</li>
          </ul>
        </div>
      `,
    };
  }

  // ---------------- CHAT SESSION PERSISTENCE ----------------
  const WELCOME_HTML = `
    <div class="space-y-1.5">
      <p>Selamat datang di <strong>Asisten Deteksi AgriSort</strong>! Saya terhubung langsung dengan data riwayat sortir &amp; sesi aktif.</p>
      <p class="text-xs text-emerald-200/75">Anda bisa menanyakan data deteksi, menyimpan sesi chat, atau meminta <em>"Buat laporan PDF tanggal 1-15 bulan Desember"</em>.</p>
    </div>
  `;

  let chatSessions = [];
  let activeChatId = null;

  function loadChatSessions() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_CHAT_SESSIONS_KEY) || 'null');
      chatSessions = Array.isArray(saved) && saved.length > 0 ? saved : [];
    } catch {
      chatSessions = [];
    }

    if (chatSessions.length === 0) {
      const first = createSessionObject('Sesi Chat #1');
      chatSessions.push(first);
      activeChatId = first.id;
      persistChatSessions();
    } else {
      const savedActive = localStorage.getItem(STORAGE_ACTIVE_CHAT_KEY);
      activeChatId = chatSessions.some((s) => s.id === savedActive) ? savedActive : chatSessions[0].id;
    }
  }

  function createSessionObject(title = 'Sesi Chat Baru') {
    const now = new Date();
    return {
      id: `CHAT-${now.getTime()}`,
      title,
      createdAt: now.toLocaleString('id-ID'),
      updatedAt: now.toLocaleString('id-ID'),
      messages: [{ role: 'bot', content: WELCOME_HTML }],
    };
  }

  function persistChatSessions() {
    try {
      localStorage.setItem(STORAGE_CHAT_SESSIONS_KEY, JSON.stringify(chatSessions));
      if (activeChatId) localStorage.setItem(STORAGE_ACTIVE_CHAT_KEY, activeChatId);
    } catch (e) {
      console.warn('Gagal menyimpan sesi chat:', e);
    }
  }

  function getActiveChatSession() {
    return chatSessions.find((s) => s.id === activeChatId) || chatSessions[0];
  }

  // ---------------- UI RENDERING & BINDINGS ----------------
  function appendMessage(container, role, htmlContent) {
    if (!container) return;
    const isUser = role === 'user';
    const wrapper = document.createElement('div');
    wrapper.className = `flex ${isUser ? 'justify-end' : 'justify-start'}`;

    const bubble = document.createElement('div');
    bubble.className = isUser
      ? 'max-w-[82%] rounded-2xl rounded-br-sm px-4 py-2.5 text-sm bg-emerald-500 text-[#050A08] font-medium shadow-md'
      : 'max-w-[88%] rounded-2xl rounded-bl-sm px-4 py-3 text-sm bg-[#091812] border border-emerald-500/25 text-emerald-50 shadow-md';

    if (isUser) {
      bubble.textContent = htmlContent;
    } else {
      bubble.innerHTML = htmlContent;
    }

    wrapper.appendChild(bubble);
    container.appendChild(wrapper);
    container.scrollTop = container.scrollHeight;
  }

  function renderSessionDropdown() {
    const sel = document.getElementById('chatSessionSelect');
    if (!sel) return;
    sel.innerHTML = chatSessions
      .map(
        (s) => `<option value="${escapeHtml(s.id)}" ${s.id === activeChatId ? 'selected' : ''}>${escapeHtml(s.title)} (${s.messages.length - 1} pesan)</option>`
      )
      .join('');
  }

  function renderActiveChatMessages() {
    const session = getActiveChatSession();
    const pageMessages = document.getElementById('chatMessagesPage');
    const drawerMessages = document.getElementById('chatMessagesDrawer');
    [pageMessages, drawerMessages].forEach((container) => {
      if (!container) return;
      container.innerHTML = '';
      session.messages.forEach((m) => appendMessage(container, m.role, m.content));
    });
    renderSessionDropdown();
  }

  function initChatbotUI() {
    loadChatSessions();

    const pageForm = document.getElementById('chatFormPage');
    const pageInput = document.getElementById('chatInputPage');
    const drawer = document.getElementById('floatingChatDrawer');
    const fab = document.getElementById('btnFloatingChat');
    const closeDrawer = document.getElementById('btnCloseFloatingChat');
    const drawerForm = document.getElementById('chatFormDrawer');
    const drawerInput = document.getElementById('chatInputDrawer');

    const selSession = document.getElementById('chatSessionSelect');
    const btnNewChat = document.getElementById('btnNewChatSession');
    const btnSaveChat = document.getElementById('btnSaveChatSession');
    const btnDeleteChat = document.getElementById('btnDeleteChatSession');
    const chatSaveToast = document.getElementById('chatSaveToast');

    renderActiveChatMessages();

    function showSaveToast(msg = '✓ Tersimpan') {
      if (!chatSaveToast) return;
      chatSaveToast.textContent = msg;
      chatSaveToast.classList.remove('opacity-0');
      setTimeout(() => chatSaveToast.classList.add('opacity-0'), 1800);
    }

    function submitQuestion(text) {
      const trimmed = (text || '').trim();
      if (!trimmed) return;
      const session = getActiveChatSession();
      if (session.messages.length <= 1) {
        session.title = trimmed.length > 36 ? `${trimmed.slice(0, 36)}...` : trimmed;
      }
      session.messages.push({ role: 'user', content: trimmed });

      const reply = processQuestion(trimmed);
      if (reply) {
        session.messages.push({ role: 'bot', content: reply.html });
      }
      session.updatedAt = new Date().toLocaleString('id-ID');
      persistChatSessions();
      renderActiveChatMessages();
    }

    pageForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitQuestion(pageInput.value);
      pageInput.value = '';
    });

    drawerForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitQuestion(drawerInput.value);
      drawerInput.value = '';
    });

    selSession?.addEventListener('change', (e) => {
      activeChatId = e.target.value;
      persistChatSessions();
      renderActiveChatMessages();
    });

    btnNewChat?.addEventListener('click', () => {
      const newSess = createSessionObject(`Sesi Chat #${chatSessions.length + 1}`);
      chatSessions.unshift(newSess);
      activeChatId = newSess.id;
      persistChatSessions();
      renderActiveChatMessages();
      showSaveToast('✓ Sesi baru dibuat');
    });

    btnSaveChat?.addEventListener('click', () => {
      persistChatSessions();
      showSaveToast('✓ Sesi chat tersimpan');
    });

    btnDeleteChat?.addEventListener('click', () => {
      if (chatSessions.length <= 1) {
        const fresh = createSessionObject('Sesi Chat #1');
        chatSessions = [fresh];
        activeChatId = fresh.id;
      } else {
        chatSessions = chatSessions.filter((s) => s.id !== activeChatId);
        activeChatId = chatSessions[0].id;
      }
      persistChatSessions();
      renderActiveChatMessages();
      showSaveToast('✓ Sesi dihapus');
    });

    // Quick prompt chips
    document.querySelectorAll('.chat-quick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.question || btn.textContent;
        submitQuestion(q);
      });
    });

    // Delegated click handler for in-chat PDF/CSV export buttons
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.chat-export-btn');
      if (!btn) return;
      const entry = pendingReports[btn.dataset.reportKey];
      if (!entry) return;
      if (btn.dataset.exportType === 'csv') {
        generateCustomReportCsv(entry.sessions, entry.label);
      } else {
        generateCustomReportPdf(entry.sessions, entry.label);
      }
    });

    // Floating drawer toggle
    fab?.addEventListener('click', () => {
      drawer?.classList.toggle('hidden');
      if (drawer && !drawer.classList.contains('hidden')) {
        drawerInput?.focus();
      }
    });

    closeDrawer?.addEventListener('click', () => {
      drawer?.classList.add('hidden');
    });
  }

  window.agriChatbot = {
    processQuestion,
    initChatbotUI,
    parseDateRangeQuery,
    filterSessionsByDateRange,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChatbotUI);
  } else {
    initChatbotUI();
  }
})();
