import { h, clear } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { state } from '../state.js';
import { searchSongs, categoriesOf, SECTION_LABEL, SECTIONS, ALL } from '../library/library.js';
import { link, songRow, emptyState, pageHeader, displayKey, sectionSwitch } from '../ui/components.js';
import { plural } from '../ui/format.js';
import { isLeader } from '../leader/leader.js';
import { canManageCategories } from '../library/category-actions.js';

// Última categoría elegida en cada sección (mientras la app está abierta).
const lastCategory = Object.fromEntries(SECTIONS.map((s) => [s, ALL]));

export function SongsView({ query }) {
  const section = state.settings.section;
  const lib = state.library;
  const cats = categoriesOf(lib, section);
  let category = query.get('cat') ?? lastCategory[section];
  if (!cats.some((c) => c.id === category)) category = ALL;

  const el = h('div.view.songs');
  const results = h('div.results');
  const count = h('p.page-sub');
  const chips = h('div.cat-chips', { role: 'tablist', 'aria-label': 'Categorías' });

  const input = h('input', {
    type: 'search',
    value: query.get('q') ?? '',
    placeholder: 'Título o artista',
    'aria-label': 'Buscar por título o artista',
    enterkeyhint: 'search',
    autocomplete: 'off',
    oninput: () => {
      render();
      saveUrl();
    },
  });

  function saveUrl() {
    const q = input.value.trim();
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category !== ALL) params.set('cat', category);
    const qs = params.toString();
    history.replaceState(history.state, '', link('/canciones' + (qs ? '?' + qs : '')));
  }

  function renderChips() {
    clear(chips);
    for (const c of cats) {
      if (c.id !== ALL && !c.count) continue; // «Sin categoría» vacía no se muestra
      const on = c.id === category;
      chips.append(
        h(
          'button.cat-chip',
          {
            role: 'tab',
            'aria-selected': String(on),
            class: on ? 'on' : '',
            onclick: () => {
              category = c.id;
              lastCategory[section] = c.id;
              renderChips();
              render();
              saveUrl();
            },
          },
          h('span', c.label),
          h('span.cat-count', String(c.count)),
        ),
      );
    }
    // Solo se desplaza la fila de categorías, nunca la página: con scrollIntoView
    // la lista subía al volver de una canción y se perdía el sitio.
    requestAnimationFrame(() => {
      const on = chips.querySelector('.on');
      if (!on) return;
      const box = chips.getBoundingClientRect();
      const r = on.getBoundingClientRect();
      if (r.left < box.left) chips.scrollLeft -= box.left - r.left + 8;
      else if (r.right > box.right) chips.scrollLeft += r.right - box.right + 8;
    });
  }

  function render() {
    const found = searchSongs(lib, section, input.value, category);
    const catLabel = cats.find((c) => c.id === category)?.label;
    const where = category === ALL ? SECTION_LABEL[section] : `«${catLabel}»`;
    count.textContent = input.value.trim()
      ? `${plural(found.length, 'resultado', 'resultados')} en ${where}`
      : `${plural(found.length, 'canción', 'canciones')} en ${where}`;
    clear(results);
    if (!found.length) {
      results.append(emptyState('Sin resultados', category === ALL ? 'Prueba con otra palabra del título o del artista.' : 'Prueba con otra categoría o con «Todas».'));
      return;
    }
    // Grupos por letra (como la app Contactos) cuando no se está buscando.
    const searching = !!input.value.trim();
    let letter = null;
    let group = null;
    const frag = document.createDocumentFragment();
    for (const s of found) {
      const l = (s.sortTitle.normalize('NFD')[0] || '#').toUpperCase().replace(/[^A-Z]/, '#');
      if (!group || (!searching && l !== letter)) {
        letter = l;
        if (!searching) frag.append(h('h2.group-title.letter', l));
        group = h('div.group.rows');
        frag.append(group);
      }
      group.append(songRow(s, { href: link(`/cancion/${section}/${encodeURIComponent(s.id)}`), keyLabel: displayKey(s.songKey) }));
    }
    results.append(frag);
  }

  el.append(
    pageHeader('Canciones', null, sectionSwitch()),
    isLeader()
      ? h(
          'div.leader-tools.songs-tools',
          h('span.leader-tag', icon('unlock', { size: 16 }), 'Modo líder'),
          canManageCategories() ? h('a.btn.small.tinted', { href: link('/canciones/categorias') }, icon('tag', { size: 16 }), 'Categorías') : null,
          section === 'voces'
            ? h('a.btn.small.primary', { href: link('/editor/nueva') }, icon('plus', { size: 16 }), 'Nueva canción')
            : section === 'bateria'
              ? h('a.btn.small.primary', { href: link('/editor/bateria-nueva') }, icon('plus', { size: 16 }), 'Nueva hoja de batería')
              : null,
        )
      : '',
    h('label.search', icon('search', { size: 18 }), input),
    chips,
    count,
    results,
  );
  renderChips();
  render();
  return { el, focus: () => !input.value && matchMedia('(hover: hover)').matches && input.focus() };
}
