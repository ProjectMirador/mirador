import { act, render, waitFor } from '@tests/utils/test-utils';
import TileSource from '@src/components/OpenSeadragonTileSource';
import OpenSeadragonViewerContext from '@src/contexts/OpenSeadragonViewerContext';
import FailedImageProvider from '@src/contexts/FailedImageProvider';
import FailedImageContext from '@src/contexts/FailedImageContext';

describe('OpenSeadragonTileSource', () => {
  it('calls addTiledImage with the tile source', () => {
    const viewer = {
      addTiledImage: vi.fn(),
    };
    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com/image/info.json' };

    render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );

    expect(viewer.addTiledImage).toHaveBeenCalledWith(expect.objectContaining({ tileSource }));
  });

  it('updates the opacity when the prop changes', async () => {
    const mockOsdItem = { setOpacity: vi.fn() };
    const viewer = {
      addTiledImage: vi.fn().mockImplementation(({ success }) => {
        success({ item: mockOsdItem });
      }),
      world: {
        removeItem: vi.fn(),
      },
    };
    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com/image/info.json' };

    const { rerender } = render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );
    await act(async () => {
      rerender(
        <FailedImageProvider>
          <OpenSeadragonViewerContext.Provider value={ref}>
            <TileSource tileSource={tileSource} opacity={0.5} />
          </OpenSeadragonViewerContext.Provider>
        </FailedImageProvider>,
      );
    });

    expect(viewer.addTiledImage).toHaveBeenCalledTimes(1);
    expect(mockOsdItem.setOpacity).toHaveBeenCalledWith(0.5);
  });

  it('updates the rendered bounds when the prop changes', async () => {
    const mockOsdItem = { fitBounds: vi.fn() };
    const viewer = {
      addTiledImage: vi.fn().mockImplementation(({ success }) => {
        success({ item: mockOsdItem });
      }),
      world: {
        removeItem: vi.fn(),
        setItemIndex: vi.fn(),
      },
    };

    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com/image/info.json' };

    const { rerender } = render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );
    await act(async () => {
      rerender(
        <FailedImageProvider>
          <OpenSeadragonViewerContext.Provider value={ref}>
            <TileSource tileSource={tileSource} fitBounds={[0, 0, 10, 10]} />
          </OpenSeadragonViewerContext.Provider>
        </FailedImageProvider>,
      );
    });

    expect(viewer.addTiledImage).toHaveBeenCalledTimes(1);
    expect(mockOsdItem.fitBounds).toHaveBeenCalled();
  });

  it('deletes the item from the world when the item is unmounted', async () => {
    const mockOsdItem = vi.fn();
    const viewer = {
      addTiledImage: ({ success }) => {
        success({ item: mockOsdItem });
      },
      world: {
        removeItem: vi.fn(),
      },
    };
    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com/image/info.json' };

    const { rerender } = render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );

    await act(async () => {
      rerender(
        <FailedImageProvider>
          <OpenSeadragonViewerContext.Provider value={ref} />
        </FailedImageProvider>,
      );
    });

    // Assert removeItem was called
    expect(viewer.world.removeItem).toHaveBeenCalledWith(mockOsdItem);
  });

  it('loads fallback image when tile load fails', async () => {
    const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const addTiledImage = vi
      .fn()
      .mockImplementationOnce(({ error }) => error(new Error('fail')))
      .mockImplementationOnce(({ success }) => success({ item: { id: 'fallback' } }));

    const viewer = {
      addTiledImage,
      world: { getItemCount: vi.fn(() => 1), removeItem: vi.fn() },
    };
    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com/image/info.json' };

    render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} index={0} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );

    await waitFor(() => {
      expect(addTiledImage).toHaveBeenCalledTimes(2);
    });

    expect(addTiledImage.mock.calls[1][0].tileSource.type).toBe('image');
    expect(consoleWarnSpy).toHaveBeenCalledWith('[Mirador: OSD tile image load failed]', expect.any(Error));

    consoleWarnSpy.mockRestore();
  });

  it('updates the index when the prop changes', async () => {
    const mockOsdItem = { id: 'target' };
    const otherItem = { id: 'other', _miradorLayerIndex: 0 };
    const loadedItems = [mockOsdItem, otherItem];

    const viewer = {
      addTiledImage: vi.fn().mockImplementation(({ success }) => {
        success({ item: mockOsdItem });
      }),
      world: {
        getIndexOfItem: vi.fn((item) => loadedItems.indexOf(item)),
        getItemAt: vi.fn((i) => loadedItems[i]),
        getItemCount: vi.fn(() => loadedItems.length),
        removeItem: vi.fn(),
        setItemIndex: vi.fn((item, idx) => {
          const currentIdx = loadedItems.indexOf(item);
          if (currentIdx !== -1) {
            loadedItems.splice(currentIdx, 1);
            loadedItems.splice(idx, 0, item);
          }
        }),
      },
    };

    const ref = { current: viewer };
    const tileSource = { '@id': 'http://example.com' };

    const { rerender } = render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} index={0} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );
    await act(async () => {
      rerender(
        <FailedImageProvider>
          <OpenSeadragonViewerContext.Provider value={ref}>
            <TileSource tileSource={tileSource} index={5} />
          </OpenSeadragonViewerContext.Provider>
        </FailedImageProvider>,
      );
    });

    expect(viewer.addTiledImage).toHaveBeenCalledTimes(1);
    expect(viewer.world.setItemIndex).toHaveBeenCalledWith(otherItem, 0);
    expect(loadedItems).toEqual([otherItem, mockOsdItem]);
  });

  it('does not throw when index exceeds the number of currently loaded layers', async () => {
    const mockOsdItem = { id: 'layer-0' };
    const loadedItems = [];

    const viewer = {
      addTiledImage: vi.fn().mockImplementation(({ success }) => {
        loadedItems.push(mockOsdItem);
        success({ item: mockOsdItem });
      }),
      world: {
        getIndexOfItem: vi.fn((item) => loadedItems.indexOf(item)),
        getItemAt: vi.fn((i) => loadedItems[i]),
        getItemCount: vi.fn(() => loadedItems.length),
        removeItem: vi.fn(),
        setItemIndex: vi.fn((item, idx) => {
          if (idx >= loadedItems.length) {
            throw new Error('Index bigger than number of layers.');
          }
          const currentIdx = loadedItems.indexOf(item);
          if (currentIdx !== -1) {
            loadedItems.splice(currentIdx, 1);
            loadedItems.splice(idx, 0, item);
          }
        }),
      },
    };

    const ref = { current: viewer };
    const tileSource = { '@id': ['http://example.com', '/image/info.json'].join('') };

    const { rerender } = render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={tileSource} index={0} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );

    await act(async () => {
      rerender(
        <FailedImageProvider>
          <OpenSeadragonViewerContext.Provider value={ref}>
            <TileSource tileSource={tileSource} index={3} />
          </OpenSeadragonViewerContext.Provider>
        </FailedImageProvider>,
      );
    });

    expect(viewer.world.setItemIndex).not.toThrow();
    expect(loadedItems).toEqual([mockOsdItem]);
  });

  it('maintains proper z-order when multiple layers finish loading out of order', async () => {
    const callbacks = [];
    const loadedItems = [];

    const viewer = {
      addTiledImage: vi.fn().mockImplementation((opts) => {
        callbacks.push(opts);
      }),
      world: {
        getIndexOfItem: vi.fn((item) => loadedItems.indexOf(item)),
        getItemAt: vi.fn((i) => loadedItems[i]),
        getItemCount: vi.fn(() => loadedItems.length),
        removeItem: vi.fn(),
        setItemIndex: vi.fn((item, idx) => {
          if (idx >= loadedItems.length) {
            throw new Error('Index bigger than number of layers.');
          }
          const currentIdx = loadedItems.indexOf(item);
          if (currentIdx !== -1) {
            loadedItems.splice(currentIdx, 1);
            loadedItems.splice(idx, 0, item);
          }
        }),
      },
    };

    const ref = { current: viewer };

    render(
      <FailedImageProvider>
        <OpenSeadragonViewerContext.Provider value={ref}>
          <TileSource tileSource={{ '@id': ['http://example.com', '/layer-bottom/info.json'].join('') }} index={0} />
          <TileSource tileSource={{ '@id': ['http://example.com', '/layer-top/info.json'].join('') }} index={2} />
        </OpenSeadragonViewerContext.Provider>
      </FailedImageProvider>,
    );

    const bottomItem = { id: 'bottom' };
    const topItem = { id: 'top' };

    // Top layer (index 2) finishes first while only 1 item is in world
    await act(async () => {
      loadedItems.push(topItem);
      callbacks[1].success({ item: topItem });
    });
    await waitFor(() => {
      expect(topItem._miradorLayerIndex).toBe(2);
    });

    // Bottom layer (index 0) finishes second
    await act(async () => {
      loadedItems.push(bottomItem);
      callbacks[0].success({ item: bottomItem });
    });
    await waitFor(() => {
      expect(loadedItems).toEqual([bottomItem, topItem]);
    });
  });
});
