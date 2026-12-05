import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileModal from './ProfileModal'
import style from './Headers.module.css'
import ModalLateral from '../../../transversal/modal/lateral/ModalLateral'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MenuIcon from '@mui/icons-material/Menu';
import { SelectCompanyModal } from '../utilitatios/SelectCompanyModal/SelectCompanyModal'
import { SelectBranchModal } from '../utilitatios/SelectBranchModal/SelectBranchModal'
import type { Branch, Company } from '../../../../types/session'
import { useCallApi } from '../../../../hooks/useCallApi'
import { useSession } from '../../../../hooks/useSession'
interface HeadersProps {
  onMenuToggle: () => void
}

const Headers = ({ onMenuToggle }: HeadersProps) => {
  const { cliente, companies, companySelect, branchSelect, branches, updateCompanyFavorite, resetSession } = useSession();
  const { fetcher } = useCallApi()
  const navigate = useNavigate()
  const [loadingButton,setLoadingButton] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false);
  const [openChangeCompany, setOpenChangeCompany] = useState(false);
  const [openChangeBranch, setOpenChangeBranch] = useState(false);
  const firstName = cliente?.firstName || ''
  const lastName = cliente?.lastName || ''
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'U'
  const userName = firstName || 'Usuario'

  const selectCompany = (company: Company, favorite: boolean) => {
    setLoadingButton(true);
    updateCompanyFavorite(company.id, favorite);
    fetcher({
      clientType: 'InitiumSaaS-Private',
      path: 'session/company',
      method: 'POST',
      body: { id: company.id, favorite }
    }).then(() => {
      setOpenChangeCompany(false);
      setLoadingButton(false);
      // Limpiar sesión y volver a cargar Transition desde cero
      resetSession();
      navigate('/site', { replace: true });
    }).catch(() => {
      setLoadingButton(false);
    })
  }

  const selectBranch = (branch: Branch, favorite: boolean) => {
    setLoadingButton(true);
    fetcher({
      clientType: 'InitiumSaaS-Private',
      path: 'session/branch',
      method: 'POST',
      body: { id: branch.id, favorite }
    }).then(() => {
      setOpenChangeBranch(false);
      setLoadingButton(false);
      // Limpiar sesión y volver a cargar Transition desde cero (como cambio de empresa)
      resetSession();
      navigate('/site', { replace: true });
    }).catch(() => {
      setLoadingButton(false);
    })
  }

  return (
    <>
      <header className={style.header}>
        <div className={style.spacer} />

        {/* Empresa */}
        {(() => {
          const canChange = !!companies && companies.length > 1
          return (
            <button
              type="button"
              className={`${style.chip} ${canChange ? style.chipClickable : ""}`}
              onClick={() => { if (canChange) setOpenChangeCompany(true) }}
              disabled={!canChange}
              title={canChange ? "Cambiar de empresa" : undefined}
            >
              <BusinessOutlinedIcon className={style.chipIcon} />
              <span className={style.companyName}>{companySelect?.name}</span>
              {canChange && <ExpandMoreIcon className={style.chevron} />}
            </button>
          )
        })()}

        {/* Sucursal */}
        {branchSelect && (() => {
          const canChange = !!branches && branches.length > 1
          return (
            <button
              type="button"
              className={`${style.chip} ${canChange ? style.chipClickable : ""}`}
              onClick={() => { if (canChange) setOpenChangeBranch(true) }}
              disabled={!canChange}
              title={canChange ? "Cambiar de sucursal" : undefined}
            >
              <PlaceOutlinedIcon className={style.chipIcon} />
              <span className={style.companyName}>{branchSelect.name}</span>
              {canChange && <ExpandMoreIcon className={style.chevron} />}
            </button>
          )
        })()}

        {/* Botón de perfil */}
        <button className={`${style.profileBtn} ${profileOpen ? style.active : ""}`} onClick={() => setProfileOpen(true)}>
          <div className={style.avatar}>{initials}</div>
          <span className={style.userName}>Hola, {userName}</span>
          <ExpandMoreIcon className={style.chevron} />
        </button>

        {/* Hamburguesa - solo mobile, a la derecha */}
        <button className={style.hamburger} onClick={onMenuToggle} aria-label="Abrir menú">
          <MenuIcon />
        </button>
      </header>


      <ModalLateral
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={'Usuario'}>
        <ProfileModal onNavigate={() => setProfileOpen(false)} />
      </ModalLateral>


      {openChangeCompany && <SelectCompanyModal
        companies={companies}
        companySelect={companySelect}
        variant='change'
        onSelect={selectCompany}
        onClose={() => { setOpenChangeCompany(false) }}
        loading={loadingButton}
      />
      }

      {openChangeBranch && branches && (
        <SelectBranchModal
          branches={branches}
          branchSelect={branchSelect}
          variant='change'
          onSelect={selectBranch}
          onClose={() => { setOpenChangeBranch(false) }}
          loading={loadingButton}
        />
      )}
    </>
  )
}

export default Headers
