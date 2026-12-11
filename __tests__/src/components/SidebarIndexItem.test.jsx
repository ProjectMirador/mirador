import { render, screen } from '@tests/utils/test-utils';
import SidebarIndexItem from '@src/containers/SidebarIndexItem';

describe('SidebarIndexItem', () => {
  it('renders the supplied canvas label', () => {
    render(<SidebarIndexItem label="Folio 12r" />);

    expect(screen.getByText('Folio 12r')).toBeInTheDocument();
  });
});
