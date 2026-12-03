import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {uiDomFixture} from './ui-dom-fixture.mjs';
import {fixture} from './render-fixture.mjs';

const base = new URL('../dist/', import.meta.url);
const read = filename => readFileSync(new URL(filename, base), 'utf8');
const html = read('index.html');
const file = html.match(/data-app="(assets\/entry-app-[a-f0-9]+\.js)"/)[1];
const app = new vm.Script(read(file), {filename: file});

// Exercise the whole shipped app. The DOM fixture doesn't parse JavaScript
// or CSS, so feed it only the document markup. The separate entry tests
// exercise fetching and executing the bundle.
const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
async function visit(search, failFirst) {
  const hardware = fixture();
  hardware.control.linkSuccess = !failFirst;
  const document = uiDomFixture(markup);
  const $ = id => document.getElementById(id);
  const location = new URL('https://observatory.example/' + search);
  document.baseURI = location.href;
  document.body = document.querySelector('body');
  document.createElementNS = (_, tag) => document.createElement(tag);
  const proto = Object.getPrototypeOf(document);
  Object.defineProperty(proto, 'parentElement', {configurable: true, get() {return this.parentNode;}});
  Object.defineProperty(proto, 'max', {
    configurable: true, get() {return this.getAttribute('max') || '';},
    set(value) {this.setAttribute('max', value);}
  });
  // A retry uses a fresh canvas. Both the first canvas and its replacement
  // use the recording GL driver, with the real direct-renderer implementation.
  proto.getContext = hardware.canvas.getContext;
  let now = 0, serial = 0;
  const callbacks = new Map();
  function schedule(fn, delay, repeat = 0) {
    const id = ++serial;
    callbacks.set(id, {fn, at: now + delay, repeat});
    return id;
  }
  const cancel = id => callbacks.delete(id);
  async function advanceUntil(done) {
    for (let tick = 0; !done() && tick < 350; tick++) {
      const next = [...callbacks].sort((a,b) => a[1].at - b[1].at)[0];
      if (!next) break;
      const [id, event] = next;
      callbacks.delete(id);
      now = event.at;
      if (event.repeat) callbacks.set(id, {...event, at: now + event.repeat});
      event.fn();
      await new Promise(resolve => setImmediate(resolve));
    }
    assert(done(), 'Startup stalled at ' + $('sceneLoadStage').textContent + '. ' + $('errorText').textContent);
  }
  const errors = [];
  const scope = {
    document, location, Blob, URL, URLSearchParams, AbortController, structuredClone,
    console: {...console, error: (...args) => errors.push(args.join(' '))},
    devicePixelRatio: 1, innerWidth: 900, innerHeight: 650, navigator: {},
    performance: {now: () => now},
    history: {replaceState(_, __, url) {location.href = new URL(url, location).href;}},
    matchMedia: () => ({matches: false}), addEventListener() {}, removeEventListener() {},
    MutationObserver: class {observe() {} disconnect() {}},
    ResizeObserver: class {observe() {} disconnect() {}},
    requestAnimationFrame: fn => schedule(() => fn(now), 16), cancelAnimationFrame: cancel,
    setTimeout: (fn, ms = 0) => schedule(fn, ms), clearTimeout: cancel,
    setInterval: (fn, ms) => schedule(fn, ms, ms), clearInterval: cancel
  };
  scope.window = scope;
  app.runInNewContext(scope);
  assert(scope.__EH_APP_STARTED, 'App reached the end of its bootstrap');
  assert.equal($('atlasDialog').open, !search);
  if (!search) document.querySelector('[data-scene="disk"]').click();
  if (failFirst) {
    await advanceUntil(() => !$('renderError').hidden);
    assert(errors.some(e => e.includes('Recorded link failure')), errors.join('\n'));
    assert($('playPause').disabled);
    hardware.control.linkSuccess = true;
    $('retryRenderer').click();
  }
  await advanceUntil(() => !$('scene').classList.contains('scene-awaiting-frame') && !$('playPause').disabled);
  assert.equal(location.search, '?scene=disk');
  assert.equal(scope.observatory.renderer.sceneId, 'disk');
  assert.equal(scope.observatory.renderer.getState().sceneLoadState, 'ready');
  assert.equal(scope.observatory.renderer.getDiagnostics().backend, 'main-gpu');
  assert(hardware.draws > 0);
  if (!failFirst) assert.deepEqual(errors, []);
  scope.observatory.renderer.dispose();
}
await visit('', false);
await visit('?scene=disk', false);
await visit('?scene=disk', true);
console.log('PASS: the shipped app presents the first GPU scene from the gallery, its deep link and Retry after a failed shader link.');
