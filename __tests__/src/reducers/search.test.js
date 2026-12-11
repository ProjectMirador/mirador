import { searchesReducer } from '@src/state/reducers/search';
import ActionTypes from '@src/state/actions/action-types';

describe('search reducer', () => {
  it('should handle REQUEST_SEARCH', () => {
    expect(
      searchesReducer(
        {},
        {
          companionWindowId: 'abc123',
          query: 'search terms',
          searchId: 'search?page=1',
          type: ActionTypes.REQUEST_SEARCH,
          windowId: 'foo',
        },
      ),
    ).toEqual({
      foo: {
        abc123: {
          query: 'search terms',
          selectedContentSearchAnnotationIds: [],
        },
      },
    });
  });
  it('should removes previous search requests with REQUEST_SEARCH', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              query: 'initial search terms',
            },
          },
        },
        {
          companionWindowId: 'abc123',
          query: 'search terms',
          searchId: 'search?page=1',
          type: ActionTypes.REQUEST_SEARCH,
          windowId: 'foo',
        },
      ),
    ).toEqual({
      foo: {
        abc123: {
          query: 'search terms',
          selectedContentSearchAnnotationIds: [],
        },
      },
    });
  });
  it('should clear the selected annotation for a new query with REQUEST_SEARCH', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              query: 'initial search terms',
              selectedContentSearchAnnotationIds: ['annotationFromThePreviousQuery'],
            },
          },
        },
        {
          companionWindowId: 'abc123',
          query: 'search terms',
          searchId: 'search?page=1',
          type: ActionTypes.REQUEST_SEARCH,
          windowId: 'foo',
        },
      ).foo.abc123.selectedContentSearchAnnotationIds,
    ).toEqual([]);
  });
  it('should preserve the selected annotation when paginating through a query with REQUEST_SEARCH', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              query: 'search terms',
              selectedContentSearchAnnotationIds: ['annotationFromPageOne'],
            },
          },
        },
        {
          companionWindowId: 'abc123',
          query: 'search terms',
          searchId: 'search?page=2',
          type: ActionTypes.REQUEST_SEARCH,
          windowId: 'foo',
        },
      ).foo.abc123.selectedContentSearchAnnotationIds,
    ).toEqual(['annotationFromPageOne']);
  });

  it('should handle REMOVE_SEARCH', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              isFetching: false,
              json: {},
            },
            xyz321: {
              isFetching: false,
              json: {},
            },
          },
        },
        {
          companionWindowId: 'abc123',
          type: ActionTypes.REMOVE_SEARCH,
          windowId: 'foo',
        },
      ),
    ).toEqual({
      foo: {
        xyz321: {
          isFetching: false,
          json: {},
        },
      },
    });
  });

  it('should handle IMPORT_MIRADOR_STATE setting to clean state', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              isFetching: true,
            },
          },
        },
        {
          state: { whatever: true },
          type: ActionTypes.IMPORT_MIRADOR_STATE,
        },
      ),
    ).toEqual({});
  });
  it('should handle REMOVE_WINDOW setting to clean state', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              isFetching: true,
            },
          },
        },
        {
          type: ActionTypes.REMOVE_WINDOW,
          windowId: 'foo',
        },
      ),
    ).toEqual({});
  });
  it('should handle REMOVE_COMPANION_WINDOW setting to clean state', () => {
    expect(
      searchesReducer(
        {
          foo: {
            abc123: {
              isFetching: true,
            },
          },
        },
        {
          id: 'abc123',
          type: ActionTypes.REMOVE_COMPANION_WINDOW,
          windowId: 'foo',
        },
      ),
    ).toEqual({ foo: {} });
  });
  it('handles SELECT_ANNOTATION using selectedContentSearchAnnotationIds for relevant searches', () => {
    const irrelevantSearch = {
      def456: {
        selectedContentSearchAnnotationIds: ['not the id'],
      },
    };

    expect(
      searchesReducer(
        {
          bar: irrelevantSearch,
          foo: {
            abc123: {
              selectedContentSearchAnnotationIds: ['whatever'],
            },
          },
        },
        {
          annotationId: 'someAnnotationId',
          type: ActionTypes.SELECT_ANNOTATION,
          windowId: 'foo',
        },
      ),
    ).toEqual({
      bar: irrelevantSearch,
      foo: {
        abc123: {
          selectedContentSearchAnnotationIds: ['someAnnotationId'],
        },
      },
    });
  });
});
