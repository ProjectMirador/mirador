import { useEffect, useId, useMemo } from 'react';
import { useEffectEvent } from 'use-effect-event';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import Button from '@mui/material/Button';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemButton from '@mui/material/ListItemButton';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import { styled } from '@mui/material/styles';
import { useTranslation } from 'react-i18next';
import classNames from 'classnames';
import * as actions from '../state/actions';
import { useContentSearch } from '../state/api/iiifContentSearchApiSlice';
import {
  getCanvasLabel,
  getSelectedAnnotationId,
  getSelectedContentSearchAnnotationIds,
  getVisibleCanvasIds,
} from '../state/selectors';
import SanitizedHtml from '../containers/SanitizedHtml';
import TruncatedHit from '../lib/TruncatedHit';
import { ScrollTo } from './ScrollTo';
import ns from '../config/css-ns';

const Root = styled(ListItem, { name: 'SearchHit', slot: 'root' })(({ ownerState, theme }) => ({
  '&.Mui-focused': {
    '&:hover': {
      ...(ownerState.windowSelected && {
        backgroundColor: 'inherit',
      }),
    },
    ...(ownerState.windowSelected && {
      backgroundColor: 'inherit',
    }),
  },
  ...(!ownerState.selected && {
    margin: 0,
    padding: 0,
  }),
}));

const CanvasLabel = styled('h4', { name: 'SearchHit', slot: 'canvasLabel' })(({ theme }) => ({
  display: 'inline',
  marginBottom: theme.spacing(1.5),
}));

const Counter = styled(Chip, { name: 'SearchHit', slot: 'counter' })(({ ownerState, theme }) => ({
  backgroundColor: theme.palette.hitCounter.default,
  ...(ownerState.windowSelected && {
    backgroundColor: theme.palette.highlights.primary,
  }),
  ...(ownerState.adjacent &&
    !ownerState.windowSelected && {
      backgroundColor: theme.palette.highlights.secondary,
    }),
  height: 30,
  marginRight: theme.spacing(1),
  typography: 'subtitle2',
  verticalAlign: 'inherit',
}));

/** Stub component that renders a button unless the item is selected (so the user can e.g. copy + paste the content easily) */
const ButtonUnlessSelected = ({ children, selected = false, ...props }) =>
  selected ? <>{children}</> : <ListItemButton {...props}>{children}</ListItemButton>;

ButtonUnlessSelected.propTypes = {
  children: PropTypes.node.isRequired,
  selected: PropTypes.bool,
};

/** */
// eslint-disable-next-line complexity
export function SearchHit({
  annotationId = undefined,
  announcer = undefined,
  companionWindowId = undefined,
  containerRef = undefined,
  focused = false,
  hit = undefined,
  index = undefined,
  showDetails = () => {},
  total = undefined,
  windowId,
}) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { annotationsById } = useContentSearch(windowId, companionWindowId);

  const realAnnoId = annotationId || hit?.annotations?.[0];
  const { annotation, annotationLabel } = annotationsById[realAnnoId] || {};
  const selectedCanvasIds = useSelector((state) => getVisibleCanvasIds(state, { windowId }));
  const selectedContentSearchAnnotationsIds = useSelector((state) =>
    getSelectedContentSearchAnnotationIds(state, { companionWindowId, windowId }),
  );
  const windowSelectedAnnotationId = useSelector((state) => getSelectedAnnotationId(state, { windowId }));
  const canvasLabel = useSelector((state) =>
    annotation ? getCanvasLabel(state, { canvasId: annotation.targetId, windowId }) : undefined,
  );

  const allAnnoIds = [annotationId, ...(hit?.annotations || [])];
  const adjacent = selectedCanvasIds.includes(annotation?.targetId);
  const selected = Boolean(selectedContentSearchAnnotationsIds[0] && allAnnoIds.includes(selectedContentSearchAnnotationsIds[0]));
  const windowSelected = Boolean(windowSelectedAnnotationId && allAnnoIds.includes(windowSelectedAnnotationId));

  /** */
  const handleClick = () => {
    if (annotation && realAnnoId) {
      dispatch(actions.selectAnnotation(windowId, realAnnoId));
    }
  };

  const truncatedHit = useMemo(() => hit && new TruncatedHit(hit, annotation), [hit, annotation]);

  /**
   * Pass content describing the hit to the announcer prop (intended for screen readers)
   */
  const announceHit = useEffectEvent(() => {
    if (!announcer || !truncatedHit) return;

    announcer(
      [
        t('pagination', { current: index + 1, total }),
        canvasLabel,
        annotationLabel,
        truncatedHit.before,
        truncatedHit.match,
        truncatedHit.after,
      ].join(' '),
      'polite',
    );
  });

  const hasAnnotation = Boolean(annotation);
  useEffect(() => {
    if (selected && (!companionWindowId || hasAnnotation)) {
      announceHit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, hasAnnotation]);

  const canvasLabelHtmlId = useId();

  if (focused && !selected) return null;

  const renderedHit = focused ? hit : hit && truncatedHit;
  const truncated = hit && (renderedHit.before !== hit.before || renderedHit.after !== hit.after);
  const ownerState = {
    adjacent,
    focused,
    selected,
    windowSelected,
  };

  const header = (
    <>
      <Counter component="span" ownerState={ownerState} label={index + 1} />
      <CanvasLabel id={canvasLabelHtmlId}>
        {canvasLabel}
        {annotationLabel && (
          <Typography component="span" sx={{ display: 'block', marginTop: 1 }}>
            {annotationLabel}
          </Typography>
        )}
      </CanvasLabel>
    </>
  );

  return (
    <ScrollTo
      containerRef={containerRef}
      offsetTop={96} // offset for the height of the form above
      scrollTo={windowSelected && !focused}
    >
      <Root ownerState={ownerState} className={classNames(ns('search-hit'), windowSelected ? 'windowSelected' : '')} divider>
        <ButtonUnlessSelected selected={selected} onClick={handleClick}>
          <ListItemText
            primary={header}
            secondary={
              <>
                {hit && (
                  <>
                    <SanitizedHtml ruleSet="iiif" htmlString={renderedHit.before} />{' '}
                    <strong>
                      <SanitizedHtml ruleSet="iiif" htmlString={renderedHit.match} />
                    </strong>{' '}
                    <SanitizedHtml ruleSet="iiif" htmlString={renderedHit.after} />{' '}
                    {truncated && !focused && (
                      <Button
                        sx={{
                          '& span': {
                            lineHeight: '1.5em',
                          },
                          margin: 0,
                          padding: 0,
                          textTransform: 'none',
                        }}
                        onClick={showDetails}
                        color="secondary"
                        size="small"
                        aria-describedby={canvasLabelHtmlId}
                      >
                        {t('more')}
                      </Button>
                    )}
                  </>
                )}
                {!hit && annotation && <SanitizedHtml ruleSet="iiif" htmlString={annotation.chars} />}
              </>
            }
            slotProps={{
              primary: {
                component: 'div',
                sx: { marginBottom: 1 },
                variant: 'subtitle2',
              },

              secondary: { variant: 'body1' },
            }}
          />
        </ButtonUnlessSelected>
      </Root>
    </ScrollTo>
  );
}

SearchHit.propTypes = {
  annotationId: PropTypes.string,
  announcer: PropTypes.func,
  companionWindowId: PropTypes.string,
  containerRef: PropTypes.oneOfType([PropTypes.func, PropTypes.shape({ current: PropTypes.instanceOf(Element) })]),
  focused: PropTypes.bool,
  hit: PropTypes.shape({
    after: PropTypes.string,
    before: PropTypes.string,
    match: PropTypes.string,
  }),
  index: PropTypes.number,
  showDetails: PropTypes.func,
  total: PropTypes.number,
  windowId: PropTypes.string.isRequired,
};
