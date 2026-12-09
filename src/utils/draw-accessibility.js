import L from 'leaflet';

const DEFAULT_LOCALE = 'en';

// Geoman gives its draw and edit handles no name: they are focusable `role="button"` markers.
const HANDLE_NAMES = {
  en: {
    vertex: 'Zone vertex',
    middle: 'Add a vertex',
    cursor: 'Drawing cursor',
  },
  fr: {
    vertex: 'Sommet de la zone',
    middle: 'Ajouter un sommet',
    cursor: 'Curseur de tracé',
  },
};

const HANDLE_CLASS = 'marker-icon';
const MIDDLE_HANDLE_CLASS = 'marker-icon-middle';
const CURSOR_HANDLE_CLASS = 'cursor-marker';

/**
 * Geoman sets the `title` of each toolbar button on its `.button-container` wrapper, never on the
 * focusable `<a role="button">` inside it, which therefore has no accessible name.
 */
export function labelToolbarButtons(container) {
  container.querySelectorAll('.leaflet-buttons-control-button').forEach((button) => {
    const title = button.parentElement?.getAttribute('title');
    if (title) {
      button.setAttribute('aria-label', title);
    }
  });
}

function handleKind(icon) {
  if (icon.classList.contains(MIDDLE_HANDLE_CLASS)) {
    return 'middle';
  }
  return icon.classList.contains(CURSOR_HANDLE_CLASS) ? 'cursor' : 'vertex';
}

function isHandle(layer) {
  return layer instanceof L.Marker && layer._pmTempLayer && layer._icon?.classList.contains(HANDLE_CLASS);
}

export function labelHandle(layer, locale) {
  if (!isHandle(layer)) {
    return;
  }
  const names = HANDLE_NAMES[locale] ?? HANDLE_NAMES[DEFAULT_LOCALE];
  layer._icon.setAttribute('aria-label', names[handleKind(layer._icon)]);
}

/**
 * Names the toolbar buttons and the draw and edit handles of a map controlled by Geoman, from the
 * Geoman events and the Leaflet layer events. Returns the function that stops watching.
 *
 * `getLocale` is read at each labelling, so that handles follow a language change.
 */
export function watchDrawAccessibility(map, getLocale) {
  const container = map.getContainer();
  const labelAll = () => {
    labelToolbarButtons(container);
    map.eachLayer((layer) => labelHandle(layer, getLocale()));
  };

  // A middle handle turns into a vertex handle, in place, once the user clicks or drags it.
  const relabel = (event) => labelHandle(event.target, getLocale());
  // Geoman registers its `moveend` handler at `movestart`: registering ours then, it runs after Geoman's.
  const relabelAfterDrag = (event) => event.target.once('moveend', relabel);
  const onLayerAdd = ({ layer }) => {
    if (!isHandle(layer)) {
      return;
    }
    labelHandle(layer, getLocale());
    layer.on('click', relabel);
    layer.on('movestart', relabelAfterDrag);
  };

  map.on('layeradd', onLayerAdd);
  map.on('pm:langchange', labelAll);
  labelAll();

  return () => {
    map.off('layeradd', onLayerAdd);
    map.off('pm:langchange', labelAll);
    map.eachLayer((layer) => {
      layer.off('click', relabel);
      layer.off('movestart', relabelAfterDrag);
      layer.off('moveend', relabel);
    });
  };
}
