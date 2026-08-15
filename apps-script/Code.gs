/**
 * Main orchestration. This is the function the daily trigger calls
 * (see Setup.gs -> setupDailyTrigger).
 */
function dailyShipmentCheck() {
  Logger.log('Starting daily shipment check...');

  var emails = getCandidateShipmentEmails_();
  var newShipmentsCount = 0;

  emails.forEach(function (email) {
    if (isEmailProcessed_(email.id)) return;

    var shipments = [];
    try {
      shipments = extractShipmentsFromEmail_(email);
    } catch (e) {
      Logger.log('Extraction failed for email "%s": %s', email.subject, e);
    }

    shipments.forEach(function (shipment) {
      if (upsertNewShipment_(shipment)) newShipmentsCount++;
    });

    markEmailProcessed_(email.id);
  });

  Logger.log('%s new shipment(s) discovered from %s candidate email(s).', newShipmentsCount, emails.length);

  var deliveredToday = [];
  getActiveShipments_().forEach(function (shipment) {
    var courierCode = shipment.courierCode;

    if (!courierCode) {
      courierCode = detectCourierCode_(shipment.trackingNumber);
      if (courierCode) {
        setCourierCode_(shipment.trackingNumber, courierCode);
      } else {
        updateShipmentStatus_(shipment.trackingNumber, {
          status: 'לא זוהה מוביל אוטומטית',
          location: '',
          delivered: false,
        });
        return; // don't call the tracking API without a valid courier code
      }
    }

    var result;
    try {
      result = shipment.status === 'pending'
        ? registerTracking_(shipment.trackingNumber, courierCode)
        : getTrackingStatus_(shipment.trackingNumber, courierCode);
    } catch (e) {
      Logger.log('Tracking lookup failed for %s: %s', shipment.trackingNumber, e);
      result = null;
    }

    if (!result) return;

    updateShipmentStatus_(shipment.trackingNumber, result);
    if (result.delivered) {
      shipment.status = result.status;
      shipment.location = result.location;
      deliveredToday.push(shipment);
    }
  });

  var finalActive = getActiveShipments_();
  var subject = buildSummarySubject_(finalActive.length, deliveredToday.length);
  var html = buildSummaryEmailHtml_(finalActive, deliveredToday);
  sendSummaryEmail_(subject, html);

  Logger.log(
    'Daily shipment check complete. Active: %s, delivered today: %s.',
    finalActive.length, deliveredToday.length
  );
}
