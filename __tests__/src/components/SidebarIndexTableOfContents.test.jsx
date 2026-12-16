import { render, screen, waitFor } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { act } from '@testing-library/react';
import SidebarIndexTableOfContents from '@src/containers/SidebarIndexTableOfContents';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import manifestVersion2 from '../../fixtures/version-2/structures.json';
import manifestVersion3 from '../../fixtures/version-3/structures.json';
import multiLanguageLabels from '../../fixtures/version-2/multi-language-labels.json';

vi.mock('@mui/material/Collapse', () => ({
  default: ({ in: open, children }) => (open ? children : null),
}));

const rangeId = (suffix) => `http://example.com/range/${suffix}`;
const canvasId = (suffix) => `http://example.com/canvas/${suffix}`;

/**
 * Helper to render the connected SidebarIndexTableOfContents container
 */
function renderTableOfContents({
  manifest = manifestVersion3,
  locale = undefined,
  windowId = 'a',
  companionWindowId = 'something',
  ...props
} = {}) {
  const preloadedState = buildMiradorState({
    ...(locale ? { config: { language: locale } } : {}),
    windows: [
      {
        id: windowId,
        manifest,
        companionWindows: [{ id: companionWindowId, content: 'index' }],
      },
    ],
  });

  return render(
    <SidebarIndexTableOfContents id={companionWindowId} windowId={windowId} containerRef={{ current: null }} {...props} />,
    { preloadedState },
  );
}

describe('SidebarIndexTableOfContents', () => {
  let user;

  beforeEach(() => {
    user = userEvent.setup({ delay: null });
  });

  it('does not render a TreeView if the tree structure is missing', () => {
    const { container } = renderTableOfContents({
      manifest: null,
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('renders a tree item for every visible node', () => {
    const { unmount } = renderTableOfContents({
      manifest: manifestVersion2,
    });
    expect(screen.getAllByRole('treeitem')).toHaveLength(5);

    unmount();

    renderTableOfContents({
      manifest: manifestVersion3,
    });
    expect(screen.getByRole('treeitem')).toBeInTheDocument();
  });

  it('accepts missing nodes property for tree structure and tree nodes', () => {
    const { unmount } = renderTableOfContents({
      manifest: buildManifestV3(),
    });
    expect(screen.queryByRole('treeitem')).not.toBeInTheDocument();

    unmount();

    renderTableOfContents({
      manifest: buildManifestV2({
        structures: [{ '@id': rangeId('0'), '@type': 'sc:Range', label: 'Empty Range' }],
      }),
    });
    expect(screen.getByRole('treeitem')).toBeInTheDocument();
  });

  it('gets the correct language label', () => {
    renderTableOfContents({
      manifest: multiLanguageLabels,
      locale: 'de',
    });

    expect(screen.getByText('Vorderdeckel')).toBeInTheDocument();
  });

  it('gets the default label when no locale is set', () => {
    renderTableOfContents({
      manifest: multiLanguageLabels,
    });

    expect(screen.getByText('front cover')).toBeInTheDocument();
  });

  it('toggles branch nodes on click', async () => {
    renderTableOfContents();
    expect(screen.getByRole('treeitem')).toBeInTheDocument();
    const root = screen.getByRole('treeitem');

    // eslint-disable-next-line testing-library/no-node-access
    await user.click(root.querySelector('.MuiTreeItem-iconContainer'));
    expect(screen.getAllByRole('treeitem')).toHaveLength(5);

    // eslint-disable-next-line testing-library/no-node-access
    await user.click(root.querySelector('.MuiTreeItem-iconContainer'));

    await waitFor(() => {
      expect(screen.getByRole('treeitem')).toBeInTheDocument();
    });
    expect(root).not.toHaveAttribute('aria-current');
  });

  it('toggles branch nodes with arrow keys', async () => {
    renderTableOfContents();
    const root = screen.getByRole('treeitem');
    act(() => {
      root.focus();
    });
    await user.keyboard('{ArrowRight}');

    expect(screen.getAllByRole('treeitem')).toHaveLength(5);
    await user.keyboard('{ArrowLeft}');

    await waitFor(() => {
      expect(screen.getByRole('treeitem')).toBeInTheDocument();
    });

    expect(root).not.toHaveAttribute('aria-current');
  });

  it('toggles branch nodes with Space or Enter key', async () => {
    renderTableOfContents();
    const root = screen.getByRole('treeitem');

    act(() => {
      root.focus();
    });
    await user.keyboard('{Enter}');
    expect(screen.getAllByRole('treeitem')).toHaveLength(5);
    await user.keyboard('{ArrowLeft}');
    await waitFor(() => {
      expect(screen.getByRole('treeitem')).toBeInTheDocument();
    });
    await user.keyboard(' ');
    expect(screen.getAllByRole('treeitem')).toHaveLength(5);

    expect(root).not.toHaveAttribute('aria-current');
  });

  it('calls setCanvas only on click for leaf nodes', async () => {
    renderTableOfContents();
    const root = screen.getByRole('treeitem');

    act(() => {
      root.focus();
    });
    await user.keyboard('{Enter}');

    const leafNode = screen.getAllByRole('treeitem')[1];
    expect(leafNode).not.toHaveAttribute('aria-current');

    act(() => {
      leafNode.focus();
    });
    await user.keyboard('{Enter}');

    expect(leafNode).toHaveAttribute('aria-current', 'location');
  });

  it('sets the canvas to a start canvas if present (IIIF v2)', async () => {
    const { store } = renderTableOfContents({
      manifest: manifestVersion2,
    });

    const leafNode = screen.getAllByRole('treeitem')[3];
    act(() => {
      leafNode.focus();
    });
    await user.keyboard('{Enter}');

    expect(store.getState().windows.a.canvasId).toEqual('http://foo.test/1/canvas/c11');
  });

  describe('time fragments', () => {
    describe.each([
      [
        'Presentation 2',
        buildManifestV2,
        (target) => [{ '@id': rangeId('1'), '@type': 'sc:Range', label: 'Chapter 1', canvases: [target] }],
      ],
      [
        'Presentation 3',
        buildManifestV3,
        (target) => [{ id: rangeId('1'), type: 'Range', label: { en: ['Chapter 1'] }, items: [{ id: target, type: 'Canvas' }] }],
      ],
    ])('%s', (_label, buildManifest, buildStructures) => {
      function createTimeWrapper(target) {
        return renderTableOfContents({
          manifest: buildManifest({
            structures: buildStructures(target),
          }),
        });
      }

      async function selectItem() {
        act(() => {
          screen.getByRole('treeitem').focus();
        });
        await user.keyboard('{Enter}');
      }

      it('passes the start of a t= range as startTime', async () => {
        const { store } = createTimeWrapper('canvas-1#t=30.5,60');
        await selectItem();

        expect(store.getState().windows.a.canvasId).toEqual('canvas-1');
        expect(store.getState().windows.a.startTime).toEqual(30.5);
      });

      it('passes a startTime for a t= value with no end', async () => {
        const { store } = createTimeWrapper('canvas-1#t=12');
        await selectItem();

        expect(store.getState().windows.a.canvasId).toEqual('canvas-1');
        expect(store.getState().windows.a.startTime).toEqual(12);
      });

      it('does not have a start time', async () => {
        const { store } = createTimeWrapper('canvas-1');
        await selectItem();

        expect(store.getState().windows.a.canvasId).toEqual('canvas-1');
        expect(store.getState().windows.a.startTime).toBeUndefined();
      });

      it('does not set a startTime for a xywh fragment', async () => {
        const { store } = createTimeWrapper('canvas-1#xywh=0,0,10,10');
        await selectItem();

        expect(store.getState().windows.a.canvasId).toEqual('canvas-1');
        expect(store.getState().windows.a.startTime).toBeUndefined();
      });
    });

    it('stores the startTime on the window when connected to the store', async () => {
      const targetCanvas = canvasId('c1');
      const { store } = renderTableOfContents({
        manifest: buildManifestV3({
          items: [{ duration: 120, id: targetCanvas, type: 'Canvas' }],
          structures: [
            {
              id: rangeId('1'),
              items: [{ id: `${targetCanvas}#t=10,20`, type: 'Canvas' }],
              label: { none: ['Chapter 1'] },
              type: 'Range',
            },
          ],
        }),
      });

      act(() => {
        screen.getByRole('treeitem').focus();
      });
      await user.keyboard('{Enter}');

      expect(store.getState().windows.a.canvasId).toEqual(targetCanvas);
      expect(store.getState().windows.a.startTime).toEqual(10);
    });
  });

  it('sets the canvas to a start canvas if present (IIIF v3)', async () => {
    const { store } = renderTableOfContents({
      manifest: manifestVersion3,
    });

    const root = screen.getByRole('treeitem');
    act(() => {
      root.focus();
    });
    await user.keyboard('{Enter}');

    const leafNode1 = screen.getAllByRole('treeitem')[2];
    act(() => {
      leafNode1.focus();
    });
    await user.keyboard('{Enter}');
    expect(store.getState().windows.a.canvasId).toEqual('http://foo.test/1/canvas/c7');

    const leafNode2 = screen.getAllByRole('treeitem')[3];
    act(() => {
      leafNode2.focus();
    });
    await user.keyboard('{Enter}');
    expect(store.getState().windows.a.canvasId).toEqual('http://foo.test/1/canvas/c9');

    const leafNode3 = screen.getAllByRole('treeitem')[4];
    act(() => {
      leafNode3.focus();
    });
    await user.keyboard('{Enter}');
    expect(store.getState().windows.a.canvasId).toEqual('http://foo.test/1/canvas/c10');
  });
});
