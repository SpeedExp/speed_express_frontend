export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PINCODE_RE = /^\d{6}$/;
const PHONE_RE = /^(?:\+91[\s-]?)?[6-9]\d{9}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const cleaned = phone.trim().replace(/[\s\-()]/g, '');
  return PHONE_RE.test(cleaned) || /^\+?\d{10,15}$/.test(cleaned);
}

export function isValidPincode(pin: string): boolean {
  return PINCODE_RE.test(pin.trim());
}

export function validateStrongPassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Include at least one uppercase letter';
  if (!/[0-9]/.test(password)) return 'Include at least one number';
  return null;
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

export function inputErrorClass(error?: string): string {
  return error
    ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
    : '';
}
