import s from './HomeClinico.module.css';
import { useAuthModals } from '../../shared/useAuthModals';
import VariantSwitcher from '../../shared/VariantSwitcher';
import { useHomePalette } from '../../shared/useHomePalette';
import {
  BRAND, NAV_LINKS, PLATFORM_FEATURES, VET_MODULES, STEPS, METRICS, TESTIMONIALS, PLANS, FAQ, LOGOS,
} from '../../shared/homeContent';
import PetsIcon from '@mui/icons-material/Pets';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckIcon from '@mui/icons-material/Check';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlined';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import StarIcon from '@mui/icons-material/Star';
import AddIcon from '@mui/icons-material/Add';

/** Variante 1 — "Clínico": claro, preciso, inspirado en Linear / Stripe. */
export default function HomeClinico() {
  const { openLogin, openRegister, modals } = useAuthModals();
  const { style: paletteStyle } = useHomePalette();
  const [consultas, hosp, receta, whatsapp, ventas, tutores] = [
    VET_MODULES[1], VET_MODULES[2], VET_MODULES[3], VET_MODULES[4], VET_MODULES[5], VET_MODULES[0],
  ];

  return (
    <div className={s.page} style={paletteStyle}>
      {/* ── NAV ── */}
      <header className={s.nav}>
        <div className={s.navInner}>
          <a href="#top" className={s.logo}>
            <span className={s.logoMark}><PetsIcon fontSize="small" /></span>
            {BRAND}
          </a>
          <nav className={s.navLinks}>
            {NAV_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
          <div className={s.navActions}>
            <button className={s.btnGhost} onClick={openLogin}>Ingresar</button>
            <button className={s.btnPrimary} onClick={openRegister}>Crear cuenta</button>
          </div>
        </div>
      </header>

      {/* ── HERO ── */}
      <section className={s.hero} id="top">
        <a href="#veterinarias" className={s.pill}>
          <span className={s.pillTag}>Nuevo</span> Módulo veterinario con recetas firmadas
          <ArrowForwardIcon sx={{ fontSize: 14 }} />
        </a>
        <h1 className={s.heroTitle}>
          La plataforma que ordena<br />
          <span className={s.gradientText}>tu clínica veterinaria</span>
        </h1>
        <p className={s.heroSub}>
          Fichas de tutores y mascotas, consultas, hospitalización, recetas con firma y WhatsApp.
          Todo en un solo lugar, para todas tus sucursales.
        </p>
        <div className={s.heroCtas}>
          <button className={`${s.btnPrimary} ${s.btnLg}`} onClick={openRegister}>
            Comenzar gratis <ArrowForwardIcon fontSize="small" />
          </button>
          <a href="#producto" className={`${s.btnOutline} ${s.btnLg}`}>
            <PlayCircleOutlineIcon fontSize="small" /> Ver cómo funciona
          </a>
        </div>
        <p className={s.heroNote}>14 días gratis · Sin tarjeta de crédito · Soporte en español</p>

        {/* Mock del producto */}
        <div className={s.mockWrap}>
          <div className={s.mock}>
            <div className={s.mockBar}>
              <span /><span /><span />
              <div className={s.mockUrl}>app.initium.cl/site/clinica-andes/consultas</div>
            </div>
            <div className={s.mockBody}>
              <aside className={s.mockSide}>
                <div className={s.mockSideBrand}><PetsIcon sx={{ fontSize: 16 }} /> Clínica Andes</div>
                {['Inicio', 'Agenda', 'Consultas', 'Hospitalización', 'Clientes', 'Ventas', 'Configuración'].map((i, idx) => (
                  <div key={i} className={idx === 2 ? s.mockNavActive : s.mockNav}>{i}</div>
                ))}
              </aside>
              <div className={s.mockMain}>
                <div className={s.mockHead}>
                  <div>
                    <div className={s.mockTitle}>Consulta · Rocco</div>
                    <div className={s.mockMuted}>Golden Retriever · 4 años · 31,2 kg · Tutor: Javiera Muñoz</div>
                  </div>
                  <span className={s.badgeGreen}>En curso</span>
                </div>
                <div className={s.mockGrid}>
                  <div className={s.mockCard}>
                    <div className={s.mockLabel}>Anamnesis</div>
                    <div className={s.line} style={{ width: '92%' }} />
                    <div className={s.line} style={{ width: '78%' }} />
                    <div className={s.line} style={{ width: '64%' }} />
                    <div className={s.mockLabel} style={{ marginTop: 14 }}>Diagnóstico</div>
                    <div className={s.chipRow}>
                      <span className={s.chip}>Otitis externa</span>
                      <span className={s.chip}>Dermatitis</span>
                    </div>
                  </div>
                  <div className={s.mockCard}>
                    <div className={s.mockLabel}>Signos vitales</div>
                    <div className={s.vitals}>
                      <div><b>38,6°</b><span>Temp.</span></div>
                      <div><b>96</b><span>FC</span></div>
                      <div><b>24</b><span>FR</span></div>
                    </div>
                    <button className={s.mockBtn}>Emitir receta firmada</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* tarjetas flotantes */}
          <div className={`${s.float} ${s.floatLeft}`}>
            <span className={s.floatIcon} style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
              <WhatsAppIcon fontSize="small" />
            </span>
            <div>
              <b>Recordatorio enviado</b>
              <span>Vacuna antirrábica · Luna</span>
            </div>
          </div>
          <div className={`${s.float} ${s.floatRight}`}>
            <span className={s.floatIcon}><DoneAllIcon fontSize="small" /></span>
            <div>
              <b>Receta firmada</b>
              <span>Dr. Pérez · PDF listo</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── LOGOS ── */}
      <section className={s.logos}>
        <p>Clínicas de todo Chile ya trabajan con {BRAND}</p>
        <div className={s.logoRow}>
          {LOGOS.map((l) => <span key={l}>{l}</span>)}
        </div>
      </section>

      {/* ── BENTO VETERINARIO ── */}
      <section className={s.section} id="veterinarias">
        <div className={s.sectionHead}>
          <span className={s.eyebrow}>Hecho para veterinarias</span>
          <h2>Del mesón de recepción<br />a la sala de hospitalización</h2>
          <p>Cada módulo pensado con veterinarios reales, para que la ficha se llene sola y el equipo hable el mismo idioma.</p>
        </div>

        <div className={s.bento}>
          <article className={`${s.bentoCard} ${s.bentoWide}`}>
            <consultas.icon className={s.bentoIcon} />
            <h3>{consultas.title}</h3>
            <p>{consultas.desc}</p>
            <div className={s.timeline}>
              {[
                ['09:30', 'Rocco', 'Control post operatorio', 'green'],
                ['10:00', 'Luna', 'Vacuna séxtuple', 'blue'],
                ['10:30', 'Milo', 'Consulta dermatológica', 'violet'],
              ].map(([h, pet, motivo, c]) => (
                <div key={h} className={s.tlRow}>
                  <span className={s.tlHour}>{h}</span>
                  <span className={`${s.tlDot} ${s[c]}`} />
                  <b>{pet}</b>
                  <span className={s.mockMuted}>{motivo}</span>
                </div>
              ))}
            </div>
          </article>

          <article className={`${s.bentoCard} ${s.bentoTall} ${s.bentoWa}`}>
            <whatsapp.icon className={s.bentoIcon} />
            <h3>{whatsapp.title}</h3>
            <p>{whatsapp.desc}</p>
            <div className={s.chat}>
              <div className={s.bubbleIn}>Hola Javiera 👋 Te recordamos que Luna tiene su vacuna el jueves 10:00.</div>
              <div className={s.bubbleOut}>¡Confirmo! Gracias 🐶</div>
              <div className={s.bubbleIn}>📄 Receta_Rocco.pdf</div>
            </div>
          </article>

          <article className={s.bentoCard}>
            <receta.icon className={s.bentoIcon} />
            <h3>{receta.title}</h3>
            <p>{receta.desc}</p>
            <svg className={s.signature} viewBox="0 0 200 50" aria-hidden="true">
              <path d="M5 35 C 25 5, 40 45, 55 25 S 80 10, 90 30 S 120 40, 130 20 S 165 15, 195 30" />
            </svg>
          </article>

          <article className={s.bentoCard}>
            <hosp.icon className={s.bentoIcon} />
            <h3>{hosp.title}</h3>
            <p>{hosp.desc}</p>
            <div className={s.bars}>
              <span style={{ height: '40%' }} /><span style={{ height: '70%' }} /><span style={{ height: '55%' }} />
              <span style={{ height: '85%' }} /><span style={{ height: '60%' }} />
            </div>
          </article>

          <article className={s.bentoCard}>
            <tutores.icon className={s.bentoIcon} />
            <h3>{tutores.title}</h3>
            <p>{tutores.desc}</p>
          </article>

          <article className={s.bentoCard}>
            <ventas.icon className={s.bentoIcon} />
            <h3>{ventas.title}</h3>
            <p>{ventas.desc}</p>
          </article>
        </div>
      </section>

      {/* ── PLATAFORMA ── */}
      <section className={`${s.section} ${s.sectionMuted}`} id="producto">
        <div className={s.sectionHead}>
          <span className={s.eyebrow}>Plataforma</span>
          <h2>Una base sólida para crecer</h2>
          <p>Lo que necesita cualquier empresa con varias sedes, listo desde el primer día.</p>
        </div>
        <div className={s.featGrid}>
          {PLATFORM_FEATURES.map((f) => (
            <div key={f.title} className={s.feat}>
              <span className={s.featIcon}><f.icon fontSize="small" /></span>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── MÉTRICAS ── */}
      <section className={s.metrics}>
        {METRICS.map((m) => (
          <div key={m.label}>
            <b>{m.value}</b>
            <span>{m.label}</span>
          </div>
        ))}
      </section>

      {/* ── PASOS ── */}
      <section className={s.section}>
        <div className={s.sectionHead}>
          <span className={s.eyebrow}>Cómo empezar</span>
          <h2>Tu clínica funcionando hoy</h2>
        </div>
        <div className={s.steps}>
          {STEPS.map((st) => (
            <div key={st.n} className={s.step}>
              <span className={s.stepN}>{st.n}</span>
              <h3>{st.title}</h3>
              <p>{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── TESTIMONIOS ── */}
      <section className={`${s.section} ${s.sectionMuted}`}>
        <div className={s.sectionHead}>
          <span className={s.eyebrow}>Testimonios</span>
          <h2>Equipos que ya cambiaron el papel</h2>
        </div>
        <div className={s.testis}>
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className={s.testi}>
              <div className={s.stars}>{[0, 1, 2, 3, 4].map((i) => <StarIcon key={i} sx={{ fontSize: 16 }} />)}</div>
              <blockquote>“{t.quote}”</blockquote>
              <figcaption>
                <span className={s.avatar}>{t.initials}</span>
                <div><b>{t.name}</b><span>{t.role}</span></div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ── PRECIOS ── */}
      <section className={s.section} id="precios">
        <div className={s.sectionHead}>
          <span className={s.eyebrow}>Precios</span>
          <h2>Planes simples, sin sorpresas</h2>
          <p>Precios en CLP + IVA. Cambia de plan cuando quieras.</p>
        </div>
        <div className={s.plans}>
          {PLANS.map((p) => (
            <div key={p.name} className={`${s.plan} ${p.highlighted ? s.planHi : ''}`}>
              {p.highlighted && <span className={s.planBadge}>Más elegido</span>}
              <h3>{p.name}</h3>
              <p className={s.planDesc}>{p.desc}</p>
              <div className={s.price}><b>{p.price}</b><span>{p.period}</span></div>
              <button
                className={`${p.highlighted ? s.btnPrimary : s.btnOutline} ${s.btnFull}`}
                onClick={openRegister}
              >
                {p.cta}
              </button>
              <ul>
                {p.features.map((f) => <li key={f}><CheckIcon sx={{ fontSize: 18 }} />{f}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className={`${s.section} ${s.sectionMuted}`} id="faq">
        <div className={s.faqWrap}>
          <div className={s.sectionHead} style={{ textAlign: 'left', margin: 0 }}>
            <span className={s.eyebrow}>Preguntas frecuentes</span>
            <h2>¿Dudas? Las resolvemos</h2>
            <p>Si no encuentras tu respuesta, escríbenos y te contestamos el mismo día.</p>
          </div>
          <div className={s.faq}>
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}<AddIcon className={s.faqIcon} /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA FINAL ── */}
      <section className={s.ctaFinal}>
        <h2>Dedica tu tiempo a los pacientes,<br />no a las planillas</h2>
        <p>Crea tu clínica en {BRAND} en menos de un minuto.</p>
        <div className={s.heroCtas}>
          <button className={`${s.btnWhite} ${s.btnLg}`} onClick={openRegister}>
            Comenzar gratis <ArrowForwardIcon fontSize="small" />
          </button>
          <button className={`${s.btnGlass} ${s.btnLg}`} onClick={openLogin}>Ya tengo cuenta</button>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className={s.footer}>
        <div className={s.footerInner}>
          <div>
            <a href="#top" className={s.logo}>
              <span className={s.logoMark}><PetsIcon fontSize="small" /></span>{BRAND}
            </a>
            <p className={s.footerTag}>Software de gestión para clínicas veterinarias y empresas multi-sucursal.</p>
          </div>
          <div className={s.footerCols}>
            <div><b>Producto</b><a href="#veterinarias">Veterinarias</a><a href="#producto">Plataforma</a><a href="#precios">Precios</a></div>
            <div><b>Empresa</b><a href="#top">Nosotros</a><a href="#top">Contacto</a><a href="#faq">Ayuda</a></div>
            <div><b>Legal</b><a href="#top">Términos</a><a href="#top">Privacidad</a></div>
          </div>
        </div>
        <div className={s.footerBottom}>© {new Date().getFullYear()} {BRAND} · Hecho en Chile</div>
      </footer>

      {modals}
      <VariantSwitcher />
    </div>
  );
}
