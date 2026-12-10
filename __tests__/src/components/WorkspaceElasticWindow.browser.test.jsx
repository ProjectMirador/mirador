import { userEvent } from 'vitest/browser';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { render, act, waitFor } from '@tests/utils/test-utils';

import WorkspaceElasticWindow from '@src/containers/WorkspaceElasticWindow';

/** create wrapper */
function createWrapper({ elasticLayout, workspace } = {}) {
  const defaultLayout = {
    1: {
      height: 100,
      width: 250,
      windowId: '1',
      x: 0,
      y: 0,
    },
  };
  const defaultWorkspace = {
    focusedWindowId: '2',
    height: 300,
    viewportPosition: {
      x: 0,
      y: 0,
    },
    width: 400,
  };
  return render(
    <DndProvider backend={HTML5Backend}>
      <div data-testid="workspace-bounds" style={{ height: '500px', position: 'relative', width: '700px' }}>
        <WorkspaceElasticWindow windowId="1" />
      </div>
    </DndProvider>,
    {
      preloadedState: {
        companionWindows: {},
        elasticLayout: elasticLayout || defaultLayout,
        windows: { 1: { companionWindowIds: [] } },
        workspace: workspace || defaultWorkspace,
      },
    },
  );
}

/* eslint-disable testing-library/no-container, testing-library/no-node-access */
describe('WorkspaceElasticWindow', () => {
  it('should render properly with an initialValue', async () => {
    const { container } = createWrapper({
      // Render window '1' at (20, 20) inside a 5000x5000 workspace
      // (offsetX = 2500, offsetY = 2500 => positioned at 2520px, 2520px)
      elasticLayout: {
        1: {
          height: 200,
          width: 200,
          windowId: '1',
          x: 20,
          y: 20,
        },
      },
      workspace: {
        // Set focus to a different window ID ('2') so window '1' mounts unfocused
        focusedWindowId: '2',
        height: 5000,
        viewportPosition: {
          x: 20,
          y: 20,
        },
        width: 5000,
      },
    });
    const el = container.querySelector('.react-draggable');

    expect(el).toHaveClass('react-draggable');
    expect(el).toHaveStyle({
      height: '200px',
      transform: 'matrix(1, 0, 0, 1, 2520, 2520)',
      width: '200px',
    });

    await act(async () => {
      await vi.dynamicImportSettled();
    });
  });

  describe('focuses the window', () => {
    it('highlights the window top bar and brings it to the front when clicked', async () => {
      const { container } = createWrapper();
      const el = container.querySelector('.react-draggable');
      const topBar = container.querySelector('.mirador-window-top-bar');

      // Window starts unfocused (workspace.focusedWindowId is '2'):
      // WindowTopBar renders a transparent top border and StyledRnd leaves zIndex as 'auto'
      expect(topBar).toHaveStyle({ borderTopColor: 'rgba(0, 0, 0, 0)' });
      expect(el).toHaveStyle({ zIndex: 'auto' });

      // Clicking the top bar dispatches focusWindow('1') via onMouseDown
      await userEvent.click(topBar);

      // Focused state applies theme.palette.primary.main to the top bar border
      // and raises StyledRnd zIndex to theme.zIndex.modal - 1 (1299) to stack above other windows
      expect(topBar).not.toHaveStyle({ borderTopColor: 'rgba(0, 0, 0, 0)' });
      expect(Number(window.getComputedStyle(el).zIndex)).toBeGreaterThan(0);
    });
  });

  describe('window behaviour', () => {
    it('when windows are dragged', async () => {
      const { container } = createWrapper();
      const bounds = container.querySelector('[data-testid="workspace-bounds"]');
      const el = container.querySelector('.react-draggable');
      const topBar = container.querySelector('.mirador-window-top-bar');
      const elRect = el.getBoundingClientRect();
      const boundsRect = bounds.getBoundingClientRect();

      await userEvent.dragAndDrop(topBar, bounds, {
        sourcePosition: { x: 80, y: 10 },
        targetPosition: {
          x: elRect.left - boundsRect.left + 80 + 100,
          y: elRect.top - boundsRect.top + 12 + 100,
        },
      });
      await waitFor(() => {
        expect(el).toHaveStyle({
          transform: 'matrix(1, 0, 0, 1, 300, 250)',
        });
      });
    });

    it('when windows are resized', async () => {
      const { container } = createWrapper();
      const bounds = container.querySelector('[data-testid="workspace-bounds"]');
      const el = container.querySelector('.react-draggable');
      const handle = container.querySelector('[style*="cursor: se-resize"]');
      const rect = handle.getBoundingClientRect();
      const boundsRect = bounds.getBoundingClientRect();
      const startX = Math.round(rect.left - boundsRect.left + rect.width / 2);
      const startY = Math.round(rect.top - boundsRect.top + rect.height / 2);

      await userEvent.dragAndDrop(handle, bounds, {
        sourcePosition: { x: Math.round(rect.width / 2), y: Math.round(rect.height / 2) },
        targetPosition: { x: startX + 100, y: startY },
      });

      await waitFor(() => {
        expect(el).toHaveStyle({
          height: '100px',
          width: '350px',
        });
      });
    });
  });
});
