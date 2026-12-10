import { expect, it } from 'vitest';
import { screen, fireEvent, within, waitFor } from '@testing-library/react';
import { setupIntegrationTestViewer, safeFindByRole } from '@tests/utils/test-utils';
import config, {
  annotationPageId,
  annotationTexts,
  canvasId,
  mockAnnotatedManifest,
} from '../mirador-configs/annotated-manifest';

/** Open the annotations sidebar for the fixture's window. */
async function openAnnotations() {
  fireEvent.click(await screen.findByRole('button', { name: /show sidebar/i }));
  fireEvent.click(await screen.findByRole('tab', { name: 'Annotations' }));
}

// TODO: convert to vitest-browser to test real 2D canvas rendering without null context2d
describe('Annotations in Mirador', () => {
  beforeEach(mockAnnotatedManifest);
  setupIntegrationTestViewer(config);

  it('stores annotations in state by canvasId', async (context) => {
    await openAnnotations();

    await waitFor(() => {
      const { annotations } = context.miradorInstance.store.getState();
      expect(annotations[canvasId]?.[annotationPageId]).toMatchObject({
        isFetching: false,
        json: { id: annotationPageId },
      });
    });
  });

  it('renders annotations in the sidebar panel', async () => {
    await openAnnotations();

    const annotationPanel = await safeFindByRole('region', { name: /annotations/i });
    const panel = within(annotationPanel);
    expect(await panel.findByText('Showing 2 annotations')).toBeInTheDocument();

    expect(await panel.findAllByRole('menuitem')).toHaveLength(annotationTexts.length);
    annotationTexts.forEach((text) => {
      expect(panel.getByText(text)).toBeInTheDocument();
    });
  });
});
