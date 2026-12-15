import { cleanName } from '../save';

/** Petite fenêtre HTML pour écrire le nom du poney (le clavier de la tablette s'ouvre tout seul). */
export function askName(current: string, title = 'Comment s’appelle ton poney ?', o: { hint?: string; raw?: boolean; max?: number } = {}): Promise<string | null> {
  const dlg = document.getElementById('nameDlg')!;
  const input = document.getElementById('nameInput') as HTMLInputElement;
  const ok = document.getElementById('nameOk')!;
  const no = document.getElementById('nameCancel')!;
  return new Promise((resolve) => {
    const done = (v: string | null) => {
      dlg.classList.remove('open');
      ok.removeEventListener('click', onOk); no.removeEventListener('click', onNo); input.removeEventListener('keydown', onKey);
      resolve(v);
    };
    const onOk = () => { const n = o.raw ? input.value.trim() : cleanName(input.value); done(n || null); };
    const onNo = () => done(null);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter') onOk(); else if (e.key === 'Escape') onNo(); };
    ok.addEventListener('click', onOk); no.addEventListener('click', onNo); input.addEventListener('keydown', onKey);
    input.value = current;
    dlg.querySelector('.t')!.textContent = title;
    dlg.querySelector('.hint')!.textContent = o.hint ?? 'Au maximum 14 lettres. Le nom reste dans ton appareil.';
    input.maxLength = o.max ?? 14;
    dlg.classList.add('open');
    setTimeout(() => { input.focus(); input.select(); }, 50);
  });
}
