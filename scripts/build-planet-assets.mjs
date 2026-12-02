import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

// Only the hosted page and its renderer worker install this transport. The
// portable build keeps the original NASA JPEG bytes in its single HTML file.
async function loadSurfaceBlob(url, signal) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const request = new AbortController();
    const cancel = () => request.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, {once: true});
    const timeout = setTimeout(cancel, 12000);
    let permanentFailure = false;
    try {
      const response = await fetch(url, {signal: request.signal, cache: attempt ? 'reload' : 'force-cache'});
      if (!response.ok) {
        permanentFailure = response.status >= 400 && response.status < 500 && response.status !== 408 && response.status !== 429;
        throw new Error('Surface image returned HTTP ' + response.status);
      }
      return await response.blob();
    } catch (error) {
      if (attempt || signal?.aborted || permanentFailure) throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  }
}

// Resolve in the page before transferring the small manifest to a Blob worker.
// The extracted root index supports file:// through the offline data script.
function surfaceLocations(atlas, maps, meta) {
  if (!/^https?:$/.test(globalThis.location?.protocol || '')) {
    return globalThis.__EVENT_HORIZON_PLANET_DATA || (globalThis.__EVENT_HORIZON_PLANET_DATA = {atlas: '', maps: {}, meta: {}});
  }
  const base = new URL((globalThis.__EVENT_HORIZON_ASSET_BASE || '') + 'assets/', document.baseURI);
  const image = name => new URL(name, base).href;
  return {atlas: image(atlas), maps: Object.fromEntries(Object.entries(maps).map(([id, name]) => [id, image(name)])), meta};
}

export async function buildPlanetAssets(source, planetData) {
  const maps = {};
  let atlas;
  const files = await Promise.all(Object.entries({atlas: planetData.atlas, ...planetData.maps}).map(async ([id, uri]) => {
    if (!uri.startsWith('data:image/jpeg;base64,')) throw new Error('Invalid planetary JPEG: ' + id);
    const bytes = Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    const name = 'entry-surface-' + hash + '.jpg';
    if (id === 'atlas') atlas = name;
    else maps[id] = name;
    await writeFile(path.join(source, 'assets', name), bytes);
    return name;
  }));
  const args = [atlas, maps, planetData.meta].map(value => JSON.stringify(value)).join(',');
  return {
    files,
    hostedDataExpression: '(' + surfaceLocations.toString() + ')(' + args + ')',
    hostedDecodeSetup: 'globalThis.__EVENT_HORIZON_SURFACE_BLOB = ' + loadSurfaceBlob.toString() + ';'
  };
}
