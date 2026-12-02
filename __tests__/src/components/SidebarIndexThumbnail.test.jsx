import { render, screen } from '@tests/utils/test-utils';
import MiradorManifest from '@src/lib/MiradorManifest';

import fixture from '../../fixtures/version-2/019.json';
import { SidebarIndexThumbnail } from '@src/components/SidebarIndexThumbnail';

/** */
function createWrapper(props) {
  return render(
    <SidebarIndexThumbnail
      canvas={new MiradorManifest(fixture).getSequences()[0].getCanvases()[1]}
      label="yolo"
      classes={{}}
      config={{ canvasNavigation: { height: 200, width: 100 } }}
      {...props}
    />,
  );
}

describe('SidebarIndexThumbnail', () => {
  it('creates Typography with a canvas label', () => {
    createWrapper();

    expect(screen.getByText('yolo', { container: 'p' })).toBeInTheDocument();
  });

  it('contains a IIIFThumbnail', () => {
    const { container } = createWrapper();

    // eslint-disable-next-line testing-library/no-node-access, testing-library/no-container
    expect(container.querySelector('img')).toBeInTheDocument();
  });
});
