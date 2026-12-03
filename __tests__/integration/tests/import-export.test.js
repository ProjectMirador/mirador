import { act } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import config from '../mirador-configs/index';

describe('Import/Export state', () => {
  setupIntegrationTestViewer(config);

  it('persists a viewer state after importing', async (context) => {
    const { store } = context.miradorInstance;
    const [windowId] = Object.keys(store.getState().windows);

    await vi.waitFor(() => {
      expect(store.getState().viewers[windowId]).toBeDefined();
    });

    const state = store.getState();
    const viewerState = { x: 1000, y: 1000, zoom: 0.001 };
    const importedState = { ...state, viewers: { ...state.viewers, [windowId]: viewerState } };

    await act(async () => {
      store.dispatch({
        state: importedState,
        type: 'mirador/IMPORT_MIRADOR_STATE',
      });
    });

    expect(store.getState().viewers[windowId]).toEqual(viewerState);
  });
});
