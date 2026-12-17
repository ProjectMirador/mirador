import { render, screen } from '@tests/utils/test-utils';
import ErrorDialog from '@src/containers/ErrorDialog';
import userEvent from '@testing-library/user-event';
import { buildMiradorState } from '@tests/utils/build-state';

/**
 * Helper function to create a shallow wrapper around ErrorDialog
 */
function createWrapper({ errorMessage = '' }) {
  const preloadedState = buildMiradorState({
    errors: {
      items: ['testid123'],
      testid123: { id: 'testid123', message: errorMessage },
    },
    windows: [
      {
        id: 'abc123',
      },
    ],
  });
  return render(<ErrorDialog windowId="abc123" />, { preloadedState });
}

describe('ErrorDialog', () => {
  it('renders properly', () => {
    createWrapper({});

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading')).toHaveTextContent('An error occurred');
  });

  it('shows up error message correctly', () => {
    const errorMessage = 'error testMessage 123';
    createWrapper({ errorMessage });
    expect(screen.getByRole('dialog')).toHaveTextContent(errorMessage);
  });

  it('triggers the handleClick prop when clicking the ok button', async () => {
    const errorMessage = 'error testMessage 123';
    createWrapper({ errorMessage });
    const user = userEvent.setup();

    expect(screen.getByRole('dialog')).toHaveTextContent(errorMessage);

    await user.click(screen.getByRole('button', { name: 'OK' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
