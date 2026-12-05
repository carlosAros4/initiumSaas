import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './sections/public/home/HomePage';

const HomeClinico = lazy(() => import('./sections/public/home/variants/clinico/HomeClinico'));
const HomeCalido = lazy(() => import('./sections/public/home/variants/calido/HomeCalido'));
const HomeOscuro = lazy(() => import('./sections/public/home/variants/oscuro/HomeOscuro'));
import { useAuth } from './context/login/AuthContext';
import { SessionProvider } from './context/session/SessionContextProvider';
import Transition from './transition';

import NotFound from './sections/public/notFound/NotFound';
import { useSession } from './hooks/useSession';

interface SiteNameItem {
  nameSite: string;
}

function TransitionWrapper() {
  const { sessionKey } = useSession();
  return <Transition key={sessionKey} />;
}

function App() {
  const { flagLogin } = useAuth();
  // const { useFetch } = useCallApi();


  // const {data,isLoading} =  useFetch<SiteNameItem[]>({
  //     clientType: 'InitiumSaaS-Public',
  //     path: 'sales-company/public/sites',
  //     method: 'GET',
  //   })

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      {/* Variantes de diseño de la home (comparar y elegir una) */}
      <Route path="/home/1" element={<Suspense fallback={null}><HomeClinico /></Suspense>} />
      <Route path="/home/2" element={<Suspense fallback={null}><HomeCalido /></Suspense>} />
      <Route path="/home/3" element={<Suspense fallback={null}><HomeOscuro /></Suspense>} />
      {/* {!isLoading && data.length != 0 &&  data.map((site) => (
          <Route
            key={site.nameSite}
            path={`public/${site.nameSite}`}
            element={<Sales nameSite={site.nameSite} />}
          />
        ))
      } */}
      <Route
        path="/site/*"
        element={
          flagLogin ? (
            <SessionProvider>
              <TransitionWrapper />
            </SessionProvider>
          ) : (
            <Navigate to="/" replace />
          )
        }
      />
       <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;



