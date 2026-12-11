import s from './FloatingStack.module.css';

const STACK_ID = 'initium-floating-stack';

/** Devuelve (creándolo si no existe) el contenedor global donde se apilan los avisos flotantes. */
export function getFloatingStack(): HTMLElement {
  let el = document.getElementById(STACK_ID);
  if (!el) {
    el = document.createElement('div');
    el.id = STACK_ID;
    el.className = s.stack;
    document.body.appendChild(el);
  }
  return el;
}
