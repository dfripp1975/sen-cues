/** Render generated documents to PDF and standalone printable HTML. */
import { GeneratedDoc, sectionBlocks, Block } from './model';
import { loadPdf, pdfFooter } from '@/lib/export/exporters';
import { downloadBlob, downloadText } from '@/lib/export/download';
import { slugFile, stamp } from '@/lib/export/report';

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [13, 148, 136];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function blockHtml(b: Block): string {
  switch (b.type) {
    case 'p': return `<p>${esc(b.text).replace(/\n/g, '<br>')}</p>`;
    case 'list': return `<ul>${b.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
    case 'checklist': return `<ul class="check">${b.items.map((i) => `<li>☐ ${esc(i)}</li>`).join('')}</ul>`;
    case 'note': return `<p class="note ${b.tone}">${esc(b.text)}</p>`;
    case 'fields': return `<table class="fields">${b.rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</table>`;
    case 'table': return `<table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }
}

export function docToHtml(docs: GeneratedDoc[], packTitle?: string): string {
  const colour = /^#[0-9a-f]{6}$/i.test(docs[0]?.meta.brandColour ?? '') ? docs[0].meta.brandColour : '#0D9488';
  const logo = docs[0]?.meta.logoDataUrl && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(docs[0].meta.logoDataUrl) ? `<img src="${docs[0].meta.logoDataUrl}" alt="" class="logo">` : '';
  const body = docs
    .map((d) => `<article><header>${logo}<h1>${esc(d.meta.title)}</h1><p class="sub">${esc(d.meta.eventName)}${d.meta.company ? ' · ' + esc(d.meta.company) : ''}</p>
<table class="fields meta"><tr><th>Version</th><td>${esc(d.meta.version)}</td><th>Revision date</th><td>${esc(d.meta.revisionDate || '—')}</td></tr><tr><th>Prepared by</th><td>${esc(d.meta.preparedBy || '—')}</td><th>Approved by</th><td>${esc(d.meta.approvedBy || '—')}</td></tr></table>
<p class="note warning">${esc(d.meta.disclaimer)}</p></header>
${d.sections.map((s) => `<section><h2>${esc(s.heading)}${s.needsReview ? ' <span class="tag">Requires competent review</span>' : ''}</h2>${sectionBlocks(s).map(blockHtml).join('')}</section>`).join('')}</article>`)
    .join('<div class="pb"></div>');
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(packTitle ?? docs[0]?.meta.title ?? 'Document')}</title>
<style>body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#0F172A;max-width:820px;margin:24px auto;padding:0 16px;line-height:1.55}h1{color:${colour};margin:8px 0 0}h2{border-bottom:2px solid ${colour};padding-bottom:4px;margin-top:28px;font-size:18px}.sub{color:#64748B;margin:4px 0 12px}table{border-collapse:collapse;width:100%;margin:10px 0;font-size:14px}th,td{border:1px solid #CBD5E1;padding:6px 8px;text-align:left;vertical-align:top}th{background:#F1F5F9}.note{padding:10px 12px;border-radius:8px;font-size:13px}.note.warning{background:#FEF3C7;border:1px solid #F59E0B}.note.info{background:#E0F2FE;border:1px solid #7DD3FC}.tag{font-size:11px;background:#FEE2E2;color:#991B1B;padding:2px 6px;border-radius:99px;vertical-align:middle}.check{list-style:none;padding-left:0}.logo{max-height:56px;max-width:200px}.pb{page-break-after:always;height:24px}@media print{body{margin:0}}</style></head><body>${body}</body></html>`;
}

export function downloadDocHtml(docs: GeneratedDoc[], title: string, meta: { toolId?: string; projectId?: string | null } = {}) {
  downloadText(docToHtml(docs, title), `${slugFile(title)}-${stamp()}.html`, 'text/html;charset=utf-8', { format: 'html', ...meta });
}

export async function downloadDocPdf(docs: GeneratedDoc[], title: string, meta: { toolId?: string; projectId?: string | null } = {}) {
  const { jsPDF, autoTable } = await loadPdf();
  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = pdf.internal.pageSize.getWidth();
  const H = pdf.internal.pageSize.getHeight();
  const brand = hexToRgb(docs[0]?.meta.brandColour ?? '#0D9488');
  let y = 20;
  const ensure = (h: number) => {
    if (y + h > H - 18) {
      pdf.addPage();
      y = 20;
    }
  };
  const text = (t: string, size = 10, style: 'normal' | 'bold' = 'normal', colour: [number, number, number] = [15, 23, 42], indent = 0) => {
    pdf.setFont('helvetica', style);
    pdf.setFontSize(size);
    pdf.setTextColor(...colour);
    const lines = pdf.splitTextToSize(t, W - 28 - indent) as string[];
    for (const line of lines) {
      ensure(size * 0.45);
      pdf.text(line, 14 + indent, y);
      y += size * 0.45;
    }
    y += 1.5;
  };

  // Contents page for packs.
  if (docs.length > 1) {
    pdf.setFillColor(...brand);
    pdf.rect(0, 0, W, 50, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.text(title, 14, 30);
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'normal');
    pdf.text(docs[0].meta.eventName, 14, 40);
    y = 64;
    text('Contents', 14, 'bold');
    docs.forEach((d, i) => text(`${i + 1}. ${d.meta.title}`, 11));
    y += 4;
    text('Documents marked as templates are editable starting points. They do not guarantee legal compliance, insurance acceptance, event safety or regulatory approval, and should be reviewed by an appropriately competent person.', 9, 'normal', [100, 116, 139]);
  }

  docs.forEach((d, i) => {
    if (i > 0 || docs.length > 1) pdf.addPage();
    y = 20;
    if (d.meta.logoDataUrl && /^data:image\/(png|jpeg);base64,/.test(d.meta.logoDataUrl)) {
      try {
        pdf.addImage(d.meta.logoDataUrl, d.meta.logoDataUrl.includes('png') ? 'PNG' : 'JPEG', W - 54, 10, 40, 14, undefined, 'FAST');
      } catch {
        /* ignore unreadable logos */
      }
    }
    text(d.meta.title, 18, 'bold', brand);
    text(`${d.meta.eventName}${d.meta.company ? ' · ' + d.meta.company : ''}`, 10, 'normal', [100, 116, 139]);
    autoTable(pdf, {
      startY: y,
      body: [['Version', d.meta.version, 'Revision date', d.meta.revisionDate || '—'], ['Prepared by', d.meta.preparedBy || '—', 'Approved by', d.meta.approvedBy || '—']],
      theme: 'grid', styles: { fontSize: 8 }, columnStyles: { 0: { fontStyle: 'bold' }, 2: { fontStyle: 'bold' } },
    });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    text(d.meta.disclaimer, 8, 'normal', [146, 64, 14]);
    for (const s of d.sections) {
      ensure(14);
      y += 2;
      text(s.heading + (s.needsReview ? '  (requires competent review)' : ''), 13, 'bold', brand);
      for (const b of sectionBlocks(s)) {
        switch (b.type) {
          case 'p': text(b.text); break;
          case 'note': text(b.text, 9, 'normal', b.tone === 'warning' ? [146, 64, 14] : [3, 105, 161]); break;
          case 'list': b.items.forEach((it) => text('•  ' + it, 10, 'normal', [15, 23, 42], 2)); break;
          case 'checklist': b.items.forEach((it) => text('[  ]  ' + it, 10, 'normal', [15, 23, 42], 2)); break;
          case 'fields':
          case 'table': {
            const head = b.type === 'table' ? [b.head] : undefined;
            const body = b.type === 'table' ? b.rows : b.rows.map(([k, v]) => [k, v]);
            autoTable(pdf, { startY: y, head, body, theme: 'grid', headStyles: { fillColor: brand }, styles: { fontSize: 8.5, cellPadding: 1.8 }, columnStyles: b.type === 'fields' ? { 0: { fontStyle: 'bold', cellWidth: 55 } } : {} });
            y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
            break;
          }
        }
      }
    }
  });
  pdfFooter(pdf, `${title} — ${docs[0]?.meta.eventName ?? ''}`);
  downloadBlob(pdf.output('blob'), `${slugFile(title)}-${stamp()}.pdf`, { format: 'pdf', ...meta });
}
