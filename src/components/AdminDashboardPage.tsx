import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Flower2,
  LayoutDashboard,
  LogOut,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  ASSETS,
  BASE_TIME_SLOTS,
  CATEGORY_LABELS,
  TODAY_DATE,
} from '../data/seedData';
import type {
  Appointment,
  AppointmentStatus,
  PaymentMethod,
  SalonService,
  ServiceCategoryId,
  ServiceVariant,
} from '../types/salon';
import {
  BLOCK_RANGE_OPTIONS,
  formatCOP,
  formatDateHeaderLong,
  formatDateWithWeekday,
} from '../utils/format';
import { SafeImage } from './ui/SafeImage';

type AdminSection = 'resumen' | 'citas' | 'servicios' | 'horarios' | 'config';
type ViewMode = 'dia' | 'semana' | 'mes';

const STATUS_META: Record<
  AppointmentStatus,
  {
    label: string;
    badgeClass: string;
    icon: typeof Clock;
  }
> = {
  pending: {
    label: 'Pendiente',
    badgeClass: 'bg-warning-container text-on-warning-container',
    icon: Clock,
  },
  confirmed: {
    label: 'Confirmada',
    badgeClass: 'bg-success-container text-on-success-container',
    icon: CheckCircle2,
  },
  completed: {
    label: 'Completada',
    badgeClass: 'bg-light-primary-container text-light-on-primary-container',
    icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelada',
    badgeClass: 'bg-light-error-container text-light-on-error-container',
    icon: XCircle,
  },
};

export function AdminDashboardPage() {
  const {
    services,
    appointments,
    blocks,
    settings,
    updateAppointmentStatus,
    updateAppointmentDetails,
    saveService,
    toggleServiceActive,
    addScheduleBlock,
    removeScheduleBlock,
    findBlockConflicts,
    updateSettings,
    logoutAdmin,
    navigate,
  } = useSalon();

  const [activeSection, setActiveSection] = useState<AdminSection>('resumen');
  const [viewMode, setViewMode] = useState<ViewMode>('dia');
  const [simulateEmpty, setSimulateEmpty] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>(
    'all',
  );

  // Schedule block form state
  const [blockDate, setBlockDate] = useState('2026-12-30');
  const [blockRangeLabel, setBlockRangeLabel] = useState(
    BLOCK_RANGE_OPTIONS[0].label,
  );
  const [blockReason, setBlockReason] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(settings);

  // Modals state
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);
  const [editingService, setEditingService] = useState<SalonService | null>(
    null,
  );
  const [isNewService, setIsNewService] = useState(false);

  const selectedBlockRange =
    BLOCK_RANGE_OPTIONS.find((r) => r.label === blockRangeLabel) ??
    BLOCK_RANGE_OPTIONS[0];

  const blockConflicts = useMemo(
    () =>
      findBlockConflicts(
        blockDate,
        selectedBlockRange.startMinutes,
        selectedBlockRange.endMinutes,
      ),
    [
      blockDate,
      findBlockConflicts,
      selectedBlockRange.endMinutes,
      selectedBlockRange.startMinutes,
    ],
  );

  const todayAppointments = useMemo(
    () => appointments.filter((a) => a.date === TODAY_DATE),
    [appointments],
  );

  const kpi = useMemo(() => {
    const pending = todayAppointments.filter(
      (a) => a.status === 'pending',
    ).length;
    const confirmed = todayAppointments.filter(
      (a) => a.status === 'confirmed' || a.status === 'completed',
    ).length;
    const cancelled = todayAppointments.filter(
      (a) => a.status === 'cancelled',
    ).length;
    return {
      total: todayAppointments.length,
      pending,
      confirmed,
      cancelled,
    };
  }, [todayAppointments]);

  const filteredAppointments = useMemo(() => {
    const base =
      viewMode === 'dia'
        ? todayAppointments
        : viewMode === 'semana'
          ? appointments.filter(
              (a) => a.date >= '2026-12-28' && a.date <= '2027-01-03',
            )
          : appointments;

    return base
      .filter((a) => (statusFilter === 'all' ? true : a.status === statusFilter))
      .filter((a) => {
        const q = searchTerm.trim().toLowerCase();
        if (!q) return true;
        return (
          a.clientName.toLowerCase().includes(q) ||
          a.serviceName.toLowerCase().includes(q) ||
          a.code.toLowerCase().includes(q) ||
          a.clientPhone.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.time.localeCompare(b.time);
      });
  }, [appointments, searchTerm, statusFilter, todayAppointments, viewMode]);

  const openNewServiceModal = () => {
    setIsNewService(true);
    setEditingService({
      id: `srv-${Date.now()}`,
      name: '',
      category: 'manicura',
      categoryLabel: 'Manicura',
      description: '',
      variantLabel: 'Opción de servicio',
      active: true,
      variants: [
        {
          id: `var-${Date.now()}`,
          name: 'Servicio base',
          price: 50000,
          durationMinutes: 60,
        },
      ],
    });
  };

  const openEditServiceModal = (service: SalonService) => {
    setIsNewService(false);
    setEditingService({
      ...service,
      variants: service.variants.map((v) => ({ ...v })),
    });
  };

  const navItems: Array<{
    id: AdminSection;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
  }> = [
    {
      id: 'resumen',
      label: 'Resumen',
      shortLabel: 'Resumen',
      icon: LayoutDashboard,
    },
    {
      id: 'citas',
      label: 'Calendario / Citas',
      shortLabel: 'Citas',
      icon: Calendar,
    },
    {
      id: 'servicios',
      label: 'Servicios',
      shortLabel: 'Servicios',
      icon: Sparkles,
    },
    {
      id: 'horarios',
      label: 'Horarios y bloqueos',
      shortLabel: 'Horarios',
      icon: Clock,
    },
    {
      id: 'config',
      label: 'Configuración',
      shortLabel: 'Ajustes',
      icon: Settings,
    },
  ];

  const showAppointmentsBlock =
    activeSection === 'resumen' || activeSection === 'citas';
  const showServicesBlock =
    activeSection === 'resumen' || activeSection === 'servicios';
  const showScheduleBlock =
    activeSection === 'resumen' || activeSection === 'horarios';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-light-surface-container-lowest border-r border-light-outline-variant p-gutter-lg justify-between">
        <div className="flex flex-col gap-gutter-xl">
          <button
            type="button"
            onClick={() => navigate('catalog')}
            className="flex items-center gap-gutter-sm text-left cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary-container text-light-on-primary-container shrink-0">
              <Flower2 className="w-[22px] h-[22px]" aria-hidden="true" />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="font-body text-title-md font-semibold text-light-on-surface">
                {settings.name}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Panel privado
              </span>
            </div>
          </button>

          <nav aria-label="Navegación principal" className="flex flex-col gap-1">
            {navItems.map(({ id, label, icon: Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveSection(id)}
                  className={`flex items-center gap-gutter-sm px-gutter-md min-h-[44px] rounded-md text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-light-primary-container text-light-on-primary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="font-label text-label-md font-semibold">
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <SafeImage
              src={ASSETS.ownerAvatar}
              alt="Laura Martínez, propietaria"
              className="w-10 h-10 rounded-full object-cover border border-light-outline-variant shrink-0"
              fallbackLabel="LM"
            />
            <div className="flex flex-col min-w-0">
              <span className="font-label text-label-md font-semibold text-light-on-surface truncate">
                Laura Martínez
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                Propietaria
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={logoutAdmin}
            aria-label="Cerrar sesión"
            className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-150 shrink-0 cursor-pointer"
          >
            <LogOut className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant px-page-margin py-gutter-sm flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary-container text-light-on-primary-container">
            <Flower2 className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="font-body text-title-md font-semibold text-light-on-surface">
            {settings.name} Admin
          </span>
        </div>
        <button
          type="button"
          onClick={logoutAdmin}
          aria-label="Cerrar sesión"
          className="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
        >
          <LogOut className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-page-margin lg:p-gutter-xl pb-24 lg:pb-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-lg">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg font-bold text-light-on-surface">
              {activeSection === 'servicios'
                ? 'Servicios del catálogo'
                : activeSection === 'horarios'
                  ? 'Horarios y bloqueos'
                  : activeSection === 'config'
                    ? 'Configuración del salón'
                    : 'Agenda del día'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {formatDateHeaderLong(TODAY_DATE)} · Zona horaria Bogotá
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            {showAppointmentsBlock && (
              <button
                type="button"
                onClick={() => setSimulateEmpty((v) => !v)}
                className="min-h-[40px] px-gutter-md rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <span className="font-label text-label-sm font-semibold">
                  {simulateEmpty ? 'Ver citas de hoy' : 'Simular día vacío'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Daily Summary Cards */}
        {showAppointmentsBlock && (
          <section
            aria-label="Resumen del día"
            className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md"
          >
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Citas de hoy
              </span>
              <span className="font-headline text-headline-lg font-bold text-light-on-surface tabular-nums">
                {kpi.total}
              </span>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
              <span className="font-body text-body-sm text-on-warning-container flex items-center gap-1">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                Pendientes
              </span>
              <span className="font-headline text-headline-lg font-bold text-on-warning-container tabular-nums">
                {kpi.pending}
              </span>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
              <span className="font-body text-body-sm text-on-success-container flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                Confirmadas
              </span>
              <span className="font-headline text-headline-lg font-bold text-on-success-container tabular-nums">
                {kpi.confirmed}
              </span>
            </article>
            <article className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-1">
              <span className="font-body text-body-sm text-light-on-error-container flex items-center gap-1">
                <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                Canceladas
              </span>
              <span className="font-headline text-headline-lg font-bold text-light-on-error-container tabular-nums">
                {kpi.cancelled}
              </span>
            </article>
          </section>
        )}

        {/* Appointments List / Calendar Module */}
        {showAppointmentsBlock && (
          <section className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                Citas programadas
              </h2>
              <div
                role="tablist"
                aria-label="Vista de calendario"
                className="inline-flex rounded-full bg-light-surface-container-low p-1 border border-light-outline-variant"
              >
                {(
                  [
                    { id: 'dia', label: 'Día' },
                    { id: 'semana', label: 'Semana' },
                    { id: 'mes', label: 'Mes' },
                  ] as const
                ).map((tab) => {
                  const selected = viewMode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setViewMode(tab.id)}
                      className={`px-gutter-md py-1.5 rounded-full transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      <span className="font-label text-label-sm font-semibold">
                        {tab.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search and Filter bar */}
            {!simulateEmpty && (
              <div className="flex flex-col sm:flex-row gap-gutter-sm">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por clienta, servicio o código..."
                    className="w-full min-h-[40px] pl-9 pr-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(
                      e.target.value as 'all' | AppointmentStatus,
                    )
                  }
                  className="min-h-[40px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface cursor-pointer"
                >
                  <option value="all">Todos los estados</option>
                  <option value="pending">Pendientes</option>
                  <option value="confirmed">Confirmadas</option>
                  <option value="completed">Completadas</option>
                  <option value="cancelled">Canceladas</option>
                </select>
              </div>
            )}

            {/* Empty State */}
            {simulateEmpty || filteredAppointments.length === 0 ? (
              <div className="py-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                <CalendarCheck
                  className="w-8 h-8 text-light-on-surface-variant"
                  aria-hidden="true"
                />
                <p className="font-body text-title-md font-semibold text-light-on-surface">
                  No tienes citas agendadas para esta vista
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Los nuevos turnos reservados desde el catálogo aparecerán aquí
                  automáticamente.
                </p>
              </div>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {filteredAppointments.map((apt) => {
                  const meta = STATUS_META[apt.status];
                  const StatusIcon = meta.icon;
                  const isCancelled = apt.status === 'cancelled';

                  return (
                    <div
                      key={apt.id}
                      className={`py-gutter-md flex flex-col md:flex-row md:items-center justify-between gap-gutter-md ${
                        isCancelled ? 'opacity-80' : ''
                      }`}
                    >
                      <div className="flex items-start md:items-center gap-gutter-md min-w-0">
                        <div className="flex flex-col shrink-0 w-24">
                          <span className="font-mono text-mono-md font-semibold text-light-on-surface tabular-nums">
                            {apt.time}
                          </span>
                          {viewMode !== 'dia' && (
                            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                              {formatDateWithWeekday(apt.date)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col min-w-0 gap-0.5">
                          <div className="flex items-center gap-gutter-sm flex-wrap">
                            <span className="font-body text-title-md font-semibold text-light-on-surface">
                              {apt.clientName}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${meta.badgeClass}`}
                            >
                              <StatusIcon
                                className="w-3.5 h-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              <span className="font-label text-label-sm font-semibold">
                                {meta.label}
                              </span>
                            </span>
                          </div>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {apt.serviceName} · {apt.variantName} (
                            <span className="tabular-nums">
                              {apt.durationMinutes} min
                            </span>
                            ) ·{' '}
                            <span className="tabular-nums">
                              {isCancelled
                                ? 'Horario liberado automáticamente'
                                : apt.clientPhone}
                            </span>
                          </span>
                        </div>
                      </div>

                      {isCancelled ? (
                        <span className="font-body text-body-sm text-light-on-surface-variant shrink-0">
                          Historial conservado
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
                          {apt.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateAppointmentStatus(apt.id, 'confirmed')
                              }
                              className="min-h-[36px] px-gutter-sm rounded-full bg-success-container text-on-success-container hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              <span className="font-label text-label-sm font-semibold">
                                Confirmar
                              </span>
                            </button>
                          )}
                          {apt.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateAppointmentStatus(apt.id, 'completed')
                              }
                              className="min-h-[36px] px-gutter-sm rounded-full bg-light-primary text-light-on-primary hover:bg-brand-pink transition-colors cursor-pointer"
                            >
                              <span className="font-label text-label-sm font-semibold">
                                Completada
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditingAppointment({ ...apt })}
                            className="min-h-[36px] px-gutter-sm rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors cursor-pointer"
                          >
                            <span className="font-label text-label-sm font-semibold">
                              Modificar
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateAppointmentStatus(apt.id, 'cancelled')
                            }
                            className="min-h-[36px] px-gutter-sm rounded-full bg-light-error-container text-light-on-error-container hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <span className="font-label text-label-sm font-semibold">
                              Cancelar
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Bottom Split: Gestión de Servicios + Horarios y Bloqueos */}
        {(showServicesBlock || showScheduleBlock) && (
          <div
            className={`grid grid-cols-1 gap-gutter-lg ${
              activeSection === 'resumen' ? 'lg:grid-cols-2' : ''
            }`}
          >
            {/* Gestión de Servicios */}
            {showServicesBlock && (
              <section className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                    Gestión de servicios
                  </h2>
                  <button
                    type="button"
                    onClick={openNewServiceModal}
                    className="inline-flex items-center gap-gutter-xs min-h-[40px] px-gutter-md rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
                    <span className="font-label text-label-md font-semibold">
                      Nuevo servicio
                    </span>
                  </button>
                </div>

                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {services.map((srv) => {
                    const firstVar = srv.variants[0];
                    return (
                      <div
                        key={srv.id}
                        className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="flex flex-col min-w-0">
                          <span
                            className={`font-body text-title-md font-semibold truncate ${
                              srv.active
                                ? 'text-light-on-surface'
                                : 'text-light-on-surface-variant'
                            }`}
                          >
                            {srv.name}
                            {!srv.active ? ' (Pausado)' : ''}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                            {firstVar ? formatCOP(firstVar.price) : '$0'} ·{' '}
                            {firstVar ? `${firstVar.durationMinutes} min` : ''}{' '}
                            ·{' '}
                            {srv.active
                              ? `${srv.variants.length} ${
                                  srv.variants.length === 1
                                    ? 'opción'
                                    : 'opciones'
                                }`
                              : 'Oculto en catálogo'}
                          </span>
                        </div>
                        <div className="flex items-center gap-gutter-sm shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditServiceModal(srv)}
                            aria-label={`Editar ${srv.name}`}
                            className="w-9 h-9 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <label className="inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={srv.active}
                              onChange={() => toggleServiceActive(srv.id)}
                              className="sr-only peer"
                            />
                            <span
                              className={`w-11 h-6 rounded-full relative transition-colors ${
                                srv.active
                                  ? 'bg-light-secondary'
                                  : 'bg-light-surface-container-high'
                              } after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-light-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5`}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Horarios y Bloqueos */}
            {showScheduleBlock && (
              <section className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
                    Horarios y bloqueos
                  </h2>
                  <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                    Lun–Sáb · 9:00–19:00
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                      Fecha a bloquear
                    </span>
                    <input
                      type="date"
                      value={blockDate}
                      onChange={(e) => setBlockDate(e.target.value)}
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                      Franja horaria
                    </span>
                    <select
                      value={blockRangeLabel}
                      onChange={(e) => setBlockRangeLabel(e.target.value)}
                      className="min-h-[44px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                    >
                      {BLOCK_RANGE_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.label}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                    Motivo (opcional)
                  </span>
                  <input
                    type="text"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Ej. Capacitación interna o mantenimiento"
                    className="min-h-[40px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                  />
                </label>

                {blockConflicts.length > 0 && (
                  <div
                    role="alert"
                    className="rounded-md bg-warning-container text-on-warning-container p-gutter-md flex items-start gap-gutter-sm"
                  >
                    <AlertTriangle
                      className="w-5 h-5 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="flex flex-col gap-0.5">
                      <span className="font-label text-label-md font-semibold">
                        Conflicto detectado con citas existentes
                      </span>
                      <span className="font-body text-body-sm">
                        Hay {blockConflicts.length}{' '}
                        {blockConflicts.length === 1
                          ? 'cita activa'
                          : 'citas activas'}{' '}
                        en esta franja (
                        {blockConflicts
                          .map((c) => `${c.clientName} · ${c.time}`)
                          .join(', ')}
                        ). Reprograma o cancela manualmente antes de bloquear.
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    addScheduleBlock({
                      date: blockDate,
                      rangeLabel: selectedBlockRange.label,
                      startMinutes: selectedBlockRange.startMinutes,
                      endMinutes: selectedBlockRange.endMinutes,
                      reason: blockReason.trim() || undefined,
                    });
                    setBlockReason('');
                  }}
                  className="w-full min-h-[44px] rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors cursor-pointer"
                >
                  <span className="font-label text-label-md font-semibold">
                    Aplicar bloqueo horario
                  </span>
                </button>

                {blocks.length > 0 && (
                  <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                      Bloqueos activos
                    </span>
                    {blocks.map((blk) => (
                      <div
                        key={blk.id}
                        className="flex items-center justify-between gap-gutter-sm py-2 px-gutter-sm rounded-md bg-light-surface-container-low"
                      >
                        <div className="flex flex-col">
                          <span className="font-label text-label-sm font-semibold text-light-on-surface tabular-nums">
                            {formatDateWithWeekday(blk.date)} · {blk.rangeLabel}
                          </span>
                          {blk.reason && (
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              {blk.reason}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeScheduleBlock(blk.id)}
                          aria-label="Eliminar bloqueo"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-light-error hover:bg-light-error-container cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* Configuración */}
        {activeSection === 'config' && (
          <section className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm max-w-2xl flex flex-col gap-gutter-md">
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface">
              Datos públicos del salón
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Nombre del salón
                </span>
                <input
                  type="text"
                  value={settingsForm.name}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Subtítulo
                </span>
                <input
                  type="text"
                  value={settingsForm.tagline}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, tagline: e.target.value }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Dirección
                </span>
                <input
                  type="text"
                  value={settingsForm.address}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, address: e.target.value }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Sector / Ciudad
                </span>
                <input
                  type="text"
                  value={settingsForm.neighborhood}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      neighborhood: e.target.value,
                    }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Teléfono visible
                </span>
                <input
                  type="text"
                  value={settingsForm.phone}
                  onChange={(e) =>
                    setSettingsForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  WhatsApp (solo dígitos)
                </span>
                <input
                  type="text"
                  value={settingsForm.whatsappDigits}
                  onChange={(e) =>
                    setSettingsForm((p) => ({
                      ...p,
                      whatsappDigits: e.target.value,
                    }))
                  }
                  className="min-h-[44px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface tabular-nums"
                />
              </label>
            </div>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                Política de llegada y cambios
              </span>
              <textarea
                rows={3}
                value={settingsForm.policyText}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, policyText: e.target.value }))
                }
                className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md text-light-on-surface"
              />
            </label>
            <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => navigate('catalog')}
                className="min-h-[44px] px-gutter-md rounded-full bg-light-surface-container-low text-light-on-surface border border-light-outline-variant cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Ver catálogo
                </span>
              </button>
              <button
                type="button"
                onClick={() => updateSettings(settingsForm)}
                className="min-h-[44px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Guardar cambios
                </span>
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Menú móvil administrativo"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-light-surface-container-lowest border-t border-light-outline-variant grid grid-cols-4 py-1"
      >
        {navItems.slice(0, 4).map(({ id, shortLabel, icon: Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`flex flex-col items-center justify-center py-1.5 cursor-pointer ${
                active
                  ? 'text-light-secondary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="font-label text-label-sm font-semibold">
                {shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modal: Modificar cita */}
      {editingAppointment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Modificar cita"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-md rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                Modificar cita ({editingAppointment.code})
              </h3>
              <button
                type="button"
                onClick={() => setEditingAppointment(null)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Clienta
                </span>
                <input
                  type="text"
                  value={editingAppointment.clientName}
                  onChange={(e) =>
                    setEditingAppointment((prev) =>
                      prev ? { ...prev, clientName: e.target.value } : prev,
                    )
                  }
                  className="min-h-[42px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                />
              </label>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                    Fecha
                  </span>
                  <input
                    type="date"
                    value={editingAppointment.date}
                    onChange={(e) =>
                      setEditingAppointment((prev) =>
                        prev ? { ...prev, date: e.target.value } : prev,
                      )
                    }
                    className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                    Hora
                  </span>
                  <select
                    value={editingAppointment.time}
                    onChange={(e) =>
                      setEditingAppointment((prev) =>
                        prev ? { ...prev, time: e.target.value } : prev,
                      )
                    }
                    className="min-h-[42px] px-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                  >
                    {[editingAppointment.time, ...BASE_TIME_SLOTS]
                      .filter((v, i, arr) => arr.indexOf(v) === i)
                      .map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Método de pago
                </span>
                <select
                  value={editingAppointment.paymentMethod}
                  onChange={(e) =>
                    setEditingAppointment((prev) =>
                      prev
                        ? {
                            ...prev,
                            paymentMethod: e.target.value as PaymentMethod,
                          }
                        : prev,
                    )
                  }
                  className="min-h-[42px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                >
                  <option value="Nequi">Nequi</option>
                  <option value="Llave (Bre-B)">Llave (Bre-B)</option>
                  <option value="Efectivo">Efectivo</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setEditingAppointment(null)}
                className="min-h-[42px] px-gutter-md rounded-full border border-light-outline-variant text-light-on-surface cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Cancelar
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  updateAppointmentDetails(editingAppointment.id, {
                    date: editingAppointment.date,
                    time: editingAppointment.time,
                    clientName: editingAppointment.clientName,
                    clientPhone: editingAppointment.clientPhone,
                    paymentMethod: editingAppointment.paymentMethod,
                  });
                  setEditingAppointment(null);
                }}
                className="min-h-[42px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Guardar
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Nuevo / Editar servicio */}
      {editingService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isNewService ? 'Nuevo servicio' : 'Editar servicio'}
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-page-margin"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-title-lg font-bold text-light-on-surface">
                {isNewService ? 'Nuevo servicio' : 'Editar servicio'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingService(null)}
                aria-label="Cerrar"
                className="w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Nombre del servicio *
                </span>
                <input
                  type="text"
                  value={editingService.name}
                  onChange={(e) =>
                    setEditingService((prev) =>
                      prev ? { ...prev, name: e.target.value } : prev,
                    )
                  }
                  placeholder="Ej. Hidratación Capilar"
                  className="min-h-[42px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Categoría
                </span>
                <select
                  value={editingService.category}
                  onChange={(e) => {
                    const cat = e.target.value as Exclude<
                      ServiceCategoryId,
                      'all'
                    >;
                    setEditingService((prev) =>
                      prev
                        ? {
                            ...prev,
                            category: cat,
                            categoryLabel: CATEGORY_LABELS[cat],
                          }
                        : prev,
                    );
                  }}
                  className="min-h-[42px] px-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm font-semibold text-light-on-surface-variant">
                  Descripción
                </span>
                <textarea
                  rows={2}
                  value={editingService.description}
                  onChange={(e) =>
                    setEditingService((prev) =>
                      prev ? { ...prev, description: e.target.value } : prev,
                    )
                  }
                  className="p-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md"
                />
              </label>

              <div className="flex flex-col gap-gutter-xs pt-2 border-t border-light-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-sm font-semibold text-light-on-surface">
                    Opciones (precio y duración)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingService((prev) => {
                        if (!prev) return prev;
                        const nextVar: ServiceVariant = {
                          id: `var-${Date.now()}`,
                          name: 'Nueva opción',
                          price: 45000,
                          durationMinutes: 45,
                        };
                        return { ...prev, variants: [...prev.variants, nextVar] };
                      })
                    }
                    className="font-label text-label-sm font-semibold text-light-secondary hover:underline cursor-pointer"
                  >
                    + Agregar opción
                  </button>
                </div>

                {editingService.variants.map((variant, idx) => (
                  <div
                    key={variant.id}
                    className="grid grid-cols-12 gap-gutter-xs items-center"
                  >
                    <input
                      type="text"
                      value={variant.name}
                      onChange={(e) =>
                        setEditingService((prev) => {
                          if (!prev) return prev;
                          const next = [...prev.variants];
                          next[idx] = { ...next[idx], name: e.target.value };
                          return { ...prev, variants: next };
                        })
                      }
                      className="col-span-5 min-h-[38px] px-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-sm"
                      placeholder="Nombre"
                    />
                    <input
                      type="number"
                      value={variant.price}
                      onChange={(e) =>
                        setEditingService((prev) => {
                          if (!prev) return prev;
                          const next = [...prev.variants];
                          next[idx] = {
                            ...next[idx],
                            price: Number(e.target.value) || 0,
                          };
                          return { ...prev, variants: next };
                        })
                      }
                      className="col-span-3 min-h-[38px] px-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-sm tabular-nums"
                      placeholder="Precio"
                    />
                    <input
                      type="number"
                      value={variant.durationMinutes}
                      onChange={(e) =>
                        setEditingService((prev) => {
                          if (!prev) return prev;
                          const next = [...prev.variants];
                          next[idx] = {
                            ...next[idx],
                            durationMinutes: Number(e.target.value) || 15,
                          };
                          return { ...prev, variants: next };
                        })
                      }
                      className="col-span-3 min-h-[38px] px-2 rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-sm tabular-nums"
                      placeholder="Min"
                    />
                    <button
                      type="button"
                      disabled={editingService.variants.length <= 1}
                      onClick={() =>
                        setEditingService((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            variants: prev.variants.filter(
                              (v) => v.id !== variant.id,
                            ),
                          };
                        })
                      }
                      aria-label="Eliminar opción"
                      className="col-span-1 flex justify-center text-light-error disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={() => setEditingService(null)}
                className="min-h-[42px] px-gutter-md rounded-full border border-light-outline-variant text-light-on-surface cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Cancelar
                </span>
              </button>
              <button
                type="button"
                disabled={!editingService.name.trim()}
                onClick={() => {
                  saveService(editingService);
                  setEditingService(null);
                }}
                className="min-h-[42px] px-gutter-lg rounded-full bg-light-primary text-light-on-primary disabled:opacity-50 cursor-pointer"
              >
                <span className="font-label text-label-md font-semibold">
                  Guardar servicio
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
