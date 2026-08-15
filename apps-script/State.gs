/**
 * Google Sheet-backed state store for tracked shipments and processed emails.
 * The spreadsheet is created on first run and its ID is cached in
 * Script Properties (SHEET_PROPERTY_KEY).
 */

var PROCESSED_EMAILS_SHEET_NAME = 'ProcessedEmails';
var SHIPMENTS_HEADERS_ = [
  'trackingNumber', 'carrier', 'courierCode', 'merchant', 'orderRef',
  'status', 'location', 'delivered', 'firstSeen', 'lastChecked', 'deliveredDate',
];
var PROCESSED_EMAILS_HEADERS_ = ['emailId', 'processedAt'];

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty(SHEET_PROPERTY_KEY);

  if (id) {
    try {
      return SpreadsheetApp.openById(id);
    } catch (e) {
      Logger.log('Stored spreadsheet id (%s) is no longer valid, creating a new one.', id);
    }
  }

  var ss = SpreadsheetApp.create('מעקב משלוחים - Shipment Tracker');
  props.setProperty(SHEET_PROPERTY_KEY, ss.getId());

  var shipmentsSheet = ss.getSheets()[0];
  shipmentsSheet.setName(SHEET_NAME);
  shipmentsSheet.appendRow(SHIPMENTS_HEADERS_);
  shipmentsSheet.setFrozenRows(1);

  var processedSheet = ss.insertSheet(PROCESSED_EMAILS_SHEET_NAME);
  processedSheet.appendRow(PROCESSED_EMAILS_HEADERS_);
  processedSheet.setFrozenRows(1);

  Logger.log('Created new shipments spreadsheet: %s', ss.getUrl());
  return ss;
}

function getShipmentsSheet_() {
  var ss = getSpreadsheet_();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function getProcessedEmailsSheet_() {
  var ss = getSpreadsheet_();
  return ss.getSheetByName(PROCESSED_EMAILS_SHEET_NAME) || ss.insertSheet(PROCESSED_EMAILS_SHEET_NAME);
}

function rowsAsObjects_(sheet) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  return values.slice(1).map(function (row, idx) {
    var obj = { _row: idx + 2 };
    headers.forEach(function (h, i) {
      obj[h] = row[i];
    });
    return obj;
  });
}

function findShipmentRow_(sheet, trackingNumber) {
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) {
    if (String(data[i][0]) === String(trackingNumber)) return i + 1;
  }
  return -1;
}

/** Returns true when the given Gmail message id was already processed. */
function isEmailProcessed_(emailId) {
  var sheet = getProcessedEmailsSheet_();
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  return ids.some(function (row) {
    return String(row[0]) === String(emailId);
  });
}

function markEmailProcessed_(emailId) {
  getProcessedEmailsSheet_().appendRow([emailId, new Date()]);
}

/**
 * Adds a newly-discovered shipment if its trackingNumber isn't already
 * tracked. Returns true if a new row was added.
 */
function upsertNewShipment_(shipment) {
  var sheet = getShipmentsSheet_();
  if (findShipmentRow_(sheet, shipment.trackingNumber) !== -1) return false;

  sheet.appendRow([
    shipment.trackingNumber,
    shipment.carrier || '',
    shipment.courierCode || '',
    shipment.merchant || '',
    shipment.orderRef || '',
    'pending',
    '',
    false,
    new Date(),
    '',
    '',
  ]);
  return true;
}

function setCourierCode_(trackingNumber, courierCode) {
  var sheet = getShipmentsSheet_();
  var row = findShipmentRow_(sheet, trackingNumber);
  if (row !== -1) sheet.getRange(row, 3).setValue(courierCode);
}

function updateShipmentStatus_(trackingNumber, statusInfo) {
  var sheet = getShipmentsSheet_();
  var row = findShipmentRow_(sheet, trackingNumber);
  if (row === -1) return;

  var now = new Date();
  sheet.getRange(row, 6).setValue(statusInfo.status);
  sheet.getRange(row, 7).setValue(statusInfo.location);
  sheet.getRange(row, 8).setValue(statusInfo.delivered);
  sheet.getRange(row, 10).setValue(now);

  if (statusInfo.delivered) {
    var deliveredCell = sheet.getRange(row, 11);
    if (!deliveredCell.getValue()) deliveredCell.setValue(now);
  }
}

function getAllShipments_() {
  return rowsAsObjects_(getShipmentsSheet_());
}

function getActiveShipments_() {
  return getAllShipments_().filter(function (s) {
    return s.delivered !== true;
  });
}
