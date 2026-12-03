import { expect, it } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import settings from '../mirador-configs/plugin-state';

describe('how plugins relate to state', () => {
  setupIntegrationTestViewer(settings.config, settings.plugins);

  it('plugin can read from state', async () => {
    const text = 'Plugin:https://dms-data.stanford.edu/data/manifests/Parker/nb647fd0133/manifest.json';
    const elementWithText = await screen.findByText(text);
    expect(elementWithText).toHaveTextContent(text);
  });

  it('plugin reducers should be included to state', async (context) => {
    // Test if the plugin state exists in the store
    const { pluginState } = context.miradorInstance.store.getState();
    expect(pluginState).toBeDefined();
  });

  it('plugin can dispatch custom action to write to its reducer', async (context) => {
    const nextCanvas = await screen.findByRole('button', { name: 'Next item' });
    const initialCount = context.miradorInstance.store.getState().pluginState.canvasChangeCount;

    fireEvent.click(nextCanvas);

    expect(context.miradorInstance.store.getState().pluginState.canvasChangeCount).toBe(initialCount + 1);
  });
});
