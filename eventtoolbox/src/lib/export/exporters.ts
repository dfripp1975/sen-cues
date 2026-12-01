/**
 * Exporters. Heavy libraries (jsPDF, ExcelJS) are imported dynamically so
 * they only load when someone actually exports.
 */
import { toCsv, safeCellText, Cell } from '@/lib/csv';
import { ReportSpec, slugFile, stamp } from './report';
import { downloadBlob, downloadText } from './download';
import { SITE } from '@/config/site';

type Meta = { toolId?: string; projectId?: string | null };

export function exportCsv(r: ReportSpec, meta: Meta = {}) {
  const rows: Cell[][] = [[r.title], ...(r.subtitle ? [[r.subtitle]] : []), []];
  if (r.summary.length) {
    rows.push(['Summary']);
    for (const [k, v] of r.summary) rows.push([k, v]);
    rows.push([]);
  }
  for (const t of r.tables) {
    rows.push([t.title], t.head, ...t.rows, []);
  }
  for (const n of r.notes ?? []) rows.push([n]);
  const name = `${slugFile(r.title)}-${stamp()}.csv`;
  downloadText(toCsv(rows), name, 'text/csv;charset=utf-8', { format: 'csv', ...meta });
}

export async function exportXlsx(r: ReportSpec, meta: Meta = {}) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = SITE.name;
  wb.created = new Date();
  const safe = (v: Cell) => (typeof v === 'string' ? safeCellText(v) : v ?? '');
  const sum = wb.addWorksheet('Summary');
  sum.addRow([r.title]).font = { bold: true, size: 14 };
  if (r.subtitle) sum.addRow([r.subtitle]);
  sum.addRow([]);
  for (const [k, v] of r.summary) sum.addRow([safe(k), safe(v)]);
  for (const n of r.notes ?? []) sum.addRow([safe(n)]);
  sum.getColumn(1).width = 42;
  sum.getColumn(2).width = 28;
  const used = new Set<string>(['Summary']);
  for (const t of r.tables) {
    let name = t.title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) || 'Table';
    let i = 2;
    while (used.has(name)) name = `${name.slice(0, 25)} ${i++}`;
    used.add(name);
    const ws = wb.addWorksheet(name);
    const head = ws.addRow(t.head.map(safe));
    head.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    head.eachCell((c) => (c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF101E30' } }));
    for (const row of t.rows) ws.addRow(row.map(safe));
    ws.columns.forEach((c) => (c.width = 20));
    ws.views = [{ state: 'frozen', ySplit: 1 }];
  }
  const buf = await wb.xlsx.writeBuffer();
  downloadBlob(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${slugFile(r.title)}-${stamp()}.xlsx`, { format: 'xlsx', ...meta });
}

export async function loadPdf() {
  const [{ jsPDF }, autoTable] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  return { jsPDF, autoTable: autoTable.default };
}

const NAVY: [number, number, number] = [16, 30, 48];
const TEAL: [number, number, number] = [13, 148, 136];

export function pdfFooter(doc: import('jspdf').jsPDF, label: string) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const h = doc.internal.pageSize.getHeight();
    const w = doc.internal.pageSize.getWidth();
    doc.text(label, 14, h - 8);
    doc.text(`Page ${i} of ${pages}`, w - 14, h - 8, { align: 'right' });
  }
}

export async function exportPdf(r: ReportSpec, meta: Meta = {}) {
  const { jsPDF, autoTable } = await loadPdf();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const w = doc.internal.pageSize.getWidth();
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, w, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(r.title, 14, 15);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`${SITE.name} · ${new Date().toLocaleDateString('en-GB')}`, w - 14, 15, { align: 'right' });
  let y = 32;
  doc.setTextColor(15, 23, 42);
  if (r.subtitle) {
    doc.setFontSize(10);
    doc.text(doc.splitTextToSize(r.subtitle, w - 28), 14, y);
    y += 8;
  }
  if (r.summary.length) {
    autoTable(doc, { startY: y, head: [['Summary', '']], body: r.summary, theme: 'grid', headStyles: { fillColor: TEAL }, styles: { fontSize: 9 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 80 } } });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }
  for (const t of r.tables) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(t.title, 14, y);
    doc.setFont('helvetica', 'normal');
    autoTable(doc, { startY: y + 3, head: [t.head], body: t.rows.map((row) => row.map((c) => (c === null || c === undefined ? '' : String(c)))), theme: 'striped', headStyles: { fillColor: NAVY }, styles: { fontSize: 8, cellPadding: 1.8 } });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }
  if (r.notes?.length) {
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    for (const n of r.notes) {
      const lines = doc.splitTextToSize(n, w - 28);
      if (y + lines.length * 4 > 280) {
        doc.addPage();
        y = 20;
      }
      doc.text(lines, 14, y);
      y += lines.length * 4 + 2;
    }
  }
  pdfFooter(doc, `${r.title} — generated with ${SITE.name}`);
  downloadBlob(doc.output('blob'), `${slugFile(r.title)}-${stamp()}.pdf`, { format: 'pdf', ...meta });
}
