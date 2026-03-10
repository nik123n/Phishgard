import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * generateReport — builds and downloads a branded PhishGuard PDF scan report.
 * @param {Object} result   - API response from /api/scan/analyze
 * @param {string} emailText - raw email text (paste mode)
 * @param {string} senderIp  - IP entered by user
 * @param {string} fileName  - original .eml filename if file upload
 */
export const generateReport = (result, emailText = '', senderIp = '', fileName = '') => {
  const doc  = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const now   = new Date().toLocaleString();
  let y = 0;

  /* ── HEADER BAR ─────────────────────────────────────────────── */
  doc.setFillColor(30, 27, 53);
  doc.rect(0, 0, pageW, 36, 'F');

  // Logo text
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(241, 240, 255);
  doc.text('PhishGuard', 14, 18);
  doc.setTextColor(167, 139, 250);
  doc.text(' AI', 14 + doc.getTextWidth('PhishGuard'), 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(120, 110, 160);
  doc.text('Email Threat Intelligence Report', 14, 26);

  // Timestamp (right)
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 140);
  doc.text(`Generated: ${now}`, pageW - 14, 30, { align: 'right' });

  y = 48;

  /* ── VERDICT BADGE ─────────────────────────────────────────── */
  const isPhishing = result.result === 'Phishing';
  const verdictColor  = isPhishing ? [239, 68, 68]  : [34, 197, 94];
  const verdictBgRGBA = isPhishing ? [60, 15, 15]   : [10, 40, 20];

  doc.setFillColor(...verdictBgRGBA);
  doc.roundedRect(14, y, pageW - 28, 24, 4, 4, 'F');

  doc.setTextColor(...verdictColor);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(result.result?.toUpperCase() || 'UNKNOWN', 24, y + 14);

  doc.setFontSize(10);
  doc.setTextColor(180, 170, 210);
  doc.text(`Final Score: ${result.final_score?.toFixed(1) || '—'}%`, pageW - 24, y + 14, { align: 'right' });

  y += 34;

  /* ── SECTION HELPER ──────────────────────────────────────────── */
  const sectionTitle = (title) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(139, 92, 246);
    doc.text(title.toUpperCase(), 14, y);
    doc.setDrawColor(80, 60, 140);
    doc.setLineWidth(0.4);
    doc.line(14, y + 2, pageW - 14, y + 2);
    y += 10;
  };

  const row = (label, value, valColor = [200, 195, 230]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(100, 95, 140);
    doc.text(label, 14, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...valColor);
    const valueStr = String(value || '—');
    const wrapped  = doc.splitTextToSize(valueStr, pageW - 80);
    doc.text(wrapped, 70, y);
    y += 5 * wrapped.length + 3;
  };

  /* ── SECTION 1: EMAIL DETAILS ────────────────────────────────── */
  sectionTitle('1. Email Details');

  const wordCount = emailText ? emailText.split(/\s+/).filter(Boolean).length : 0;
  const subject   = result.extracted_meta?.subject || '(Not available)';
  const ipUsed    = result.extracted_meta?.sender_ip || senderIp || '(Not provided)';

  row('Subject:',    subject);
  row('Word Count:', wordCount ? `${wordCount} words` : '—');
  row('Sender IP:',  ipUsed);
  if (fileName) row('File:',  fileName);

  y += 4;

  /* ── SECTION 2: SCORE BREAKDOWN ──────────────────────────────── */
  sectionTitle('2. Score Breakdown');

  autoTable(doc, {
    startY: y,
    head: [['Layer', 'Score', 'Status', 'Explanation']],
    body: [
      [
        'ML Content Analysis',
        `${result.content_score?.toFixed(1)}%`,
        result.content_score > 50 ? 'PHISHING' : 'SAFE',
        result.content_score > 50
          ? 'Email content exhibits phishing patterns detected by the trained NLP model.'
          : 'Email content does not exhibit significant phishing patterns.',
      ],
      [
        'XDR Network Layer',
        `${result.network_score?.toFixed(1)}%`,
        result.network_score >= 90 ? 'BLOCKED' : result.network_score === 0 ? 'SAFE' : 'CAUTION',
        result.network_score >= 90
          ? `Sender IP matched a known threat entry in the FireHOL L1 database.`
          : result.network_score === 0
          ? 'Sender IP is on the verified safe list.'
          : 'Sender IP was not found in the threat database — unverified.',
      ],
    ],
    styles:         { fontSize: 8.5, cellPadding: 4, textColor: [200, 195, 230] },
    headStyles:     { fillColor: [30, 27, 53], textColor: [167, 139, 250], fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [25, 22, 45] },
    columnStyles:   { 0: { fontStyle: 'bold', textColor: [150, 140, 200] }, 3: { cellWidth: 75 } },
    margin:         { left: 14, right: 14 },
    theme:          'grid',
  });

  y = doc.lastAutoTable.finalY + 10;

  /* ── SECTION 3: NETWORK INTELLIGENCE ────────────────────────── */
  if (senderIp || result.ip_status) {
    sectionTitle('3. Network Intelligence');

    const statusMap = {
      blocked: ['Blocked (Threat Detected)', [239, 68, 68]],
      safe:    ['Verified Safe', [34, 197, 94]],
      unknown: ['Unknown — not in threat database', [245, 158, 11]],
    };
    const [statusLabel, statusColor] = statusMap[result.ip_status] || statusMap.unknown;

    row('IP Address:',   ipUsed);
    row('IP Status:',    statusLabel, statusColor);
    if (result.threat_type)   row('Threat Type:',   result.threat_type);
    if (result.threat_level)  row('Threat Level:',  result.threat_level);
    if (result.threat_source) row('Intelligence Source:', result.threat_source);

    y += 4;
  }

  /* ── SECTION 4: FORENSIC ALERT ───────────────────────────────── */
  if (result.forensic_alert) {
    sectionTitle('4. Forensic Alert');

    doc.setFillColor(50, 20, 20);
    const alertLines = doc.splitTextToSize(result.forensic_alert, pageW - 42);
    const boxH = alertLines.length * 5 + 10;
    doc.roundedRect(14, y, pageW - 28, boxH, 2, 2, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(252, 165, 165);
    doc.text(alertLines, 21, y + 7);
    y += boxH + 10;
  }

  /* ── SECTION 5: ANALYSIS SUMMARY ─────────────────────────────── */
  if (result.analysis) {
    const secNum = result.forensic_alert ? '5' : '4';
    sectionTitle(`${secNum}. Analysis Summary`);

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(130, 125, 170);
    const analysisLines = doc.splitTextToSize(result.analysis, pageW - 28);
    doc.text(analysisLines, 14, y);
    y += analysisLines.length * 5 + 10;
  }

  /* ── DISCLAIMER ─────────────────────────────────────────────── */
  doc.setFillColor(20, 18, 38);
  const disclaimerY = doc.internal.pageSize.getHeight() - 20;
  doc.rect(0, disclaimerY - 4, pageW, 24, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(70, 65, 100);
  doc.text(
    'This report is generated by PhishGuard AI and is for informational purposes only. It does not constitute legal or security advice.',
    14, disclaimerY + 4
  );
  doc.setTextColor(90, 85, 120);
  doc.text('PhishGuard AI  |  Automated Threat Intelligence', pageW - 14, disclaimerY + 4, { align: 'right' });

  /* ── DOWNLOAD ────────────────────────────────────────────────── */
  const safeSubject = (result.extracted_meta?.subject || subject || 'scan')
    .replace(/[^a-zA-Z0-9]/g, '_')
    .substring(0, 30);
  doc.save(`PhishGuard_Report_${safeSubject}_${Date.now()}.pdf`);
};
