import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarX,
  CheckCircle2,
  KeyRound,
  Loader2,
  Smartphone,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  BASE_TIME_SLOTS,
  CALENDAR_DAYS,
  STATIC_OCCUPIED_SLOTS,
} from '../data/seedData';
import type { PaymentMethod } from '../types/salon';
import {
  cleanPhoneDigits,
  formatCOP,
  formatDateShort,
  formatDateWithWeekday,
  rangesOverlap,
  timeStringToMinutes,
} from '../utils/format';

const STEP_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Paso 1 de 5 · Servicio',
  2: 'Paso 2 de 5 · Fecha y hora',
  3: 'Paso 3 de 5 · Tus datos',
  4: 'Paso 4 de 5 · Método de pago',
  5: 'Paso 5 de 5 · Confirmar',
};

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  description: string;
  icon: typeof Smartphone;
}> = [
  {
    value: 'Nequi',
    description: 'Transferencia rápida al celular del salón',
    icon: Smartphone,
  },
  {
    value: 'Llave (Bre-B)',
    description: 'Pago inmediato interbancario con llave',
    icon: KeyRound,
  },
  {
    value: 'Efectivo',
    description: 'Pagas directamente en el salón al finalizar',
    icon: Banknote,
  },
];

export function BookingFlowPage() {
  const {
    services,
    blocks,
    appointments,
    bookingDraft,
    updateBookingDraft,
    submitBooking,
    navigate,
  } = useSalon();

  const activeServices = useMemo(
    () => services.filter((s) => s.active),
    [services],
  );

  const selectedService =
    activeServices.find((s) => s.id === bookingDraft.serviceId) ??
    activeServices[0];

  const selectedVariant =
    selectedService?.variants.find((v) => v.id === bookingDraft.variantId) ??
    selectedService?.variants[0];

  const [nameError, setNameError] = useState(false);
  const [phoneError, setPhoneError] = useState(false);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const step = bookingDraft.step;

  const selectedDayInfo = CALENDAR_DAYS.find((d) => d.date === bookingDraft.date);

  const slotStatuses = useMemo(() => {
    const duration = selectedVariant?.durationMinutes ?? 60;
    const isFullDay = Boolean(selectedDayInfo?.isFullDemo);
    const staticOccupied = STATIC_OCCUPIED_SLOTS[bookingDraft.date] ?? [];

    return BASE_TIME_SLOTS.map((slotTime) => {
      const startMin = timeStringToMinutes(slotTime);
      const endMin = startMin + duration;

      const blockedByAdmin = blocks.some(
        (b) =>
          b.date === bookingDraft.date &&
          rangesOverlap(startMin, endMin, b.startMinutes, b.endMinutes),
      );
      const occupiedByAppt = appointments.some((apt) => {
        if (
          apt.id === 'apt-9' ||
          apt.date !== bookingDraft.date ||
          apt.status === 'cancelled'
        ) {
          return false;
        }
        const aStart = timeStringToMinutes(apt.time);
        const aEnd = aStart + apt.durationMinutes;
        return rangesOverlap(startMin, endMin, aStart, aEnd);
      });

      const disabled =
        isFullDay ||
        staticOccupied.includes(slotTime) ||
        blockedByAdmin ||
        occupiedByAppt;

      return { time: slotTime, disabled };
    });
  }, [
    appointments,
    blocks,
    bookingDraft.date,
    selectedDayInfo?.isFullDemo,
    selectedVariant?.durationMinutes,
  ]);

  const noSlotsAvailable =
    Boolean(selectedDayInfo?.isFullDemo) ||
    slotStatuses.every((s) => s.disabled);

  const goToStep = (next: 1 | 2 | 3 | 4 | 5) => {
    setConflictAlert(null);
    updateBookingDraft({ step: next });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    if (step === 1) {
      navigate('catalog');
    } else {
      goToStep((step - 1) as 1 | 2 | 3 | 4 | 5);
    }
  };

  const handleValidateStep3 = () => {
    const validName = bookingDraft.clientName.trim().length >= 2;
    const validPhone = cleanPhoneDigits(bookingDraft.clientPhone).length >= 10;
    setNameError(!validName);
    setPhoneError(!validPhone);
    if (validName && validPhone) {
      goToStep(4);
    }
  };

  const handleConfirm = () => {
    if (isConfirming) return;
    setIsConfirming(true);
    setConflictAlert(null);
    window.setTimeout(() => {
      const result = submitBooking();
      setIsConfirming(false);
      if (result.ok) {
        navigate('confirmation');
      } else {
        setConflictAlert(
          result.error ??
            'Este horario acaba de ser reservado. Selecciona otra opción.',
        );
      }
    }, 650);
  };

  if (!selectedService || !selectedVariant) {
    return (
      <div className="min-h-screen bg-light-surface flex flex-col items-center justify-center p-page-margin gap-gutter-md">
        <p className="font-headline text-title-lg font-bold text-light-on-surface">
          No hay servicios disponibles en este momento
        </p>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="min-h-[44px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary font-label text-label-md font-semibold"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Task Flow Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-lg mx-auto px-page-margin py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <button
            type="button"
            onClick={handleBack}
            aria-label={step === 1 ? 'Volver al catálogo' : `Volver al paso ${step - 1}`}
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </button>
          <div className="flex flex-col items-center text-center">
            <span className="font-body text-title-md font-semibold text-light-on-surface">
              Reservar cita
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {STEP_LABELS[step]}
            </span>
          </div>
          <span className="w-10 shrink-0" aria-hidden="true" />
        </div>

        {/* Step Pills */}
        <div className="max-w-lg mx-auto px-page-margin pb-gutter-sm grid grid-cols-5 gap-gutter-xs">
          {([1, 2, 3, 4, 5] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                if (s <= step || s <= 3) goToStep(s);
              }}
              aria-label={`Paso ${s}`}
              className={`h-2 rounded-full transition-colors duration-150 cursor-pointer ${
                s <= step
                  ? 'bg-light-primary'
                  : 'bg-light-surface-container-high hover:bg-light-outline-variant'
              }`}
            />
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-lg w-full mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {/* PASO 1: Servicio y Opción */}
        {step === 1 && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
                1. Confirma tu servicio
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Calculamos duración y precio exactos antes de buscar tu horario.
              </p>
            </div>

            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md shadow-sm">
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-sm font-semibold text-light-secondary">
                    {selectedService.categoryLabel}
                  </span>
                  <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                    {selectedService.name}
                  </h2>
                </div>
                <span className="font-headline text-title-lg font-bold text-light-secondary tabular-nums shrink-0">
                  {formatCOP(selectedVariant.price)}
                </span>
              </div>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Cambiar servicio
                </span>
                <select
                  value={selectedService.id}
                  onChange={(e) => {
                    const nextSrv = activeServices.find(
                      (srv) => srv.id === e.target.value,
                    );
                    if (nextSrv) {
                      updateBookingDraft({
                        serviceId: nextSrv.id,
                        variantId: nextSrv.variants[0].id,
                      });
                    }
                  }}
                  className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container"
                >
                  {activeServices.map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.name} ({srv.categoryLabel})
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-gutter-sm">
                <span className="font-label text-label-md font-semibold text-light-on-surface">
                  Elige una opción
                </span>

                {selectedService.variants.map((variant) => {
                  const checked = variant.id === selectedVariant.id;
                  return (
                    <label
                      key={variant.id}
                      className={`flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md cursor-pointer transition-colors duration-150 ${
                        checked
                          ? 'border-2 border-light-secondary bg-light-primary-container'
                          : 'border border-light-outline-variant bg-light-surface-container-low hover:border-light-secondary'
                      }`}
                    >
                      <div className="flex items-center gap-gutter-sm">
                        <input
                          type="radio"
                          name="service_opt"
                          value={variant.id}
                          checked={checked}
                          onChange={() =>
                            updateBookingDraft({ variantId: variant.id })
                          }
                          className="w-4 h-4 accent-light-secondary focus:ring-light-primary shrink-0"
                        />
                        <div className="flex flex-col">
                          <span className="font-body text-title-md font-semibold text-light-on-surface">
                            {variant.name}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            <span className="tabular-nums">
                              {variant.durationMinutes} min
                            </span>
                            {variant.subtitle ? ` · ${variant.subtitle}` : ''}
                          </span>
                        </div>
                      </div>
                      <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums shrink-0">
                        {formatCOP(variant.price)}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Duración total reservada
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums">
                  {selectedVariant.durationMinutes} min
                </span>
              </div>
            </article>

            <button
              type="button"
              onClick={() => goToStep(2)}
              className="w-full min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 flex items-center justify-center gap-gutter-xs cursor-pointer"
            >
              <span className="font-label text-label-lg font-semibold">
                Elegir fecha y hora
              </span>
              <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </section>
        )}

        {/* PASO 2: Fecha y Hora */}
        {step === 2 && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
                2. Fecha y horario disponible
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Horarios en tiempo real ajustados a tus{' '}
                <span className="tabular-nums">
                  {selectedVariant.durationMinutes} min
                </span>{' '}
                de servicio.
              </p>
            </div>

            {/* Selected Service Summary */}
            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface truncate">
                {selectedService.name} · {selectedVariant.name}
              </span>
              <span className="font-label text-label-sm font-semibold text-light-secondary tabular-nums whitespace-nowrap shrink-0">
                {selectedVariant.durationMinutes} min ·{' '}
                {formatCOP(selectedVariant.price)}
              </span>
            </div>

            {/* Calendar Card */}
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-body text-title-md font-semibold text-light-on-surface">
                  Diciembre 2026
                </h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Hora Bogotá (UTC-5)
                </span>
              </div>

              <div className="grid grid-cols-7 gap-gutter-xs text-center">
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, idx) => (
                  <span
                    key={`${day}-${idx}`}
                    className="font-label text-label-sm font-semibold text-light-on-surface-variant py-1"
                  >
                    {day}
                  </span>
                ))}

                {CALENDAR_DAYS.map((d) => {
                  const isSelected = bookingDraft.date === d.date;
                  if (d.disabled) {
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled
                        title={d.closed ? 'Cerrado' : 'No disponible'}
                        className={`min-h-[40px] rounded-md text-light-on-surface-variant cursor-not-allowed tabular-nums ${
                          d.closed
                            ? 'bg-light-surface-container opacity-50'
                            : 'opacity-40'
                        }`}
                      >
                        <span className="font-body text-body-md">
                          {d.dayNumber}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => updateBookingDraft({ date: d.date })}
                      className={`min-h-[40px] rounded-md tabular-nums transition-colors duration-150 cursor-pointer ${
                        isSelected
                          ? 'bg-light-primary text-light-on-primary font-semibold'
                          : 'bg-light-surface-container-low text-light-on-surface hover:bg-light-primary-container'
                      }`}
                    >
                      <span className="font-label text-label-md">
                        {d.dayNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Tip: toca el día 29 para ver el estado sin cupos disponibles.
              </p>
            </div>

            {/* Slots Grid */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h3 className="font-label text-label-lg font-semibold text-light-on-surface">
                  Horarios para el {formatDateShort(bookingDraft.date)}
                </h3>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Tachado = ocupado
                </span>
              </div>

              {noSlotsAvailable ? (
                <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-sm">
                  <CalendarX
                    className="w-7 h-7 text-light-on-surface-variant"
                    aria-hidden="true"
                  />
                  <p className="font-body text-title-md font-semibold text-light-on-surface">
                    No hay horarios disponibles para este día
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Selecciona otra fecha en el calendario o escríbenos por
                    WhatsApp.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-gutter-sm">
                  {slotStatuses.map(({ time, disabled }) => {
                    const selected = !disabled && bookingDraft.time === time;
                    if (disabled) {
                      return (
                        <button
                          key={time}
                          type="button"
                          disabled
                          className="min-h-[44px] rounded-md bg-light-surface-container text-light-on-surface-variant opacity-60 cursor-not-allowed line-through tabular-nums"
                        >
                          <span className="font-label text-label-md font-semibold">
                            {time}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => updateBookingDraft({ time })}
                        className={`min-h-[44px] rounded-md tabular-nums transition-colors duration-150 cursor-pointer ${
                          selected
                            ? 'bg-light-primary text-light-on-primary border-2 border-light-secondary'
                            : 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-light-secondary'
                        }`}
                      >
                        <span className="font-label text-label-md font-semibold">
                          {time}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="min-h-[48px] px-gutter-lg rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Atrás
                </span>
              </button>
              <button
                type="button"
                disabled={noSlotsAvailable}
                onClick={() => {
                  const chosen = slotStatuses.find(
                    (s) => s.time === bookingDraft.time && !s.disabled,
                  );
                  if (!chosen) {
                    const firstAvailable = slotStatuses.find((s) => !s.disabled);
                    if (firstAvailable) {
                      updateBookingDraft({ time: firstAvailable.time });
                    }
                  }
                  goToStep(3);
                }}
                className="flex-1 min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 flex items-center justify-center gap-gutter-xs cursor-pointer"
              >
                <span className="font-label text-label-lg font-semibold">
                  Continuar a tus datos
                </span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* PASO 3: Tus Datos */}
        {step === 3 && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
                3. Tus datos de contacto
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                No necesitas crear cuenta ni correo. Solo usamos tu nombre y
                teléfono para confirmar tu cita.
              </p>
            </div>

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                {formatDateWithWeekday(bookingDraft.date)} · {bookingDraft.time}
              </span>
              <span className="font-label text-label-sm font-semibold text-light-secondary tabular-nums whitespace-nowrap">
                {selectedVariant.name} · {formatCOP(selectedVariant.price)}
              </span>
            </div>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleValidateStep3();
              }}
              className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md"
            >
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md font-semibold text-light-on-surface">
                  Nombre completo *
                </span>
                <input
                  type="text"
                  value={bookingDraft.clientName}
                  onChange={(e) => {
                    updateBookingDraft({ clientName: e.target.value });
                    if (nameError && e.target.value.trim().length >= 2) {
                      setNameError(false);
                    }
                  }}
                  placeholder="Ej. Camila Andrea Gómez"
                  className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container"
                />
                {nameError && (
                  <span
                    role="alert"
                    className="font-body text-body-sm text-light-error flex items-center gap-gutter-xs"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Ingresa tu nombre completo
                  </span>
                )}
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md font-semibold text-light-on-surface">
                  Teléfono celular (WhatsApp) *
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={bookingDraft.clientPhone}
                  onChange={(e) => {
                    updateBookingDraft({ clientPhone: e.target.value });
                    if (
                      phoneError &&
                      cleanPhoneDigits(e.target.value).length >= 10
                    ) {
                      setPhoneError(false);
                    }
                  }}
                  placeholder="Ej. 315 842 1904"
                  className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container tabular-nums"
                />
                {phoneError && (
                  <span
                    role="alert"
                    className="font-body text-body-sm text-light-error flex items-center gap-gutter-xs"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Ingresa un número celular válido de 10 dígitos
                  </span>
                )}
              </label>

              <div className="pt-gutter-xs flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const next = !(nameError || phoneError);
                    setNameError(next);
                    setPhoneError(next);
                  }}
                  className="font-label text-label-sm font-semibold text-light-secondary hover:underline cursor-pointer"
                >
                  Simular errores de validación
                </button>
              </div>
            </form>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="min-h-[48px] px-gutter-lg rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Atrás
                </span>
              </button>
              <button
                type="button"
                onClick={handleValidateStep3}
                className="flex-1 min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 flex items-center justify-center gap-gutter-xs cursor-pointer"
              >
                <span className="font-label text-label-lg font-semibold">
                  Elegir método de pago
                </span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* PASO 4: Método de Pago */}
        {step === 4 && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
                4. Elige cómo deseas pagar
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                No se realiza ningún cobro en línea. Selecciona tu preferencia
                para el día de tu cita.
              </p>
            </div>

            <div className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface">
                Total del servicio
              </span>
              <span className="font-body text-title-md font-semibold text-light-secondary tabular-nums">
                {formatCOP(selectedVariant.price)}
              </span>
            </div>

            <section className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              {PAYMENT_OPTIONS.map(({ value, description, icon: Icon }) => {
                const checked = bookingDraft.paymentMethod === value;
                return (
                  <label
                    key={value}
                    className={`flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md cursor-pointer transition-colors duration-150 ${
                      checked
                        ? 'border-2 border-light-secondary bg-light-primary-container'
                        : 'border border-light-outline-variant bg-light-surface-container-low hover:border-light-secondary'
                    }`}
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <input
                        type="radio"
                        name="payment_method"
                        value={value}
                        checked={checked}
                        onChange={() =>
                          updateBookingDraft({ paymentMethod: value })
                        }
                        className="w-4 h-4 accent-light-secondary shrink-0"
                      />
                      <div className="flex flex-col">
                        <span className="font-body text-title-md font-semibold text-light-on-surface">
                          {value}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          {description}
                        </span>
                      </div>
                    </div>
                    <Icon
                      className={`w-[22px] h-[22px] shrink-0 ${
                        checked
                          ? 'text-light-secondary'
                          : 'text-light-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    />
                  </label>
                );
              })}
            </section>

            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="min-h-[48px] px-gutter-lg rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Atrás
                </span>
              </button>
              <button
                type="button"
                onClick={() => goToStep(5)}
                className="flex-1 min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 flex items-center justify-center gap-gutter-xs cursor-pointer"
              >
                <span className="font-label text-label-lg font-semibold">
                  Revisar resumen
                </span>
                <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </section>
        )}

        {/* PASO 5: Resumen y Confirmar */}
        {step === 5 && (
          <section className="flex flex-col gap-gutter-md">
            <div>
              <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
                5. Revisa y confirma tu cita
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Verifica los detalles antes de apartar tu horario.
              </p>
            </div>

            {conflictAlert && (
              <div
                role="alert"
                className="rounded-lg bg-warning-container text-on-warning-container p-gutter-md flex items-start gap-gutter-sm"
              >
                <AlertTriangle
                  className="w-5 h-5 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md font-semibold">
                    {conflictAlert}
                  </span>
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="self-start underline font-label text-label-sm font-semibold cursor-pointer"
                  >
                    Volver a elegir horario
                  </button>
                </div>
              </div>
            )}

            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Servicio
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                  {selectedService.name}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Opción
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                  {selectedVariant.name}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Fecha y hora
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums text-right">
                  {formatDateWithWeekday(bookingDraft.date)} ·{' '}
                  {bookingDraft.time}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Duración
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums">
                  {selectedVariant.durationMinutes} min
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Clienta
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                  {bookingDraft.clientName}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Teléfono
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums">
                  {bookingDraft.clientPhone}
                </span>
              </div>
              <div className="flex justify-between gap-gutter-sm py-1.5 border-b border-light-outline-variant">
                <span className="font-body text-body-md text-light-on-surface-variant">
                  Método de pago
                </span>
                <span className="font-label text-label-md font-semibold text-light-on-surface">
                  {bookingDraft.paymentMethod}
                </span>
              </div>
              <div className="flex justify-between pt-gutter-sm items-center">
                <span className="font-body text-title-md font-semibold text-light-on-surface">
                  Total a pagar
                </span>
                <span className="font-headline text-headline-md font-bold text-light-secondary tabular-nums">
                  {formatCOP(selectedVariant.price)}
                </span>
              </div>
            </article>

            <div className="flex flex-col gap-gutter-sm">
              <button
                type="button"
                disabled={isConfirming || demoLoading}
                onClick={handleConfirm}
                className="w-full min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink disabled:opacity-80 transition-colors duration-150 flex items-center justify-center gap-gutter-sm cursor-pointer"
              >
                {isConfirming || demoLoading ? (
                  <Loader2
                    className="w-5 h-5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                )}
                <span className="font-label text-label-lg font-semibold">
                  {isConfirming || demoLoading
                    ? 'Confirmando reserva...'
                    : 'Confirmar reserva'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDemoLoading((v) => !v)}
                className="w-full min-h-[44px] rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 flex items-center justify-center gap-gutter-sm cursor-pointer"
              >
                {demoLoading && (
                  <Loader2
                    className="w-[18px] h-[18px] animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span className="font-label text-label-md font-semibold">
                  {demoLoading
                    ? 'Confirmando reserva...'
                    : 'Simular "Confirmando reserva..."'}
                </span>
              </button>

              <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="min-h-[40px] px-gutter-md rounded-full text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer"
                >
                  <span className="font-label text-label-md font-semibold">
                    Cambiar método de pago
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConflictAlert((prev) =>
                      prev
                        ? null
                        : 'Este horario acaba de ser reservado. Selecciona otra opción.',
                    )
                  }
                  className="min-h-[40px] px-gutter-md rounded-full text-warning hover:bg-warning-container transition-colors duration-150 cursor-pointer"
                >
                  <span className="font-label text-label-sm font-semibold">
                    Simular conflicto
                  </span>
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
