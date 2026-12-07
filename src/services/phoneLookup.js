const { parsePhoneNumberFromString } = require('libphonenumber-js/max');

class PhoneValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PhoneValidationError';
  }
}

function lookupPhoneNumber(phone) {
  if (typeof phone !== 'string' || phone.length === 0) {
    throw new PhoneValidationError('phone must be a non-empty string');
  }

  if (!/^\+?\d+$/.test(phone)) {
    throw new PhoneValidationError('phone must contain only digits with an optional leading "+"');
  }

  const normalized = phone.startsWith('+') ? phone : `+${phone}`;
  const parsed = parsePhoneNumberFromString(normalized, { extract: false });

  if (!parsed || !parsed.isValid()) {
    throw new PhoneValidationError('Invalid international phone number');
  }

  return {
    phone_data: {
      success: true,
      countryCode: String(parsed.countryCallingCode),
      country: parsed.country || null,
      nationalNumber: String(parsed.nationalNumber),
      fullNumber: parsed.number,
      internationalFormat: parsed.formatInternational(),
    },
  };
}

module.exports = {
  PhoneValidationError,
  lookupPhoneNumber,
};
