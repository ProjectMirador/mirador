import { createSelector } from 'reselect';
import { Resource } from 'manifesto.js';
import { getValue } from '@iiif/helpers';
import asArray from '../../lib/asArray';
import { EMPTY_ARRAY } from './utils';
import { getCompanionWindowLocale } from './companionWindows';
import { getManifest } from './getters';
import { getConfig } from './config';
import { getThumbnailFactory } from './thumbnails';
import MiradorManifest from '../../lib/MiradorManifest';

const getManifestJson = createSelector(
  [getManifest, (state, { json }) => json],
  (manifest, manifestJson) => manifestJson || manifest?.json,
);

/** */
export const getLocale = createSelector(
  [getCompanionWindowLocale, getConfig, (state, { locale }) => locale],
  (companionWindowLocale, config = {}, locale) => locale || companionWindowLocale || config.language || config.fallbackLanguages,
);

const defaultManifestStatus = Object.freeze({ missing: true });

/**
 * Convenience selector to get a manifest (or placeholder).
 * @param {object} state
 * @param {object} props
 * @param {string} props.windowId
 * @returns {object} {error: null, id: string, isFetching: boolean, json: {...}}
 */
export const getManifestStatus = (state, props) => getManifest(state, props) || defaultManifestStatus;

/**
 * Convenience selector to get a manifest loading error
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @returns {string|null}
 */
export const getManifestError = createSelector([getManifest], (manifest) => manifest && manifest.error);

/**
 * Instantiate a manifesto instance
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @returns {object}
 */
export const getManifestoInstance = createSelector(getManifestJson, (manifestJson) => {
  if (!manifestJson) return undefined;

  try {
    const wrapper = new MiradorManifest(manifestJson);

    if (!wrapper.manifest) return undefined;

    return wrapper;
  } catch (e) {
    return undefined;
  }
});

export const getManifestLocale = createSelector(
  [getManifestoInstance, getLocale],
  (manifest, locale) =>
    locale ?? (manifest && manifest.options && manifest.options.locale && manifest.options.locale.replace(/-.*$/, '')),
);

/** */
function getProperty(property) {
  return createSelector([getManifestoInstance], (manifest) => manifest && manifest.json[property]);
}

/**
 * Return the IIIF v3 provider of a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestProviderName = createSelector([getProperty('provider'), getManifestLocale], (provider, locale) =>
  getValue(provider?.[0]?.label, { language: locale, defaultText: null }),
);

/**
 * Return the IIIF v3 provider logo.
 * @param {object} state
 * @param {object} props
 * @returns {string|null}
 */
export const getProviderLogo = createSelector(
  // getThumbnailFactory takes (state, maxHeight, maxWidth); the provider logo is
  // rendered at its natural size, so no dimensions are requested here.
  [getProperty('provider'), getThumbnailFactory],
  (provider, thumbnailFactory) => {
    const logo = provider && provider[0] && provider[0].logo && provider[0].logo[0];
    if (!logo) return null;
    return thumbnailFactory.get(new Resource(logo))?.url;
  },
);

/**
 * Get the logo for a manifest.
 * @param {object} state
 * @param {object} props
 * @returns {string|null}
 */
export const getManifestLogo = getProviderLogo;

/**
 * Return the IIIF v3 homepage of a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestHomepage = createSelector(
  [getProperty('homepage'), getManifestLocale],
  (homepages, locale) =>
    homepages &&
    asArray(homepages).map((homepage) => ({
      label: getValue(homepage.label, { language: locale }),
      value: homepage.id,
    })),
);

/**
 * Return the IIIF v3 renderings of a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestRenderings = createSelector(
  [getManifestoInstance, getManifestLocale],
  (manifest, locale) =>
    manifest &&
    asArray(manifest.json.rendering).map((rendering) => ({
      label: getValue(rendering.label, { language: locale }),
      value: rendering.id,
    })),
);

/**
 * Return the IIIF v2/v3 seeAlso data from a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestSeeAlso = createSelector(
  [getProperty('seeAlso'), getManifestLocale],
  (seeAlso, locale) =>
    seeAlso &&
    asArray(seeAlso).map((related) => ({
      format: related.format,
      label: getValue(related.label, { language: locale, defaultText: null }),
      value: related.id,
    })),
);

/**
 * Return the IIIF v2/v3 seeAlso data from a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 * @deprecated This does not actually return the content of "related" and
 * might be removed in a future version.
 * @see getManifestSeeAlso
 */
export const getManifestRelatedContent = getManifestSeeAlso;

/**
 * Return the IIIF v2 realated links manifest or null
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestRelated = createSelector(
  [getProperty('related'), getManifestLocale],
  (relatedLinks, locale) =>
    relatedLinks &&
    asArray(relatedLinks).map((related) =>
      typeof related === 'string'
        ? {
            value: related,
          }
        : {
            format: related.format,
            label: getValue(related.label, { language: locale, defaultText: null }),
            value: related.id,
          },
    ),
);

/**
 * Return the IIIF requiredStatement (v3) or attribution (v2) data from a manifest or null
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getRequiredStatement = createSelector(
  [getLocale, getManifestoInstance],
  (locale, manifest) =>
    manifest &&
    asArray(manifest.json.requiredStatement).flatMap((labelValuePair) => {
      const miradorMultivaluedSeparator = 'MIRADOR_MULTIVALUED_SEPARATOR';

      const values =
        getValue(labelValuePair.value, { language: locale, separator: miradorMultivaluedSeparator })?.split(
          miradorMultivaluedSeparator,
        ) ?? [];

      if (!values.length) {
        return [];
      }
      const labels =
        getValue(labelValuePair.label, { language: locale, separator: miradorMultivaluedSeparator })?.split(
          miradorMultivaluedSeparator,
        ) ?? [];

      return Array.from({ length: Math.max(labels.length, values.length) }, (_, idx) => idx)
        .filter((idx) => values[idx])
        .map((idx) => ({
          label: labels[idx] ?? null,
          values: [values[idx]],
        }));
    }),
);

/**
 * Return the IIIF rights (v3) data from a manifest or null
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getRights = createSelector([getProperty('rights'), getManifestLocale], (rights, locale) => {
  return rights ? asArray(getValue(rights, { language: locale, defaultText: null })) : [];
});

/**
 * Return the supplied thumbnail for a manifest or null.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string|null}
 */
export const getManifestThumbnail = createSelector([getManifestoInstance, getThumbnailFactory], (manifest, thumbnailFactory) => {
  if (!manifest) return undefined;

  const thumbnail = thumbnailFactory.with({ maxHeight: 80, maxWidth: 120 }).get(manifest);
  return thumbnail && thumbnail.url;
});

/**
 * Return manifest title.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string}
 */
export const getManifestTitle = createSelector([getManifestoInstance, getManifestLocale], (manifest, locale) =>
  getValue(manifest?.json?.label, { language: locale, defaultText: null }),
);

/**
 * manifesto.js getSummary method handles fallback for presentation 3 and 2
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @return {string|null}
 */
const getManifestSummary = createSelector([getLocale, getManifestoInstance], (locale, manifest) =>
  getValue(manifest?.json?.summary, { language: locale, defaultText: null }),
);

export { getManifestSummary };

/**
 * @deprecated Use `getManifestSummary` instead
 */
export const getManifestDescription = getManifestSummary;

/**
 * Return manifest title.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {string}
 */
export const getManifestUrl = createSelector([getManifestoInstance], (manifest) => manifest && manifest.id);

/**
 * Return metadata in a label / value structure
 * This is a potential seam for pulling the i18n locale from
 * state and plucking out the appropriate language.
 * For now we're just getting the first.
 * @param {object} json Manifesto IIIF Resource (e.g. canvas, manifest)
 * @param {string} locale
 * @returns {Array[Object]}
 */
export function getDestructuredMetadata(json, locale = undefined) {
  if (!json || !json.metadata) return [];
  const MIRADOR_SPLIT_SEPARATOR = 'MIRADOR_SPLIT_SEPARATOR';

  return json.metadata.map((labelValuePair) => {
    return {
      label: getValue(labelValuePair.label, { language: locale, defaultText: null }),
      values: getValue(labelValuePair.value, { language: locale, defaultText: '', separator: MIRADOR_SPLIT_SEPARATOR }).split(
        MIRADOR_SPLIT_SEPARATOR,
      ),
    };
  });
}

/**
 * Return manifest metadata in a label / value structure
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @param {string} props.windowId
 * @returns {Array[Object]}
 */
export const getManifestMetadata = createSelector(
  [getManifestoInstance, getManifestLocale],
  (manifest, locale) => (manifest && getDestructuredMetadata(manifest.json, locale)) || EMPTY_ARRAY,
);

/** */
function getLocalesForStructure(item) {
  const languages = new Set([]);

  /** Extract language indicators from IIIF v3 manifests */
  const extractLanguage = (i) => {
    if (!(i && typeof i === 'object')) return;

    // IIIF v3 pattern
    Object.keys(i).forEach((key) => {
      languages.add(key);
    });
  };

  if (Array.isArray(item)) {
    item.forEach((i) => extractLanguage(i));
  } else {
    extractLanguage(item);
  }

  return [...languages];
}

/** */
function getLocales(resource) {
  if (!resource) return [];

  const metadata = resource.metadata || [];
  const languages = {};

  for (let i = 0; i < metadata.length; i += 1) {
    const item = metadata[i];
    getLocalesForStructure(item.label).forEach((l) => {
      languages[l] = true;
    });
    getLocalesForStructure(item.value).forEach((l) => {
      languages[l] = true;
    });
  }
  return Object.keys(languages);
}

export const getMetadataLocales = createSelector([getManifestoInstance], (manifest) => getLocales(manifest?.json));

/**
 * Returns manifest search service.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @returns {string|null}
 */
export const getManifestSearchService = createSelector([getManifestoInstance], (manifest) => {
  if (!manifest) return null;

  return asArray(manifest.json.service).find((s) => s.type === 'SearchService1');
});

/**
 * Returns manifest autocomplete service.
 * @param {object} state
 * @param {object} props
 * @param {string} props.manifestId
 * @returns {string|null}
 */
export const getManifestAutocompleteService = createSelector([getManifestSearchService], (searchService) => {
  return asArray(searchService?.service).find((s) => s.type === 'AutoCompleteService1');
});
