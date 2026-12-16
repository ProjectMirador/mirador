import { render, screen, fireEvent, waitFor } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { http, HttpResponse } from 'msw';
import WorkspaceAdd from '@src/containers/WorkspaceAdd';
import { buildManifestV2, buildManifestV3 } from '@tests/utils/build-manifest';
import { buildMiradorState } from '@tests/utils/build-state';
import { server } from '../../mocks/server';

const manifest1Url = 'http://example.com/manifest-1';
const manifest2Url = 'http://example.com/manifest-2';
const newManifestUrl = 'http://example.com/abc';

/** Render connected WorkspaceAdd wrapped in DndProvider */
function renderWorkspaceAdd({
  catalog = [{ manifestId: manifest1Url }, { manifestId: manifest2Url }],
  manifests = {
    [manifest1Url]: { id: manifest1Url, isFetching: false, json: buildManifestV2({ id: manifest1Url, label: 'Manifest 1' }) },
    [manifest2Url]: {
      id: manifest2Url,
      isFetching: false,
      json: buildManifestV3({ id: manifest2Url, label: { en: ['Manifest 2'] } }),
    },
  },
  ...props
} = {}) {
  const preloadedState = buildMiradorState({
    catalog,
    manifests,
    windows: [],
    workspace: { isWorkspaceAddVisible: true },
  });

  return render(
    <DndProvider backend={HTML5Backend}>
      <WorkspaceAdd {...props} />
    </DndProvider>,
    { preloadedState },
  );
}

describe('WorkspaceAdd', () => {
  beforeEach(() => {
    server.use(
      http.get('*/abc', () => HttpResponse.json(buildManifestV3({ id: newManifestUrl, label: { en: ['Added Manifest'] } }))),
    );
  });

  it('renders a list item for each manifest in the state', () => {
    renderWorkspaceAdd();

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Manifest 1/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Manifest 2/ })).toBeInTheDocument();
  });

  it('focuses on the first manifest item', () => {
    renderWorkspaceAdd();

    expect(screen.getByRole('button', { name: /Manifest 1/ })).toHaveFocus();
  });

  it('without manifests, renders an empty message', () => {
    renderWorkspaceAdd({ catalog: [] });

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
    expect(screen.getByText('Your resource list is empty')).toBeInTheDocument();
  });

  it('toggles the workspace visibility', async () => {
    const user = userEvent.setup();
    const { store } = renderWorkspaceAdd();

    await user.click(screen.getByRole('button', { name: /Manifest 1/ }));

    // WorkspaceAdd dispatches visibility changes up to its parent,
    // so we check state rather than DOM changes here
    expect(store.getState().workspace.isWorkspaceAddVisible).toBe(false);
  });

  it('has a button to add new resources', async () => {
    const user = userEvent.setup();
    renderWorkspaceAdd();

    const fab = screen.getByRole('button', { name: 'Add resource' });

    expect(fab).toBeInTheDocument();
    await user.click(fab);

    expect(fab).toBeDisabled();
    expect(screen.getByRole('textbox')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close form' }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('hides the form on submit', async () => {
    const user = userEvent.setup();
    renderWorkspaceAdd();

    await user.click(screen.getByRole('button', { name: 'Add resource' }));

    await user.type(screen.getByRole('textbox'), newManifestUrl);
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByRole('listitem')).toHaveLength(3);
    });
  });

  it('scrolls to the top after an item is added', async () => {
    const user = userEvent.setup();
    const { container } = renderWorkspaceAdd();

    const scrollTo = vi.fn();
    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    vi.spyOn(container.querySelector('.mirador-workspace-add'), 'scrollTo').mockImplementation(scrollTo);

    await user.click(screen.getByRole('button', { name: 'Add resource' }));

    await user.type(screen.getByRole('textbox'), newManifestUrl);
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', left: 0, top: 0 });
  });

  it('hides the form on cancel action', async () => {
    const user = userEvent.setup();
    renderWorkspaceAdd();

    await user.click(screen.getByRole('button', { name: 'Add resource' }));

    await user.type(screen.getByRole('textbox'), 'abc');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  describe('drag and drop', () => {
    it('adds a new catalog entry from a manifest', async () => {
      const manifestJson = JSON.stringify(buildManifestV3({ id: 'dropped-manifest', label: { en: ['Dropped Manifest'] } }));
      renderWorkspaceAdd();
      const dropTarget = screen.getByRole('list');

      const file = new File([manifestJson], 'manifest.json', { type: 'application/json' });
      const dataTransfer = {
        files: [file],
        types: ['Files'],
      };

      fireEvent.dragStart(dropTarget, { dataTransfer });
      fireEvent.dragEnter(dropTarget, { dataTransfer });
      fireEvent.dragOver(dropTarget, { dataTransfer });
      fireEvent.drop(dropTarget, { dataTransfer });

      await waitFor(() => {
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
      });
      expect(screen.getByRole('button', { name: /Dropped Manifest/ })).toBeInTheDocument();
    });

    it('adds a new catalog entry from a IIIF drag and drop icon', async () => {
      const droppedUrl = 'http://example.com/dropped.json';
      const iiifDropUrl = new URL('https://iiif.io');
      iiifDropUrl.searchParams.set('manifest', droppedUrl);

      server.use(
        http.get(droppedUrl, () => HttpResponse.json(buildManifestV3({ id: droppedUrl, label: { en: ['IIIF Drop'] } }))),
      );

      renderWorkspaceAdd();
      const dropTarget = screen.getByRole('list');

      const dataTransfer = {
        getData: () => iiifDropUrl.toString(),
        types: ['Url'],
      };
      fireEvent.dragStart(dropTarget, { dataTransfer });
      fireEvent.dragEnter(dropTarget, { dataTransfer });
      fireEvent.dragOver(dropTarget, { dataTransfer });
      fireEvent.drop(dropTarget, { dataTransfer });

      await waitFor(() => {
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
      });
      expect(screen.getByRole('button', { name: /IIIF Drop/ })).toBeInTheDocument();
    });
  });
});
