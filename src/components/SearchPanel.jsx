import { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useContentSearch } from '../state/api/iiifContentSearchApiSlice';
import * as actions from '../state/actions';
import {
  getSelectedAnnotationId,
  getSelectedContentSearchAnnotationIds,
  getVisibleCanvasIds,
  getWindow,
  getWindowConfig,
} from '../state/selectors';
import CompanionWindow from '../containers/CompanionWindow';
import SearchPanelControls from '../containers/SearchPanelControls';
import SearchResults from '../containers/SearchResults';
import { EMPTY_ARRAY } from '../state/selectors/utils';

/** */
export function SearchPanel({ id, windowId }) {
  const { t } = useTranslation();
  const containerRef = useRef(null);
  const dispatch = useDispatch();

  const { query, searchService, sortedAnnotations } = useContentSearch(windowId, id);
  const suggestedSearches = useSelector((state) => getWindow(state, { windowId })?.suggestedSearches) || [];
  const switchCanvasOnSearch = useSelector((state) => getWindowConfig(state, { windowId })?.switchCanvasOnSearch ?? true);
  const visibleCanvasIds = useSelector((state) => getVisibleCanvasIds(state, { windowId })) || EMPTY_ARRAY;
  const selectedAnnotationId = useSelector((state) => getSelectedAnnotationId(state, { windowId }));
  const selectedContentSearchAnnotationIds = useSelector((state) =>
    getSelectedContentSearchAnnotationIds(state, { companionWindowId: id, windowId }),
  );

  const removeSearch = () => dispatch(actions.removeSearch(windowId, id));
  const fetchSearch = (searchId, nextQuery) => dispatch(actions.fetchSearch(windowId, id, searchId, nextQuery));

  useEffect(() => {
    if (!switchCanvasOnSearch || !query || sortedAnnotations.length === 0) return;
    if (selectedAnnotationId || selectedContentSearchAnnotationIds.length > 0) return;

    // Prefer an annotation on the currently visible canvas (#4226) before jumping to the first hit
    const onVisibleCanvas = sortedAnnotations.find((anno) => visibleCanvasIds.includes(anno.targetId));
    const targetAnnotation = onVisibleCanvas || sortedAnnotations[0];
    if (targetAnnotation) {
      dispatch(actions.selectAnnotation(windowId, targetAnnotation.id));
    }
  }, [
    dispatch,
    query,
    selectedAnnotationId,
    selectedContentSearchAnnotationIds.length,
    sortedAnnotations,
    switchCanvasOnSearch,
    visibleCanvasIds,
    windowId,
  ]);

  return (
    <CompanionWindow
      ariaLabel={t('searchTitle')}
      title={
        <>
          {t('searchTitle')}
          {query && query !== '' && (
            <Chip
              aria-label={t('clearSearchAria')}
              role="button"
              sx={{ marginLeft: 1 }}
              color="secondary"
              label={t('clearSearch')}
              onClick={removeSearch}
              onDelete={removeSearch}
              size="small"
              tabIndex={0}
              variant="outlined"
            />
          )}
        </>
      }
      windowId={windowId}
      id={id}
      titleControls={<SearchPanelControls companionWindowId={id} windowId={windowId} />}
      ref={containerRef}
    >
      <SearchResults containerRef={containerRef} companionWindowId={id} windowId={windowId} />
      {searchService &&
        suggestedSearches &&
        query === '' &&
        suggestedSearches.map((search) => (
          <Typography component="p" key={search} variant="body1" sx={{ margin: 2 }}>
            <Button
              variant="inlineText"
              color="secondary"
              onClick={() => fetchSearch(`${searchService.id}?${new URLSearchParams({ q: search })}`, search)}
            >
              {t('suggestSearch', { query: search })}
            </Button>
          </Typography>
        ))}
    </CompanionWindow>
  );
}

SearchPanel.propTypes = {
  id: PropTypes.string.isRequired,
  windowId: PropTypes.string.isRequired,
};
