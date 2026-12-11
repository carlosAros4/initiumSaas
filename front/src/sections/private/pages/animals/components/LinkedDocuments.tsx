import s from '../Animals.module.css';
import c from './Clinical.module.css';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import { DOCUMENT_TYPE_LABEL, type PetDocument } from '../../../../../types/petClinical';
import type { PetDownloads } from './usePetDownloads';

/** Documentos asociados a una consulta u hospitalización (dentro de su detalle) */
export default function LinkedDocuments({ documents, downloads }: { documents: PetDocument[]; downloads: PetDownloads }) {
  if (documents.length === 0) return null;
  return (
    <div className={s.detailSection}>
      <span className={s.detailLabel}>Documentos adjuntos</span>
      <div className={c.linkedList}>
        {documents.map((d) => (
          <div key={d.id} className={c.linkedItem}>
            <DescriptionOutlinedIcon sx={{ fontSize: 18 }} />
            <span title={d.name}>{d.name} · {DOCUMENT_TYPE_LABEL[d.type]}</span>
            <button type="button" className={c.iconAction} disabled={downloads.busyKey === `doc${d.id}`}
              onClick={() => downloads.downloadDocument(d)} title="Descargar" aria-label={`Descargar ${d.name}`}>
              <DownloadOutlinedIcon fontSize="small" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
