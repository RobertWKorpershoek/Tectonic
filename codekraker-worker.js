importScripts('codekraker-words.js', 'codekraker-engine.js');
onmessage = e => { const { diff, seed } = e.data; postMessage({ p: generate(diff, seed) }); };
