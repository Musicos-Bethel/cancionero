import { h, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';
import { openSheet, confirmDialog } from '../ui/dialog.js';
import { makeSortable } from '../ui/reorder.js';
import { goBackTo, replaceTo } from '../nav.js';
import { state, currentSource } from '../state.js';
import { searchSongs, categoriesOf, inCategory, ALL } from '../library/library.js';
import { allCategories, cleanName, nameError } from '../library/categories.js';
import { canManageCategories, canMoveSong, reorderCategories, createCategory, renameCategory, deleteCategory, moveSongs } from '../library/category-actions.js';
import { libraryErrorText } from '../library/save-song.js';
import { link, songRow, emptyState, pageHeader, displayKey } from '../ui/components.js';
import { plural } from '../ui/format.js';
import { normalize } from '../util/text.js';
import { isLeader } from '../leader/leader.js';
import { requestLeader } from '../leader/leader-ui.js';

const LIST = '/canciones/categorias';
const hrefOf = (id) => link(`${LIST}/${encodeURIComponent(id)}`);
const songCount = (n) => plural(n, 'canción', 'canciones');

const backLink = (path, label) =>
  h('a.back-link', { href: link(path), onclick: (e) => (e.preventDefault(), goBackTo(link(path))) }, icon('back', { size: 18 }), label);

/** Aviso para quien llega sin modo líder (o null si puede seguir). */
function gate() {
  if (isLeader() && canManageCategories()) return null;
  return {
    el: h(
      'div.view',
      backLink('/canciones', 'Canciones'),
      emptyState(
        'Solo en modo líder',
        'Para cambiar las categorías hace falta el PIN de líder.',
        h('button.btn.primary', { onclick: async () => (await requestLeader()) && dispatchEvent(new HashChangeEvent('hashchange')) }, icon('lock', { size: 18 }), 'Entrar en modo líder'),
      ),
    ),
  };
}

/** Lo que tiene una categoría, en una línea. */
function contents(c) {
  if (c.count) return songCount(c.count);
  if (c.others) return `${plural(c.others, 'partitura', 'partituras')} de batería o metales`;
  return 'Vacía: los músicos no la ven';
}

const pendingOrder = () => state.outbox.some((e) => e.kind === 'categorias');
const LATER = 'Guardado en este dispositivo. Se subirá al recuperar la conexión.';

/** Hoja para escribir el nombre. `run(nombre)` hace el cambio; si falla, el error sale en la propia hoja. */
function nameSheet({ title, value = '', own = null, note, action, run }) {
  const msg = h('p.form-msg', { role: 'alert' });
  const input = h('input', {
    type: 'text',
    value,
    placeholder: 'Bodas, Santa cena…',
    maxlength: '60',
    autocomplete: 'off',
    enterkeyhint: 'done',
    oninput: () => (msg.textContent = ''),
    onkeydown: (e) => e.key === 'Enter' && (e.preventDefault(), submit()),
  });
  const btn = h('button.btn.primary', { onclick: () => submit() }, action);
  async function submit() {
    if (btn.disabled) return;
    const name = cleanName(input.value);
    if (own && name === value) return s.close();
    const error = nameError(name, allCategories(state.library), { own, layout: currentSource().layout?.() ?? null });
    msg.className = 'form-msg error';
    msg.textContent = error ?? '';
    if (error) return input.focus();
    btn.disabled = input.disabled = true;
    msg.className = 'form-msg';
    msg.textContent = 'Guardando…';
    try {
      await run(name);
      s.close();
    } catch (e) {
      console.error(e);
      btn.disabled = input.disabled = false;
      msg.className = 'form-msg error';
      msg.textContent = categoryError(e);
    }
  }
  const s = openSheet({
    title,
    body: [h('label.field', h('span', 'Nombre'), input), msg, note ? h('p.set-desc', note) : null],
    footer: [h('button.btn.ghost', { onclick: () => s.close() }, 'Cancelar'), btn],
  });
  input.focus();
}

function categoryError(e) {
  if (e?.name === 'OfflineError') return 'Hace falta conexión a internet para este cambio.';
  if (e?.name === 'ConflictError' && e.reason === 'exists') return 'En OneDrive ya hay una carpeta con ese nombre.';
  if (e?.name === 'ConflictError') return 'Alguien ha cambiado esta carpeta en OneDrive. Actualiza y vuelve a intentarlo.';
  return libraryErrorText(e);
}

/** Lista de categorías: ordenar arrastrando, crear y abrir. */
export function CategoriesView() {
  const closed = gate();
  if (closed) return closed;
  const cats = allCategories(state.library);
  const list = h('ol.edit-items.cat-list');

  async function reorder(from, to) {
    if (to < 0 || to >= cats.length) return;
    const names = cats.map((c) => c.label);
    names.splice(to, 0, ...names.splice(from, 1));
    await reorderCategories(names);
    toast(pendingOrder() ? LATER : 'Orden guardado para toda la banda');
  }

  cats.forEach((c, i) =>
    list.append(
      h(
        'li.edit-item',
        h(
          'button.drag',
          {
            'aria-label': `Mover ${c.label}`,
            title: 'Arrastra para mover',
            // Con teclado: flechas arriba y abajo.
            onkeydown: (e) => {
              const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
              if (!d) return;
              e.preventDefault();
              reorder(i, i + d).then(() => document.querySelectorAll('.cat-list .drag')[i + d]?.focus());
            },
          },
          icon('grip', { size: 20 }),
        ),
        h('a.edit-main', { href: hrefOf(c.id) }, h('span.row-title', c.label), h('span.row-sub', contents(c))),
        icon('next', { size: 16, cls: 'icon chev' }),
      ),
    ),
  );
  const stop = makeSortable(list, { onReorder: reorder });

  const create = () =>
    nameSheet({
      title: 'Nueva categoría',
      note: 'Se crea como carpeta en OneDrive, igual que las demás. Los músicos la verán cuando tenga alguna canción.',
      action: 'Crear',
      run: async (name) => {
        await createCategory(name);
        toast(`Categoría «${name}» creada`);
        location.hash = hrefOf(normalize(name));
      },
    });

  const el = h(
    'div.view.categories',
    backLink('/canciones', 'Canciones'),
    pageHeader('Categorías', 'Arrastra para cambiar el orden. Toca una para cambiarle el nombre o añadirle canciones.'),
    list,
    cats.length ? null : emptyState('Todavía no hay categorías', 'Crea la primera y añádele canciones.'),
    h('button.btn.add-songs', { onclick: create }, icon('plus', { size: 18 }), 'Nueva categoría'),
    h('p.set-desc.cat-note', '«Todas» va siempre la primera y «Sin categoría», la última.'),
  );
  return { el, destroy: stop };
}

/** Una categoría: nombre, canciones, añadir y eliminar. */
export function CategoryView({ id }) {
  const closed = gate();
  if (closed) return closed;
  const cat = allCategories(state.library).find((c) => c.id === id);
  if (!cat) {
    return { el: h('div.view', backLink(LIST, 'Categorías'), emptyState('Categoría no encontrada', 'Puede que se haya eliminado o que haya cambiado de nombre.')) };
  }
  const songs = state.library.songs.voces.filter((s) => inCategory(s, id));
  const empty = !cat.count && !cat.others;

  const rename = () =>
    nameSheet({
      title: 'Cambiar nombre',
      value: cat.label,
      own: cat.id,
      note: empty ? null : 'Se cambia para toda la banda, también la carpeta en OneDrive. Las listas no se ven afectadas.',
      action: 'Cambiar',
      run: async (name) => {
        const failed = await renameCategory(cat, name);
        if (failed.length) toast(`Nombre cambiado, menos en ${songCount(failed.length)}: ${failed.slice(0, 3).join(', ')}${failed.length > 3 ? '…' : ''}`, { timeout: 9000 });
        else toast(`Ahora se llama «${name}»`);
        if (normalize(name) !== id) replaceTo(hrefOf(normalize(name)));
      },
    });

  const remove = async () => {
    if (!(await confirmDialog({ title: `¿Eliminar «${cat.label}»?`, text: 'Está vacía: no se borra ninguna canción.', confirm: 'Eliminar', danger: true }))) return;
    try {
      await deleteCategory(cat);
      toast(`Categoría «${cat.label}» eliminada`);
      goBackTo(link(LIST));
    } catch (e) {
      console.error(e);
      toast(categoryError(e), { timeout: 8000 });
    }
  };

  const el = h(
    'div.view.category',
    backLink(LIST, 'Categorías'),
    pageHeader(cat.label, contents(cat)),
    h(
      'div.actions.cat-actions',
      h('button.btn.primary', { onclick: () => moveSheet(cat) }, icon('plus', { size: 18 }), 'Añadir canciones'),
      h('button.btn.tinted', { onclick: rename }, icon('edit', { size: 18 }), 'Cambiar nombre'),
      empty ? h('button.btn.tinted.danger-text', { onclick: remove }, icon('trash', { size: 18 }), 'Eliminar') : null,
    ),
    songs.length
      ? h('div.group.rows', songs.map((s) => songRow(s, { href: link(`/cancion/voces/${encodeURIComponent(s.id)}`), keyLabel: displayKey(s.songKey) })))
      : null,
    empty ? null : h('p.set-desc.cat-note', 'Para sacar una canción de aquí, añádela a otra categoría. Solo se pueden eliminar las categorías vacías.'),
  );
  return { el };
}

/** Selector para mover canciones a una categoría. */
function moveSheet(cat) {
  const lib = state.library;
  const chosen = new Set();
  let filter = ALL;
  const search = h('input', { type: 'search', placeholder: 'Buscar por título o artista', 'aria-label': 'Buscar canción', autocomplete: 'off', oninput: () => paint() });
  const chips = h('div.cat-chips.in-sheet', { role: 'tablist', 'aria-label': 'Categorías' });
  const results = h('div.picker-results');
  const btn = h('button.btn.primary', { onclick: () => s.close(true) });

  function paintChips() {
    clear(chips);
    for (const c of categoriesOf(lib, 'voces')) {
      if (c.id === cat.id || (c.id !== ALL && !c.count)) continue;
      const on = c.id === filter;
      chips.append(
        h(
          'button.cat-chip',
          { role: 'tab', 'aria-selected': String(on), class: on ? 'on' : '', onclick: () => ((filter = c.id), paintChips(), paint(), (results.scrollTop = 0)) },
          h('span', c.label),
          h('span.cat-count', String(c.count)),
        ),
      );
    }
  }
  function row(song) {
    const already = inCategory(song, cat.id);
    const local = !canMoveSong(song);
    const on = chosen.has(song);
    return h(
      'button.pick-row',
      {
        class: on ? 'on' : already ? 'already' : '',
        'aria-pressed': String(on),
        disabled: already || local,
        onclick: () => {
          if (!chosen.delete(song)) chosen.add(song);
          paint();
        },
      },
      h('span.pick-check', on || already ? icon('check', { size: 16 }) : null),
      h(
        'span.row-main',
        h('span.row-title', song.title),
        h('span.row-sub', already ? h('span.accent', 'Ya está aquí') : local ? 'Solo en este dispositivo: súbela antes a OneDrive' : song.categories.join(', ') || 'Sin categoría'),
      ),
    );
  }
  function paint() {
    const top = results.scrollTop;
    clear(results);
    const found = searchSongs(lib, 'voces', search.value, filter);
    if (!found.length) results.append(h('p.muted.center', 'Sin resultados.'));
    for (const song of found) results.append(row(song));
    results.scrollTop = top;
    btn.textContent = chosen.size ? `Mover ${chosen.size}` : 'Mover';
    btn.disabled = !chosen.size;
  }
  paintChips();
  paint();
  const s = openSheet({
    title: `Añadir a «${cat.label}»`,
    subtitle: 'Cada canción sale de la primera categoría que se ve debajo de su título.',
    wide: true,
    body: [h('label.search', icon('search', { size: 20 }), search), chips, results],
    footer: [btn],
    onClose: (ok) => ok && chosen.size && confirmMove([...chosen], cat),
  });
  s.el.classList.add('picker');
}

async function confirmMove(songs, cat) {
  const what = songs.length === 1 ? `«${songs[0].title}»` : songCount(songs.length);
  const ok = await confirmDialog({
    title: `¿Mover ${what} a «${cat.label}»?`,
    text: 'Cambia de carpeta en OneDrive para toda la banda. Las listas no se ven afectadas.',
    confirm: 'Mover',
  });
  if (!ok) return;
  const progress = toast('Moviendo…', { timeout: 0 });
  try {
    const { moved, failed } = await moveSongs(songs, cat, (i, n) => n > 1 && (progress.firstChild.textContent = `Moviendo ${i} de ${n}…`));
    if (!failed.length) return toast(moved === 1 ? `Movida a «${cat.label}»` : `${songCount(moved)} en «${cat.label}»`);
    const sent = moved + failed.length < songs.length ? songs.length - moved : failed.length;
    await confirmDialog({
      title: moved ? `${songCount(moved)} ${moved === 1 ? 'movida' : 'movidas'}, ${sent} sin mover` : 'No se ha movido ninguna canción',
      text: failed.slice(0, 5).map((f) => `${f.title}: ${f.error}`).join('\n') + (failed.length > 5 ? '\n…' : ''),
      confirm: 'Entendido',
      cancel: 'Cerrar',
    });
  } catch (e) {
    console.error(e);
    toast(categoryError(e), { timeout: 8000 });
  } finally {
    progress.remove();
  }
}
