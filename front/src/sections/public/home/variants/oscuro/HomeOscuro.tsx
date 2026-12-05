import { useState } from 'react';
import s from './HomeOscuro.module.css';
import { useAuthModals } from '../../shared/useAuthModals';
import VariantSwitcher from '../../shared/VariantSwitcher';
import { useHomePalette } from '../../shared/useHomePalette';
import {
  BRAND, NAV_LINKS, PLATFORM_FEATURES, VET_MODULES, STEPS, METRICS, TESTIMONIALS, PLANS, FAQ, LOGOS,
} from '../../shared/homeContent';
import PetsIcon from '@mui/icons-material/Pets';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckIcon from '@mui/icons-material/Check';
import BoltIcon from '@mui/icons-material/Bolt';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import StorefrontIcon from '@mui/icons-material/Storefront';
import SpaIcon from '@mui/icons-material/Spa';
import BuildIcon from '@mui/icons-material/Build';

/** Contenido de la vista previa de cada pestaña del módulo veterinario */
const PREVIEWS: Record<string, { k: string; v: string; state?: 'ok' | 'warn' | 'info' }[]> = {
  'Tutores y mascotas': [
    { k: 'Javiera Muñoz · 17.654.321-K', v: '3 mascotas', state: 'info' },
    { k: 'Rocco · Golden Retriever', v: 'Alergia: penicilina', state: 'warn' },
    { k: 'Luna · Gato europeo', v: 'Vacunas al día', state: 'ok' },
  ],
  'Consultas clínicas': [
    { k: 'Motivo', v: 'Prurito y sacudida de cabeza' },
    { k: 'Diagnóstico', v: 'Otitis externa bilateral', state: 'info' },
    { k: 'Tratamiento', v: 'Limpieza + gotas óticas 7 días', state: 'ok' },
  ],
  'Hospitalización': [
    { k: 'Box 1 · Milo', v: 'Fluidoterapia 08:00 ✓', state: 'ok' },
    { k: 'Box 2 · Kira', v: 'Analgesia 10:00 pendiente', state: 'warn' },
    { k: 'Box 3 · Toby', v: 'Alta programada 16:00', state: 'info' },
  ],
  'Recetas con firma': [
    { k: 'Receta #1042 · Rocco', v: 'Firmada · Dra. Rojas', state: 'ok' },
    { k: 'Formato', v: 'PDF con plantilla de clínica' },
    { k: 'Envío', v: 'WhatsApp al tutor', state: 'info' },
  ],
  'WhatsApp integrado': [
    { k: 'Recordatorio vacuna · Luna', v: 'Confirmado ✓✓', state: 'ok' },
    { k: 'Control post-op · Rocco', v: 'Enviado', state: 'info' },
    { k: 'Desparasitación · Milo', v: 'Programado mañana', state: 'warn' },
  ],
  'Ventas y caja': [
    { k: 'Consulta general', v: '$18.000', state: 'info' },
    { k: 'Gotas óticas', v: '$9.990' },
    { k: 'Total cobrado hoy · Sucursal Centro', v: '$842.500', state: 'ok' },
  ],
};

const VERTICALS = [
  { icon: PetsIcon, name: 'Veterinarias', status: 'Disponible', active: true },
  { icon: SpaIcon, name: 'Centros de estética', status: 'Próximamente', active: false },
  { icon: StorefrontIcon, name: 'Comercio y retail', status: 'Próximamente', active: false },
  { icon: BuildIcon, name: 'Servicios técnicos', status: 'Próximamente', active: false },
];

/** Variante 3 — "Oscuro": premium, inspirado en Vercel / Linear dark. */
export default function HomeOscuro() {
  const { openLogin, openRegister, modals } = useAuthModals();
  const { style: paletteStyle } = useHomePalette();
  const [tab, setTab] = useState(0);
  const current = VET_MODULES[tab];

  return (
    <div className={s.page} style={paletteStyle}>
      <div className={s.glow} aria-hidden="true" />

      {/* ── NAV ── */}
      <header className={s.nav}>
        <a href="#top" className={s.logo}><span className={s.logoMark}><PetsIcon sx={{ fontSize: 18 }} /></span>{BRAND}</a>
        <nav className={s.navLinks}>
          {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </nav>
        <div className={s.navActions}>
          <button className={s.btnGhost} onClick={openLogin}>Ingresar</button>
          <button className={s.btnLight} onClick={openRegister}>Empezar</button>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className={s.hero} id="top">
        <span className={s.badge}><BoltIcon sx={{ fontSize: 14 }} /> Plataforma multi-empresa · Módulo veterinario</span>
        <h1>
          El sistema operativo<br />de tu <span className={s.shine}>clínica veterinaria</span>
        </h1>
        <p>
          Gestiona sucursales, equipos, pacientes y ventas en tiempo real.
          Diseñado para clínicas que quieren crecer sin perder el control.
        </p>
        <div className={s.ctas}>
          <button className={s.btnPrimary} onClick={openRegister}>Crear mi clínica <ArrowForwardIcon fontSize="small" /></button>
          <a href="#veterinarias" className={s.btnOutline}>Explorar módulos</a>
        </div>

        {/* Dashboard mock */}
        <div className={s.frame}>
          <div className={s.dash}>
            <div className={s.dashTop}>
              <div>
                <span className={s.dim}>Sucursal</span>
                <b>Centro · Hoy</b>
              </div>
              <div className={s.dashTabs}><span className={s.on}>Resumen</span><span>Agenda</span><span>Hospital</span></div>
            </div>
            <div className={s.kpis}>
              {[
                ['Consultas', '28', '+12%'],
                ['Hospitalizados', '6', '2 altas'],
                ['Recordatorios', '41', '98% entregados'],
                ['Ventas', '$842K', '+8%'],
              ].map(([k, v, d]) => (
                <div key={k} className={s.kpi}>
                  <span className={s.dim}>{k}</span>
                  <b>{v}</b>
                  <small><TrendingUpIcon sx={{ fontSize: 14 }} /> {d}</small>
                </div>
              ))}
            </div>
            <div className={s.dashBottom}>
              <div className={s.chart}>
                <span className={s.dim}>Atenciones de la semana</span>
                <svg viewBox="0 0 300 100" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="oscuroArea" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" style={{ stopColor: 'var(--violet)', stopOpacity: .45 }} />
                      <stop offset="100%" style={{ stopColor: 'var(--violet)', stopOpacity: 0 }} />
                    </linearGradient>
                  </defs>
                  <path d="M0 80 L50 62 L100 70 L150 40 L200 48 L250 22 L300 30 L300 100 L0 100Z" fill="url(#oscuroArea)" />
                  <path d="M0 80 L50 62 L100 70 L150 40 L200 48 L250 22 L300 30" fill="none" style={{ stroke: 'var(--violet)' }} strokeWidth="2" />
                </svg>
              </div>
              <div className={s.queue}>
                <span className={s.dim}>Próximos pacientes</span>
                {[['10:00', 'Luna', 'Vacuna'], ['10:30', 'Milo', 'Dermatología'], ['11:00', 'Kira', 'Control']].map(([h, p, m]) => (
                  <div key={h} className={s.qRow}><span className={s.mono}>{h}</span><b>{p}</b><span className={s.dim}>{m}</span></div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── LOGOS ── */}
      <section className={s.logos}>
        {LOGOS.map((l) => <span key={l}>{l}</span>)}
      </section>

      {/* ── TABS VETERINARIAS ── */}
      <section className={s.section} id="veterinarias">
        <div className={s.head}>
          <span className={s.eyebrow}>Módulo veterinario</span>
          <h2>Todo lo que pasa en tu clínica,<br /><span className={s.dimText}>en una sola pantalla.</span></h2>
        </div>
        <div className={s.tabsWrap}>
          <div className={s.tabList} role="tablist">
            {VET_MODULES.map((m, i) => (
              <button
                key={m.title}
                role="tab"
                aria-selected={i === tab}
                className={`${s.tab} ${i === tab ? s.tabOn : ''}`}
                onClick={() => setTab(i)}
              >
                <m.icon fontSize="small" />
                <div>
                  <b>{m.title}</b>
                  {i === tab && <p>{m.desc}</p>}
                </div>
              </button>
            ))}
          </div>
          <div className={s.preview} role="tabpanel" key={current.title}>
            <div className={s.previewHead}>
              <current.icon /> <b>{current.title}</b>
              <span className={s.live}><i /> En vivo</span>
            </div>
            {PREVIEWS[current.title].map((r) => (
              <div key={r.k} className={s.pRow}>
                <span>{r.k}</span>
                <span className={r.state ? s[r.state] : s.dim}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PLATAFORMA ── */}
      <section className={s.section} id="producto">
        <div className={s.head}>
          <span className={s.eyebrow}>Plataforma</span>
          <h2>Infraestructura de empresa,<br /><span className={s.dimText}>simple como una app.</span></h2>
        </div>
        <div className={s.grid}>
          {PLATFORM_FEATURES.map((f) => (
            <div key={f.title} className={s.cell}>
              <f.icon className={s.cellIcon} />
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>

        <div className={s.verticals}>
          <p className={s.dim}>Un mismo núcleo, distintos rubros:</p>
          <div className={s.vRow}>
            {VERTICALS.map((v) => (
              <div key={v.name} className={`${s.vCard} ${v.active ? s.vOn : ''}`}>
                <v.icon fontSize="small" />
                <b>{v.name}</b>
                <span>{v.status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MÉTRICAS + PASOS ── */}
      <section className={s.section}>
        <div className={s.metrics}>
          {METRICS.map((m) => <div key={m.label}><b>{m.value}</b><span>{m.label}</span></div>)}
        </div>
        <div className={s.steps}>
          {STEPS.map((st, i) => (
            <div key={st.n} className={s.step}>
              <span className={s.stepN}>{st.n}</span>
              {i < STEPS.length - 1 && <span className={s.stepLine} />}
              <h3>{st.title}</h3>
              <p>{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIOS MARQUEE ── */}
      <section className={s.marquee}>
        <div className={s.marqueeTrack}>
          {[...TESTIMONIALS, ...TESTIMONIALS].map((t, i) => (
            <figure key={i} className={s.tCard}>
              <blockquote>“{t.quote}”</blockquote>
              <figcaption><span className={s.tAvatar}>{t.initials}</span><div><b>{t.name}</b><span>{t.role}</span></div></figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── PRECIOS ── */}
      <section className={s.section} id="precios">
        <div className={s.head}>
          <span className={s.eyebrow}>Precios</span>
          <h2>Empieza gratis.<br /><span className={s.dimText}>Escala cuando lo necesites.</span></h2>
        </div>
        <div className={s.plans}>
          {PLANS.map((p) => (
            <div key={p.name} className={`${s.plan} ${p.highlighted ? s.planHi : ''}`}>
              <div className={s.planInner}>
                <span className={s.planName}>{p.name}</span>
                <div className={s.price}><b>{p.price}</b><span>{p.period}</span></div>
                <p className={s.dim}>{p.desc}</p>
                <button className={p.highlighted ? s.btnPrimary : s.btnOutline} onClick={openRegister} style={{ width: '100%' }}>
                  {p.cta}
                </button>
                <ul>
                  {p.features.map((f) => <li key={f}><CheckIcon sx={{ fontSize: 16 }} />{f}</li>)}
                </ul>
              </div>
            </div>
          ))}
        </div>
        <p className={s.priceNote}>Valores en CLP + IVA. Precios referenciales.</p>
      </section>

      {/* ── FAQ ── */}
      <section className={s.section} id="faq">
        <div className={s.head}>
          <span className={s.eyebrow}>FAQ</span>
          <h2>Preguntas frecuentes</h2>
        </div>
        <div className={s.faq}>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}<KeyboardArrowDownIcon className={s.faqIcon} /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={s.cta}>
        <h2>Lleva tu clínica al siguiente nivel</h2>
        <p className={s.dim}>Crea tu empresa en menos de un minuto. 14 días gratis.</p>
        <div className={s.ctas}>
          <button className={s.btnPrimary} onClick={openRegister}>Comenzar ahora <ArrowForwardIcon fontSize="small" /></button>
          <button className={s.btnOutline} onClick={openLogin}>Ingresar</button>
        </div>
      </section>

      <footer className={s.footer}>
        <a href="#top" className={s.logo}><span className={s.logoMark}><PetsIcon sx={{ fontSize: 18 }} /></span>{BRAND}</a>
        <span className={s.dim}>© {new Date().getFullYear()} {BRAND}. Todos los derechos reservados.</span>
        <span className={s.status}><i /> Todos los sistemas operativos</span>
      </footer>

      {modals}
      <VariantSwitcher />
    </div>
  );
}
