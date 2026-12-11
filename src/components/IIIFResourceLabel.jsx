import { useContext } from 'react';
import { useSelector } from 'react-redux';
import PropTypes from 'prop-types';
import { getLocale } from '../state/selectors';
import LocaleContext from '../contexts/LocaleContext';
import { getValue } from '@iiif/helpers';

/**
 * Render the contextually appropriate label for the resource
 */
export function IIIFResourceLabel({ fallback, resource }) {
  const contextLocale = useContext(LocaleContext);
  const fallbackLocale = useSelector((state) => getLocale(state, {}));

  if (!resource) return fallback;

  const { label } = resource.json ?? resource.__jsonld ?? resource;

  if (!label) return fallback || resource.id;

  return getValue(label, { locale: contextLocale || fallbackLocale || '', default: fallback || resource.id });
}

IIIFResourceLabel.propTypes = {
  fallback: PropTypes.string,
  resource: PropTypes.object.isRequired,
};
