export type ServiceCategoryId =
  | 'all'
  | 'manicura'
  | 'pedicura'
  | 'peinados'
  | 'pestanas'
  | 'depilacion';

export type PaymentMethod = 'Nequi' | 'Llave (Bre-B)' | 'Efectivo';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type AppRoute =
  | 'catalog'
  | 'booking'
  | 'confirmation'
  | 'admin-login'
  | 'admin-dashboard';

export interface ServiceVariant {
  id: string;
  name: string;
  subtitle?: string;
  price: number;
  durationMinutes: number;
}

export interface SalonService {
  id: string;
  name: string;
  category: Exclude<ServiceCategoryId, 'all'>;
  categoryLabel: string;
  description: string;
  variantLabel: string;
  image?: string;
  imageAlt?: string;
  active: boolean;
  variants: ServiceVariant[];
}

export interface Appointment {
  id: string;
  code: string;
  serviceId: string;
  serviceName: string;
  variantId: string;
  variantName: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  durationMinutes: number;
  price: number;
  clientName: string;
  clientPhone: string;
  paymentMethod: PaymentMethod;
  status: AppointmentStatus;
  createdAt: string;
}

export interface ScheduleBlock {
  id: string;
  date: string; // YYYY-MM-DD
  rangeLabel: string; // e.g. "10:00 AM – 1:00 PM" or "Todo el día"
  startMinutes: number;
  endMinutes: number;
  reason?: string;
}

export interface SalonSettings {
  name: string;
  tagline: string;
  address: string;
  neighborhood: string;
  phone: string;
  whatsappDigits: string;
  weekdayHours: string;
  saturdayHours: string;
  sundayHours: string;
  policyText: string;
}

export interface BookingDraft {
  serviceId: string;
  variantId: string;
  date: string; // YYYY-MM-DD
  time: string; // e.g. "10:30 AM"
  clientName: string;
  clientPhone: string;
  paymentMethod: PaymentMethod;
  step: 1 | 2 | 3 | 4 | 5;
}
