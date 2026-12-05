import { useState } from 'react';
import s from './HomeCalido.module.css';
import { useAuthModals } from '../../shared/useAuthModals';
import VariantSwitcher from '../../shared/VariantSwitcher';
import { useHomePalette } from '../../shared/useHomePalette';
import {
  BRAND, NAV_LINKS, PLATFORM_FEATURES, VET_MODULES, STEPS, METRICS, TESTIMONIALS, PLANS, FAQ, LOGOS,
} from '../../shared/homeContent';
import PetsIcon from '@mui/icons-material/Pets';
import ArrowOutwardIcon from '@mui/icons-material/ArrowOutward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FavoriteIcon from '@mui/icons-material/Favorite';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

/** Un día en la clínica: cada hora destaca un módulo */
const DAY = [
  {
    hour: '08:30', moment: 'Recepción', mod: VET_MODULES[0],
    bullets: ['Busca al tutor por RUT o nombre', 'Todas sus mascotas en una sola ficha', 'Alergias y alertas siempre visibles'],
    tone: 'peach',
  },
  {
    hour: '10:00', moment: 'Consulta', mod: VET_MODULES[1],
    bullets: ['Plantillas por tipo de atención', 'Historial completo del paciente', 'Receta firmada en un clic'],
    tone: 'lilac',
  },
  {
    hour: '13:00', moment: 'Hospitalización', mod: VET_MODULES[2],
    bullets: ['Tablero de pacientes internados', 'Tratamientos por turno', 'Traspaso claro entre doctores'],
    tone: 'mint',
  },
  {
    hour: '18:30', moment: 'Cierre del día', mod: VET_MODULES[5],
    bullets: ['Ventas por sucursal y por doctor', 'Cierre de caja en minutos', 'Recordatorios de mañana ya enviados'],
    tone: 'sky',
  },
];

/** Variante 2 — "Cálido": editorial, cercano, tipografía serif. */
export default function HomeCalido() {
  const { openLogin, openRegister, modals } = useAuthModals();
  const { style: paletteStyle } = useHomePalette();
  const [annual, setAnnual] = useState(true);

  // Precio anual de ejemplo: 2 meses gratis
  const priceFor = (price: string) => {
    if (!annual || !price.startsWith('$')) return price;
    const n = Number(price.replace(/\D/g, ''));
    return '$' + Math.round((n * 10) / 12).toLocaleString('es-CL');
  };

  return (
    <div className={s.page} style={paletteStyle}>
      {/* ── NAV ── */}
      <header className={s.nav}>
        <a href="#top" className={s.logo}><PetsIcon /> {BRAND}<span className={s.logoDot}>.</span></a>
        <nav className={s.navLinks}>
          {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </nav>
        <div className={s.navActions}>
          <button className={s.link} onClick={openLogin}>Ingresar</button>
          <button className={s.btnDark} onClick={openRegister}>Prueba gratis</button>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className={s.hero} id="top">
        <div className={s.heroText}>
          <span className={s.kicker}><FavoriteIcon sx={{ fontSize: 14 }} /> Software para veterinarias</span>
          <h1>
            Menos papeleo.<br />
            Más tiempo para <em>tus pacientes.</em>
          </h1>
          <p>
            {BRAND} reúne fichas, consultas, hospitalización, recetas firmadas y WhatsApp en una plataforma
            que tu equipo aprende a usar en una mañana.
          </p>
          <div className={s.heroCtas}>
            <button className={s.btnAccent} onClick={openRegister}>Crear mi clínica gratis <ArrowOutwardIcon fontSize="small" /></button>
            <a href="#dia" className={s.btnLine}>Ver un día en {BRAND}</a>
          </div>
          <div className={s.heroProof}>
            <div className={s.avatars}>
              {TESTIMONIALS.map((t) => <span key={t.initials}>{t.initials}</span>)}
            </div>
            <p><b>+120 clínicas</b> en Chile ya atienden con {BRAND} <small>(dato de ejemplo)</small></p>
          </div>
        </div>

        <div className={s.collage} aria-hidden="true">
          <div className={`${s.petCard} ${s.petDog}`}>
            <span className={s.petEmoji}>🐕</span>
            <div className={s.petInfo}>
              <b>Rocco</b>
              <span>Golden · 4 años</span>
            </div>
          </div>
          <div className={`${s.petCard} ${s.petCat}`}>
            <span className={s.petEmoji}>🐈</span>
            <div className={s.petInfo}>
              <b>Luna</b>
              <span>Europeo · 2 años</span>
            </div>
          </div>
          <div className={`${s.note} ${s.noteAppt}`}>
            <EventAvailableIcon />
            <div><b>Hoy, 10:00</b><span>Vacuna séxtuple · Box 2</span></div>
          </div>
          <div className={`${s.note} ${s.noteRemind}`}>
            <NotificationsActiveIcon />
            <div><b>12 recordatorios</b><span>enviados por WhatsApp</span></div>
          </div>
          <div className={s.stamp}>
            <svg viewBox="0 0 120 40"><path d="M4 28 C 18 6, 30 36, 42 20 S 64 8, 72 24 S 96 32, 116 14" /></svg>
            <span>Dra. Rojas · Receta firmada</span>
          </div>
        </div>
      </section>

      {/* ── LOGOS ── */}
      <section className={s.logos}>
        {LOGOS.map((l) => <span key={l}>{l}</span>)}
      </section>

      {/* ── UN DÍA EN LA CLÍNICA ── */}
      <section className={s.section} id="dia">
        <div className={s.head} id="veterinarias">
          <span className={s.kicker}>Un día en tu clínica</span>
          <h2>Acompaña a tu equipo<br /><em>de la apertura al cierre</em></h2>
        </div>
        <div className={s.day}>
          {DAY.map((d, i) => (
            <article key={d.hour} className={`${s.dayRow} ${i % 2 ? s.dayRowRev : ''}`}>
              <div className={s.dayText}>
                <span className={s.hour}>{d.hour} · {d.moment}</span>
                <h3>{d.mod.title}</h3>
                <p>{d.mod.desc}</p>
                <ul>
                  {d.bullets.map((b) => <li key={b}><CheckCircleIcon sx={{ fontSize: 18 }} /> {b}</li>)}
                </ul>
              </div>
              <div className={`${s.dayVisual} ${s[d.tone]}`}>
                <div className={s.dayPanel}>
                  <div className={s.dayPanelHead}>
                    <d.mod.icon fontSize="small" /> {d.mod.title}
                  </div>
                  {[0, 1, 2].map((r) => (
                    <div key={r} className={s.dayPanelRow}>
                      <span className={s.dot} />
                      <span className={s.bar} style={{ width: `${70 - r * 15}%` }} />
                      <span className={s.tag}>{['Listo', 'En curso', 'Pendiente'][r]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* El resto de los módulos veterinarios */}
        <div className={s.extra}>
          {[VET_MODULES[3], VET_MODULES[4]].map((m) => (
            <div key={m.title} className={s.extraCard}>
              <m.icon className={s.extraIcon} />
              <div><h3>{m.title}</h3><p>{m.desc}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CITA DESTACADA ── */}
      <section className={s.bigQuote}>
        <p>“{TESTIMONIALS[0].quote}”</p>
        <div className={s.quoteBy}>
          <span className={s.quoteAvatar}>{TESTIMONIALS[0].initials}</span>
          <div><b>{TESTIMONIALS[0].name}</b><span>{TESTIMONIALS[0].role}</span></div>
        </div>
      </section>

      {/* ── MÉTRICAS ── */}
      <section className={s.metrics}>
        {METRICS.map((m) => (
          <div key={m.label}><b>{m.value}</b><span>{m.label}</span></div>
        ))}
      </section>

      {/* ── PLATAFORMA ── */}
      <section className={s.section} id="producto">
        <div className={s.platform}>
          <div className={s.platformIntro}>
            <span className={s.kicker}>La plataforma</span>
            <h2>Crece de una consulta<br /><em>a una red de clínicas</em></h2>
            <p>La base de {BRAND} sirve para cualquier empresa con equipos y sucursales. El módulo veterinario se suma encima.</p>
            <div className={s.steps}>
              {STEPS.map((st) => (
                <div key={st.n} className={s.step}>
                  <span>{st.n}</span>
                  <div><b>{st.title}</b><p>{st.desc}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className={s.platformGrid}>
            {PLATFORM_FEATURES.map((f) => (
              <div key={f.title} className={s.pf}>
                <f.icon />
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIOS ── */}
      <section className={s.testis}>
        {TESTIMONIALS.slice(1).map((t) => (
          <figure key={t.name}>
            <blockquote>“{t.quote}”</blockquote>
            <figcaption><b>{t.name}</b> — {t.role}</figcaption>
          </figure>
        ))}
      </section>

      {/* ── PRECIOS ── */}
      <section className={s.section} id="precios">
        <div className={s.head}>
          <span className={s.kicker}>Precios</span>
          <h2>Un plan para cada <em>tamaño de clínica</em></h2>
          <div className={s.toggle} role="group" aria-label="Periodo de pago">
            <button className={!annual ? s.toggleOn : ''} onClick={() => setAnnual(false)}>Mensual</button>
            <button className={annual ? s.toggleOn : ''} onClick={() => setAnnual(true)}>Anual <small>2 meses gratis</small></button>
          </div>
        </div>
        <div className={s.plans}>
          {PLANS.map((p) => (
            <div key={p.name} className={`${s.plan} ${p.highlighted ? s.planHi : ''}`}>
              <div className={s.planTop}>
                <h3>{p.name}</h3>
                {p.highlighted && <span className={s.planBadge}>Recomendado</span>}
              </div>
              <p className={s.planDesc}>{p.desc}</p>
              <div className={s.price}>
                <b>{priceFor(p.price)}</b><span>{p.period}{p.period && ' + IVA'}</span>
              </div>
              <ul>
                {p.features.map((f) => <li key={f}><CheckCircleIcon sx={{ fontSize: 18 }} />{f}</li>)}
              </ul>
              <button className={p.highlighted ? s.btnAccent : s.btnLine} onClick={openRegister}>{p.cta}</button>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className={s.section} id="faq">
        <div className={s.head}>
          <span className={s.kicker}>Preguntas frecuentes</span>
          <h2>Lo que nos <em>preguntan siempre</em></h2>
        </div>
        <div className={s.faq}>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}<ExpandMoreIcon className={s.faqIcon} /></summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={s.cta}>
        <span className={s.ctaPaw} aria-hidden="true">🐾</span>
        <h2>Tu clínica merece <em>un sistema a su altura</em></h2>
        <p>Pruébalo 14 días gratis. Sin tarjeta, sin instalaciones.</p>
        <div className={s.heroCtas} style={{ justifyContent: 'center' }}>
          <button className={s.btnAccent} onClick={openRegister}>Crear mi clínica <ArrowOutwardIcon fontSize="small" /></button>
          <button className={s.btnLineLight} onClick={openLogin}>Ingresar</button>
        </div>
      </section>

      <footer className={s.footer}>
        <a href="#top" className={s.logo}><PetsIcon /> {BRAND}<span className={s.logoDot}>.</span></a>
        <nav>
          {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
        </nav>
        <span>© {new Date().getFullYear()} {BRAND} · Hecho con cariño en Chile</span>
      </footer>

      {modals}
      <VariantSwitcher />
    </div>
  );
}
