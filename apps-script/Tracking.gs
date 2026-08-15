/**
 * TrackingMore v4 API client (https://api.trackingmore.com/v4).
 *
 * Note: TrackingMore's own docs are not reachable from this environment,
 * so response parsing here is defensive (tries several known field names).
 * On first real run, check the Apps Script execution log (Logger) for the
 * raw response of a couple of trackings and adjust parseTrackingResult_()
 * if a field name doesn't match your account's API version.
 */

var TRACKINGMORE_HEADERS_ = function () {
  return {
    'Content-Type': 'application/json',
    'Tracking-Api-Key': getTrackingMoreApiKey_(),
  };
};

function trackingMoreRequest_(path, method, payload) {
  var options = {
    method: method,
    headers: TRACKINGMORE_HEADERS_(),
    muteHttpExceptions: true,
  };
  if (payload) {
    options.payload = JSON.stringify(payload);
  }
  var response = UrlFetchApp.fetch(CONFIG.trackingMoreApiBase + path, options);
  var code = response.getResponseCode();
  var body = {};
  try {
    body = JSON.parse(response.getContentText());
  } catch (e) {
    Logger.log('TrackingMore: non-JSON response from %s: %s', path, response.getContentText());
  }
  return { code: code, body: body };
}

/**
 * Tries to auto-detect the TrackingMore courier code for a tracking number.
 * Returns a courier_code string, or null if it couldn't be determined.
 */
function detectCourierCode_(trackingNumber) {
  var result = trackingMoreRequest_('/couriers/detect', 'post', {
    tracking_number: trackingNumber,
  });
  var candidates = result.body && result.body.data;
  if (!candidates || !candidates.length) return null;
  return candidates[0].courier_code || null;
}

/**
 * Registers a tracking number with TrackingMore. In v4, create also returns
 * the current status (create = create & get), so the returned parsed result
 * can usually be used directly.
 * Returns a parsed tracking result (see parseTrackingResult_), or null if
 * registration failed for a reason other than "already exists".
 */
function registerTracking_(trackingNumber, courierCode) {
  var result = trackingMoreRequest_('/trackings/create', 'post', {
    tracking_number: trackingNumber,
    courier_code: courierCode,
  });

  if (result.code === 200 && result.body.data) {
    var item = Array.isArray(result.body.data) ? result.body.data[0] : result.body.data;
    return parseTrackingResult_(item);
  }

  // Already registered (or a similar 4xx) -> fall back to a plain "get".
  Logger.log(
    'TrackingMore create() for %s/%s returned %s: %s',
    courierCode, trackingNumber, result.code, JSON.stringify(result.body)
  );
  return getTrackingStatus_(trackingNumber, courierCode);
}

/**
 * Fetches the current status for an already-registered tracking number.
 * Returns a parsed tracking result, or null if not found / on error.
 */
function getTrackingStatus_(trackingNumber, courierCode) {
  var query = '?tracking_numbers=' + encodeURIComponent(trackingNumber);
  if (courierCode) {
    query += '&courier_code=' + encodeURIComponent(courierCode);
  }
  var result = trackingMoreRequest_('/trackings/get' + query, 'get', null);

  if (result.code !== 200 || !result.body.data) {
    Logger.log(
      'TrackingMore get() for %s/%s returned %s: %s',
      courierCode, trackingNumber, result.code, JSON.stringify(result.body)
    );
    return null;
  }

  var list = Array.isArray(result.body.data) ? result.body.data : [result.body.data];
  return list.length ? parseTrackingResult_(list[0]) : null;
}

/**
 * Normalizes a TrackingMore tracking object into { status, location, delivered }.
 */
function parseTrackingResult_(item) {
  if (!item) return null;

  var rawStatus = item.delivery_status || item.status || 'pending';
  var delivered = String(rawStatus).toLowerCase().indexOf('delivered') !== -1;

  var latestEvent = null;
  var trackInfo =
    (item.origin_info && item.origin_info.trackinfo) ||
    (item.destination_info && item.destination_info.trackinfo) ||
    item.trackinfo;
  if (trackInfo && trackInfo.length) {
    latestEvent = trackInfo[0];
  }

  var location = '';
  if (latestEvent) {
    location = latestEvent.location || latestEvent.StatusDescription || latestEvent.checkpoint_delivery_status || '';
  }
  if (!location) {
    location = [item.origin_city, item.origin_state, item.origin_country].filter(Boolean).join(', ');
  }

  return {
    status: rawStatus,
    location: location,
    delivered: delivered,
  };
}
