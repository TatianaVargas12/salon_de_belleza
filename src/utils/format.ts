const MONTH_NAMES_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const MONTH_NAMES_LONG = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const DAY_NAMES_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAY_NAMES_LONG = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function formatCOP(amount: number): string {
  return '$' + Math.round(amount).toLocaleString('es-CO');
}

export function parseISODate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatDateShort(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return `${dt.getDate()} ${MONTH_NAMES_SHORT[dt.getMonth()]}`;
}

export function formatDateWithWeekday(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return `${DAY_NAMES_SHORT[dt.getDay()]} ${dt.getDate()} ${MONTH_NAMES_SHORT[dt.getMonth()]}`;
}

export function formatDateReceipt(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return `${DAY_NAMES_SHORT[dt.getDay()]}, ${dt.getDate()} ${MONTH_NAMES_SHORT[dt.getMonth()]} ${dt.getFullYear()}`;
}

export function formatDateHeaderLong(dateStr: string): string {
  const dt = parseISODate(dateStr);
  return `${DAY_NAMES_LONG[dt.getDay()]}, ${dt.getDate()} de ${MONTH_NAMES_LONG[dt.getMonth()]} de ${dt.getFullYear()}`;
}

export function timeStringToMinutes(timeStr: string): number {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3].toUpperCase();
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

export function rangesOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && startB < endA;
}

export function cleanPhoneDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function generateBookingCode(): string {
  const num = Math.floor(2900 + Math.random() * 6999);
  return `RA-${num}`;
}

export function buildWhatsAppUrl(whatsappDigits: string, message: string): string {
  const cleanDigits = whatsappDigits.replace(/\D/g, '');
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

export const BLOCK_RANGE_OPTIONS: Array<{
  label: string;
  startMinutes: number;
  endMinutes: number;
}> = [
  { label: '10:00 AM – 1:00 PM', startMinutes: 600, endMinutes: 780 },
  { label: '2:00 PM – 5:00 PM', startMinutes: 840, endMinutes: 1020 },
  { label: '9:00 AM – 12:00 PM', startMinutes: 540, endMinutes: 720 },
  { label: 'Todo el día', startMinutes: 0, endMinutes: 1440 },
];
