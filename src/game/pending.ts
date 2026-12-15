import { codeFromUrl } from './challenge';

/** Un lien de défi (…#d=CODE) mémorisé au démarrage, pour être ouvert dès que le menu est prêt. */
let pending: string | null = null;
export function readLink() {
  const c = codeFromUrl();
  if (c) { pending = c; try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]d=[^&]*/, '').replace(/^&/, '?')); } catch { /* ignore */ } }
}
export function takePendingCode(): string | null { const c = pending; pending = null; return c; }
