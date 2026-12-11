import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { slugify } from '../../../../utils/slugify'
import type { PageTree } from '../../../../types/page-tree'
import style from './Nav.module.css'
import { useSession } from '../../../../hooks/useSession'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined'
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined'
import PetsOutlinedIcon from '@mui/icons-material/PetsOutlined'
import WhatsAppIcon from '@mui/icons-material/WhatsApp'
import LocalHospitalOutlinedIcon from '@mui/icons-material/LocalHospitalOutlined'
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined'
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined'
import LockPersonOutlinedIcon from '@mui/icons-material/LockPersonOutlined'
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined'
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined'
import DrawOutlinedIcon from '@mui/icons-material/DrawOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import PointOfSaleOutlinedIcon from '@mui/icons-material/PointOfSaleOutlined'
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined'
import CircleOutlinedIcon from '@mui/icons-material/CircleOutlined'
import CloseIcon from '@mui/icons-material/Close'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'

/** Ícono por `page.module` (key del componentRegistry) o, si no tiene, por `page.slug`. */
const ICONS: Record<string, ReactNode> = {
  home: <HomeOutlinedIcon />,
  clients: <PeopleAltOutlinedIcon />,
  animals: <PetsOutlinedIcon />,
  animalProfile: <PetsOutlinedIcon />,
  whatsApp: <WhatsAppIcon />,
  Hospitalization: <LocalHospitalOutlinedIcon />,
  medicalConsultation: <MedicalServicesOutlinedIcon />,
  productos: <Inventory2OutlinedIcon />,
  ventasProductos: <Inventory2OutlinedIcon />,
  ventasSettings: <StorefrontOutlinedIcon />,
  access: <LockPersonOutlinedIcon />,
  branches: <AccountTreeOutlinedIcon />,
  globalAccess: <AdminPanelSettingsOutlinedIcon />,
  prescriptionConfig: <ReceiptLongOutlinedIcon />,
  siteDesign: <PaletteOutlinedIcon />,
  doctorSignature: <DrawOutlinedIcon />,
  species: <PetsOutlinedIcon />,
  // labels (por slug)
  settings: <SettingsOutlinedIcon />,
  'Ventas-menu-principal': <PointOfSaleOutlinedIcon />,
  'digital.docs': <DescriptionOutlinedIcon />,
}

const iconFor = (node: PageTree, depth: number) => {
  const icon = (node.module && ICONS[node.module]) || ICONS[node.slug]
  if (icon) return icon
  if (depth > 0) return <CircleOutlinedIcon className={style.dotIcon} />
  return node.type === 'label' ? <FolderOutlinedIcon /> : <CircleOutlinedIcon className={style.dotIcon} />
}

/** ¿La ruta actual cae dentro de este nodo o de sus hijos? (para abrir el grupo y marcarlo) */
const containsPath = (node: PageTree, basePath: string, pathname: string): boolean => {
  if (node.url) {
    const href = `${basePath}${node.url.startsWith('/') ? node.url : '/' + node.url}`
    if (pathname === href || pathname.startsWith(href + '/')) return true
  }
  return node.children?.some((c) => containsPath(c, basePath, pathname)) ?? false
}

interface NavItemProps {
  node: PageTree
  basePath: string
  depth?: number
  onNavigate?: () => void
}

const NavItem = ({ node, basePath, depth = 0, onNavigate }: NavItemProps) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const inside = containsPath(node, basePath, pathname)
  const [open, setOpen] = useState(inside)
  const hasChildren = node.children && node.children.length > 0
  const icon = <span className={style.icon}>{iconFor(node, depth)}</span>

  const children = hasChildren && (
    <ul className={`${style.subList} ${open || node.type !== 'label' ? style.subOpen : ''}`}>
      {node.children.map(child => (
        <NavItem key={child.id} node={child} basePath={basePath} depth={depth + 1} onNavigate={onNavigate} />
      ))}
    </ul>
  )

  // type: "label" — no es accionable, solo agrupa hijos
  if (node.type === 'label') {
    return (
      <li className={style.item}>
        <button
          type="button"
          className={`${style.link} ${inside ? style.groupActive : ''}`}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {icon}
          <span className={style.text}>{node.name}</span>
          {hasChildren && <KeyboardArrowDownIcon className={`${style.chevron} ${open ? style.chevronOpen : ''}`} />}
        </button>
        {children}
      </li>
    )
  }

  if ((node.type === 'link' || node.type === 'module') && node.url) {
    const href = `${basePath}${node.url.startsWith('/') ? node.url : '/' + node.url}`

    // type: "link" — enlace accionable con NavLink
    if (node.type === 'link') {
      return (
        <li className={style.item}>
          <NavLink
            to={href}
            className={({ isActive }) => `${style.link} ${isActive ? style.active : ''}`}
            onClick={onNavigate}
          >
            {icon}
            <span className={style.text}>{node.name}</span>
          </NavLink>
          {children}
        </li>
      )
    }

    // type: "module" — navega con useNavigate a la url
    const isActive = pathname === href || pathname.startsWith(href + '/')
    return (
      <li className={style.item}>
        <button
          className={`${style.link} ${isActive ? style.active : ''}`}
          onClick={() => {
            navigate(href)
            onNavigate?.()
          }}
          type="button"
          aria-current={isActive ? 'page' : undefined}
        >
          {icon}
          <span className={style.text}>{node.name}</span>
        </button>
        {children}
      </li>
    )
  }

  return null
}

interface NavProps {
  open: boolean
  onClose: () => void
}

const Nav = ({ open, onClose }: NavProps) => {
  const { pageTree, companySelect } = useSession()
  const companySlug = companySelect ? slugify(companySelect.name) : ''
  const basePath = `/site/${companySlug}`
  const buscarScope = (nodes: PageTree[], scope: string): PageTree[] => {
    for (const node of nodes) {
      if (node.slug === scope) return [node]
      if (node.children.length > 0) {
        const found = buscarScope(node.children, scope)
        if (found.length > 0) return found
      }
    }
    return []
  }

  const menuRoot = pageTree ? buscarScope(pageTree, 'menu-principal') : []
  // Si encontramos el nodo "menu-principal", pintamos sus hijos
  const items = menuRoot.length > 0 && menuRoot[0].children.length > 0
    ? menuRoot[0].children
    : menuRoot

  const companyName = companySelect?.name ?? ''

  return (
    <nav className={`${style.nav} ${open ? style.open : ''}`} aria-label="Navegación principal">
      <div className={style.logoRow}>
        <div className={style.logo}>
          {companySelect?.logo
            ? <img src={companySelect.logo} alt="" />
            : <span className={style.logoMark}>{companyName.charAt(0).toUpperCase() || 'I'}</span>}
          <span className={style.logoText} title={companyName}>{companyName}</span>
        </div>
        <button className={style.closeBtn} onClick={onClose} aria-label="Cerrar menú">
          <CloseIcon fontSize="small" />
        </button>
      </div>

      <p className={style.section}>Menú</p>
      <ul className={style.list}>
        {items.map(node => (
          <NavItem key={node.id} node={node} basePath={basePath} onNavigate={onClose} />
        ))}
      </ul>
    </nav>
  )
}

export default Nav
