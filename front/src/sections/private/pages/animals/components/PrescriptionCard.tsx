import s from '../Animals.module.css';
import c from './Clinical.module.css';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { formatDateTime } from '../../../../../utils/date';
import type { PetPrescription } from '../../../../../types/petClinical';

interface Props {
  prescription: PetPrescription;
  /** Texto del origen (ej. 'Consulta: Control anual'); se omite si no se pasa */
  origin?: string;
  downloading: boolean;
  onDownload: () => void;
}

/** Receta emitida con su botón para descargar el PDF */
export default function PrescriptionCard({ prescription: rx, origin, downloading, onDownload }: Props) {
  return (
    <div className={s.rxCard}>
      <div className={c.rxCardHead}>
        <span className={s.rxHead}>
          {formatDateTime(rx.issuedAt)} · {rx.vetName ?? 'Veterinario'}
          {rx.branchName && ` · ${rx.branchName}`}
        </span>
        <button type="button" className={c.iconAction} onClick={onDownload} disabled={downloading}
          title="Descargar PDF" aria-label="Descargar PDF de la receta">
          <PictureAsPdfOutlinedIcon fontSize="small" />
        </button>
      </div>
      {origin && <span className={c.rxOrigin}>{origin}</span>}
      {rx.diagnosis && <span className={c.rxNotes}><b>Diagnóstico:</b> {rx.diagnosis}</span>}
      <ul className={s.rxList}>
        {rx.items.map((it, i) => (
          <li key={i}>
            <strong>{it.drug}</strong>
            {[it.dose, it.frequency, it.duration].some(Boolean) && ' — '}
            {[it.dose, it.frequency, it.duration].filter(Boolean).join(', ')}
          </li>
        ))}
      </ul>
      {rx.notes && <span className={c.rxNotes}>{rx.notes}</span>}
    </div>
  );
}
