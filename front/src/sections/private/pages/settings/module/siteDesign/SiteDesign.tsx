import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import styles from './SiteDesign.module.css';
import { useCallApi } from '../../../../../../hooks/useCallApi';
import AlertInitium from '../../../../../transversal/ui/Alert/Alert';
import Spinner from '../../../../../transversal/ui/Spinner/Spinner';
import ButtonInitium from '../../../../../transversal/ui/Button/ButtonInitium';
import {
  SITE_DESIGN_DEFAULT,
  SITE_DESIGN_PRESETS,
  SITE_DESIGN_LABELS,
  applySiteDesign,
  buildThemeVars,
  isHexColor,
  type SiteDesign as SiteDesignData,
  type SiteDesignColors,
  type SiteDesignKey,
  type SiteDesignPreset,
} from '../../../../../../utils/siteDesign';
import PaletteOutlinedIcon from '@mui/icons-material/PaletteOutlined';
import CloseIcon from '@mui/icons-material/Close';
import PageHeader from '../../../../../transversal/ui/PageHeader/PageHeader';

interface SavedPalette {
  id: number;
  name: string;
  colors: SiteDesignColors;
}

const PRESETS: { id: SiteDesignPreset; name: string; description: string }[] = [
  { id: 'default', name: 'Predeterminada', description: 'Verde petróleo, amarillo girasol y celeste suave.' },
  { id: 'classic', name: 'Clásica clara', description: 'Morado sobre fondo blanco, el diseño anterior.' },
  { id: 'orchid', name: 'Orquídea y Menta', description: 'Menú orquídea con botones verde menta.' },
  { id: 'sky', name: 'Cielo y Violeta', description: 'Celeste suave con toques de orquídea.' },
  { id: 'amber', name: 'Ámbar y Bosque', description: 'Botones ámbar sobre menú verde bosque.' },
  { id: 'terracotta', name: 'Terracota y Salvia', description: 'Rojo terracota con naranja y menú salvia.' },
  { id: 'custom', name: 'Personalizada', description: 'Elige cada color a tu gusto.' },
];

const GROUPS: { title: string; keys: SiteDesignKey[] }[] = [
  { title: 'Marca (botones)', keys: ['primary', 'secondary', 'accent'] },
  { title: 'Estados', keys: ['error'] },
  { title: 'Fondos', keys: ['background', 'surface', 'sidebar'] },
  { title: 'Letras', keys: ['text', 'textMuted'] },
];

const presetColors = (p: SiteDesignPreset, custom: SiteDesignColors): SiteDesignColors =>
  p === 'custom' ? custom : SITE_DESIGN_PRESETS[p];

export default function SiteDesign() {
  const { fetcher } = useCallApi();
  const [loading, setLoading] = useState(true);
  const [preset, setPreset] = useState<SiteDesignPreset>('default');
  const [colors, setColors] = useState<SiteDesignColors>(SITE_DESIGN_DEFAULT);
  // Últimos colores personalizados, para no perderlos al probar un preset
  const [customColors, setCustomColors] = useState<SiteDesignColors>(SITE_DESIGN_DEFAULT);
  const [errors, setErrors] = useState<Partial<Record<SiteDesignKey, string>>>({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  // Plantillas guardadas con nombre propio
  const [palettes, setPalettes] = useState<SavedPalette[]>([]);
  const [paletteName, setPaletteName] = useState('');
  const [activePaletteId, setActivePaletteId] = useState<number | null>(null);
  const [paletteBusy, setPaletteBusy] = useState(false);

  useEffect(() => {
    fetcher<SiteDesignData>({
      clientType: 'InitiumSaaS-Private',
      path: 'settings/site-design',
      method: 'GET',
    })
      .then((data) => {
        if (!data) return;
        setPreset(data.preset);
        setColors(data.colors);
        if (data.preset === 'custom') setCustomColors(data.colors);
      })
      .catch(() => setError('No se pudo cargar el diseño del sitio'))
      .finally(() => setLoading(false));
    fetcher<SavedPalette[]>({
      clientType: 'InitiumSaaS-Private',
      path: 'settings/site-design/palettes',
      method: 'GET',
    })
      .then((list) => setPalettes(list ?? []))
      .catch(() => setError('No se pudieron cargar tus plantillas guardadas'));
    // fetcher no está memoizado: se carga solo al montar
  }, []);

  const loadPalette = (p: SavedPalette) => {
    setColors(p.colors);
    setCustomColors(p.colors);
    setPreset('custom');
    setActivePaletteId(p.id);
    setPaletteName(p.name);
    setErrors({});
    setSuccess('');
  };

  const colorsAreValid = () => (Object.keys(colors) as SiteDesignKey[]).every((k) => isHexColor(colors[k]));

  const createPalette = async () => {
    const name = paletteName.trim();
    if (!name) return setError('Escribe un nombre para la plantilla.');
    if (!colorsAreValid()) return setError('Corrige los colores marcados antes de guardar la plantilla.');
    setPaletteBusy(true);
    setError('');
    setSuccess('');
    try {
      const created = await fetcher<SavedPalette>({
        clientType: 'InitiumSaaS-Private',
        path: 'settings/site-design/palettes',
        method: 'POST',
        body: { name, colors },
      });
      setPalettes((list) => [...list, created].sort((a, b) => a.name.localeCompare(b.name)));
      setActivePaletteId(created.id);
      setPreset('custom');
      setSuccess(`Plantilla "${created.name}" guardada.`);
    } catch {
      setError('No se pudo guardar la plantilla. Revisa que el nombre no esté repetido.');
    }
    setPaletteBusy(false);
  };

  const updatePalette = async () => {
    if (activePaletteId === null) return;
    const name = paletteName.trim();
    if (!name) return setError('Escribe un nombre para la plantilla.');
    if (!colorsAreValid()) return setError('Corrige los colores marcados antes de guardar la plantilla.');
    setPaletteBusy(true);
    setError('');
    setSuccess('');
    try {
      const updated = await fetcher<SavedPalette>({
        clientType: 'InitiumSaaS-Private',
        path: `settings/site-design/palettes/${activePaletteId}`,
        method: 'PUT',
        body: { name, colors },
      });
      setPalettes((list) =>
        list.map((p) => (p.id === updated.id ? updated : p)).sort((a, b) => a.name.localeCompare(b.name)),
      );
      setSuccess(`Plantilla "${updated.name}" actualizada.`);
    } catch {
      setError('No se pudo actualizar la plantilla. Revisa que el nombre no esté repetido.');
    }
    setPaletteBusy(false);
  };

  const deletePalette = async (p: SavedPalette) => {
    if (!window.confirm(`¿Eliminar la plantilla "${p.name}"?`)) return;
    setPaletteBusy(true);
    setError('');
    setSuccess('');
    try {
      await fetcher({
        clientType: 'InitiumSaaS-Private',
        path: `settings/site-design/palettes/${p.id}`,
        method: 'DELETE',
      });
      setPalettes((list) => list.filter((x) => x.id !== p.id));
      if (activePaletteId === p.id) {
        setActivePaletteId(null);
        setPaletteName('');
      }
      setSuccess(`Plantilla "${p.name}" eliminada.`);
    } catch {
      setError('No se pudo eliminar la plantilla.');
    }
    setPaletteBusy(false);
  };

  const selectPreset = (p: SiteDesignPreset) => {
    setPreset(p);
    setActivePaletteId(null);
    setColors(presetColors(p, customColors));
    setErrors({});
    setSuccess('');
  };

  const setColor = (key: SiteDesignKey, value: string) => {
    const next = { ...colors, [key]: value };
    setColors(next);
    setCustomColors(next);
    setPreset('custom');
    setSuccess('');
    setErrors((e) => ({ ...e, [key]: isHexColor(value) ? undefined : 'Usa el formato #RRGGBB' }));
  };

  // La vista previa solo usa colores válidos; los incompletos mantienen el último válido
  const previewColors = useMemo(() => {
    const safe = { ...SITE_DESIGN_DEFAULT } as SiteDesignColors;
    (Object.keys(safe) as SiteDesignKey[]).forEach((k) => {
      safe[k] = isHexColor(colors[k]) ? colors[k] : SITE_DESIGN_DEFAULT[k];
    });
    return safe;
  }, [colors]);
  const previewStyle = useMemo(() => buildThemeVars(previewColors) as CSSProperties, [previewColors]);

  const save = async () => {
    const invalid: Partial<Record<SiteDesignKey, string>> = {};
    (Object.keys(colors) as SiteDesignKey[]).forEach((k) => {
      if (!isHexColor(colors[k])) invalid[k] = 'Usa el formato #RRGGBB';
    });
    if (Object.keys(invalid).length > 0) {
      setErrors(invalid);
      setError('Corrige los colores marcados antes de guardar.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await fetcher({
        clientType: 'InitiumSaaS-Private',
        path: 'settings/site-design',
        method: 'PUT',
        body: preset === 'custom' ? { preset, colors } : { preset },
      });
      applySiteDesign(colors); // se aplica de inmediato en toda la app
      setSuccess('Diseño guardado. Ya se aplica a todas las sucursales.');
    } catch {
      setError('No se pudo guardar el diseño del sitio.');
    }
    setSaving(false);
  };

  if (loading) return <Spinner size="md" isVisibleModule />;

  return (
    <div className={styles.page}>
      <PageHeader
        icon={<PaletteOutlinedIcon />}
        title="Diseño de sitio"
        subtitle="Define los colores de tu clínica. Se aplican a todas las sucursales y los ve todo tu equipo."
      />

      {error && <AlertInitium variant="error" message={error} onClose={() => setError('')} />}
      {success && <AlertInitium variant="success" message={success} onClose={() => setSuccess('')} />}

      <div className={styles.layout}>
        {/* ── Editor ── */}
        <div className={styles.editor}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Paleta</h2>
            <div className={styles.presets}>
              {PRESETS.map((p) => {
                const swatch = presetColors(p.id, customColors);
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`${styles.preset} ${preset === p.id ? styles.presetActive : ''}`}
                    onClick={() => selectPreset(p.id)}
                    aria-pressed={preset === p.id}
                  >
                    <span className={styles.swatches}>
                      {(['primary', 'secondary', 'accent'] as SiteDesignKey[]).map((k) => (
                        <span key={k} className={styles.swatch} style={{ background: swatch[k] }} />
                      ))}
                    </span>
                    <span className={styles.presetName}>{p.name}</span>
                    <span className={styles.presetDesc}>{p.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.card}>
            <h2 className={styles.cardTitle}>Mis plantillas</h2>
            <p className={styles.cardHint}>
              Guarda los colores actuales con un nombre tuyo y vuelve a usarlos cuando quieras.
            </p>

            {palettes.length > 0 ? (
              <div className={styles.saved}>
                {palettes.map((p) => (
                  <div
                    key={p.id}
                    className={`${styles.savedItem} ${activePaletteId === p.id ? styles.presetActive : ''}`}
                  >
                    <button type="button" className={styles.savedMain} onClick={() => loadPalette(p)}>
                      <span className={styles.swatches}>
                        {(['primary', 'secondary', 'accent'] as SiteDesignKey[]).map((k) => (
                          <span key={k} className={styles.swatch} style={{ background: p.colors[k] }} />
                        ))}
                      </span>
                      <span className={styles.presetName}>{p.name}</span>
                    </button>
                    <button
                      type="button"
                      className={styles.savedDelete}
                      onClick={() => deletePalette(p)}
                      disabled={paletteBusy}
                      aria-label={`Eliminar plantilla ${p.name}`}
                      title="Eliminar"
                    >
                      <CloseIcon sx={{ fontSize: 16 }} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.empty}>Aún no tienes plantillas guardadas.</p>
            )}

            <div className={styles.saveRow}>
              <input
                className={styles.nameInput}
                placeholder="Nombre de la plantilla (ej: Clínica Centro)"
                value={paletteName}
                maxLength={60}
                onChange={(e) => setPaletteName(e.target.value)}
              />
              <ButtonInitium size="sm" variant="outlined" onClick={createPalette} loading={paletteBusy}>
                Guardar como nueva
              </ButtonInitium>
              {activePaletteId !== null && (
                <ButtonInitium size="sm" variant="secondary" onClick={updatePalette} loading={paletteBusy}>
                  Actualizar seleccionada
                </ButtonInitium>
              )}
            </div>
          </section>

          {GROUPS.map((g) => (
            <section key={g.title} className={styles.card}>
              <h2 className={styles.cardTitle}>{g.title}</h2>
              <div className={styles.colorList}>
                {g.keys.map((k) => (
                  <div key={k} className={styles.colorRow}>
                    <input
                      type="color"
                      className={styles.picker}
                      value={isHexColor(colors[k]) ? colors[k] : '#000000'}
                      onChange={(e) => setColor(k, e.target.value.toUpperCase())}
                      aria-label={SITE_DESIGN_LABELS[k].label}
                    />
                    <div className={styles.colorInfo}>
                      <span className={styles.colorLabel}>{SITE_DESIGN_LABELS[k].label}</span>
                      <span className={styles.colorHint}>{SITE_DESIGN_LABELS[k].hint}</span>
                      {errors[k] && <span className={styles.fieldError}>{errors[k]}</span>}
                    </div>
                    <input
                      className={`${styles.hex} ${errors[k] ? styles.hexError : ''}`}
                      value={colors[k]}
                      maxLength={7}
                      spellCheck={false}
                      onChange={(e) => setColor(k, e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`)}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))}

          <div className={styles.actions}>
            <ButtonInitium onClick={save} loading={saving}>Guardar diseño</ButtonInitium>
          </div>
        </div>

        {/* ── Vista previa (usa las mismas variables CSS que la app) ── */}
        <aside className={styles.previewWrap}>
          <h2 className={styles.cardTitle}>Vista previa</h2>
          <div className={styles.preview} style={previewStyle}>
            <div className={styles.pvSidebar}>
              <span className={styles.pvLogo}>V</span>
              <span className={styles.pvLink}>Inicio</span>
              <span className={`${styles.pvLink} ${styles.pvLinkActive}`}>Clientes</span>
              <span className={styles.pvLink}>Ventas</span>
            </div>
            <div className={styles.pvMain}>
              <div className={styles.pvHeader}>
                <span>Clínica Veterinaria</span>
                <span className={styles.pvBadge}>Sucursal Centro</span>
              </div>
              <div className={styles.pvBody}>
                <h3 className={styles.pvTitle}>Nuevo cliente</h3>
                <p className={styles.pvMuted}>Así se verán tus formularios, botones y mensajes.</p>

                <div className={styles.pvCard}>
                  <label className={styles.pvLabel}>Nombre</label>
                  <input className={styles.pvInput} placeholder="Ej: María Pérez" readOnly />
                  <div className={styles.pvButtons}>
                    <ButtonInitium size="sm">Guardar</ButtonInitium>
                    <ButtonInitium size="sm" variant="secondary">Secundario</ButtonInitium>
                    <ButtonInitium size="sm" variant="outlined">Cancelar</ButtonInitium>
                    <ButtonInitium size="sm" variant="danger">Eliminar</ButtonInitium>
                  </div>
                </div>

                <AlertInitium inline variant="error" message="Ejemplo de mensaje de error" />
                <p className={styles.pvLinkText}>Ver historial del paciente</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
