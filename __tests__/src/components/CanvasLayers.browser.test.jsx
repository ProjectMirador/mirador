import { screen, fireEvent, render } from '@tests/utils/test-utils';
import { userEvent } from 'vitest/browser';
import CanvasLayers from '@src/containers/CanvasLayers';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

const layeredOverrides = { canvasOverrides: { 1: { label: 'A Canvas Label', type: 'choice' } } };

/** Utility function to render connected CanvasLayers */
function renderCanvasLayers({
  manifest = buildManifestV3(layeredOverrides),
  canvasId = 'canvas-1',
  index = 0,
  totalSize = 1,
  windowId = 'abc',
  ...props
} = {}) {
  const preloadedState = buildMiradorState({
    windows: [{ id: windowId, manifest }],
  });

  return render(<CanvasLayers canvasId={canvasId} index={index} totalSize={totalSize} windowId={windowId} {...props} />, {
    preloadedState,
  });
}

describe('CanvasLayers', () => {
  describe.each([
    ['Presentation 2', buildManifestV2(layeredOverrides)],
    ['Presentation 3', buildManifestV3(layeredOverrides)],
  ])('CanvasLayers (%s)', (_label, manifest) => {
    it('displays the canvas label with multiple canvases', () => {
      renderCanvasLayers({ manifest, totalSize: 2 });

      expect(screen.getByText('Left: [A Canvas Label]', { container: '.MuiTypography-overline' })).toBeInTheDocument();
    });

    it('renders canvas layers in a list', () => {
      renderCanvasLayers({ manifest });

      const items = screen.getAllByRole('listitem');
      expect(items[0]).toHaveTextContent('Layer 1');
      expect(items[1]).toHaveTextContent('Layer 2');

      expect(screen.getAllByRole('button', { name: 'Hide layer' })).toHaveLength(1);
      expect(screen.getAllByRole('button', { name: 'Show layer' })).toHaveLength(1);
      expect(screen.getAllByRole('button', { name: 'Move layer to background' })).toHaveLength(2);
      expect(screen.getAllByRole('button', { name: 'Move layer to front' })).toHaveLength(2);
      expect(screen.getAllByRole('spinbutton', { name: 'Layer opacity' })).toHaveLength(2);
    });
  });

  it('handles drag + drop of layers', async () => {
    renderCanvasLayers();

    const dragHandles = screen.getAllByRole('button', { name: '' });
    dragHandles[1].focus();

    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowUp}');
    await userEvent.keyboard(' ');

    const items = screen.getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Layer 2');
    expect(items[1]).toHaveTextContent('Layer 1');
  });

  describe('actions', () => {
    beforeEach(() => {
      renderCanvasLayers();
    });

    it('has a button for moving a layer to the background', async () => {
      await userEvent.click(screen.getAllByRole('button', { name: 'Move layer to background' })[1]);

      const items = screen.getAllByRole('listitem');
      expect(items[0]).toHaveTextContent('Layer 2');
      expect(items[1]).toHaveTextContent('Layer 1');
    });

    it('has a button for moving a layer to the front', async () => {
      await userEvent.click(screen.getAllByRole('button', { name: 'Move layer to front' })[0]);

      const items = screen.getAllByRole('listitem');
      expect(items[0]).toHaveTextContent('Layer 2');
      expect(items[1]).toHaveTextContent('Layer 1');
    });

    it('has a button for toggling visibility', async () => {
      const spinbuttons = screen.getAllByRole('spinbutton', { name: 'Layer opacity' });
      expect(spinbuttons[0]).toBeEnabled();
      expect(spinbuttons[1]).toBeDisabled();

      await userEvent.click(screen.getByRole('button', { name: 'Show layer' }));

      expect(screen.getAllByRole('button', { name: 'Hide layer' })).toHaveLength(2);
      expect(spinbuttons[1]).toBeEnabled();
    });

    it('has a slider to change layer opacity', async () => {
      const firstSlider = screen.getAllByRole('slider')[0];
      firstSlider.focus();
      await userEvent.keyboard('{ArrowLeft}');

      expect(screen.getAllByRole('spinbutton', { name: 'Layer opacity' })[0]).toHaveValue(99);
    });

    it('has a text input to changing layer opacity', () => {
      const firstSpinbutton = screen.getAllByRole('spinbutton', { name: 'Layer opacity' })[0];
      fireEvent.change(firstSpinbutton, { target: { value: '90' } });

      expect(firstSpinbutton).toHaveValue(90);
    });
  });
});
