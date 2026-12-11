import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getFloatingStack } from '../FloatingStack/floatingStack';
import s from './Toast.module.css';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import CloseIcon from '@mui/icons-material/Close';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastData {
  variant: ToastVariant;
  message: string;
}

interface ToastProps {
  toast: ToastData | null;
  onClose: () => void;
  /** Tiempo (ms) antes de cerrarse solo. Los errores duran el doble. Por defecto 4000. */
  autoCloseMs?: number;
}

const ICON = {
  success: CheckCircleOutlineIcon,
  error: ErrorOutlineIcon,
  info: InfoOutlinedIcon,
};

/** Aviso flotante (esquina inferior derecha) para confirmar o informar el resultado de una acción. */
export default function Toast({ toast, onClose, autoCloseMs = 4000 }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const ms = toast.variant === 'error' ? autoCloseMs * 2 : autoCloseMs;
    const timer = setTimeout(onClose, ms);
    return () => clearTimeout(timer);
  }, [toast, onClose, autoCloseMs]);

  if (!toast) return null;
  const Icon = ICON[toast.variant];

  // Se renderiza en el stack flotante compartido con las alertas para no superponerse.
  return createPortal(
    <div
      className={`${s.toast} ${s[toast.variant]}`}
      role={toast.variant === 'error' ? 'alert' : 'status'}
      aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
    >
      <Icon className={s.icon} sx={{ fontSize: 20 }} />
      <span className={s.message}>{toast.message}</span>
      <button type="button" className={s.close} onClick={onClose} aria-label="Cerrar aviso">
        <CloseIcon sx={{ fontSize: 16 }} />
      </button>
    </div>,
    getFloatingStack(),
  );
}
