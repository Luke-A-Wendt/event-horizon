// Runs only on the download page. Both large inputs are ordinary ZIPs that
// also serve as direct, independently extractable downloads.
(() => {
  const pack = JSON.parse(document.getElementById('archive-details').textContent);
  const button = document.getElementById('download');
  const save = document.getElementById('save');
  const bar = document.getElementById('progress');
  const status = document.getElementById('status');
  const parts = pack.files.map(file => ({...file, chunks: [], received: 0, blob: null}));
  const total = parts.reduce((n, part) => n + part.size, 0);
  const mib = bytes => (bytes / (1024 * 1024)).toFixed(1);

  function resetPart(part) {
    part.received = 0;
    part.chunks = [];
  }
  function report() {
    const received = parts.reduce((n, part) => n + part.received, 0);
    bar.value = received / total;
    status.textContent = 'Downloaded ' + mib(received) + ' of ' + mib(total) + ' MiB.';
  }
  async function transfer(part) {
    if (part.received === part.size) resetPart(part);
    const controller = new AbortController();
    let timeout;
    const armTimeout = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => controller.abort(), 45000);
    };
    try {
      armTimeout();
      const from = part.received;
      const headers = from ? {Range: 'bytes=' + from + '-'} : {};
      const res = await fetch(part.url, {headers, signal: controller.signal});
      if (!res.ok) {
        if (res.status === 416) resetPart(part);
        throw new Error('HTTP ' + res.status);
      }
      if (res.status === 206) {
        const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(res.headers.get('content-range') || '');
        if (!range || Number(range[1]) !== from || Number(range[3]) !== part.size) {
          resetPart(part);
          throw new Error('The partial response changed.');
        }
      } else if (from) {
        // Some static hosts always return the entire file.
        resetPart(part);
      }
      function receive(bytes) {
        if (part.received + bytes.byteLength > part.size) {
          resetPart(part);
          throw new Error('Unexpected download size.');
        }
        part.chunks.push(bytes);
        part.received += bytes.byteLength;
        armTimeout();
        report();
      }
      if (res.body?.getReader) {
        const reader = res.body.getReader();
        try {
          for (;;) {
            const {value, done} = await reader.read();
            if (done) break;
            receive(value);
          }
        } finally {
          reader.releaseLock();
        }
      } else {
        receive(new Uint8Array(await res.arrayBuffer()));
      }
      if (part.received !== part.size) throw new Error('Incomplete download.');
      const blob = new Blob(part.chunks);
      if (globalThis.crypto?.subtle) {
        const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
        const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
        if (hex !== part.sha256) {
          resetPart(part);
          throw new Error('The release files changed.');
        }
      }
      part.blob = blob;
      part.chunks = [];
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }
  async function load(part) {
    if (part.blob) return;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        await transfer(part);
        return;
      } catch (error) {
        if (attempt === 2 || navigator.onLine === false) throw error;
        status.textContent = 'Connection interrupted. Resuming the download…';
        await new Promise(done => setTimeout(done, 500 * (attempt + 1)));
      }
    }
  }
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    bar.hidden = false;
    report();
    try {
      // Take each split ZIP's unchanged local file records, followed by the
      // already-built central directory for the combined ZIP. No compression.
      for (const part of parts) await load(part);
      const archive = new Blob(parts.map(p => p.blob.slice(0, p.take)), {type: 'application/zip'});
      save.href = URL.createObjectURL(archive);
      save.download = pack.name;
      save.hidden = false;
      button.hidden = true;
      status.textContent = 'ZIP ready. If the download doesn’t start, select Save full project ZIP.';
      save.click();
    } catch {
      button.disabled = false;
      button.textContent = 'Resume ZIP download';
      status.textContent = 'Download interrupted. Resume here or use the direct downloads below.';
    }
  });
  if (new URLSearchParams(location.search).get('full') === '1') button.click();
})();
