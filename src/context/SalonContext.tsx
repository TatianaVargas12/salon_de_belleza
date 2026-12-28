import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_BOOKING_DRAFT,
  INITIAL_APPOINTMENTS,
  INITIAL_BLOCKS,
  INITIAL_SERVICES,
  INITIAL_SETTINGS,
} from '../data/seedData';
import type {
  Appointment,
  AppointmentStatus,
  AppRoute,
  BookingDraft,
  SalonService,
  SalonSettings,
  ScheduleBlock,
} from '../types/salon';
import {
  generateBookingCode,
  rangesOverlap,
  timeStringToMinutes,
} from '../utils/format';

const STORAGE_KEY = 'rosa_atelier_state_v1';

interface PersistedState {
  services: SalonService[];
  appointments: Appointment[];
  blocks: ScheduleBlock[];
  settings: SalonSettings;
  isAdminAuthenticated: boolean;
  lastConfirmedId: string | null;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        services: INITIAL_SERVICES,
        appointments: INITIAL_APPOINTMENTS,
        blocks: INITIAL_BLOCKS,
        settings: INITIAL_SETTINGS,
        isAdminAuthenticated: false,
        lastConfirmedId: INITIAL_APPOINTMENTS[8]?.id ?? null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      services:
        Array.isArray(parsed.services) && parsed.services.length > 0
          ? parsed.services
          : INITIAL_SERVICES,
      appointments: Array.isArray(parsed.appointments)
        ? parsed.appointments
        : INITIAL_APPOINTMENTS,
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : INITIAL_BLOCKS,
      settings: parsed.settings
        ? { ...INITIAL_SETTINGS, ...parsed.settings }
        : INITIAL_SETTINGS,
      isAdminAuthenticated: Boolean(parsed.isAdminAuthenticated),
      lastConfirmedId: parsed.lastConfirmedId ?? null,
    };
  } catch {
    return {
      services: INITIAL_SERVICES,
      appointments: INITIAL_APPOINTMENTS,
      blocks: INITIAL_BLOCKS,
      settings: INITIAL_SETTINGS,
      isAdminAuthenticated: false,
      lastConfirmedId: INITIAL_APPOINTMENTS[8]?.id ?? null,
    };
  }
}

function hashToRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (clean === 'reservar') return 'booking';
  if (clean === 'confirmacion') return 'confirmation';
  if (clean === 'admin') return 'admin-login';
  if (clean === 'admin/dashboard') return 'admin-dashboard';
  return 'catalog';
}

function routeToHash(route: AppRoute): string {
  switch (route) {
    case 'booking':
      return '#/reservar';
    case 'confirmation':
      return '#/confirmacion';
    case 'admin-login':
      return '#/admin';
    case 'admin-dashboard':
      return '#/admin/dashboard';
    default:
      return '#/';
  }
}

interface SalonContextValue {
  route: AppRoute;
  navigate: (route: AppRoute) => void;
  services: SalonService[];
  appointments: Appointment[];
  blocks: ScheduleBlock[];
  settings: SalonSettings;
  isAdminAuthenticated: boolean;
  bookingDraft: BookingDraft;
  lastConfirmedBooking: Appointment | null;
  updateBookingDraft: (patch: Partial<BookingDraft>) => void;
  startBookingForService: (serviceId: string, variantId?: string) => void;
  submitBooking: () => { ok: boolean; appointment?: Appointment; error?: string };
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  updateAppointmentDetails: (
    id: string,
    patch: Pick<Appointment, 'date' | 'time' | 'clientName' | 'clientPhone' | 'paymentMethod'>,
  ) => void;
  saveService: (service: SalonService) => void;
  toggleServiceActive: (id: string) => void;
  addScheduleBlock: (block: Omit<ScheduleBlock, 'id'>) => void;
  removeScheduleBlock: (id: string) => void;
  findBlockConflicts: (
    date: string,
    startMinutes: number,
    endMinutes: number,
  ) => Appointment[];
  updateSettings: (patch: Partial<SalonSettings>) => void;
  loginAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
}

const SalonContext = createContext<SalonContextValue | null>(null);

export function SalonProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedState>(loadPersistedState);
  const [route, setRoute] = useState<AppRoute>(() =>
    hashToRoute(window.location.hash),
  );
  const [bookingDraft, setBookingDraft] = useState<BookingDraft>(
    DEFAULT_BOOKING_DRAFT,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [persisted]);

  useEffect(() => {
    const onHashChange = () => {
      const next = hashToRoute(window.location.hash);
      setRoute(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (message: string) => {
    setToastMessage(message);
  };

  const navigate = (nextRoute: AppRoute) => {
    const targetRoute =
      nextRoute === 'admin-dashboard' && !persisted.isAdminAuthenticated
        ? 'admin-login'
        : nextRoute;
    const nextHash = routeToHash(targetRoute);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setRoute(targetRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateBookingDraft = (patch: Partial<BookingDraft>) => {
    setBookingDraft((prev) => ({ ...prev, ...patch }));
  };

  const startBookingForService = (serviceId: string, variantId?: string) => {
    const service =
      persisted.services.find((s) => s.id === serviceId && s.active) ||
      persisted.services.find((s) => s.active);
    if (!service) return;
    const chosenVariant =
      service.variants.find((v) => v.id === variantId) || service.variants[0];
    setBookingDraft((prev) => ({
      ...prev,
      serviceId: service.id,
      variantId: chosenVariant.id,
      step: 1,
    }));
    navigate('booking');
  };

  const submitBooking = (): {
    ok: boolean;
    appointment?: Appointment;
    error?: string;
  } => {
    const service = persisted.services.find((s) => s.id === bookingDraft.serviceId);
    const variant =
      service?.variants.find((v) => v.id === bookingDraft.variantId) ??
      service?.variants[0];

    if (!service || !variant) {
      return { ok: false, error: 'Selecciona un servicio válido.' };
    }

    const startMin = timeStringToMinutes(bookingDraft.time);
    const endMin = startMin + variant.durationMinutes;

    const blockedConflict = persisted.blocks.some(
      (b) =>
        b.date === bookingDraft.date &&
        rangesOverlap(startMin, endMin, b.startMinutes, b.endMinutes),
    );
    if (blockedConflict) {
      return {
        ok: false,
        error: 'Este horario acaba de ser bloqueado. Selecciona otra opción.',
      };
    }

    const newAppointment: Appointment = {
      id: `apt-${Date.now()}`,
      code: generateBookingCode(),
      serviceId: service.id,
      serviceName: service.name,
      variantId: variant.id,
      variantName: variant.name,
      date: bookingDraft.date,
      time: bookingDraft.time,
      durationMinutes: variant.durationMinutes,
      price: variant.price,
      clientName: bookingDraft.clientName.trim(),
      clientPhone: bookingDraft.clientPhone.trim(),
      paymentMethod: bookingDraft.paymentMethod,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
    };

    setPersisted((prev) => ({
      ...prev,
      appointments: [newAppointment, ...prev.appointments],
      lastConfirmedId: newAppointment.id,
    }));

    return { ok: true, appointment: newAppointment };
  };

  const updateAppointmentStatus = (id: string, status: AppointmentStatus) => {
    setPersisted((prev) => ({
      ...prev,
      appointments: prev.appointments.map((apt) =>
        apt.id === id ? { ...apt, status } : apt,
      ),
    }));
    const labels: Record<AppointmentStatus, string> = {
      pending: 'Cita marcada como pendiente',
      confirmed: 'Cita confirmada correctamente',
      completed: 'Cita marcada como completada',
      cancelled: 'Cita cancelada y horario liberado',
    };
    showToast(labels[status]);
  };

  const updateAppointmentDetails = (
    id: string,
    patch: Pick<
      Appointment,
      'date' | 'time' | 'clientName' | 'clientPhone' | 'paymentMethod'
    >,
  ) => {
    setPersisted((prev) => ({
      ...prev,
      appointments: prev.appointments.map((apt) =>
        apt.id === id ? { ...apt, ...patch } : apt,
      ),
    }));
    showToast('Cita actualizada correctamente');
  };

  const saveService = (service: SalonService) => {
    setPersisted((prev) => {
      const exists = prev.services.some((s) => s.id === service.id);
      return {
        ...prev,
        services: exists
          ? prev.services.map((s) => (s.id === service.id ? service : s))
          : [...prev.services, service],
      };
    });
    showToast('Servicio guardado en el catálogo');
  };

  const toggleServiceActive = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      services: prev.services.map((s) =>
        s.id === id ? { ...s, active: !s.active } : s,
      ),
    }));
  };

  const findBlockConflicts = (
    date: string,
    startMinutes: number,
    endMinutes: number,
  ): Appointment[] => {
    return persisted.appointments.filter((apt) => {
      if (apt.date !== date || apt.status === 'cancelled') return false;
      const aptStart = timeStringToMinutes(apt.time);
      const aptEnd = aptStart + apt.durationMinutes;
      return rangesOverlap(startMinutes, endMinutes, aptStart, aptEnd);
    });
  };

  const addScheduleBlock = (block: Omit<ScheduleBlock, 'id'>) => {
    const newBlock: ScheduleBlock = { ...block, id: `blk-${Date.now()}` };
    setPersisted((prev) => ({
      ...prev,
      blocks: [newBlock, ...prev.blocks],
    }));
    showToast('Bloqueo horario aplicado');
  };

  const removeScheduleBlock = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== id),
    }));
    showToast('Bloqueo eliminado');
  };

  const updateSettings = (patch: Partial<SalonSettings>) => {
    setPersisted((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
    showToast('Configuración del salón guardada');
  };

  const loginAdmin = (
    email: string,
    password: string,
  ): { ok: boolean; error?: string } => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    if (!cleanEmail || !cleanEmail.includes('@') || cleanPass.length < 4) {
      return {
        ok: false,
        error:
          'El correo o la contraseña no coinciden. Verifica tus datos e inténtalo de nuevo.',
      };
    }
    setPersisted((prev) => ({ ...prev, isAdminAuthenticated: true }));
    return { ok: true };
  };

  const logoutAdmin = () => {
    setPersisted((prev) => ({ ...prev, isAdminAuthenticated: false }));
    navigate('admin-login');
  };

  const lastConfirmedBooking =
    persisted.appointments.find((a) => a.id === persisted.lastConfirmedId) ??
    null;

  return (
    <SalonContext.Provider
      value={{
        route,
        navigate,
        services: persisted.services,
        appointments: persisted.appointments,
        blocks: persisted.blocks,
        settings: persisted.settings,
        isAdminAuthenticated: persisted.isAdminAuthenticated,
        bookingDraft,
        lastConfirmedBooking,
        updateBookingDraft,
        startBookingForService,
        submitBooking,
        updateAppointmentStatus,
        updateAppointmentDetails,
        saveService,
        toggleServiceActive,
        addScheduleBlock,
        removeScheduleBlock,
        findBlockConflicts,
        updateSettings,
        loginAdmin,
        logoutAdmin,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </SalonContext.Provider>
  );
}

export function useSalon(): SalonContextValue {
  const ctx = useContext(SalonContext);
  if (!ctx) {
    throw new Error('useSalon must be used inside SalonProvider');
  }
  return ctx;
}
