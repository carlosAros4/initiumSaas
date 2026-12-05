import { useState } from 'react';
import ModalLateral from '../../../transversal/modal/lateral/ModalLateral';
import CenterModal from '../../../transversal/modal/central/CenterModal';
import Login from '../../components/login/Login';
import RegisterCompany from '../../components/RegisterCompany/RegisterCompany';
import { RegisterCompanyContextProvider } from '../../../../context/registerCompany/RegisterCompanyProvider';

/**
 * Reutiliza los mismos modales de login y registro del header original,
 * para que cada variante de la home tenga su propio diseño de navegación.
 */
export function useAuthModals() {
  const [registerOpen, setRegisterOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const modals = (
    <>
      {registerOpen && (
        <ModalLateral open={registerOpen} onClose={() => setRegisterOpen(false)} title="Crea tu Empresa">
          <RegisterCompanyContextProvider>
            <RegisterCompany />
          </RegisterCompanyContextProvider>
        </ModalLateral>
      )}
      {loginOpen && (
        <CenterModal open={loginOpen} onClose={() => setLoginOpen(false)} title="Login Usuario">
          <Login onSuccess={() => setLoginOpen(false)} />
        </CenterModal>
      )}
    </>
  );

  return {
    openLogin: () => setLoginOpen(true),
    openRegister: () => setRegisterOpen(true),
    modals,
  };
}
