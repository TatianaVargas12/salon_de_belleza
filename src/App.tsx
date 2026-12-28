import { AdminDashboardPage } from './components/AdminDashboardPage';
import { AdminLoginPage } from './components/AdminLoginPage';
import { BookingFlowPage } from './components/BookingFlowPage';
import { CatalogPage } from './components/CatalogPage';
import { ConfirmationPage } from './components/ConfirmationPage';
import { SalonProvider, useSalon } from './context/SalonContext';

function AppRoutes() {
  const { route, isAdminAuthenticated, toastMessage } = useSalon();

  let page = <CatalogPage />;
  if (route === 'booking') {
    page = <BookingFlowPage />;
  } else if (route === 'confirmation') {
    page = <ConfirmationPage />;
  } else if (route === 'admin-login') {
    page = <AdminLoginPage />;
  } else if (route === 'admin-dashboard') {
    page = isAdminAuthenticated ? <AdminDashboardPage /> : <AdminLoginPage />;
  }

  return (
    <>
      {page}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-gutter-md py-gutter-sm rounded-full bg-light-on-surface text-light-background shadow-md font-label text-label-md font-semibold whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <SalonProvider>
      <AppRoutes />
    </SalonProvider>
  );
}
