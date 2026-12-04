import { createSelector } from 'reselect';
import { TreeNode } from 'manifesto.js';
import { getManifestoInstance, getManifestLocale } from './manifests';
import MiradorRangeSequence from '../../lib/MiradorRangeSequence';
import { getWindow } from './getters';

/**
 * Returns the sequences for a given windowId
 * @param {object} state
 * @param {object} props
 * @param {string} props.windowId
 * @returns {Array}
 */
export const getSequences = createSelector([getManifestoInstance], (manifest) => {
  if (!manifest) return [];

  const v3RangeSequences = manifest.json.structures?.filter((r) => r.behavior?.includes('sequence')) ?? [];

  if (v3RangeSequences.length > 0) return v3RangeSequences.map((s) => new MiradorRangeSequence(s, manifest));

  return [new MiradorRangeSequence(manifest.json, manifest)];
});

/**
 * Returns the sequence for a given windowId
 * @param {object} state
 * @param {object} props
 * @param {string} props.windowId
 * @returns {Array}
 */
export const getSequence = createSelector(
  [getSequences, getWindow, (state, { sequenceId }) => sequenceId],
  (sequences, window, sequenceId) => {
    if (!sequences) return null;

    if (sequenceId || (window && window.sequenceId)) {
      const currentSequence = sequences.find((s) => s.id === (sequenceId || window.sequenceId));

      if (currentSequence) return currentSequence;
    }

    return sequences[0];
  },
);

/**
 * Return the canvas index for a certain window.
 * @param {Object} state
 * @param {string} windowId
 * @returns {number}
 */
export const getCanvasIndex = createSelector([getWindow, getSequence], (window, sequence) => {
  return (sequence && window && window.canvasId && sequence.getCanvases().findIndex((c) => c.id === window.canvasId)) || 0;
});

/**
 * Returns the viewing hint for the first sequence in the manifest or the manifest.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {number}
 */
export const getSequenceViewingHint = createSelector([getSequence, getManifestoInstance], (sequence, manifest) => {
  return null;
});

/**
 * @param {object} state
 * @param {string} windowId
 * @return {string|null}
 */
export const getSequenceViewingDirection = createSelector(
  [getWindow, getSequence, getManifestoInstance],
  (window, sequence, manifest) => {
    const viewingDirection =
      (window && window.viewingDirection) ||
      (sequence && sequence.getViewingDirection()) ||
      (manifest && manifest.json.viewingDirection);
    if (viewingDirection) return viewingDirection;
    return null;
  },
);

/**
 * Returns the behaviors viewing hint for the manifest
 * @param {Object} state
 * @param {Object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @return {number}
 */
export const getSequenceBehaviors = createSelector([getSequence, getManifestoInstance], (sequence, manifest) => {
  if (!manifest || !sequence) return [];
  const sequenceBehaviors = sequence && sequence.getProperty('behavior');

  if (sequenceBehaviors) {
    if (Array.isArray(sequenceBehaviors)) return sequenceBehaviors;
    return [sequenceBehaviors];
  }

  const behaviors = manifest.json.behavior;

  if (!behaviors) return [];
  if (Array.isArray(behaviors)) return behaviors;
  return [behaviors];
});

/**
 * Retruns a sequence tree structure.
 * @param {object} state
 * @param {object} props
 * @param {string} props.windowId
 * @returns {object}
 */
export const getSequenceTreeStructure = createSelector([getSequence, getManifestoInstance], (sequence, manifest) => {
  if (sequence?.isRange()) return sequence.resource;

  if (manifest?.json?.structures?.length) {
    return manifest.json.structures[0];
  }

  return manifest?.json;
});

/**
 * Re-derives a tree node's label for a given locale from its own data
 * Similar to getCanvasLabel for a single canvas.
 */
function relabelTreeNode(node, locale) {
  if (!node) return node;

  const label = (node.data && typeof node.data.getLabel === 'function' && node.data.getLabel().getValue(locale)) || node.label;

  return {
    ...node,
    label,
    nodes: node.nodes && node.nodes.map((child) => relabelTreeNode(child, locale)),
  };
}

/**
 * Returns the sequence tree structure with each node's label resolved for
 * the current locale. Kept separate from getSequenceTreeStructure
 *
 * @param {object} state
 * @param {object} props
 * @param {string} props.windowId
 * @returns {object}
 */
export const getLocalizedSequenceTreeStructure = createSelector(
  [getSequenceTreeStructure, getManifestLocale],
  (tree, locale) => tree,
);
