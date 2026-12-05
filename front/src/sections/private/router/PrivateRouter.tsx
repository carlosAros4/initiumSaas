import { Routes, Route, Navigate } from 'react-router-dom';
import componentRegistry from './componentRegistry';
import { Layout } from '../layout/Layout';
import NotFound from '../pages/notFound/NotFound';
import { slugify } from '../../../utils/slugify';
import { useSession } from '../../../hooks/useSession';
import { lazy, Suspense } from 'react';
import Spinner from '../../transversal/ui/Spinner/Spinner';

// Perfil personal: ruta fija (no es una página del menú ni requiere access_key)
const MyProfile = lazy(() => import('../pages/profile/MyProfile'));

export function PrivateRouter() {
  const { modules, companySelect } = useSession();
  const companyName = companySelect ? slugify(companySelect.name) : "";
  return (    
      <Routes>
       
        <Route index element={<Navigate to={`${companyName}/home`} replace />} />
        <Route path={`${companyName}/*`} element={<Layout />}>
        
          {modules.map((map) => {
            const Component = componentRegistry[map.module];

            if (!Component) {
              console.warn(`[PrivateRouter] No se encontró componente para key: "${map.module}"`);
              return null;
            }
            const relativePath = map.url.startsWith('/') ? map.url.slice(1) : map.url;
            return (
              <Route
                key={map.module}
                path={relativePath}
                element={<Component />}
              />
            );
          })}
          <Route
            path="mi-perfil"
            element={<Suspense fallback={<Spinner size="md" isVisibleModule />}><MyProfile /></Suspense>}
          />
          <Route index element={<Navigate to="home" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
         
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>    
  );
}
