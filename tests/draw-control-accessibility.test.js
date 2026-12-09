import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp, h, nextTick, provide, ref, Suspense } from 'vue';

let L;
let DrawControl;

const VERTEX_SQUARE = [
  [48.85, 2.35],
  [48.86, 2.35],
  [48.86, 2.36],
  [48.85, 2.36],
];

beforeAll(async () => {
  // jsdom has no SVG measuring: without this stub Leaflet finds no renderer for vector layers.
  window.SVGElement.prototype.createSVGRect = () => ({});
  L = (await import('leaflet')).default;
  DrawControl = (await import('../src/controls/DrawControl.js')).default;
});

let element;
let map;
let app;

// Like MapContainer, wrap the control in a Suspense: its setup is async.
async function mount(props = {}) {
  app = createApp({
    setup() {
      provide('map', ref(map));
      return () =>
        h(Suspense, null, {
          default: () => h(DrawControl, { drawPolygon: true, drawCircle: true, editControls: true, ...props }),
        });
    },
  });
  app.mount(document.createElement('div'));
  await nextTick();
  await nextTick();
}

beforeEach(() => {
  element = document.createElement('div');
  document.body.appendChild(element);
  map = L.map(element).setView([48.855, 2.355], 15);
});

afterEach(() => {
  app?.unmount();
  app = undefined;
  map.remove();
  element.remove();
});

const toolbarButtons = () => [...element.querySelectorAll('.leaflet-buttons-control-button')];
const handles = () => [...element.querySelectorAll('.leaflet-marker-icon.marker-icon')];

describe('DrawControl toolbar buttons', () => {
  it('names every focusable button with the title of its container', async () => {
    await mount({ locale: 'fr' });

    const buttons = toolbarButtons();
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      const title = button.parentElement.getAttribute('title');
      expect(title).toBeTruthy();
      expect(button.getAttribute('aria-label')).toBe(title);
    }
  });

  it('uses the translated Geoman titles', async () => {
    await mount({ locale: 'fr' });

    const labels = toolbarButtons().map((button) => button.getAttribute('aria-label'));
    expect(labels.length).toBeGreaterThan(0);
    expect(labels).not.toContain('Draw Polygons');
    labels.forEach((label) => expect(label).toBeTruthy());
  });

  it('follows a language change', async () => {
    await mount({ locale: 'fr' });
    const before = toolbarButtons().map((button) => button.getAttribute('aria-label'));

    map.pm.setLang('en');

    const after = toolbarButtons().map((button) => button.getAttribute('aria-label'));
    expect(after).toContain('Draw Polygons');
    expect(after).not.toEqual(before);
    for (const button of toolbarButtons()) {
      expect(button.getAttribute('aria-label')).toBe(button.parentElement.getAttribute('title'));
    }
  });
});

describe('DrawControl edit handles', () => {
  it('names the vertex and middle handles of an edited shape', async () => {
    await mount({ locale: 'fr' });

    const polygon = L.polygon(VERTEX_SQUARE).addTo(map);
    polygon.pm.enable();

    const all = handles();
    const middles = all.filter((handle) => handle.classList.contains('marker-icon-middle'));
    const vertices = all.filter((handle) => !handle.classList.contains('marker-icon-middle'));
    expect(vertices).toHaveLength(4);
    expect(middles).toHaveLength(4);
    vertices.forEach((handle) => expect(handle.getAttribute('aria-label')).toBe('Sommet de la zone'));
    middles.forEach((handle) => expect(handle.getAttribute('aria-label')).toBe('Ajouter un sommet'));
  });

  it('names the handles in English by default', async () => {
    await mount();

    L.polygon(VERTEX_SQUARE).addTo(map).pm.enable();

    handles()
      .filter((handle) => !handle.classList.contains('marker-icon-middle'))
      .forEach((handle) => expect(handle.getAttribute('aria-label')).toBe('Zone vertex'));
  });

  it('renames a middle handle once it became a vertex', async () => {
    await mount({ locale: 'fr' });

    const polygon = L.polygon(VERTEX_SQUARE).addTo(map);
    polygon.pm.enable();
    const middle = handles().find((handle) => handle.classList.contains('marker-icon-middle'));
    const marker = Object.values(map._layers).find((layer) => layer._icon === middle);

    marker.fire('click');

    expect(middle.classList.contains('marker-icon-middle')).toBe(false);
    expect(middle.getAttribute('aria-label')).toBe('Sommet de la zone');
  });

  it('renames a middle handle once it was dragged into a vertex', async () => {
    await mount({ locale: 'fr' });

    L.polygon(VERTEX_SQUARE).addTo(map).pm.enable();
    const middle = handles().find((handle) => handle.classList.contains('marker-icon-middle'));
    const marker = Object.values(map._layers).find((layer) => layer._icon === middle);

    marker.fire('movestart');
    marker.fire('moveend');

    expect(middle.classList.contains('marker-icon-middle')).toBe(false);
    expect(middle.getAttribute('aria-label')).toBe('Sommet de la zone');
  });

  it('names the handles of the shape being drawn', async () => {
    await mount({ locale: 'fr' });

    map.pm.enableDraw('Polygon');

    const all = handles();
    expect(all.length).toBeGreaterThan(0);
    all.forEach((handle) => expect(handle.getAttribute('aria-label')).toBeTruthy());
  });

  it('stops naming handles once the control is unmounted', async () => {
    await mount({ locale: 'fr' });
    app.unmount();
    app = undefined;

    L.polygon(VERTEX_SQUARE).addTo(map).pm.enable();

    const all = handles();
    expect(all.length).toBeGreaterThan(0);
    all.forEach((handle) => expect(handle.hasAttribute('aria-label')).toBe(false));
  });
});
