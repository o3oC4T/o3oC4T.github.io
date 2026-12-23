// Build a single, offline, file:// preview of the same application as Pages.
import { build } from 'esbuild';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { theme } from '../docs/theme.js';

const read = (path) => readFileSync('docs/' + path, 'utf8');
const details = process.argv.includes('--details');
// Only the detail preview inserts the first chip on startup. Eject returns to the dock.
const autoInsert = details ? `<script>
  const archive = document.querySelector('.archive-page');
  const ready = new MutationObserver(() => {
    if (archive.dataset.homeIdle !== 'true') return;
    ready.disconnect();
    archive.querySelector('[data-select="0"]').click();
  });
  ready.observe(archive, {attributes:true, attributeFilter:['data-home-idle']});
</script>` : '';
const types = { '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const asset = (path) => {
  const file = path.split('?')[0];
  const media = types[extname(file)];
  if (!media) throw Error('Unexpected offline asset: ' + file);
  return 'data:' + media + ';base64,' + readFileSync('docs' + file, 'base64');
};
const cursors = Object.fromEntries(
  ['white', ...Object.keys(theme.colors)].map((color) => [color, asset('/assets/cursor-' + color + '.svg')]),
);
const result = await build({
  entryPoints: ['docs/app.js'],
  bundle: true,
  format: 'iife',
  minify: true,
  write: false,
  banner: { js: 'const offlineCursors=' + JSON.stringify(cursors) + ';' },
  plugins: [
    {
      name: 'inline-profile-assets',
      setup(builder) {
        builder.onLoad({ filter: /\/(app|touch-cursor|cursor-trail)\.js$/ }, ({ path }) => ({
          contents: readFileSync(path, 'utf8')
            .replaceAll('/assets/profile-cat.jpg', asset('/assets/profile-cat.jpg'))
            .replace(
              /\/assets\/cursor-\$\{([^}]+)\}\.svg\?v=[\w-]+/g,
              (_, code) => '${offlineCursors[' + code + ']}',
            ),
          loader: 'js',
        }));
      },
    },
  ],
});
const html = read('index.html')
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace(/<link rel="icon"[^>]*>/, () => '<link rel="icon" href="' + asset('/icon.svg') + '">')
  .replace(/<link rel="stylesheet" href="\/([^"?]+)[^"]*">/g, (_, path) => {
    const css = read(path).replace(
      /url\(['"]?(\/[^'")]+)['"]?\)/g,
      (_, file) => 'url("' + asset(file) + '")',
    );
    return '<style>' + css + '</style>';
  })
  .replace(/<script type="module"[^>]+><\/script>/, '')
  .replace(
    '</body>',
    () => autoInsert + '<script>' + result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script></body>',
  );
mkdirSync('test-results', { recursive: true });
const output = details ? 'test-results/C4T-Details.html' : 'test-results/C4T-Dock.html';
writeFileSync(output, html);
console.log(output);
