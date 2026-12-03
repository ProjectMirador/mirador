import { act, render, screen } from '@tests/utils/test-utils';
import MiradorViewer from '@src/lib/MiradorViewer';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import createStore from '@src/state/store';

/** */
const DummyPlugin = () => <div data-testid="plugin">Plugin</div>;

// Mock App's lazy children so MiradorViewer unit tests don't suspend outside act(...)
vi.mock('../../../src/containers/WorkspaceArea', () => ({
  default: () => <div data-testid="mock-workspace-area" />,
}));
vi.mock('../../../src/containers/AuthenticationSender', () => ({
  default: () => null,
}));

describe('MiradorViewer', () => {
  let container;

  beforeEach(async () => {
    server.use(
      http.get('https://iiif.harvardartmuseums.org/manifests/object/299843', () =>
        HttpResponse.json({
          '@context': 'http://iiif.io',
          '@id': 'https://iiif.harvardartmuseums.org/manifests/object/299843',
          '@type': 'sc:Manifest',
          sequences: [],
        }),
      ),
    );
    render(<div id="mirador" data-testid="container" />);
    container = await screen.findByTestId('container');
  });

  afterEach(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  describe('constructor', () => {
    it('returns viewer store', async () => {
      const instance = new MiradorViewer({});

      act(() => {
        instance.renderInto(container);
      });
      await screen.findByTestId('mock-workspace-area');
      expect(instance.store.dispatch).toBeDefined();
    });
    it('renders via ReactDOM', async () => {
      const instance = new MiradorViewer({});

      act(() => {
        instance.renderInto(container);
      });

      expect(await screen.findByTestId('mock-workspace-area')).toBeInTheDocument();
    });
  });
  describe('processConfig', () => {
    it('transforms config values to actions to dispatch to store', async () => {
      const instance = new MiradorViewer(
        {
          catalog: [
            {
              manifestId: 'http://media.nga.gov/public/manifests/nga_highlights.json',
              provider: 'National Gallery of Art',
            },
          ],
          windows: [
            {
              canvasId: 'https://iiif.harvardartmuseums.org/manifests/object/299843/canvas/canvas-47174892',
              manifestId: 'https://iiif.harvardartmuseums.org/manifests/object/299843',
              thumbnailNavigationPosition: 'far-bottom',
            },
            {
              manifestId: 'https://iiif.harvardartmuseums.org/manifests/object/299843',
              view: 'book',
            },
          ],
        },
        {
          plugins: [
            {
              component: DummyPlugin,
              config: {
                foo: 'bar',
              },
              mode: 'add',
              target: 'WindowTopBarPluginArea',
            },
          ],
        },
      );

      act(() => {
        instance.renderInto(container);
      });

      await screen.findByTestId('mock-workspace-area');

      const { windows, catalog, config } = instance.store.getState();
      const windowIds = Object.keys(windows);
      expect(Object.keys(windowIds).length).toBe(2);
      expect(windows[windowIds[0]].canvasId).toBe(
        'https://iiif.harvardartmuseums.org/manifests/object/299843/canvas/canvas-47174892',
      );
      expect(windows[windowIds[1]].canvasId).toBe(undefined);
      expect(windows[windowIds[0]].thumbnailNavigationPosition).toBe('far-bottom');
      expect(windows[windowIds[1]].thumbnailNavigationPosition).toBe(undefined);
      expect(windows[windowIds[0]].view).toBe(undefined);
      expect(windows[windowIds[1]].view).toBe('book');

      expect(catalog.length).toBe(2);
      expect(catalog[0].manifestId).toBe('https://iiif.harvardartmuseums.org/manifests/object/299843');
      expect(catalog[1].manifestId).toBe('http://media.nga.gov/public/manifests/nga_highlights.json');
      expect(catalog[1].provider).toBe('National Gallery of Art');
      expect(config.foo).toBe('bar');
    });

    it('merges translation configs from multiple plugins', () => {
      const instance = new MiradorViewer(
        {},
        {
          plugins: [
            {
              component: DummyPlugin,
              config: {
                translations: {
                  en: {
                    foo: 'bar',
                  },
                },
              },
              mode: 'add',
              target: 'WindowTopBarPluginArea',
            },
            {
              component: DummyPlugin,
              config: {
                translations: {
                  en: {
                    bat: 'bar',
                  },
                },
              },
              mode: 'wrap',
              target: 'Window',
            },
          ],
        },
      );

      const { config } = instance.store.getState();

      expect(config.translations.en).toEqual(
        expect.objectContaining({
          bat: 'bar',
          foo: 'bar',
        }),
      );
    });
  });

  describe('render', () => {
    it('passes props through to the App component', async () => {
      const instance = new MiradorViewer({});
      const plugins = [
        {
          component: DummyPlugin,
          mode: 'wrap',
          target: 'AppProviders',
        },
      ];

      render(instance.render({ plugins }));

      expect(await screen.findByTestId('plugin')).toBeInTheDocument();
    });
  });

  describe('unmount', () => {
    it('unmounts via ReactDOM', async () => {
      const instance = new MiradorViewer({});

      act(() => {
        instance.renderInto(container);
      });
      await screen.findByTestId('mock-workspace-area');
      expect(container).not.toBeEmptyDOMElement();

      act(() => {
        instance.unmount();
      });
      expect(container).toBeEmptyDOMElement();
    });
    it('closes owned store on unmount (#3785)', async () => {
      const instance = new MiradorViewer({});
      const closeSpy = vi.spyOn(instance.store, 'close');

      act(() => {
        instance.renderInto(container);
      });
      await screen.findByTestId('mock-workspace-area');

      act(() => {
        instance.unmount();
      });

      expect(closeSpy).toHaveBeenCalledTimes(1);
    });

    it('does not close an externally provided store on unmount (#3785)', async () => {
      const externalStore = createStore();
      const closeSpy = vi.spyOn(externalStore, 'close');

      const instance = new MiradorViewer({}, { store: externalStore });

      act(() => {
        instance.renderInto(container);
      });
      await screen.findByTestId('mock-workspace-area');

      act(() => {
        instance.unmount();
      });

      expect(closeSpy).not.toHaveBeenCalled();
      externalStore.close();
    });
  });
});
