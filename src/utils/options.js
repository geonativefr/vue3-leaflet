import merge from 'lodash.merge';
import { DefaultOptions } from '../constants.js';

let providerOptions = {
  IGN: {
    maxZoom: DefaultOptions.MAX_ZOOM,
  },
  MAPBOX: {
    // A tile covers 512 px, the area of four tiles of 256 px: its zoom is one level lower
    tileSize: 512,
    zoomOffset: -1,
    minZoom: 1,
    maxZoom: DefaultOptions.MAX_ZOOM,
  },
  OPEN_STREET_MAP: {
    maxZoom: DefaultOptions.MAX_ZOOM,
  },
};

export function getProviderOptions(layer) {
  return providerOptions[layer] ?? {};
}

export function setProviderOptions(_providerOptions) {
  providerOptions = merge(providerOptions, _providerOptions);
}
