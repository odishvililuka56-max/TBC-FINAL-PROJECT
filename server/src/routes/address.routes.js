import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { mapPhotonAddresses } from '../utils/addressSearch.js';

const router = Router();
const TBILISI_BBOX = '44.5,41.5,45.2,42';

router.get('/search', asyncHandler(async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (query.length < 2 || query.length > 100) {
    throw new HttpError(400, 'მისამართის ძიება უნდა იყოს 2–100 სიმბოლოს ფარგლებში.');
  }

  const url = new URL('https://photon.komoot.io/api/');
  url.searchParams.set('q', query);
  url.searchParams.set('bbox', TBILISI_BBOX);
  url.searchParams.set('lat', '41.7151');
  url.searchParams.set('lon', '44.8271');
  url.searchParams.set('limit', '20');
  url.searchParams.set('lang', 'en');

  let response;
  let data;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'DevShop address search (OpenStreetMap Photon)',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      console.error('Address search provider returned an error.', { status: response.status });
      throw new HttpError(502, 'მისამართების საძიებო სერვისი დროებით მიუწვდომელია.');
    }
    data = await response.json();
    if (!data || !Array.isArray(data.features)) {
      console.error('Address search provider returned an invalid response.');
      throw new HttpError(502, 'მისამართების საძიებო სერვისმა არასწორი პასუხი დააბრუნა.');
    }
  } catch (error) {
    if (error instanceof HttpError) throw error;
    console.error('Address search provider request failed.', { name: error.name });
    throw new HttpError(502, 'მისამართების მოძიება ვერ მოხერხდა. სცადე ხელახლა.');
  }

  res.json({
    success: true,
    items: mapPhotonAddresses(data.features, { preferHouseNumbers: /\d/.test(query) }),
  });
}));

export default router;
