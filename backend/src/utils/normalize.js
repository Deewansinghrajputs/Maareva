export function normalizePhone(value = '') {
  return String(value).replace(/\D/g, '');
}

export function normalizeEmail(value = '') {
  return String(value).trim().toLowerCase();
}

export function slugify(value = '') {
  return String(value)
    .normalize('NFKD')
    .toLowerCase()
    .trim()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

