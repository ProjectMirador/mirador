import { Utils } from 'manifesto.js';
import normalizeManifest from './normalizeManifest';
/**
 * MiradorManifest - adds additional, testable logic around Manifesto's Manifest
 * https://iiif-commons.github.io/manifesto/classes/_canvas_.manifesto.canvas.html
 */
export default class MiradorManifest {
  #manifesto;
  #json;
  #raw;

  /**
   * Proxy access to the underlying manifesto instance
   */
  constructor(manifestoOrJson) {
    if (manifestoOrJson.__jsonld) {
      // this code path (where we receive an existing manifesto instance) should be deprecated.
      this.#raw = manifestoOrJson.__jsonld;
    } else {
      this.#raw = manifestoOrJson;
    }

    return new Proxy(this, {
      get(target, prop) {
        if (prop in target) {
          return target[prop];
        }

        if (prop in target.manifest) {
          return target.manifest[prop];
        }

        return target[prop];
      },
    });
  }

  get __jsonld() {
    return this.json;
  }

  // TODO:
  getThumbnail(...args) {
    return this.manifest.getThumbnail(...args);
  }

  isCollection() {
    return this.json.type === 'Collection';
  }

  isManifest() {
    return this.json.type === 'Manifest';
  }

  getTopRanges() {
    return this.manifest.getTopRanges();
  }

  getSequences() {
    return this.manifest.getSequences();
  }

  getProperty(name) {
    return this.manifest.getProperty(name);
  }

  getManifests() {
    return this.json.items.filter((item) => item.type === 'Manifest').map((item) => new MiradorManifest(item));
  }

  getCollections() {
    return this.json.items.filter((item) => item.type === 'Collection').map((item) => new MiradorManifest(item));
  }

  get id() {
    return this.json.id;
  }

  get manifest() {
    if (this.#manifesto) return this.#manifesto;

    // Use structuredClone to create a deep copy and prevent Manifesto from mutating the json
    const manifestoObject = Utils.parseManifest(structuredClone(this.json), undefined);
    if (manifestoObject) {
      // Local patching of Manifesto so that when its a Collection, it behaves similarly
      if (typeof manifestoObject.getSequences != 'function') {
        manifestoObject.getSequences = () => [];
      }
    }

    this.#manifesto = manifestoObject;
    return manifestoObject;
  }

  get json() {
    if (this.#json) return this.#json;

    this.#json = normalizeManifest(this.#raw);

    return this.#json;
  }

  /**
   * Returns the starting canvas specified in the manifest
   * @param {object} manifest manifesto instance
   * @param {number} canvasIndexFromState
   * @return {Canvas}
   */
  get startCanvas() {
    const sequence = this.manifest.getSequences()[0];

    if (!sequence) return undefined;

    // IIIF v3
    const start = this.manifest.getProperty('start') || sequence.getProperty('start');

    const canvasId = start && (start.id || start.source);

    return (canvasId && sequence.getCanvasById(canvasId)) || undefined;
  }

  /** */
  canvasAt(index) {
    const sequence = this.manifest.getSequences()[0];
    const canvases = sequence && sequence.getCanvases();

    return canvases && canvases[index];
  }

  getCanvasById(id) {
    const sequence = this.manifest.getSequences()[0];
    return sequence && sequence.getCanvasById(id);
  }
}
