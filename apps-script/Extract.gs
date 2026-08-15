/**
 * Uses the Claude API to pull structured shipment data out of an email's
 * free-text body. Handles varying formats across carriers/merchants.
 */

var SHIPMENT_TOOL_ = {
  name: 'record_shipments',
  description:
    'Records the shipments (if any) described in this email. If the email ' +
    'is not actually a shipping/tracking notification, return an empty array.',
  input_schema: {
    type: 'object',
    properties: {
      shipments: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            carrier: {
              type: 'string',
              description: 'Shipping carrier name, e.g. "Israel Post", "DHL", "FedEx", "UPS".',
            },
            trackingNumber: {
              type: 'string',
              description: 'The tracking / waybill number for this shipment.',
            },
            merchant: {
              type: 'string',
              description: 'The store or sender the package is coming from, if identifiable.',
            },
            orderRef: {
              type: 'string',
              description: 'Order/reference number mentioned in the email, if any.',
            },
          },
          required: ['carrier', 'trackingNumber'],
        },
      },
    },
    required: ['shipments'],
  },
};

/**
 * Returns an array of { carrier, trackingNumber, merchant, orderRef }
 * extracted from the given email object ({ subject, from, date, body }).
 * Returns [] if the email is not a shipment notification, or on API error.
 */
function extractShipmentsFromEmail_(email) {
  var prompt =
    'Email metadata:\n' +
    'From: ' + email.from + '\n' +
    'Subject: ' + email.subject + '\n\n' +
    'Email body:\n' + email.body;

  var payload = {
    model: CONFIG.claudeModel,
    max_tokens: 1024,
    tools: [SHIPMENT_TOOL_],
    tool_choice: { type: 'tool', name: 'record_shipments' },
    messages: [{ role: 'user', content: prompt }],
  };

  var response = UrlFetchApp.fetch(CONFIG.claudeApiUrl, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-api-key': getAnthropicApiKey_(),
      'anthropic-version': '2023-06-01',
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  if (response.getResponseCode() !== 200) {
    Logger.log(
      'Claude API error (%s) for email "%s": %s',
      response.getResponseCode(), email.subject, response.getContentText()
    );
    return [];
  }

  var body = JSON.parse(response.getContentText());
  var toolBlock = (body.content || []).filter(function (block) {
    return block.type === 'tool_use' && block.name === 'record_shipments';
  })[0];

  if (!toolBlock || !toolBlock.input || !toolBlock.input.shipments) {
    return [];
  }

  return toolBlock.input.shipments.filter(function (s) {
    return s.trackingNumber && s.carrier;
  });
}
