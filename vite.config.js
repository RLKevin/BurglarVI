import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { poster } from './model.js';

// Precache the exact published bundle, including Vite's content-hashed chunks.
function offlineShell() {
  return {
    name: 'leonida-offline-shell',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).sort();
      const hash = createHash('sha256');
      for (const name of files) {
        const item = bundle[name];
        hash.update(name).update(item.type === 'chunk' ? item.code : item.source);
      }
      // Vite emits transformed HTML later in the build pipeline.
      if (!files.includes('index.html')) files.push('index.html');
      hash.update(readFileSync('index.html'));
      for (const name of readdirSync('public').sort()) {
        if (name.startsWith('.')) continue;
        files.push(name);
        hash.update(name).update(readFileSync(`public/${name}`));
      }
      const template = readFileSync('worker.js', 'utf8').replace('__POSTER_URL__',poster);
      const version = hash.update(template).digest('hex').slice(0, 16);
      this.emitFile({ type:'asset', fileName:'sw.js', source:template
        .replace('__BUILD_ID__', version).replace('__FILES__', JSON.stringify(files)) });
    }
  };
}
export default defineConfig({ base:'./', plugins:[svelte(), offlineShell()] });
