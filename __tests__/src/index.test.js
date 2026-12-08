import Mirador, * as imports from '@src/index';

describe('index', () => {
  it('does not have default exports (suggesting we are treating a default export as a named export)', () => {
    Object.keys(imports).forEach((key) => {
      expect(imports[key]).not.toHaveProperty('default');
    });
  });

  it('exposes store on the viewer instance and actions/selectors on Mirador', () => {
    const miradorInstance = Mirador.viewer({});

    expect(miradorInstance.store).toBeDefined();
    expect(miradorInstance.actions).toBeUndefined();
    expect(miradorInstance.selectors).toBeUndefined();

    miradorInstance.store.dispatch(Mirador.actions.addWindow({ id: 'window-1' }));

    const state = miradorInstance.store.getState();
    expect(Mirador.selectors.isFocused(state, { windowId: 'window-1' })).toBe(true);

    miradorInstance.unmount();
  });
});
