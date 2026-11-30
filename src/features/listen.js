import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { youtubeInfo, youtubePlaylistUrl } from '../links/links.js';

/**
 * Abre un enlace para escuchar **en el navegador** (o en la app de YouTube, si
 * el sistema lo decide), nunca dentro de la propia app: si la app instalada
 * navegara al enlace, al volver habría que empezar de nuevo. Antes se probaba
 * el esquema youtube:// en iPhone/iPad (Safari avisaba de que «no puede abrir
 * la página» si la app no estaba) y en Android se cambiaba la página de la app.
 *
 * Se usa un enlace con target="_blank" pulsado en el mismo toque: en iPhone e
 * iPad la app instalada lo abre en Safari, y en Android, en Chrome.
 */
export function openListen(url) {
  const yt = youtubeInfo(url);
  const a = h('a', { href: yt ? yt.url : url, target: '_blank', rel: 'noopener noreferrer', hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
}

/** Botón «Escuchar»: desactivado si la canción no tiene enlace. */
export function listenButton(link, { compact = false } = {}) {
  return h(
    'button.ctl-btn.listen',
    {
      disabled: !link,
      title: link ? 'Escuchar' : 'Esta canción no tiene enlace para escuchar',
      'aria-label': link ? 'Escuchar' : 'Escuchar (sin enlace)',
      onclick: () => link && openListen(link),
    },
    icon('headphones', { size: 20 }),
    compact ? null : h('span', 'Escuchar'),
  );
}

/** Hoja «Escuchar la lista»: todas seguidas en YouTube o una a una. */
export function openListenSheet(list, items) {
  const withLink = items.filter((x) => x.link);
  const playlist = youtubePlaylistUrl(withLink.map((x) => x.link));
  const close = () => {
    overlay.remove();
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => e.key === 'Escape' && close();
  const overlay = h(
    'div.sheet-overlay',
    { onclick: (e) => e.target === overlay && close() },
    h(
      'div.sheet',
      { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Escuchar la lista' },
      h('div.sheet-head', h('h2', 'Escuchar la lista'), h('button.icon-btn', { 'aria-label': 'Cerrar', onclick: close }, icon('close'))),
      h('p.page-sub', `${list.name} · ${withLink.length} de ${items.length} canciones con enlace`),
      playlist
        ? h(
            'a.btn.primary.block',
            { href: playlist, target: '_blank', rel: 'noopener noreferrer' },
            icon('play', { size: 18 }),
            'Reproducir todas en YouTube',
          )
        : null,
      h(
        'ol.sheet-list',
        items.map((x) =>
          h(
            'li',
            h('span.sheet-title', x.title),
            x.link
              ? h('button.btn.small.ghost', { onclick: () => openListen(x.link) }, icon('headphones', { size: 16 }), 'Escuchar')
              : h('span.muted.small', 'Sin enlace'),
          ),
        ),
      ),
    ),
  );
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  overlay.querySelector('button')?.focus();
}
