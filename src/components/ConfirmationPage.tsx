import { useState } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  buildWhatsAppUrl,
  formatCOP,
  formatDateReceipt,
} from '../utils/format';

export function ConfirmationPage() {
  const { lastConfirmedBooking, settings, navigate } = useSalon();
  const [showDetails, setShowDetails] = useState(false);

  if (!lastConfirmedBooking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface px-page-margin gap-gutter-md text-center">
        <h1 className="font-headline text-headline-md font-bold text-light-on-surface">
          No hay una reserva reciente
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant max-w-sm">
          Explora nuestro catálogo y agenda tu próxima cita en minutos.
        </p>
        <button
          type="button"
          onClick={() => navigate('catalog')}
          className="min-h-[44px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary font-label text-label-md font-semibold cursor-pointer"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  const booking = lastConfirmedBooking;
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappDigits,
    `Hola ${settings.name}, tengo la reserva ${booking.code} (${booking.serviceName} - ${booking.variantName}) el ${formatDateReceipt(booking.date)} a las ${booking.time}.`,
  );

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <main className="flex-1 max-w-lg w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-lg justify-center">
        {/* Success Hero */}
        <section className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container flex items-center justify-center shadow-sm">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-md font-bold text-light-on-surface text-balance">
            ¡Tu reserva se ha realizado correctamente!
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Hemos apartado tu horario. Si proporcionaste correo, recibirás una
            copia de este comprobante.
          </p>
        </section>

        {/* Receipt Card */}
        <article className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-sm border-b border-light-outline-variant">
            <div className="flex flex-col">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Código de reserva
              </span>
              <span className="font-mono text-mono-md font-semibold text-light-on-surface tabular-nums">
                {booking.code}
              </span>
            </div>
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-full bg-success-container text-on-success-container"
            >
              <CheckCircle2 className="w-[15px] h-[15px]" aria-hidden="true" />
              <span className="font-label text-label-sm font-semibold">
                Confirmada
              </span>
            </span>
          </div>

          <div className="flex flex-col gap-gutter-sm">
            <div className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Servicio
              </span>
              <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                {booking.serviceName}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Opción
              </span>
              <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                {booking.variantName}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Fecha
              </span>
              <span className="font-label text-label-md font-semibold text-light-on-surface text-right tabular-nums">
                {formatDateReceipt(booking.date)}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Hora y duración
              </span>
              <span className="font-label text-label-md font-semibold text-light-on-surface text-right tabular-nums">
                {booking.time} · {booking.durationMinutes} min
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Método de pago
              </span>
              <span className="font-label text-label-md font-semibold text-light-on-surface text-right">
                {booking.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant items-center">
              <span className="font-body text-title-md font-semibold text-light-on-surface">
                Precio
              </span>
              <span className="font-headline text-title-lg font-bold text-light-secondary tabular-nums">
                {formatCOP(booking.price)}
              </span>
            </div>
          </div>

          <div className="rounded-md bg-light-surface-container-low p-gutter-md flex flex-col gap-1">
            <span className="font-label text-label-md font-semibold text-light-on-surface">
              {settings.name} · {settings.neighborhood}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {settings.address} · Tel. {settings.phone}
            </span>
          </div>

          {/* Expandable Details */}
          {showDetails && (
            <div className="rounded-md bg-light-surface-container p-gutter-md flex flex-col gap-1">
              <span className="font-label text-label-md font-semibold text-light-on-surface">
                Política de llegada y cambios
              </span>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {settings.policyText} Código:{' '}
                <span className="font-mono font-semibold">{booking.code}</span>.
              </p>
            </div>
          )}
        </article>

        {/* Actions */}
        <section className="flex flex-col gap-gutter-sm">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink flex items-center justify-center gap-gutter-sm transition-colors duration-150"
          >
            <MessageCircle className="w-5 h-5" aria-hidden="true" />
            <span className="font-label text-label-lg font-semibold">
              Contactar por WhatsApp
            </span>
          </a>

          <div className="grid grid-cols-2 gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="min-h-[44px] px-gutter-md rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-150 cursor-pointer"
            >
              <span className="font-label text-label-md font-semibold">
                {showDetails ? 'Ocultar detalles' : 'Consultar detalles'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="min-h-[44px] px-gutter-md rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              <span className="font-label text-label-md font-semibold">
                Volver al catálogo
              </span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
