export const qs = (val: unknown): string | undefined => {
  if (val === undefined || val === null) return undefined;
  if (Array.isArray(val)) return val.length ? String(val[0]) : undefined;
  if (typeof val === 'object') return undefined;
  return String(val);
};

export const param = (val: string | string[]): string =>
  Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
