import { render, screen } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { server } from '@tests/mocks/server';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import SearchHit from '@src/containers/SearchHit';

vi.mock('@src/components/ScrollTo', () => ({
  // eslint-disable-next-line react/prop-types
  ScrollTo: ({ children }) => <div data-testid="scrollto">{children}</div>,
}));

const searchUrl = 'http://example.com/search';
const search1Context = 'http://iiif.io/api/search/1/context.json';
const search1Profile = 'http://iiif.io/api/search/1/search';

const defaultHit = {
  after: ', and start the chainsaw',
  annotations: ['foo'],
  before: 'Light up the',
  match: 'moose',
};

const defaultJson = {
  hits: [defaultHit],
  resources: [{ '@id': 'foo', on: 'canvas-1' }],
};

describe.each([
  [
    'Presentation 2',
    buildManifestV2({
      canvases: [{ '@id': 'canvas-1', label: 'Canvas 1' }],
      service: [{ '@context': search1Context, '@id': searchUrl, profile: search1Profile }],
    }),
  ],
  [
    'Presentation 3',
    buildManifestV3({
      canvases: [{ id: 'canvas-1', label: { en: ['Canvas 1'] } }],
      service: [{ id: searchUrl, profile: search1Profile, type: 'SearchService1' }],
    }),
  ],
])('SearchHit (%s)', (_label, manifest) => {
  const renderHit = async (props = {}, { json = defaultJson, selectedContentSearchAnnotationIds = [] } = {}) => {
    server.use(http.get(searchUrl, () => HttpResponse.json(json)));

    const preloadedState = buildMiradorState({
      windows: [
        {
          companionWindows: [
            {
              content: 'search',
              data: {
                query: 'moose',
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

    const hitProps = {
      annotationId: 'foo',
      companionWindowId,
      hit: defaultHit,
      index: 0,
      windowId,
      ...props,
    };

    const utils = render(<SearchHit {...hitProps} />, { preloadedState });

    if (!props.focused || selectedContentSearchAnnotationIds.includes(hitProps.annotationId)) {
      await screen.findByRole('heading', { level: 4, name: /Canvas 1/ });
    }

    return {
      ...utils,
      rerender: (nextProps = {}) => utils.rerender(<SearchHit {...hitProps} {...nextProps} />),
    };
  };

  it('dispatches selectAnnotation when clicked and highlights windowSelected hits', async () => {
    const user = userEvent.setup();
    await renderHit();

    expect(screen.getByRole('listitem')).not.toHaveClass('windowSelected');
    expect(screen.getByRole('listitem')).toHaveTextContent('1Light up the moose , and start the chai more');

    await user.click(screen.getByRole('button', { name: /Light up the moose/ }));

    expect(screen.getByRole('listitem')).toHaveClass('windowSelected');
  });

  it('renders a ListItem for a selected hit', async () => {
    await renderHit({}, { selectedContentSearchAnnotationIds: ['foo'] });

    expect(screen.getByRole('listitem')).toBeInTheDocument();
  });

  it('renders the annotation char if the hit is not available', async () => {
    await renderHit({ hit: undefined }, { json: { resources: [{ '@id': 'foo', on: 'canvas-1', resource: { chars: 'xyz' } }] } });

    expect(screen.getByRole('listitem')).toHaveTextContent('1xyz');
  });

  it('renders a ScrollTo', async () => {
    await renderHit();

    expect(screen.getByTestId('scrollto')).toBeInTheDocument();
  });

  describe('Annotation Labels', () => {
    it('renders the annotationLabel if present', async () => {
      await renderHit(
        {},
        {
          json: {
            ...defaultJson,
            resources: [
              {
                '@id': 'foo',
                '@type': 'oa:Annotation',
                label: 'The Anno Label',
                motivation: 'sc:painting',
                on: 'canvas-1',
              },
            ],
          },
        },
      );

      expect(screen.getByRole('heading', { level: 4, name: 'Canvas 1 The Anno Label' })).toBeInTheDocument();
    });

    it('does not render the typography if no annotation label is present', async () => {
      await renderHit();

      expect(screen.getByRole('heading', { level: 4 })).toBeInTheDocument();
    });
  });

  describe('announcer', () => {
    it('sends information about the annotation when selected', async () => {
      const user = userEvent.setup();
      const announcer = vi.fn();
      await renderHit({ announcer, total: 9 }, { selectedContentSearchAnnotationIds: [] });

      expect(announcer).not.toHaveBeenCalled();

      await user.click(screen.getByRole('button', { name: /Light up the moose/ }));

      expect(announcer).toHaveBeenCalledWith('1 of 9 Canvas 1  Light up the moose , and start the chai', 'polite');
    });

    it('calls the announcer when initially rendered as selected', async () => {
      const announcer = vi.fn();
      await renderHit({ announcer, total: 9 }, { selectedContentSearchAnnotationIds: ['foo'] });

      expect(announcer).toHaveBeenCalledWith('1 of 9 Canvas 1  Light up the moose , and start the chai', 'polite');
    });

    it('does not call the announcer when initially rendered as unselected', async () => {
      const announcer = vi.fn();
      await renderHit({ announcer, total: 9 }, { selectedContentSearchAnnotationIds: [] });

      expect(announcer).not.toHaveBeenCalled();
    });

    it('does not send information about annotations that are not being deselected', async () => {
      const announcer = vi.fn();
      const { rerender } = await renderHit({ announcer, total: 9 }, { selectedContentSearchAnnotationIds: ['foo'] });

      announcer.mockClear();

      rerender();

      expect(announcer).not.toHaveBeenCalled();
    });
  });
});
