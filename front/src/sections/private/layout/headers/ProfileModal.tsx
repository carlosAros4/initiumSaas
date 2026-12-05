import ButtonInitium from '../../../transversal/ui/Button/ButtonInitium';
import { useAuth } from '../../../../context/login/AuthContext'
import style from './ProfileModal.module.css'
import LogoutIcon from '@mui/icons-material/Logout';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import MailOutlinedIcon from '@mui/icons-material/MailOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import { useSession } from '../../../../hooks/useSession';
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import { useNavigate } from 'react-router-dom';
import { slugify } from '../../../../utils/slugify';

interface ProfileModalProps {
  /** Se llama al navegar (para cerrar el panel lateral) */
  onNavigate?: () => void
}

const ProfileModal = ({ onNavigate }: ProfileModalProps) => {
  const { logout } = useAuth()
  const { cliente, companySelect, branchSelect } = useSession()
  const navigate = useNavigate()

  const goToProfile = () => {
    navigate(`/site/${companySelect ? slugify(companySelect.name) : ''}/mi-perfil`)
    onNavigate?.()
  }

  const firstName = cliente?.firstName ?? ''
  const lastName = cliente?.lastName ?? ''
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'U'

  return (
    <div className={style.container}>
      <div className={style.top}>
        {/* Tarjeta del usuario */}
        <div className={style.userCard}>
          <div className={style.avatar}>{initials}</div>
          <div className={style.userInfo}>
            <span className={style.userName}>{firstName} {lastName}</span>
            {cliente?.email && (
              <span className={style.userMeta}><MailOutlinedIcon sx={{ fontSize: 15 }} />{cliente.email}</span>
            )}
            {cliente?.rut && (
              <span className={style.userMeta}><BadgeOutlinedIcon sx={{ fontSize: 15 }} />{cliente.rut}-{cliente.dv}</span>
            )}
          </div>
        </div>

        {/* Contexto de trabajo */}
        <div className={style.context}>
          {companySelect?.name && (
            <div className={style.contextItem}>
              <BusinessOutlinedIcon sx={{ fontSize: 18 }} />
              <div><span className={style.contextLabel}>Empresa</span><span className={style.contextValue}>{companySelect.name}</span></div>
            </div>
          )}
          {branchSelect?.name && (
            <div className={style.contextItem}>
              <PlaceOutlinedIcon sx={{ fontSize: 18 }} />
              <div><span className={style.contextLabel}>Sucursal</span><span className={style.contextValue}>{branchSelect.name}</span></div>
            </div>
          )}
        </div>

        {/* Opciones (cambiar contraseña y preferencias aún sin implementar) */}
        <div className={style.menuList}>
          <button className={style.menuItem} onClick={goToProfile}>
            <span className={style.menuIcon}><AccountCircleOutlinedIcon fontSize="small" /></span>
            <span>Ver mi perfil</span>
            <ChevronRightIcon className={style.chevron} />
          </button>
          <button className={style.menuItem} disabled title="Próximamente">
            <span className={style.menuIcon}><KeyOutlinedIcon fontSize="small" /></span>
            <span>Cambiar contraseña</span>
            <span className={style.soon}>Pronto</span>
            <ChevronRightIcon className={style.chevron} />
          </button>
          <button className={style.menuItem} disabled title="Próximamente">
            <span className={style.menuIcon}><TuneOutlinedIcon fontSize="small" /></span>
            <span>Preferencias</span>
            <span className={style.soon}>Pronto</span>
            <ChevronRightIcon className={style.chevron} />
          </button>
        </div>
      </div>

      <div className={style.footer}>
        <ButtonInitium fullWidth variant="outlined" onClick={logout} startIcon={<LogoutIcon />}>
          Cerrar sesión
        </ButtonInitium>
      </div>
    </div>
  )
}

export default ProfileModal
