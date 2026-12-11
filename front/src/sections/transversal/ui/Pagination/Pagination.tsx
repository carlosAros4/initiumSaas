import s from './Pagination.module.css';

interface PaginationProps {
  /** Página actual (desde 1) */
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  className?: string;
}

/** Paginador simple para listas en memoria: "1–10 de 37" + anterior / siguiente. No se muestra si cabe todo en una página. */
export default function Pagination({ page, pageSize, totalItems, onPageChange, className }: PaginationProps) {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  return (
    <nav className={`${s.pagination}${className ? ` ${className}` : ''}`} aria-label="Paginación">
      <span className={s.text}>{from}–{to} de {totalItems}</span>
      <button type="button" className={s.btn} disabled={page <= 1}
        onClick={() => onPageChange(page - 1)} aria-label="Página anterior">
        ‹
      </button>
      <span className={s.text}>Página {page} de {totalPages}</span>
      <button type="button" className={s.btn} disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)} aria-label="Página siguiente">
        ›
      </button>
    </nav>
  );
}

/** Devuelve la porción de `items` que corresponde a la página (desde 1). */
export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  return items.slice((page - 1) * pageSize, page * pageSize);
}
