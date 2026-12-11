import { useEffect, useState } from 'react';
import styles from './WhatsApp.module.css';
import { useCallApi } from '../../../../../../hooks/useCallApi';
import AlertInitium from '../../../../../transversal/ui/Alert/Alert';
import Spinner from '../../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlinedIcon from '@mui/icons-material/ErrorOutlined';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PageHeader from '../../../../../transversal/ui/PageHeader/PageHeader';
import { apiErrorMessage } from '../../../../../../utils/apiError';

/** Respuesta de GET settings/whatsapp: el token nunca vuelve, solo sus últimos 4 caracteres */
interface WhatsAppConfig {
  apiVersion: string;
  phoneNumberId: string;
  hasToken: boolean;
  tokenHint: string | null;
  active: boolean;
  updatedAt: string | null;
}

export default function WhatsApp() {
  const { useFetch, fetcher } = useCallApi();

  const [refreshKey, setRefreshKey] = useState(0);
  const { data, isLoading } = useFetch<WhatsAppConfig | null>({
    clientType: 'InitiumSaaS-Private',
    path: `settings/whatsapp?_r=${refreshKey}`,
    method: 'GET',
  });

  const [form, setForm] = useState({
    apiVersion: 'v21.0',
    phoneNumberId: '',
    token: '',
  });
  const [showToken, setShowToken] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    const fill = () => setForm({
      apiVersion: data.apiVersion ?? 'v21.0',
      phoneNumberId: data.phoneNumberId ?? '',
      token: '', // el token no vuelve del backend: se escribe solo para reemplazarlo
    });
    fill();
  }, [data]);

  const setField = (key: keyof typeof form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!form.apiVersion.trim()) {
      setError('La versión de la API es obligatoria.');
      return;
    }
    if (!form.phoneNumberId.trim()) {
      setError('El ID del número de teléfono es obligatorio.');
      return;
    }
    if (!form.token.trim() && !data?.hasToken) {
      setError('El token de acceso es obligatorio.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await fetcher<WhatsAppConfig>({
        clientType: 'InitiumSaaS-Private',
        path: 'settings/whatsapp',
        method: 'PUT',
        body: {
          apiVersion: form.apiVersion.trim(),
          phoneNumberId: form.phoneNumberId.trim(),
          token: form.token.trim() || null, // vacío = mantener el token guardado
        },
      });
      setSuccess('Configuración de WhatsApp guardada correctamente.');
      setRefreshKey((k) => k + 1);
    } catch (err) {
      setError(apiErrorMessage(err, 'No se pudo guardar la configuración. Verifica los datos.'));
    }
    setSaving(false);
  };

  if (isLoading) return <Spinner size="md" isVisibleModule />;

  return (
    <div className={styles.container}>
      <PageHeader
        icon={<WhatsAppIcon />}
        title="WhatsApp"
        subtitle="Conecta tu cuenta de WhatsApp Business para enviar recordatorios, recetas y confirmaciones."
      />

      <div className={styles.layout}>
      <div className={styles.card}>
        <div className={styles.cardHead}>
          <span className={styles.waLogo}><WhatsAppIcon /></span>
          <div className={styles.cardHeadText}>
            <h2 className={styles.cardTitle}>Credenciales de la Cloud API</h2>
            <span className={styles.cardSub}>Datos de Meta for Developers</span>
          </div>
          {data?.hasToken ? (
            <span className={`${styles.status} ${styles.statusOk}`}><CheckCircleIcon sx={{ fontSize: 16 }} /> Conectado</span>
          ) : (
            <span className={`${styles.status} ${styles.statusOff}`}><ErrorOutlinedIcon sx={{ fontSize: 16 }} /> Sin configurar</span>
          )}
        </div>
        {error && <AlertInitium variant="error" message={error} />}
        {success && <AlertInitium variant="success" message={success} onClose={() => setSuccess('')} />}

        <div className={styles.grid}>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>Versión de la API *</label>
            <input
              className={styles.input}
              value={form.apiVersion}
              onChange={(e) => setField('apiVersion', e.target.value)}
              placeholder="v21.0"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>ID del número de teléfono *</label>
            <input
              className={styles.input}
              value={form.phoneNumberId}
              inputMode="numeric"
              onChange={(e) => setField('phoneNumberId', e.target.value.replace(/\D/g, ''))}
              placeholder="123456789012345"
            />
          </div>
          <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
            <label className={styles.label}>
              Token de acceso {data?.hasToken ? `(guardado: ••••${data.tokenHint ?? ''})` : '*'}
            </label>
            <div className={styles.tokenWrap}>
              <input
                className={styles.input}
                type={showToken ? 'text' : 'password'}
                value={form.token}
                onChange={(e) => setField('token', e.target.value)}
                placeholder={data?.hasToken ? 'Déjalo vacío para mantener el token guardado' : 'Pega aquí el token de acceso'}
                autoComplete="off"
              />
              <button
                type="button"
                className={styles.toggleBtn}
                onClick={() => setShowToken((v) => !v)}
                aria-label={showToken ? 'Ocultar token' : 'Mostrar token'}
                title={showToken ? 'Ocultar token' : 'Mostrar token'}
              >
                {showToken ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
              </button>
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <ButtonInitium onClick={save} loading={saving} startIcon={<SaveOutlinedIcon fontSize="small" />}>Guardar configuración</ButtonInitium>
        </div>
      </div>

      {/* ── Mini manual ── */}
      <div className={styles.guideCard}>
        <h3 className={styles.guideTitle}><MenuBookOutlinedIcon fontSize="small" /> Cómo obtener estos datos</h3>
        <p className={styles.guideIntro}>
          Todos estos valores se obtienen desde{' '}
          <a
            className={styles.link}
            href="https://developers.facebook.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Meta for Developers <OpenInNewIcon sx={{ fontSize: 13, verticalAlign: '-2px' }} />
          </a>
          . Sigue estos pasos:
        </p>

        <ol className={styles.steps}>
          <li className={styles.step}>
            <span className={styles.stepTitle}>Crea una app de tipo "Negocios"</span>
            <p className={styles.stepText}>
              Entra a{' '}
              <a className={styles.link} href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer">
                developers.facebook.com/apps
              </a>{' '}
              y crea una nueva aplicación seleccionando el tipo <strong>Negocios</strong>.
              Luego agrega el producto <strong>WhatsApp</strong> a la app.
            </p>
          </li>

          <li className={styles.step}>
            <span className={styles.stepTitle}>Obtén el ID del número de teléfono</span>
            <p className={styles.stepText}>
              En el panel de WhatsApp &gt; <strong>Configuración de la API</strong>, en la sección
              "Enviar y recibir mensajes" verás el campo <strong>Identificador del número de teléfono</strong>
              {' '}(Phone number ID). Cópialo en el campo "ID del número de teléfono".
              Guía oficial:{' '}
              <a
                className={styles.link}
                href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
                target="_blank"
                rel="noopener noreferrer"
              >
                Primeros pasos con la Cloud API
              </a>
              .
            </p>
          </li>

          <li className={styles.step}>
            <span className={styles.stepTitle}>Copia el token de acceso</span>
            <p className={styles.stepText}>
              En la misma pantalla de <strong>Configuración de la API</strong> aparece un
              <strong> token de acceso temporal</strong>. Para producción, genera un
              <strong> token permanente</strong> desde un usuario del sistema en el
              Administrador comercial. Más info:{' '}
              <a
                className={styles.link}
                href="https://developers.facebook.com/docs/whatsapp/business-management-api/get-started"
                target="_blank"
                rel="noopener noreferrer"
              >
                Tokens de acceso del sistema
              </a>
              . Por seguridad, este campo se muestra oculto.
            </p>
          </li>

          <li className={styles.step}>
            <span className={styles.stepTitle}>Identifica la versión de la API</span>
            <p className={styles.stepText}>
              La versión (por ejemplo <strong>v21.0</strong>) aparece en las URL de ejemplo de la
              documentación y en el{' '}
              <a
                className={styles.link}
                href="https://developers.facebook.com/docs/graph-api/changelog/versions"
                target="_blank"
                rel="noopener noreferrer"
              >
                registro de versiones de la Graph API
              </a>
              . Usa siempre la versión más reciente disponible.
            </p>
          </li>
        </ol>
      </div>
      </div>
    </div>
  );
}
