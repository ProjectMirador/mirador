import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { styled } from '@mui/material/styles';
import deburr from 'lodash/deburr';
import isObject from 'lodash/isObject';
import { useDebouncedCallback } from 'use-debounce';
import Autocomplete from '@mui/material/Autocomplete';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/SearchSharp';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { useContentSearch, useGetIiifContentAutocompleteQuery } from '../state/api/iiifContentSearchApiSlice';
import * as actions from '../state/actions';
import { getManifestAutocompleteService } from '../state/selectors';
import MiradorMenuButton from '../containers/MiradorMenuButton';
import SearchPanelNavigation from '../containers/SearchPanelNavigation';

const StyledForm = styled('form', { name: 'SearchPanelControls', slot: 'form' })(({ theme }) => ({
  paddingBottom: theme.spacing(1),
  paddingRight: theme.spacing(1.5),
  width: '100%',
}));

/** Sometimes an autocomplete match can be a simple string, other times an object
    with a `match` property, this function abstracts that away */
const getMatch = (option) => (isObject(option) ? option.match : option);

/** */
export function SearchPanelControls({ companionWindowId, windowId }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const { isFetching: searchIsFetching, query, searchService } = useContentSearch(windowId, companionWindowId);
  const autocompleteService = useSelector((state) => getManifestAutocompleteService(state, { windowId }));

  const [input, setInput] = useState(query);
  const [autocompleteQuery, setAutocompleteQuery] = useState('');

  useEffect(() => {
    setInput(query);
    setAutocompleteQuery('');
  }, [query]);

  const { data: autocompleteData } = useGetIiifContentAutocompleteQuery(
    { endpoint: autocompleteService?.id, query: autocompleteQuery },
    { skip: !autocompleteService?.id || !autocompleteQuery },
  );

  const suggestions = autocompleteData?.terms || [];

  const updateAutocomplete = useDebouncedCallback((value) => {
    setAutocompleteQuery(value);
  }, 500);

  /** */
  const handleChange = (event, value, reason) => {
    // For some reason the value gets reset to an empty value from the
    // useAutocomplete hook sometimes, we just ignore these cases
    if (reason === 'reset' && !value) {
      return;
    }
    setInput(value);

    if (value) {
      updateAutocomplete(value);
    } else {
      updateAutocomplete.cancel();
      setAutocompleteQuery('');
    }
  };

  /** */
  const triggerSearch = (nextQuery) => {
    if (!nextQuery || !searchService) return;
    updateAutocomplete.cancel();
    setAutocompleteQuery('');
    dispatch(
      actions.fetchSearch(windowId, companionWindowId, `${searchService.id}?${new URLSearchParams({ q: nextQuery })}`, nextQuery),
    );
  };

  /** */
  const submitSearch = (event) => {
    if (!input) return;

    if (event) {
      event.preventDefault();
    }

    triggerSearch(input);
  };

  /** */
  const selectItem = (_event, selectedItem) => {
    const match = selectedItem && getMatch(selectedItem);
    if (match) {
      setInput(match);
      triggerSearch(match);
    }
  };

  const id = `search-${companionWindowId}`;
  return (
    <>
      <StyledForm aria-label={t('searchTitle')} onSubmit={submitSearch}>
        <Autocomplete
          id={id}
          inputValue={input}
          options={suggestions}
          getOptionLabel={getMatch}
          isOptionEqualToValue={(option, value) =>
            deburr(getMatch(option).trim()).toLowerCase() === deburr(getMatch(value).trim()).toLowerCase()
          }
          noOptionsText=""
          onChange={selectItem}
          onInputChange={handleChange}
          freeSolo
          slotProps={{ popper: { disablePortal: true } }}
          disableClearable
          renderInput={(params) => (
            <TextField
              {...params}
              label={t('searchInputLabel')}
              variant="standard"
              slotProps={{
                ...params.slotProps,

                input: {
                  ...params.InputProps,
                  ...params.slotProps?.input,
                  endAdornment: (
                    <InputAdornment sx={{ position: 'relative' }} position="end">
                      <MiradorMenuButton aria-label={t('searchSubmitAria')} type="submit">
                        <SearchIcon />
                      </MiradorMenuButton>
                      {Boolean(searchIsFetching) && (
                        <CircularProgress
                          sx={{
                            left: '50%',
                            marginLeft: '-25px',
                            marginTop: '-25px',
                            position: 'absolute',
                            top: '50%',
                          }}
                          size={50}
                        />
                      )}
                    </InputAdornment>
                  ),
                },
              }}
            />
          )}
        />
      </StyledForm>
      <SearchPanelNavigation windowId={windowId} companionWindowId={companionWindowId} />
    </>
  );
}

SearchPanelControls.propTypes = {
  companionWindowId: PropTypes.string.isRequired,
  windowId: PropTypes.string.isRequired,
};
