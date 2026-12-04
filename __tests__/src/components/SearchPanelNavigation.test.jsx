import { render, screen } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@tests/mocks/server';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import SearchPanelNavigation from '@src/containers/SearchPanelNavigation';

const defaultResources = [
  { '@id': '1', on: 'canvas-1' },
  { '@id': '2', on: 'canvas-1' },
  { '@id': '3', on: 'canvas-1' },
];

const searchUrl = 'http://example.com/search';
const searchContext = 'http://iiif.io/api/search/1/context.json';
const searchProfile = 'http://iiif.io/api/search/1/search';

describe.each([
  ['Presentation 2', buildManifestV2({ service: [{ '@context': searchContext, '@id': searchUrl, profile: searchProfile }] })],
  ['Presentation 3', buildManifestV3({ service: [{ id: searchUrl, profile: searchProfile, type: 'SearchService1' }] })],
])('SearchPanelNavigation (%s)', (_label, manifest) => {
  const renderNavigation = ({ hits, selectedContentSearchAnnotationIds }) => {
    server.use(http.get(searchUrl, () => HttpResponse.json({ hits, resources: defaultResources })));

    const preloadedState = buildMiradorState({
      windows: [
        {
          companionWindows: [
            {
              content: 'search',
              data: {
                query: 'foo',
                selectedContentSearchAnnotationIds,
              },
            },
          ],
          manifest,
        },
      ],
    });

    const [windowId] = preloadedState.workspace.windowIds;
    const [companionWindowId] = preloadedState.windows[windowId].companionWindowIds;

    return render(<SearchPanelNavigation companionWindowId={companionWindowId} windowId={windowId} />, {
      preloadedState,
    });
  };

  describe('when searchHits are available', () => {
    it('renders text with buttons', async () => {
      const user = userEvent.setup();
      renderNavigation({
        hits: [{ annotations: ['1'] }, { annotations: ['2'] }, { annotations: ['3'] }],
        selectedContentSearchAnnotationIds: ['2'],
      });

      expect(await screen.findByText('2 of 3')).toBeInTheDocument();
      expect(screen.getAllByRole('button').length).toEqual(2);

      await user.click(screen.getByRole('button', { name: 'Previous result' }));
      expect(screen.getByText('1 of 3')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Previous result' })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'Next result' }));
      await user.click(screen.getByRole('button', { name: 'Next result' }));
      expect(screen.getByText('3 of 3')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next result' })).toBeDisabled();
    });

    it('buttons disabled when no next/prev', async () => {
      renderNavigation({
        hits: [{ annotations: ['1'] }, { annotations: ['2'] }],
        selectedContentSearchAnnotationIds: ['1'],
      });

      expect(await screen.findByRole('button', { name: 'Previous result' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Next result' })).toBeEnabled();
    });

    it('disables next button on last result', async () => {
      renderNavigation({
        hits: [{ annotations: ['1'] }, { annotations: ['2'] }],
        selectedContentSearchAnnotationIds: ['2'],
      });

      expect(await screen.findByRole('button', { name: 'Previous result' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Next result' })).toBeDisabled();
    });
  });
});
