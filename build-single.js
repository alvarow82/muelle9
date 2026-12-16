// Genera un único index.html autocontenido (three + peerjs + css + game incrustados)
const fs = require('fs');
const path = require('path');
const SRC = path.resolve(__dirname, 'src');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

const three = read('three.min.js');
const peer  = read('peerjs.min.js');
const css   = read('style.css');
const game  = read('game.js');
let html    = read('index.html');

// quita las referencias externas y las inyecta inline.
// IMPORTANTE: función de reemplazo para que $ en el código no se interprete como patrón.
html = html
  .replace('<link rel="stylesheet" href="./style.css">', () => '<style>\n'+css+'\n</style>')
  .replace('<script src="./three.min.js"></script>', () => '<script>\n'+three+'\n</script>')
  .replace('<script src="./peerjs.min.js"></script>', () => '<script>\n'+peer+'\n</script>')
  .replace('<script src="./game.js"></script>', () => '<script>\n'+game+'\n</script>');

// el archivo que se reparte no debe llevar NADA de Claude: quita los metadatos claude:*
html = html.replace(/[ \t]*<meta[^>]*name=["']claude:[^"']*["'][^>]*>\s*\n?/gi, '');

const out = path.resolve(__dirname, 'dist');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'Muelle9.html'), html);
console.log('Escrito dist/Muelle9.html  —  ' + (Buffer.byteLength(html)/1024).toFixed(0) + ' KB');
