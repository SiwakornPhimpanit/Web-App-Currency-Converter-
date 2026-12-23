// Decimal arithmetic for positive amounts without floating-point rounding drift.
function decimalParts(value) {
  const text = String(value);
  const match = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) throw new Error('Invalid decimal');
  const digits = (match[1] + (match[2] || '')).replace(/^0+(?=\d)/, '');
  const scale = (match[2] || '').length - Number(match[3] || 0);
  return { integer: BigInt(digits), scale };
}
/** @param {string|number} amount @param {string|number} rate */
export function multiplyMoney(amount, rate) {
  const a = decimalParts(amount);
  const b = decimalParts(rate);
  const numerator = a.integer * b.integer;
  const shift = a.scale + b.scale - 2;
  let cents;
  if (shift <= 0) cents = numerator * 10n ** BigInt(-shift);
  else {
    const divisor = 10n ** BigInt(shift);
    cents = (numerator + divisor / 2n) / divisor;
  }
  const text = cents.toString().padStart(3, '0');
  return text.slice(0, -2) + '.' + text.slice(-2);
}

/** @param {string|number} amount */
export function isValidAmount(amount) {
  const text = String(amount);
  return /^\d{1,13}(?:\.\d{1,2})?$/.test(text) &&
    Number(text) >= 0.01 && Number(text) <= 1e12;
}
