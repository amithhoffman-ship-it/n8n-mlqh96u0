/**
 * Gmail search and plain-text extraction for candidate shipment emails.
 */

/**
 * Returns an array of { id, subject, from, date, body } for messages
 * matching CONFIG.gmailSearchQuery within the configured window.
 */
function getCandidateShipmentEmails_() {
  var threads = GmailApp.search(CONFIG.gmailSearchQuery, 0, 50);
  var messages = [];

  threads.forEach(function (thread) {
    thread.getMessages().forEach(function (message) {
      messages.push({
        id: message.getId(),
        subject: message.getSubject(),
        from: message.getFrom(),
        date: message.getDate(),
        body: truncate_(message.getPlainBody(), 6000),
      });
    });
  });

  return messages;
}

function truncate_(text, maxLength) {
  if (!text) return '';
  return text.length > maxLength ? text.substring(0, maxLength) : text;
}

/**
 * Sends the daily summary email to CONFIG.notifyEmail.
 */
function sendSummaryEmail_(subject, htmlBody) {
  GmailApp.sendEmail(CONFIG.notifyEmail, subject, '', {
    htmlBody: htmlBody,
    name: 'סוכן מעקב משלוחים',
  });
}
