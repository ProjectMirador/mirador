import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeftSharp';
import ChevronRightIcon from '@mui/icons-material/ChevronRightSharp';
import Typography from '@mui/material/Typography';
import * as actions from '../state/actions';
import { useContentSearch } from '../state/api/iiifContentSearchApiSlice';
import { getSelectedContentSearchAnnotationIds, getThemeDirection } from '../state/selectors';
import MiradorMenuButton from '../containers/MiradorMenuButton';

/**
 * SearchPanelNavigation ~
 */
export function SearchPanelNavigation({ companionWindowId, windowId }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { numTotal, sortedHits: searchHits } = useContentSearch(windowId, companionWindowId);
  const direction = useSelector(getThemeDirection);
  const selectedAnnotations = useSelector((state) =>
    getSelectedContentSearchAnnotationIds(state, { companionWindowId, windowId }),
  );

  if (searchHits.length === 0) return null;

  const currentHitIndex = searchHits.findIndex((hit) => hit.annotations.includes(selectedAnnotations[0]));
  const hasPrevious = currentHitIndex > 0;
  const hasNext = currentHitIndex < searchHits.length - 1;
  const totalLabel = searchHits.length < numTotal ? `${searchHits.length}+` : searchHits.length;
  const iconStyle = direction === 'rtl' ? { transform: 'rotate(180deg)' } : undefined;

  const selectHitAt = (index) => {
    dispatch(actions.selectAnnotation(windowId, searchHits[index].annotations[0]));
  };

  return (
    <Typography variant="body2" align="center">
      <MiradorMenuButton
        aria-label={t('searchPreviousResult')}
        disabled={!hasPrevious}
        onClick={() => selectHitAt(currentHitIndex - 1)}
      >
        <ChevronLeftIcon style={iconStyle} />
      </MiradorMenuButton>
      <span style={{ unicodeBidi: 'plaintext' }} role="status">
        {t('pagination', { current: currentHitIndex + 1, total: totalLabel })}
      </span>
      <MiradorMenuButton aria-label={t('searchNextResult')} disabled={!hasNext} onClick={() => selectHitAt(currentHitIndex + 1)}>
        <ChevronRightIcon style={iconStyle} />
      </MiradorMenuButton>
    </Typography>
  );
}

SearchPanelNavigation.propTypes = {
  companionWindowId: PropTypes.string.isRequired,
  windowId: PropTypes.string.isRequired,
};
