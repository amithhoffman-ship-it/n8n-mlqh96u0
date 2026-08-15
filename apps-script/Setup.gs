/**
 * One-time setup helpers. Run these manually from the Apps Script editor
 * (select the function in the toolbar dropdown and click Run) after
 * setting the Script Properties described in the README.
 */

/**
 * Sanity-checks that API keys are set and the shipments spreadsheet can be
 * created/opened. Run this first and check the execution log (View -> Logs).
 */
function checkSetup() {
  var issues = [];

  try {
    getAnthropicApiKey_();
  } catch (e) {
    issues.push(e.message);
  }
  try {
    getTrackingMoreApiKey_();
  } catch (e) {
    issues.push(e.message);
  }
  try {
    var ss = getSpreadsheet_();
    Logger.log('Shipments spreadsheet: %s', ss.getUrl());
  } catch (e) {
    issues.push('Could not create/open the shipments spreadsheet: ' + e.message);
  }

  if (issues.length) {
    Logger.log('Setup issues found:\n- %s', issues.join('\n- '));
  } else {
    Logger.log('Setup looks good. You can now run setupDailyTrigger() and/or dailyShipmentCheck().');
  }
}

/**
 * Installs the daily time-based trigger for dailyShipmentCheck(). Safe to
 * run more than once — existing triggers for the same function are removed
 * first so it never runs twice a day.
 */
function setupDailyTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === 'dailyShipmentCheck') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  ScriptApp.newTrigger('dailyShipmentCheck')
    .timeBased()
    .everyDays(1)
    .atHour(8)
    .create();

  Logger.log(
    'Daily trigger installed: dailyShipmentCheck() will run once a day around 08:00 (%s).',
    CONFIG.timeZone
  );
}
