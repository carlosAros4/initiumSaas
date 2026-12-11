import s from '../Animals.module.css';
import c from './Clinical.module.css';
import ButtonInitium from '../../../../transversal/ui/Button/ButtonInitium';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { formatDateTime } from '../../../../../utils/date';
import { EXAM_STATUS_LABEL, type PetConsultation, type PetDocument } from '../../../../../types/petClinical';
import PrescriptionCard from './PrescriptionCard';
import LinkedDocuments from './LinkedDocuments';
import type { PetDownloads } from './usePetDownloads';

interface Props {
  consultation: PetConsultation;
  documents: PetDocument[];
  downloads: PetDownloads;
  /** false si la mascota falleció (no se emiten recetas) */
  canPrescribe: boolean;
  onEdit: () => void;
  onCreatePrescription: () => void;
  onAttach: () => void;
}

const vital = (v: number | null, unit: string) => (v == null ? '—' : `${v} ${unit}`);

export default function ConsultationDetail({
  consultation: x, documents, downloads, canPrescribe, onEdit, onCreatePrescription, onAttach,
}: Props) {
  return (
    <div className={s.detail}>
      <div className={s.detailHeader}>
        <div className={s.detailMeta}>
          <span className={s.metaItem}><EventOutlinedIcon sx={{ fontSize: 16 }} /> {formatDateTime(x.consultedAt)}</span>
          {x.branchName && <span className={s.metaItem}><PlaceOutlinedIcon sx={{ fontSize: 16 }} /> {x.branchName}</span>}
          {x.vetName && <span className={s.metaItem}><MedicalServicesOutlinedIcon sx={{ fontSize: 16 }} /> {x.vetName}</span>}
        </div>
        <div className={s.detailHeaderActions}>
          <ButtonInitium size="sm" variant="outlined" onClick={onEdit} startIcon={<EditOutlinedIcon fontSize="small" />}>
            Editar
          </ButtonInitium>
          <ButtonInitium size="sm" variant="outlined" onClick={onAttach} startIcon={<AttachFileIcon fontSize="small" />}>
            Adjuntar
          </ButtonInitium>
          {canPrescribe && (
            <ButtonInitium size="sm" onClick={onCreatePrescription} startIcon={<ReceiptLongOutlinedIcon fontSize="small" />}>
              Hacer receta
            </ButtonInitium>
          )}
        </div>
      </div>

      <h3 className={s.detailReason}>{x.reason || 'Consulta en curso (sin motivo registrado)'}</h3>

      <div className={s.vitals}>
        <div className={s.vital}><span className={s.vitalK}>Temperatura</span><span className={s.vitalV}>{vital(x.temperatureC, '°C')}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Frec. cardíaca</span><span className={s.vitalV}>{vital(x.heartRate, 'lpm')}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Frec. respiratoria</span><span className={s.vitalV}>{vital(x.respRate, 'rpm')}</span></div>
        <div className={s.vital}><span className={s.vitalK}>Peso</span><span className={s.vitalV}>{vital(x.weightKg, 'kg')}</span></div>
      </div>

      <Field label="Anamnesis" value={x.anamnesis} />
      <Field label="Examen físico" value={x.physicalExam} />
      <Field label="Diagnóstico" value={x.diagnosis} />
      <Field label="Tratamiento" value={x.treatment} />
      <Field label="Pronóstico" value={x.prognosis} />

      <div className={s.detailSection}>
        <span className={s.detailLabel}>Exámenes complementarios</span>
        {x.exams.length === 0 ? (
          <p className={s.muted}>No se solicitaron exámenes.</p>
        ) : (
          <table className={s.table}>
            <thead><tr><th>Examen</th><th>Resultado</th><th>Estado</th></tr></thead>
            <tbody>
              {x.exams.map((e, i) => (
                <tr key={e.id ?? i}>
                  <td>{e.name}</td>
                  <td>{e.result ?? '—'}</td>
                  <td><span className={s.chip}>{EXAM_STATUS_LABEL[e.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {x.prescriptions.length > 0 && (
        <div className={s.detailSection}>
          <span className={s.detailLabel}>Recetas emitidas</span>
          <div className={c.linkedList}>
            {x.prescriptions.map((rx) => (
              <PrescriptionCard key={rx.id} prescription={rx} downloading={downloads.busyKey === `rx${rx.id}`}
                onDownload={() => downloads.downloadPrescription(rx)} />
            ))}
          </div>
        </div>
      )}

      <LinkedDocuments documents={documents} downloads={downloads} />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>{label}</span>
      <p className={`${s.detailText} ${c.preWrap}`}>{value}</p>
    </div>
  );
}
