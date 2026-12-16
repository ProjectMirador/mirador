import { useRef } from 'react';
import { act, render, screen, waitFor } from '@tests/utils/test-utils';
import CanvasAnnotations from '@src/containers/CanvasAnnotations';
import { selectAnnotation } from '@src/state/actions';
import { buildManifestV2 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';

const annoListUrl = 'http://example.com/anno-list';
const resources = Array.from({ length: 10 }, (_, i) => ({
  '@id': `anno-${i + 1}`,
  '@type': 'oa:Annotation',
  motivation: 'oa:commenting',
  on: 'canvas-1',
  resource: { '@type': 'dctypes:Text', chars: `Annotation ${i + 1}`, format: 'text/plain' },
}));

/** Wrapper matching CompanionWindow's outer containerRef + inner mirador-scrollto-scrollable */
function ScrollableWrapper() {
  const containerRef = useRef(null);

  return (
    <div ref={containerRef} style={{ height: '150px', position: 'relative' }}>
      <div className="mirador-scrollto-scrollable" data-testid="scroll-container" style={{ height: '100%', overflowY: 'auto' }}>
        <CanvasAnnotations canvasId="canvas-1" containerRef={containerRef} index={0} totalSize={1} windowId="abc" />
      </div>
    </div>
  );
}

describe('CanvasAnnotations (browser scroll)', () => {
  it('scrolls the selected annotation into view inside the container', async () => {
    const preloadedState = buildMiradorState({
      annotations: {
        'canvas-1': {
          [annoListUrl]: {
            id: annoListUrl,
            isFetching: false,
            json: { '@type': 'sc:AnnotationList', resources },
          },
        },
      },
      windows: [
        {
          id: 'abc',
          manifest: buildManifestV2({ canvasOverrides: { 1: { label: 'A Canvas Label' } } }),
        },
      ],
    });

    const { store } = render(<ScrollableWrapper />, { preloadedState });

    const container = screen.getByTestId('scroll-container');
    const targetItem = screen.getByRole('menuitem', { name: /Annotation 10/ });

    // 1. Verify Annotation 10 starts out of view below the 150px container
    expect(container.scrollTop).toBe(0);
    expect(targetItem.getBoundingClientRect().bottom).toBeGreaterThan(container.getBoundingClientRect().bottom);

    // 2. Select Annotation 10 and verify ScrollTo scrolls it into view
    act(() => {
      store.dispatch(selectAnnotation('abc', 'anno-10'));
    });

    await waitFor(() => {
      expect(container.scrollTop).toBeGreaterThan(0);
    });

    const containerRect = container.getBoundingClientRect();
    const itemRect = targetItem.getBoundingClientRect();
    expect(itemRect.top).toBeGreaterThanOrEqual(containerRect.top);
    expect(itemRect.bottom).toBeLessThanOrEqual(containerRect.bottom);
  });
});
