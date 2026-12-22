import { configReducer } from '@src/state/reducers/config';
import ActionTypes from '@src/state/actions/action-types';
import { getExportableState } from '@src/state/selectors';
import configFixture from '../../fixtures/config/export.example.json';
import settings from '@src/config/settings';

describe('config reducer', () => {
  describe('SET_CONFIG', () => {
    it('should handle SET_CONFIG', () => {
      expect(
        configReducer(
          {},
          {
            config: { manifestVersion: 'v3' },
            type: ActionTypes.SET_CONFIG,
          },
        ),
      ).toEqual({
        manifestVersion: 'v3',
      });
    });
    it('does not deep merge', () => {
      expect(
        configReducer(
          { stuff: { foo: 'bar' } },
          {
            config: { stuff: { foo: 'bat' } },
            type: ActionTypes.SET_CONFIG,
          },
        ),
      ).toEqual({
        stuff: { foo: 'bat' },
      });
    });
  });
  describe('UPDATE_CONFIG', () => {
    it('should handle UPDATE_CONFIG', () => {
      expect(
        configReducer(
          {},
          {
            config: { manifestVersion: 'v3' },
            type: ActionTypes.UPDATE_CONFIG,
          },
        ),
      ).toEqual({
        manifestVersion: 'v3',
      });
    });
    it('does a deep merge', () => {
      expect(
        configReducer(
          {
            hello: 'world',
            stuff: { foo: 'bar' },
          },
          {
            config: { stuff: { foo: 'bat' } },
            type: ActionTypes.UPDATE_CONFIG,
          },
        ),
      ).toEqual({
        hello: 'world',
        stuff: { foo: 'bat' },
      });
    });
  });
  describe('IMPORT_CONFIG', () => {
    it('should handle IMPORT_CONFIG', () => {
      expect(
        configReducer([], {
          config: configFixture,
          type: ActionTypes.IMPORT_CONFIG,
        }),
      ).toEqual(configFixture);
    });
  });
  it('should handle IMPORT_MIRADOR_STATE', () => {
    expect(
      configReducer(
        {},
        {
          state: { config: { new: 'stuff' } },
          type: ActionTypes.IMPORT_MIRADOR_STATE,
        },
      ),
    ).toMatchObject({ new: 'stuff' });
  });
  it('handles pre-existing functions in IMPORT_MIRADOR_STATE by deep merging those stems', () => {
    const actual = configReducer(settings, {
      state: { config: { new: 'stuff', theme: { palette: { mode: 'dark' } } } },
      type: ActionTypes.IMPORT_MIRADOR_STATE,
    });

    expect(actual).toMatchObject({
      theme: { ...settings.theme, palette: { ...settings.theme.palette, mode: 'dark' } },
    });
  });
  describe.each(['preprocessors', 'postprocessors'])('request %s in IMPORT_MIRADOR_STATE', (key) => {
    /** */
    const processor = () => {};
    const config = { ...settings, requests: { ...settings.requests, [key]: [processor] } };

    it('keeps the existing functions when importing an exported workspace', () => {
      const state = JSON.parse(JSON.stringify(getExportableState({ config, manifests: {} })));
      const actual = configReducer(config, { state, type: ActionTypes.IMPORT_MIRADOR_STATE });

      expect(actual.requests).toEqual(config.requests);
    });
    it('ignores lists with entries that are not functions', () => {
      const state = { config: { requests: { [key]: [null] } } };
      const actual = configReducer(config, { state, type: ActionTypes.IMPORT_MIRADOR_STATE });

      expect(actual.requests[key]).toEqual([processor]);
    });
    it('uses imported functions', () => {
      /** */
      const imported = () => {};
      const state = { config: { requests: { [key]: [imported] } } };
      const actual = configReducer(config, { state, type: ActionTypes.IMPORT_MIRADOR_STATE });

      expect(actual.requests[key]).toEqual([imported]);
    });
  });
});
