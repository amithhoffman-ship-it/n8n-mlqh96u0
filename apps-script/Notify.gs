/**
 * Builds the Hebrew HTML content for the daily summary email.
 */

function escapeHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatDateHe_(date) {
  if (!date) return '';
  return Utilities.formatDate(new Date(date), CONFIG.timeZone || 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
}

function buildSummarySubject_(activeCount, deliveredTodayCount) {
  if (deliveredTodayCount > 0) {
    return 'עדכון משלוחים: ' + activeCount + ' פעילים, ' + deliveredTodayCount + ' נמסרו היום 🎉';
  }
  return 'עדכון משלוחים: ' + activeCount + ' משלוחים פעילים';
}

function buildShipmentsTable_(shipments) {
  if (!shipments.length) {
    return '<p style="color:#666;">אין משלוחים בקטגוריה זו.</p>';
  }

  var rows = shipments.map(function (s) {
    return (
      '<tr>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;">' + escapeHtml_(s.carrier) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;">' + escapeHtml_(s.merchant) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;font-family:monospace;">' + escapeHtml_(s.trackingNumber) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;">' + escapeHtml_(s.status) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;">' + escapeHtml_(s.location) + '</td>' +
      '<td style="padding:8px;border-bottom:1px solid #eee;color:#888;font-size:12px;">' + formatDateHe_(s.lastChecked) + '</td>' +
      '</tr>'
    );
  }).join('');

  return (
    '<table dir="rtl" style="width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;">' +
    '<thead><tr style="background:#f5f5f5;text-align:right;">' +
    '<th style="padding:8px;">חברת שילוח</th>' +
    '<th style="padding:8px;">חנות</th>' +
    '<th style="padding:8px;">מספר מעקב</th>' +
    '<th style="padding:8px;">סטטוס</th>' +
    '<th style="padding:8px;">מיקום אחרון</th>' +
    '<th style="padding:8px;">עודכן</th>' +
    '</tr></thead><tbody>' + rows + '</tbody></table>'
  );
}

/**
 * activeShipments / deliveredToday: arrays of shipment row objects
 * (see State.gs SHIPMENTS_HEADERS_).
 */
function buildSummaryEmailHtml_(activeShipments, deliveredToday) {
  var dateLabel = formatDateHe_(new Date());

  var html =
    '<div dir="rtl" style="font-family:Arial,sans-serif;color:#222;">' +
    '<h2>סוכן מעקב משלוחים — עדכון ' + dateLabel + '</h2>';

  if (deliveredToday.length) {
    html +=
      '<h3 style="color:#1a7f37;">🎉 נמסרו היום (' + deliveredToday.length + ')</h3>' +
      buildShipmentsTable_(deliveredToday);
  }

  html +=
    '<h3>📦 משלוחים בדרך (' + activeShipments.length + ')</h3>' +
    buildShipmentsTable_(activeShipments) +
    '<p style="color:#999;font-size:12px;margin-top:24px;">מייל אוטומטי מסוכן מעקב המשלוחים.</p>' +
    '</div>';

  return html;
}
