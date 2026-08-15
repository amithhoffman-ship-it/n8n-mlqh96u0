/**
 * Shared configuration and Script Properties access.
 * API keys live in Script Properties (Project Settings -> Script Properties),
 * never in code.
 */

var SHEET_PROPERTY_KEY = 'SHIPMENTS_SHEET_ID';
var SHEET_NAME = 'Shipments';

var CONFIG = {
  notifyEmail: 'amit.h.hoffman@gmail.com',
  timeZone: 'Asia/Jerusalem',
  searchWindowDays: 2,
  gmailSearchQuery:
    'newer_than:2d (' +
    'tracking OR "tracking number" OR "out for delivery" OR shipped OR shipment ' +
    'OR "מספר מעקב" OR משלוח OR נשלח OR "יצא למשלוח" OR "יצא לשליח"' +
    ')',
  trackingMoreApiBase: 'https://api.trackingmore.com/v4',
  claudeApiUrl: 'https://api.anthropic.com/v1/messages',
  claudeModel: 'claude-sonnet-5',
};

function getScriptProperty_(key) {
  var value = PropertiesService.getScriptProperties().getProperty(key);
  if (!value) {
    throw new Error(
      'Missing Script Property "' + key + '". Set it under ' +
      'Project Settings -> Script Properties before running.'
    );
  }
  return value;
}

function getAnthropicApiKey_() {
  return getScriptProperty_('ANTHROPIC_API_KEY');
}

function getTrackingMoreApiKey_() {
  return getScriptProperty_('TRACKINGMORE_API_KEY');
}
