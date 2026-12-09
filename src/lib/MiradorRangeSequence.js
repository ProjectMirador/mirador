import { TreeNode } from 'manifesto.js';

class RangeTraverser {
  constructor(jsonld, manifest) {
    this.jsonld = jsonld;
    this.manifest = manifest;
  }

  getRecursiveCanvasIds() {
    return [
      ...(this.jsonld.items || [])
        .map((item) =>
          this.isRange(item)
            ? new RangeTraverser(item, this.manifest).getRecursiveCanvasIds()
            : this.isCanvas(item) && (item.id || item['@id']),
        )
        .filter(Boolean)
        .flat(),
    ];
  }

  isRange(item) {
    return item.type === 'Range';
  }

  isCanvas(item) {
    return item.type === 'Canvas' || item.type === 'unknown';
  }
}

class MiradorRangeSequence {
  #canvases;

  constructor(rangeOrSequence, manifest) {
    this.resource = rangeOrSequence;
    this.manifest = manifest;
  }

  get id() {
    return this.resource.id;
  }

  getLabel() {
    return this.resource.label;
  }

  // manifesto doesn't handle the IIIF v2 Range members property correctly, and doesn't
  // deeply traverse the nested rangesto get all canvases
  getCanvases() {
    if (this.#canvases) return this.#canvases;

    const ids = this._getNestedCanvasIds();

    this.#canvases = ids.map((id) => this.manifest.getCanvasById(id));
    return this.#canvases;
  }

  _getNestedCanvasIds() {
    return new RangeTraverser(this.resource, this.manifest).getRecursiveCanvasIds();
  }

  getCanvasById(canvasId) {
    return this.getCanvases().find((c) => c.id === canvasId);
  }

  getCanvasByIndex(index) {
    return this.getCanvases()[index];
  }

  getViewingDirection() {
    return this.resource.viewingDirection || this.manifest.json.viewingDirection;
  }

  getProperty(property) {
    return this.resource[property];
  }

  isRange() {
    return this.resource.type === 'Range';
  }

  getTree() {
    return this.resource.getTree(new TreeNode('root'));
  }
}

export default MiradorRangeSequence;
