// nạp HiGHS (bản nhúng của công cụ HUCE) trong node để kiểm thử
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = async function loadHighs() {
  const ctx = { window: {}, globalThis: null, console, WebAssembly, setTimeout, clearTimeout, TextDecoder, TextEncoder, performance };
  ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../vendor/highs-wasm.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../vendor/highs-loader.js'), 'utf8'), ctx);
  const b = Buffer.from(ctx.window.HIGHS_WASM_B64, 'base64');
  return ctx.window.HighsModule({ instantiateWasm: (imports, cb) => { WebAssembly.instantiate(b, imports).then(r => cb(r.instance)); return {}; } });
};
if (require.main === module) module.exports().then(H => { const r = H.solve('Maximize\n obj: x + 2 y\nSubject To\n c1: x + y <= 1\nBinary\n x\n y\nEnd', { output_flag: false }); console.log(r.Status, r.ObjectiveValue, r.Columns.y.Primal); });
