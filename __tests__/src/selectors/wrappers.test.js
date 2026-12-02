import { getMiradorManifestWrapper } from '@src/state/selectors/wrappers';
import MiradorManifest from '@src/lib/MiradorManifest';

describe('getMiradorManifestWrapper', () => {
  it('returns a MiradorManifest instance from json', () => {
    const manifestJson = { '@context': 'http://iiif.io/api/presentation/3/context.json', id: 'manifest-1', type: 'Manifest' };
    const wrapper = getMiradorManifestWrapper(manifestJson);
    expect(wrapper(manifestJson)).toBeInstanceOf(MiradorManifest);
  });

  it('returns a MiradorManifest instance from an existing MiradorManifest', () => {
    const manifestJson = { '@context': 'http://iiif.io/api/presentation/3/context.json', id: 'manifest-1', type: 'Manifest' };
    const miradorManifest = new MiradorManifest(manifestJson);
    const wrapper = getMiradorManifestWrapper(miradorManifest);
    expect(wrapper(manifestJson)).toBeInstanceOf(MiradorManifest);
  });
});
