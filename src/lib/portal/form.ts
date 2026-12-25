export function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? '').trim();
}

export function optionalStr(fd: FormData, key: string) {
  const value = str(fd, key);
  return value === '' ? null : value;
}

export function num(fd: FormData, key: string, fallback = 0) {
  const raw = str(fd, key);
  if (raw === '') return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

export function int(fd: FormData, key: string, fallback = 0) {
  return Math.trunc(num(fd, key, fallback));
}

export function checked(fd: FormData, key: string) {
  return fd.get(key) === 'on' || fd.get(key) === 'true' || fd.get(key) === '1';
}

export function boolField(fd: FormData, key: string) {
  const value = str(fd, key);
  return value === 'true' || value === 'on' || value === '1';
}

export function parseJson<T>(fd: FormData, key: string, fallback: T): T {
  const raw = str(fd, key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isUuid(value: string | null | undefined) {
  return Boolean(value) && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value));
}

export function splitList(value: string) {
  return value
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function revalidatePortal(paths: string[]) {
  return paths;
}
