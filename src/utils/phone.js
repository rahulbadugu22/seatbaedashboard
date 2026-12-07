export function extractIndiaDigits(raw = '') {
  const str = String(raw || '').trim();
  const withoutPrefix = str.startsWith('+91') ? str.slice(3) : str;
  const digits = withoutPrefix.replace(/\D/g, '');
  // If user pasted 91xxxxxxxxxx (12 digits starting with 91), keep the 10-digit mobile part
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2, 12);
  }
  return digits.slice(0, 10);
}

export function isValidIndia10Digits(digits) {
  return /^\d{10}$/.test(digits);
}

export function formatIndiaPhone(digits) {
  return `+91 ${digits}`;
}

export function handleNumericKeyDown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1 && !/^\d$/.test(e.key)) {
    e.preventDefault();
  }
}
