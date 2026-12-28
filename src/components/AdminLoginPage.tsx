import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Flower2,
  Lock,
  Mail,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';

export function AdminLoginPage() {
  const { settings, loginAdmin, navigate } = useSalon();
  const [email, setEmail] = useState('laura@rosaatelier.co');
  const [password, setPassword] = useState('rosaatelier2026');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginAdmin(email, password);
    if (res.ok) {
      setErrorMessage(null);
      navigate('admin-dashboard');
    } else {
      setErrorMessage(
        res.error ??
          'El correo o la contraseña no coinciden. Verifica tus datos e inténtalo de nuevo.',
      );
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface px-page-margin py-gutter-xl">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-light-primary-container text-light-on-primary-container shadow-sm">
            <Flower2 className="w-7 h-7" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-headline text-headline-lg font-bold text-light-on-surface">
              {settings.name}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Panel privado de administración (/admin)
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <article className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl shadow-sm flex flex-col gap-gutter-md">
          {errorMessage && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm"
            >
              <AlertCircle
                className="w-5 h-5 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col">
                <span className="font-label text-label-md font-semibold">
                  Credenciales incorrectas
                </span>
                <span className="font-body text-body-sm">{errorMessage}</span>
              </div>
            </div>
          )}

          <form
            noValidate
            onSubmit={handleSubmit}
            className="flex flex-col gap-gutter-md"
          >
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md font-semibold text-light-on-surface">
                Correo electrónico
              </span>
              <div className="relative flex items-center">
                <Mail
                  className="w-5 h-5 text-light-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="administracion@rosaatelier.co"
                  className="w-full min-h-[44px] pl-10 pr-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container"
                />
              </div>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md font-semibold text-light-on-surface">
                Contraseña
              </span>
              <div className="relative flex items-center">
                <Lock
                  className="w-5 h-5 text-light-on-surface-variant absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ingresa tu contraseña"
                  className="w-full min-h-[44px] pl-10 pr-12 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-body-md text-light-on-surface focus:border-light-secondary focus:ring-2 focus:ring-light-primary-container"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Mostrar u ocultar contraseña"
                  className="absolute right-2 w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-150 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] mt-gutter-xs rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-brand-pink transition-colors duration-150 flex items-center justify-center cursor-pointer"
            >
              <span className="font-label text-label-lg font-semibold">
                Iniciar sesión
              </span>
            </button>
          </form>

          <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate('catalog')}
              className="font-label text-label-sm font-semibold text-light-on-surface-variant hover:text-light-on-surface flex items-center gap-gutter-xs cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Ir al catálogo público
            </button>
            <button
              type="button"
              onClick={() =>
                setErrorMessage((prev) =>
                  prev
                    ? null
                    : 'El correo o la contraseña no coinciden. Verifica tus datos e inténtalo de nuevo.',
                )
              }
              className="font-label text-label-sm font-semibold text-light-secondary hover:underline cursor-pointer"
            >
              Simular error
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
