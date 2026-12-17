import { render, screen } from '@tests/utils/test-utils';
import userEvent from '@testing-library/user-event';
import { ErrorDialog } from '@src/components/ErrorDialog';

/**
 * Helper function to create a shallow wrapper around ErrorDialog
 */
function createWrapper(props) {
  return render(<ErrorDialog {...props} />);
}

describe('ErrorDialog', () => {
  it('renders properly', () => {
    const error = { id: 'testid123', message: '' };

    createWrapper({ error });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading')).toHaveTextContent('An error occurred');
  });

  it('shows up error message correctly', () => {
    const errorMessage = 'error testMessage 123';
    const error = { id: 'testid123', message: errorMessage };

    createWrapper({ error });
    expect(screen.getByRole('dialog')).toHaveTextContent(errorMessage);
  });

  it('triggers the handleClick prop when clicking the ok button', async () => {
    const error = { id: 'testid123', message: '' };
    const mockHandleClick = vi.fn();
    const user = userEvent.setup();

    createWrapper({ error, removeError: mockHandleClick });

    await user.click(screen.getByRole('button', { name: 'OK' }));
    expect(mockHandleClick).toHaveBeenCalledTimes(1);
  });
  it('scopes the dialog to the provided container without hiding external content', () => {
    let viewerEl = null;
    const error = { id: 'testid123', message: 'Scoped error message' };

    render(
      <div>
        <div data-testid="outside-content">Host page content</div>
        <div
          data-testid="mirador-viewer"
          ref={(el) => {
            viewerEl = el;
          }}
        >
          <ErrorDialog container={() => viewerEl} error={error} />
        </div>
      </div>,
    );

    const dialog = screen.getByRole('dialog');
    expect(viewerEl).toContainElement(dialog);
    expect(screen.getByTestId('outside-content')).not.toHaveAttribute('aria-hidden');
  });
  it('calls removeError when the dialog is closed via Escape', async () => {
    const error = { id: 'testid123', message: 'error testMessage 123' };
    const mockHandleClick = vi.fn();
    const user = userEvent.setup();

    createWrapper({ error, removeError: mockHandleClick });

    await user.keyboard('{Escape}');
    expect(mockHandleClick).toHaveBeenCalledWith('testid123');
  });
});
