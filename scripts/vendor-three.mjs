// GitHub Pages serves this subset directly, without a package CDN or runtime import map.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    export {
      WebGLRenderer, Scene, Group, PerspectiveCamera, Vector2, Vector3, Color, Raycaster,
      Mesh, MeshBasicMaterial, ShaderMaterial, CanvasTexture, SRGBColorSpace,
      BoxGeometry, PlaneGeometry, Shape, ShapeGeometry, ExtrudeGeometry, CylinderGeometry,
      AdditiveBlending, DoubleSide
    } from 'three';
    export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
  `,
  },
  outfile: 'docs/assets/three.js',
  write: false,
  format: 'esm',
  minify: true,
  bundle: true,
  banner: { js: '/*! Three.js\n' + license + '*/' },
});
// Some embedded shader lines include trailing tabs or spaces.
const [bundle] = outputFiles;
await writeFile(bundle.path, bundle.text.replace(/[ \t]+$/gm, ''));
