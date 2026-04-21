import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import AdminPage from '@/pages/AdminPage';
import BilanzperiodePage from '@/pages/BilanzperiodePage';
import AktivaErfassungPage from '@/pages/AktivaErfassungPage';
import PassivaErfassungPage from '@/pages/PassivaErfassungPage';
import GuvErfassungPage from '@/pages/GuvErfassungPage';
import StrukturbilanzPage from '@/pages/StrukturbilanzPage';
import AnalysekennzahlenPage from '@/pages/AnalysekennzahlenPage';
import PublicFormBilanzperiode from '@/pages/public/PublicForm_Bilanzperiode';
import PublicFormAktivaErfassung from '@/pages/public/PublicForm_AktivaErfassung';
import PublicFormPassivaErfassung from '@/pages/public/PublicForm_PassivaErfassung';
import PublicFormGuvErfassung from '@/pages/public/PublicForm_GuvErfassung';
import PublicFormStrukturbilanz from '@/pages/public/PublicForm_Strukturbilanz';
import PublicFormAnalysekennzahlen from '@/pages/public/PublicForm_Analysekennzahlen';
// <custom:imports>
const PeriodeErfassenPage = lazy(() => import('@/pages/intents/PeriodeErfassenPage'));
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/69e7741abc6634530ab40884" element={<PublicFormBilanzperiode />} />
              <Route path="public/69e7742195fa2bf906cd98ff" element={<PublicFormAktivaErfassung />} />
              <Route path="public/69e77423c06e73b413bcceac" element={<PublicFormPassivaErfassung />} />
              <Route path="public/69e77424b57c66901cc34883" element={<PublicFormGuvErfassung />} />
              <Route path="public/69e7742503fdf6b370f134b6" element={<PublicFormStrukturbilanz />} />
              <Route path="public/69e7742781081252bbac205e" element={<PublicFormAnalysekennzahlen />} />
              <Route element={<Layout />}>
                <Route index element={<DashboardOverview />} />
                <Route path="bilanzperiode" element={<BilanzperiodePage />} />
                <Route path="aktiva-erfassung" element={<AktivaErfassungPage />} />
                <Route path="passiva-erfassung" element={<PassivaErfassungPage />} />
                <Route path="guv-erfassung" element={<GuvErfassungPage />} />
                <Route path="strukturbilanz" element={<StrukturbilanzPage />} />
                <Route path="analysekennzahlen" element={<AnalysekennzahlenPage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                <Route path="intents/periode-erfassen" element={<Suspense fallback={null}><PeriodeErfassenPage /></Suspense>} />
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
