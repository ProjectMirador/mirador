import { render, screen, act } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import CanvasAnnotations from '@src/containers/CanvasAnnotations';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

const annoPageUrl = 'http://example.com/anno-page';

const buildAnnotationPage = (items) => ({
  [annoPageUrl]: {
    id: annoPageUrl,
    isFetching: false,
    json: {
      '@context': 'http://iiif.io/api/presentation/3/context.json',
      id: annoPageUrl,
      items,
      type: 'AnnotationPage',
    },
  },
});

const defaultItems = [
  {
    body: [
      { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'First Annotation' },
      { purpose: 'tagging', type: 'TextualBody', value: 'abc123' },
      { purpose: 'tagging', type: 'TextualBody', value: 'def456' },
    ],
    id: 'abc123',
    motivation: 'commenting',
    target: 'canvas-1',
    type: 'Annotation',
  },
  {
    body: { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'Last Annotation' },
    id: 'xyz321',
    motivation: 'commenting',
    target: 'canvas-1',
    type: 'Annotation',
  },
];

/** Utility function to wrap connected CanvasAnnotations */
function renderCanvasAnnotations({
  manifest = buildManifestV3({ canvasOverrides: { 1: { label: 'A Canvas Label' } } }),
  items = defaultItems,
  selectedAnnotationId = undefined,
  index = 0,
  totalSize = 1,
  windowId = 'abc',
  canvasId = 'canvas-1',
  ...props
} = {}) {
  const preloadedState = buildMiradorState({
    ...(items ? { annotations: { [canvasId]: buildAnnotationPage(items) } } : {}),
    windows: [
      {
        id: windowId,
        manifest,
        ...(selectedAnnotationId ? { selectedAnnotationId } : {}),
      },
    ],
  });

  return render(<CanvasAnnotations canvasId={canvasId} index={index} totalSize={totalSize} windowId={windowId} {...props} />, {
    preloadedState,
  });
}

describe('CanvasAnnotations', () => {
  describe.each([
    ['Presentation 2', buildManifestV2({ canvasOverrides: { 1: { label: 'A Canvas Label' } } })],
    ['Presentation 3', buildManifestV3({ canvasOverrides: { 1: { label: 'A Canvas Label' } } })],
  ])('CanvasAnnotations (%s)', (_label, manifest) => {
    it('renders a heading for a single item', () => {
      renderCanvasAnnotations({ manifest });

      expect(screen.getByText('Item: [A Canvas Label]')).toBeInTheDocument();
    });

    it('renders a heading with the appropriate context based on index and totalSize', () => {
      const { unmount } = renderCanvasAnnotations({ manifest, index: 1, totalSize: 2 });
      expect(screen.getByText('Right: [A Canvas Label]')).toBeInTheDocument();

      unmount();

      renderCanvasAnnotations({ manifest, index: 0, totalSize: 2 });
      expect(screen.getByText('Left: [A Canvas Label]')).toBeInTheDocument();
    });
  });

  it('renders without crashing when a tag is undefined', () => {
    expect(() =>
      renderCanvasAnnotations({
        items: [
          {
            body: [
              { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'First Annotation' },
              { purpose: 'tagging', type: 'TextualBody', value: 'abc123' },
              { purpose: 'tagging', type: 'TextualBody', value: undefined },
            ],
            id: 'abc123',
            motivation: 'commenting',
            target: 'canvas-1',
            type: 'Annotation',
          },
        ],
      }),
    ).not.toThrow();

    expect(screen.getByText('abc123', { container: 'span.MuiChip-label' })).toBeInTheDocument();
  });

  it('renders a List w/ a ListItem for every annotation', () => {
    renderCanvasAnnotations();

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
  });

  it('renders a Chip for every tag', () => {
    renderCanvasAnnotations();

    expect(screen.getByText('abc123', { container: 'span.MuiChip-label' })).toBeInTheDocument();
    expect(screen.getByText('def456', { container: 'span.MuiChip-label' })).toBeInTheDocument();
  });

  it('renders nothing when there are no annotations', () => {
    renderCanvasAnnotations({ items: null });
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
  });

  describe('interacting with annotations', () => {
    it('selects an unselected annotation when clicked', async () => {
      const user = userEvent.setup();
      renderCanvasAnnotations();

      const firstItem = screen.getByRole('menuitem', { name: /First Annotation/ });
      expect(firstItem).not.toHaveClass('Mui-selected');

      await user.click(firstItem);

      expect(firstItem).toHaveClass('Mui-selected');
    });

    it('deselects a selected annotation when clicked', async () => {
      const user = userEvent.setup();
      renderCanvasAnnotations({ selectedAnnotationId: 'abc123' });

      const firstItem = screen.getByRole('menuitem', { name: /First Annotation/ });
      expect(firstItem).toHaveClass('Mui-selected');

      await user.click(firstItem);

      expect(firstItem).not.toHaveClass('Mui-selected');
    });

    it('highlights annotations on mouse enter', async () => {
      const user = userEvent.setup();

      renderCanvasAnnotations({
        items: [
          {
            body: { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'Annotation' },
            id: 'annoId',
            motivation: 'commenting',
            target: 'canvas-1',
            type: 'Annotation',
          },
        ],
      });

      const item = screen.getByRole('menuitem', { name: /Annotation/ });
      await user.hover(item);

      expect(item).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.04)' });
    });

    it('highlights annotations on focus', async () => {
      const user = userEvent.setup();

      renderCanvasAnnotations({
        items: [
          {
            body: { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'Annotation' },
            id: 'annoId',
            motivation: 'commenting',
            target: 'canvas-1',
            type: 'Annotation',
          },
          {
            body: { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'Annotation2' },
            id: 'annoId2',
            motivation: 'commenting',
            target: 'canvas-1',
            type: 'Annotation',
          },
        ],
      });

      await user.keyboard('{ArrowDown}');

      expect(screen.getByRole('menuitem', { name: /Annotation2/ })).toHaveStyle({
        backgroundColor: 'rgba(0, 0, 0, 0.04)',
      });
    });

    it('does not toggle annotation selection when the user has highlighted text', async () => {
      const user = userEvent.setup();
      const getSelectionSpy = vi.spyOn(window, 'getSelection').mockReturnValue({
        toString: () => 'highlighted text',
      });

      renderCanvasAnnotations({ selectedAnnotationId: 'abc123' });

      const firstItem = screen.getByRole('menuitem', { name: /First Annotation/ });
      await user.click(firstItem);

      expect(firstItem).toHaveClass('Mui-selected');
      getSelectionSpy.mockRestore();
    });

    it('sets the highlighted annotation to null on mouse leave', async () => {
      const user = userEvent.setup();

      renderCanvasAnnotations({
        items: [
          {
            body: { format: 'text/plain', purpose: 'commenting', type: 'TextualBody', value: 'Annotation' },
            id: 'annoId',
            motivation: 'commenting',
            target: 'canvas-1',
            type: 'Annotation',
          },
        ],
      });

      const item = screen.getByRole('menuitem', { name: /Annotation/ });
      await user.hover(item);
      expect(item).toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.04)' });

      act(() => {
        item.blur();
      });
      await user.unhover(item);
      expect(item).not.toHaveStyle({ backgroundColor: 'rgba(0, 0, 0, 0.04)' });
    });
  });
});
