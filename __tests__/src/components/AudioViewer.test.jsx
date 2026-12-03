import { render, screen } from '@tests/utils/test-utils';
import AudioViewer from '@src/containers/AudioViewer';
import { buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

/** create wrapper */
const renderAudioViewer = (manifest, windowOverrides = {}) => {
  const preloadedState = buildMiradorState({
    windows: [{ manifest, ...windowOverrides }],
  });
  const [windowId] = preloadedState.workspace.windowIds;

  return render(<AudioViewer windowId={windowId} />, { preloadedState });
};

/* eslint-disable testing-library/no-node-access */
describe.each([['Presentation 3', buildManifestV3]])('AudioViewer (%s)', (_label, buildManifest) => {
  it('audioResources', () => {
    const manifest = buildManifest({ canvasCount: 1, canvasOverrides: { 1: { type: 'audio' } } });
    renderAudioViewer(manifest, { canvasId: 'canvas-1' });
    const audio = document.querySelector('audio');

    expect(audio.querySelector('source:nth-of-type(1)')).toHaveAttribute('src', 'canvas-1/audio-1');
    expect(audio.querySelector('source:nth-of-type(2)')).toHaveAttribute('src', 'canvas-1/audio-2');
  });

  it('passes through configurable options', () => {
    const manifest = buildManifest({ canvasCount: 1, canvasOverrides: { 1: { type: 'audio' } } });
    renderAudioViewer(manifest, { canvasId: 'canvas-1' }, { config: { audioOptions: { crossOrigin: 'anonymous' } } });

    expect(document.querySelector('audio')).toHaveAttribute('crossOrigin', 'anonymous');
  });

  it('captions', () => {
    const manifest = buildManifest({ canvasCount: 1, canvasOverrides: { 1: { type: 'audio' } } });
    renderAudioViewer(manifest, { canvasId: 'canvas-1' });

    const audio = document.querySelector('audio');

    expect(audio.querySelector('track:nth-of-type(1)')).toHaveAttribute('srcLang', 'en');
    expect(audio.querySelector('track:nth-of-type(1)')).toHaveAttribute('label', 'English');
    expect(audio.querySelector('track:nth-of-type(2)')).toHaveAttribute('srcLang', 'fr');
    expect(audio.querySelector('track:nth-of-type(2)')).toHaveAttribute('label', 'French');
  });

  it('seeks to startTime once the metadata loads', () => {
    const manifest = buildManifest({ canvasCount: 1, canvasOverrides: { 1: { type: 'audio' } } });
    renderAudioViewer(manifest, { canvasId: 'canvas-1', startTime: 30 });

    const audio = document.querySelector('audio');

    audio.dispatchEvent(new Event('loadedmetadata'));

    expect(audio.currentTime).toEqual(30);
  });
});
