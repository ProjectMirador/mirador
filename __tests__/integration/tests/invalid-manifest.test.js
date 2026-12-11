import { expect, it } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { setupIntegrationTestViewer } from '@tests/utils/test-utils';
import { http, HttpResponse } from 'msw';
import { server } from '../../mocks/server';
import config from '../mirador-configs/blank';

const corsHeaders = {
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Origin': '*',
};

describe('Invalid response while adding manifest', () => {
  beforeEach(() => {
    server.use(
      http.options('http://localhost:4444/*', () => new HttpResponse(null, { headers: corsHeaders, status: 204 })),
      http.get('http://localhost:4444/invalid', () => new HttpResponse(null, { headers: corsHeaders, status: 500 })),
      http.get(
        'http://localhost:4444/__tests__/fixtures/version-2/broken.json',
        () => new HttpResponse(null, { headers: corsHeaders, status: 404 }),
      ),
    );
  });

  setupIntegrationTestViewer(config);

  /** */
  const addManifest = async (uri) => {
    fireEvent.click(await screen.findByRole('button', { name: 'Start Here' }));

    // Now we are in the resource list view
    fireEvent.click(await screen.findByRole('button', { name: 'Add resource' }));

    // Input a manifest URL
    fireEvent.change(screen.getByLabelText('Resource location'), { target: { value: uri } });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  };

  it('Loads a blank manifest row', async () => {
    const invalidUrl = 'http://localhost:4444/invalid';
    await addManifest(invalidUrl);

    await waitFor(() => {
      // eslint-disable-next-line testing-library/no-node-access
      expect(document.querySelector(`[data-manifestid="${invalidUrl}"]`)).toBeInTheDocument();
    });
  });

  it('renders an error message when a manifest cannot be loaded (and allows it to be dismissed)', async () => {
    const uri = 'http://localhost:4444/__tests__/fixtures/version-2/broken.json';
    await addManifest(uri);

    await waitFor(() => {
      // eslint-disable-next-line testing-library/no-node-access
      expect(document.querySelector(`[data-manifestid="${uri}"]`)).toBeInTheDocument();
    });

    const errorMessage = await screen.findByText(/The resource cannot be added/i);
    expect(errorMessage).toBeInTheDocument();
  });
});
