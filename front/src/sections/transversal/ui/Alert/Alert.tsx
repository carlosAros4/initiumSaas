import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CloseIcon from '@mui/icons-material/Close';
import { getFloatingStack } from '../FloatingStack/floatingStack';
import s from './Alert.module.css';

export type AlertVariant = 'info' | 'warning' | 'error' | 'success';

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  message: string;
  className?: string;
  /** Callback invocado para cerrar/eliminar la alerta. */
  onClose?: () => void;
  /**
   * Tiempo (ms) tras el cual se auto-cierra la alerta flotante. Por defecto 4000.
   * Errores y advertencias duran el doble. En modo `inline` solo aplica a success con `onClose`.
   */
  autoCloseMs?: number;
  /**
   * Por defecto la alerta es flotante (esquina inferior derecha, sobre todo el contenido).
   * `inline` la deja dentro del flujo de la página: usar solo para mensajes que reemplazan
   * el contenido (ej. "no se encontró el registro") o vistas de ejemplo.
   */
  inline?: boolean;
}

export default function AlertInitium({
  variant = 'error',
  title,
  message,
  className,
  onClose,
  autoCloseMs = 4000,
  inline = false,
}: AlertProps) {
  // Cierre local para alertas flotantes sin onClose; se reinicia si cambia el mensaje.
  const [hidden, setHidden] = useState(false);
  useEffect(() => setHidden(false), [message, variant]);

  // Ref para que un onClose definido inline no reinicie el temporizador en cada render del padre.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const hasOnClose = !!onClose;

  useEffect(() => {
    if (inline) {
      if (variant !== 'success' || !hasOnClose) return;
      const timer = setTimeout(() => onCloseRef.current?.(), autoCloseMs);
      return () => clearTimeout(timer);
    }
    const ms = variant === 'success' || variant === 'info' ? autoCloseMs : autoCloseMs * 2;
    const timer = setTimeout(() => (onCloseRef.current ? onCloseRef.current() : setHidden(true)), ms);
    return () => clearTimeout(timer);
  }, [inline, variant, message, hasOnClose, autoCloseMs]);

  const close = () => (onCloseRef.current ? onCloseRef.current() : setHidden(true));

  if (!inline && hidden) return null;

  const node = (
    <div
      className={`${s.alert} ${s[variant]}${inline ? '' : ` ${s.floating}`}${className ? ` ${className}` : ''}`}
      role="alert"
      aria-live="assertive"
    >
      <div className={s.alertContent}>
        {title && <p className={s.alertTitle}>{title}</p>}
        <p className={s.alertMessage}>{message}</p>
      </div>
      {!inline && (
        <button type="button" className={s.close} onClick={close} aria-label="Cerrar aviso">
          <CloseIcon sx={{ fontSize: 16 }} />
        </button>
      )}
    </div>
  );

  return inline ? node : createPortal(node, getFloatingStack());
}
