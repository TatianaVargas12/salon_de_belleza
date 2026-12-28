import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Clock,
  Flower2,
  Hourglass,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { ASSETS, CATEGORIES } from '../data/seedData';
import type { SalonService, ServiceCategoryId } from '../types/salon';
import { buildWhatsAppUrl, formatCOP } from '../utils/format';
import { SafeImage } from './ui/SafeImage';

export function CatalogPage() {
  const { services, settings, navigate, startBookingForService } = useSalon();
  const [selectedCategory, setSelectedCategory] =
    useState<ServiceCategoryId>('all');
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(
    () => {
      const map: Record<string, string> = {};
      for (const s of services) {
        if (s.variants[0]) map[s.id] = s.variants[0].id;
      }
      return map;
    },
  );

  const visibleServices = useMemo(() => {
    const active = services.filter((s) => s.active);
    if (selectedCategory === 'all') return active;
    return active.filter((s) => s.category === selectedCategory);
  }, [services, selectedCategory]);

  const getActiveVariant = (service: SalonService) => {
    const chosenId = selectedVariants[service.id];
    return (
      service.variants.find((v) => v.id === chosenId) ?? service.variants[0]
    );
  };

  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappDigits,
    `Hola ${settings.name}, quiero consultar sobre una cita`,
  );

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 backdrop-blur-sm border-b border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-page-margin py-gutter-sm flex items-center justify-between gap-gutter-sm">
          <a
            href="#inicio"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-gutter-sm shrink-0"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container">
              <Flower2 className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-headline text-title-lg font-bold text-light-on-surface whitespace-nowrap">
                {settings.name}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                {settings.tagline}
              </span>
            </div>
          </a>

          <button
            type="button"
            onClick={() => startBookingForService('srv-pestanas', 'var-pes-rimel')}
            className="inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Calendar className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-label-md font-semibold">
              Reservar cita
            </span>
          </button>
        </div>
      </header>

      <main id="inicio" className="flex-1 pb-24">
        {/* Hero Section */}
        <section className="max-w-5xl mx-auto px-page-margin pt-gutter-lg pb-gutter-xl">
          <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-2 items-stretch">
            <div className="p-gutter-lg md:p-gutter-xl flex flex-col justify-center gap-gutter-md">
              <span className="inline-flex items-center gap-gutter-xs self-start px-gutter-sm py-1 rounded-full bg-light-surface-container-low text-light-secondary">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm font-semibold">
                  Agenda en tiempo real · Sin registro
                </span>
              </span>

              <h1 className="font-headline text-display-lg-mobile md:text-display-lg font-bold text-light-on-surface text-balance">
                Tu momento de calma y belleza, reservado en minutos
              </h1>

              <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-md">
                Elige tu tratamiento favorito, consulta precios transparentes y
                aparta tu horario disponible al instante desde tu celular.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                <a
                  href="#catalogo"
                  className="inline-flex items-center justify-center gap-gutter-sm min-h-[44px] px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span className="font-label text-label-lg font-semibold">
                    Reservar cita ahora
                  </span>
                  <ArrowRight className="w-[18px] h-[18px]" aria-hidden="true" />
                </a>
                <a
                  href="#horarios"
                  className="inline-flex items-center justify-center min-h-[44px] px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span className="font-label text-label-md font-semibold">
                    Ver horarios
                  </span>
                </a>
              </div>
            </div>

            <div className="h-64 md:h-auto min-h-[260px] bg-light-surface-container-low">
              <SafeImage
                src={ASSETS.heroSalon}
                alt="Interior luminoso y minimalista de Rosa Atelier en tonos blancos y rosa pastel"
                className="w-full h-full object-cover"
                fallbackLabel="Rosa Atelier · Interior"
              />
            </div>
          </div>
        </section>

        {/* Catálogo de Servicios */}
        <section
          id="catalogo"
          className="max-w-5xl mx-auto px-page-margin pb-section scroll-mt-20"
        >
          <div className="flex items-end justify-between gap-gutter-sm mb-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md font-bold text-light-on-surface">
                Catálogo de servicios
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Selecciona una categoría y personaliza tu opción.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSkeleton((v) => !v)}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 min-h-[36px] rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Hourglass className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-sm font-semibold">
                {showSkeleton ? 'Ver catálogo' : 'Vista carga'}
              </span>
            </button>
          </div>

          {/* Category Tabs */}
          <div className="mb-gutter-lg">
            <div
              role="tablist"
              aria-label="Categorías de servicios"
              className="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-gutter-xs"
            >
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 min-h-[40px] px-gutter-md py-gutter-xs rounded-full transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-light-primary text-light-on-primary shadow-sm'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span className="font-label text-label-md font-semibold">
                      {cat.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Skeleton Loading State */}
          {showSkeleton ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {[0, 1].map((idx) => (
                <div
                  key={idx}
                  className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md animate-pulse"
                >
                  <div className="flex justify-between items-start gap-gutter-sm">
                    <div className="flex flex-col gap-gutter-xs w-2/3">
                      <div className="h-5 rounded-sm bg-light-surface-container-high w-3/4" />
                      <div className="h-4 rounded-sm bg-light-surface-container w-1/2" />
                    </div>
                    <div className="h-5 rounded-sm bg-light-primary-container w-16" />
                  </div>
                  <div className="h-10 rounded-sm bg-light-surface-container w-full" />
                  <div className="h-11 rounded-full bg-light-surface-container-high w-full" />
                </div>
              ))}
            </div>
          ) : visibleServices.length === 0 ? (
            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center">
              <p className="font-body text-title-md font-semibold text-light-on-surface">
                No hay servicios activos en esta categoría
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Explora otra categoría o vuelve a ver todos los tratamientos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md items-stretch">
              {visibleServices.map((service) => {
                const activeVariant = getActiveVariant(service);
                return (
                  <article
                    key={service.id}
                    className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm hover:shadow-md transition-shadow duration-150 flex flex-col justify-between gap-gutter-md"
                  >
                    <div className="flex flex-col gap-gutter-md">
                      {service.image && (
                        <div className="h-44 rounded-md overflow-hidden bg-light-surface-container-low">
                          <SafeImage
                            src={service.image}
                            alt={service.imageAlt || service.name}
                            className="w-full h-full object-cover"
                            fallbackLabel={service.name}
                          />
                        </div>
                      )}

                      <header className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                            {service.name}
                          </h3>
                          <p className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-gutter-xs mt-1">
                            <Clock
                              className="w-[15px] h-[15px] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="tabular-nums">
                              {activeVariant.durationMinutes} min
                            </span>
                          </p>
                        </div>
                        <span className="font-body text-title-md font-semibold text-light-secondary tabular-nums shrink-0">
                          {formatCOP(activeVariant.price)}
                        </span>
                      </header>

                      <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                        {service.description}
                      </p>

                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                          {service.variantLabel}
                        </span>
                        <select
                          value={activeVariant.id}
                          onChange={(e) =>
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [service.id]: e.target.value,
                            }))
                          }
                          className="w-full min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container cursor-pointer"
                        >
                          {service.variants.map((variant) => (
                            <option key={variant.id} value={variant.id}>
                              {variant.name} · {formatCOP(variant.price)} (
                              {variant.durationMinutes} min)
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <footer className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          startBookingForService(service.id, activeVariant.id)
                        }
                        className="w-full inline-flex items-center justify-center min-h-[44px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary hover:bg-brand-pink transition-colors duration-150 cursor-pointer"
                      >
                        <span className="font-label text-label-lg font-semibold">
                          Reservar
                        </span>
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Horarios y Contacto */}
        <section
          id="horarios"
          className="max-w-5xl mx-auto px-page-margin pb-gutter-xl scroll-mt-20"
        >
          <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg md:p-gutter-xl grid grid-cols-1 md:grid-cols-2 gap-gutter-lg shadow-sm">
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md font-bold text-light-on-surface">
                Horarios de atención
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Atendemos con cita previa para dedicarte el tiempo que mereces
                sin esperas.
              </p>
              <ul className="flex flex-col gap-gutter-xs pt-gutter-xs">
                <li className="flex justify-between py-2 border-b border-light-outline-variant gap-gutter-sm">
                  <span className="font-body text-body-md text-light-on-surface">
                    Lunes a Viernes
                  </span>
                  <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                    {settings.weekdayHours}
                  </span>
                </li>
                <li className="flex justify-between py-2 border-b border-light-outline-variant gap-gutter-sm">
                  <span className="font-body text-body-md text-light-on-surface">
                    Sábados
                  </span>
                  <span className="font-label text-label-md font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                    {settings.saturdayHours}
                  </span>
                </li>
                <li className="flex justify-between py-2 gap-gutter-sm">
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    Domingos y festivos
                  </span>
                  <span className="font-label text-label-md font-semibold text-light-on-surface-variant whitespace-nowrap">
                    {settings.sundayHours}
                  </span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-gutter-md justify-between bg-light-surface-container-low rounded-lg p-gutter-lg">
              <div className="flex flex-col gap-gutter-sm">
                <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                  Visítanos o escríbenos
                </h3>
                <p className="font-body text-body-md text-light-on-surface-variant flex items-center gap-gutter-sm">
                  <MapPin
                    className="w-5 h-5 text-light-secondary shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {settings.address} · {settings.neighborhood}
                  </span>
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant flex items-center gap-gutter-sm">
                  <Phone
                    className="w-5 h-5 text-light-secondary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="tabular-nums">{settings.phone}</span>
                </p>
              </div>
              <div className="pt-gutter-sm flex items-center justify-between gap-gutter-sm border-t border-light-outline-variant">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  ¿Eres del equipo?
                </span>
                <button
                  type="button"
                  onClick={() => navigate('admin-login')}
                  className="font-label text-label-md font-semibold text-light-secondary hover:underline whitespace-nowrap cursor-pointer"
                >
                  Acceso administrativo
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Floating WhatsApp Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contactar por WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-gutter-xs min-h-[48px] px-gutter-md py-gutter-sm rounded-full bg-success-container text-on-success-container border border-success shadow-md hover:bg-light-tertiary-container transition-colors duration-150"
      >
        <MessageCircle className="w-[22px] h-[22px]" aria-hidden="true" />
        <span className="font-label text-label-md font-semibold">WhatsApp</span>
      </a>
    </div>
  );
}
