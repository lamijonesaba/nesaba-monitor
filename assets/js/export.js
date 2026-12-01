/* ============================================================
   export.js — ekspor XLSX (SheetJS) & PDF (jsPDF + AutoTable)
   Semuanya berjalan di browser, tanpa server.
   ============================================================ */
(function () {
  'use strict';

  const U = () => window.DB_UTIL;
  const DB = () => window.DB;

  /* nama file aman: pertahankan huruf, angka, spasi→_, tanda hubung */
  function safe(s) {
    return String(s).replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  }

  function todaySlug() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function namaKelas(id) {
    const k = DB().kelas(id);
    return k ? k.name : '-';
  }
  function namaMapel(id) {
    const m = DB().subject(id);
    return m ? m.name : '-';
  }
  function namaGuru(id) {
    const u = DB().user(id);
    return u ? u.name : '-';
  }
  function namaSiswa(id) {
    const u = DB().user(id);
    return u ? u.name : '-';
  }

  function rows(reports) {
    return reports.map((r) => ({
      Tanggal: U().fmtTanggal(r.date),
      Kelas: namaKelas(r.classId),
      Mapel: namaMapel(r.subjectId),
      Guru: namaGuru(r.teacherId),
      'Jam ke': r.period,
      'Rentang': (U().PERIODE[r.period - 1] || {}).mulai + '-' + (U().PERIODE[r.period - 1] || {}).selesai,
      'Datang': r.arrival,
      'Kehadiran (%)': r.attendance,
      'Status': r.attendance >= 100 ? 'Hadir Penuh' : r.attendance <= 0 ? 'Tidak Hadir' : 'Hadir Sebagian',
      Sakit: r.s,
      Izin: r.i,
      Alpha: r.a,
      Agenda: r.agenda,
      Jurnal: r.journal,
      Pelapor: namaSiswa(r.reporterId)
    }));
  }

  function rekapKelas(reports) {
    const map = new Map();
    reports.forEach((r) => {
      const key = r.classId;
      if (!map.has(key)) map.set(key, { Kelas: namaKelas(key), Laporan: 0, S: 0, I: 0, A: 0, 'Rata-rata Kehadiran (%)': 0, _sum: 0 });
      const row = map.get(key);
      row.Laporan++; row.S += r.s; row.I += r.i; row.A += r.a; row._sum += r.attendance;
    });
    return [...map.values()].map((r) => {
      r['Rata-rata Kehadiran (%)'] = Math.round(r._sum / r.Laporan);
      delete r._sum;
      return r;
    }).sort((a, b) => a.Kelas.localeCompare(b.Kelas));
  }

  function filterMeta(meta) {
    const label = { semua: 'Semua', hari: 'Hari Ini', minggu: 'Minggu Ini', bulan: 'Bulan Ini', custom: 'Rentang Custom' };
    return [
      ['Periode', label[meta.preset] || 'Semua'],
      ['Kelas', meta.classId && meta.classId !== 'all' ? namaKelas(meta.classId) : 'Semua Kelas'],
      ['Guru', meta.teacherId && meta.teacherId !== 'all' ? namaGuru(meta.teacherId) : 'Semua Guru'],
      ['Jumlah laporan', String(meta.jumlah)]
    ];
  }

  /* ---------------- EXCEL ---------------- */
  function excel({ reports, meta }) {
    const s = DB().data.settings;
    const wb = XLSX.utils.book_new();

    const kepala = [
      [s.kop1 || ''],
      [s.kop2 || ''],
      [s.schoolName || 'SMK NESABA'],
      [s.address || ''],
      [],
      ['LAPORAN KEGIATAN BELAJAR MENGAJAR'],
      ['Diekspor', new Date().toLocaleString('id-ID')],
      ...filterMeta(meta).map(([k, v]) => [k, v]),
      []
    ];
    const wsRingkas = XLSX.utils.aoa_to_sheet(kepala);
    wsRingkas['!cols'] = [{ wch: 22 }, { wch: 46 }];
    XLSX.utils.book_append_sheet(wb, wsRingkas, 'Ringkasan');

    const detail = rows(reports);
    const wsDetail = XLSX.utils.json_to_sheet(detail);
    wsDetail['!cols'] = [
      { wch: 18 }, { wch: 8 }, { wch: 18 }, { wch: 24 }, { wch: 7 }, { wch: 13 },
      { wch: 8 }, { wch: 13 }, { wch: 15 }, { wch: 7 }, { wch: 7 }, { wch: 7 },
      { wch: 46 }, { wch: 46 }, { wch: 20 }
    ];
    if (detail.length) wsDetail['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: 14, r: detail.length } }) };
    XLSX.utils.book_append_sheet(wb, wsDetail, 'Laporan');

    const wsRekap = XLSX.utils.json_to_sheet(rekapKelas(reports));
    wsRekap['!cols'] = [{ wch: 10 }, { wch: 10 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, wsRekap, 'Rekap Kelas');

    XLSX.writeFile(wb, `Laporan_${safe(s.schoolName || 'Sekolah')}_${todaySlug()}.xlsx`);
  }

  function jurnalExcel({ kelas, reports }) {
    const s = DB().data.settings;
    const wb = XLSX.utils.book_new();
    const head = [
      [s.kop1 || ''], [s.kop2 || ''], [s.schoolName || ''],
      [], [`JURNAL KELAS ${kelas ? kelas.name : ''}`],
      ['Diekspor', new Date().toLocaleString('id-ID')], []
    ];
    const wsHead = XLSX.utils.aoa_to_sheet(head);
    wsHead['!cols'] = [{ wch: 24 }, { wch: 40 }];
    XLSX.utils.book_append_sheet(wb, wsHead, 'Cover');

    const detail = rows(reports);
    const ws = XLSX.utils.json_to_sheet(detail);
    ws['!cols'] = [{ wch: 18 }, { wch: 8 }, { wch: 18 }, { wch: 24 }, { wch: 7 }, { wch: 13 }, { wch: 8 }, { wch: 13 }, { wch: 15 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 46 }, { wch: 46 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Jurnal');

    const tot = reports.reduce((a, r) => ({ s: a.s + r.s, i: a.i + r.i, a: a.a + r.a }), { s: 0, i: 0, a: 0 });
    const wsTot = XLSX.utils.aoa_to_sheet([
      ['Ringkasan Kehadiran Siswa'],
      ['Total Laporan', reports.length],
      ['Sakit', tot.s], ['Izin', tot.i], ['Alpha', tot.a]
    ]);
    wsTot['!cols'] = [{ wch: 22 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, wsTot, 'Rekap');

    XLSX.writeFile(wb, `Jurnal_Kelas_${safe(kelas ? kelas.name : 'Semua')}.xlsx`);
  }

  /* ---------------- PDF ---------------- */
  function pdf({ reports, meta, judul = 'LAPORAN KEGIATAN BELAJAR MENGAJAR', filename }) {
    const { jsPDF } = window.jspdf;
    const s = DB().data.settings;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();

    /* KOP */
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(s.kop1 || '', W / 2, 14, { align: 'center' });
    doc.text(s.kop2 || '', W / 2, 19, { align: 'center' });
    doc.setFontSize(15);
    doc.text(s.schoolName || 'SMK NESABA', W / 2, 26, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text(`${s.address || ''}  |  ${s.website || ''}  |  ${s.email || ''}`, W / 2, 31, { align: 'center' });
    doc.setLineWidth(0.7); doc.line(12, 34, W - 12, 34);
    doc.setLineWidth(0.2); doc.line(12, 35, W - 12, 35);

    doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
    doc.text(judul, 12, 43);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    doc.text(`Diekspor: ${new Date().toLocaleString('id-ID')}`, W - 12, 43, { align: 'right' });
    doc.text(filterMeta(meta).map(([k, v]) => `${k}: ${v}`).join('   |   '), 12, 48);

    const body = reports.map((r) => [
      U().fmtTanggal(r.date),
      namaKelas(r.classId),
      namaMapel(r.subjectId),
      namaGuru(r.teacherId),
      `${r.period} (${r.arrival})`,
      `${r.attendance}%`,
      `${r.s}/${r.i}/${r.a}`,
      r.agenda.length > 64 ? r.agenda.slice(0, 61) + '...' : r.agenda
    ]);

    doc.autoTable({
      startY: 52,
      head: [['Tanggal', 'Kelas', 'Mapel', 'Guru', 'Jam (datang)', 'Hadir', 'S/I/A', 'Agenda']],
      body,
      styles: { fontSize: 7.4, cellPadding: 1.8, overflow: 'linebreak', lineColor: [226, 232, 240], lineWidth: 0.15 },
      headStyles: { fillColor: [109, 40, 217], textColor: 255, fontSize: 7.6, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      columnStyles: {
        0: { cellWidth: 25 }, 1: { cellWidth: 15 }, 2: { cellWidth: 30 },
        3: { cellWidth: 42 }, 4: { cellWidth: 24 }, 5: { cellWidth: 15 },
        6: { cellWidth: 16 }, 7: { cellWidth: 'auto' }
      },
      margin: { left: 12, right: 12 },
      didDrawPage: () => {
        const H = doc.internal.pageSize.getHeight();
        doc.setFontSize(7.5); doc.setTextColor(120);
        doc.text(`${s.schoolName || ''} — WakaMonitor (demo client-side)`, 12, H - 8);
        doc.text(`Halaman ${doc.internal.getNumberOfPages()}`, W - 12, H - 8, { align: 'right' });
        doc.setTextColor(0);
      }
    });

    const tot = reports.reduce((a, r) => ({ s: a.s + r.s, i: a.i + r.i, a: a.a + r.a }), { s: 0, i: 0, a: 0 });
    let y = doc.lastAutoTable.finalY + 8;
    const H = doc.internal.pageSize.getHeight();
    if (y > H - 34) { doc.addPage(); y = 20; }
    doc.setFontSize(8.5);
    doc.text(`Total laporan: ${reports.length}   |   Sakit: ${tot.s}   |   Izin: ${tot.i}   |   Alpha: ${tot.a}`, 12, y);

    /* tanda tangan */
    y += 12;
    if (y > H - 30) { doc.addPage(); y = 24; }
    const kota = s.city || '';
    doc.text(`${kota}, ${U().fmtTanggal(U().iso(new Date()))}`, W - 78, y);
    doc.text('Waka Kurikulum,', W - 78, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.text(s.wakaName || '', W - 78, y + 22);
    doc.setFont('helvetica', 'normal');
    doc.text(`NIP. ${s.wakaNip || '-'}`, W - 78, y + 27);

    doc.save(filename || `Laporan_${safe(s.schoolName || 'Sekolah')}_${todaySlug()}.pdf`);
  }

  function jurnalPdf({ kelas, reports }) {
    const nama = safe(kelas ? kelas.name : 'Semua');
    return pdf({
      reports,
      meta: { preset: 'custom', classId: kelas ? kelas.id : 'all', teacherId: 'all', jumlah: reports.length },
      judul: `JURNAL KELAS ${kelas ? kelas.name : 'SEMUA KELAS'}`,
      filename: `Jurnal_Kelas_${nama}_${todaySlug()}.pdf`
    });
  }

  window.EX = { excel, pdf, jurnalExcel, jurnalPdf, rows };
})();
