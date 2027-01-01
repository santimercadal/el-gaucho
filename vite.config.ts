import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { escribirGuardia } from './tools/guardia.ts';

/** Qué partes de Phaser entran. El código fuente de Phaser las consulta con `typeof NOMBRE`. */
const BANDERAS: Record<string, boolean> = {
  WEBGL_RENDERER: true, CANVAS_RENDERER: false, WEBGL_DEBUG: false, FEATURE_SOUND: false, PLUGIN_CAMERA3D: false, PLUGIN_FBINSTANT: false,
};

function podarPhaser(): Plugin {
  const patron = new RegExp(`typeof (${Object.keys(BANDERAS).join('|')})\\b`, 'g');
  return {
    name: 'podar-phaser',
    transform(codigo, id) {
      if (!/node_modules[\\/]phaser[\\/]src[\\/]/.test(id)) return null;
      return { code: codigo.replace(patron, (_, k: string) => String(BANDERAS[k])), map: null };
    },
  };
}

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "img-src 'self' blob: data:",
  "connect-src 'self' blob: data:", "manifest-src 'self'", "worker-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');

/** Solo en el build: el servidor de desarrollo de Vite necesita estilos en línea. */
function politicaDeContenido(): Plugin {
  return {
    name: 'politica-de-contenido',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
  };
}

/** Para jugar sin internet: va al final, cuando ya está todo lo que hay que guardar. */
function sinInternet(): Plugin {
  let salida = '';
  return {
    name: 'sin-internet',
    apply: 'build',
    configResolved: (c) => { salida = resolve(c.root, c.build.outDir); },
    closeBundle: () => escribirGuardia(salida),
  };
}

export default defineConfig({
  base: './',
  plugins: [podarPhaser(), politicaDeContenido(), sinInternet()],
  // Desarrollo y build usan el mismo Phaser recortado: lo que se prueba es lo que sale.
  resolve: { alias: { 'motor-phaser': fileURLToPath(new URL('./src/plataforma/motor.cjs', import.meta.url)) } },
  optimizeDeps: { include: ['motor-phaser'], rolldownOptions: { plugins: [podarPhaser()] } },
  build: { modulePreload: { polyfill: false }, chunkSizeWarningLimit: 1200 },
});
