import type { ElementType, HTMLAttributes, ReactNode } from 'react';
import s from './Surface.module.css';

/**
 * Surface — contenedor transversal que "enmascara" cada ítem de la interfaz
 * (tarjetas, paneles, filas, bloques de formulario) con los colores del Diseño de Sitio.
 *
 * Úsalo en vez de escribir `background: #fff` / `border: 1px solid #e5e7eb` en cada página:
 * así todo respeta la paleta que la empresa configuró.
 */
type Tone = 'surface' | 'subtle' | 'muted' | 'page' | 'primary' | 'danger';
type Padding = 'none' | 'sm' | 'md' | 'lg';

interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  /** Color de fondo: surface (tarjeta), subtle/muted (zonas suaves), page (igual que la pantalla), primary/danger (tintes). */
  tone?: Tone;
  padding?: Padding;
  /** Dibuja el borde del tema (por defecto sí). */
  bordered?: boolean;
  /** Sombra suave. */
  elevated?: boolean;
  /** Resalta al pasar el mouse (para ítems clicables). */
  interactive?: boolean;
  /** Muestra una barra de color superior con la marca. */
  accent?: boolean;
  /** Etiqueta HTML a renderizar (div, section, li, article…). */
  as?: ElementType;
  children?: ReactNode;
}

export default function Surface({
  tone = 'surface',
  padding = 'md',
  bordered = true,
  elevated = false,
  interactive = false,
  accent = false,
  as: Tag = 'div',
  className,
  children,
  ...rest
}: SurfaceProps) {
  const classes = [
    s.surface,
    s[tone],
    s[`pad_${padding}`],
    bordered ? s.bordered : '',
    elevated ? s.elevated : '',
    interactive ? s.interactive : '',
    accent ? s.accent : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag className={classes} {...rest}>
      {children}
    </Tag>
  );
}
