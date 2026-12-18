// Browser frames for scripts/held_beat_check.py --source (machine pass 2026-10-26).
//
// The camera-solved held-beat measure ran only on the delivered master, so a beat whose objects
// are statues was named after a 20 minute render, and on 10-22, 10-24, 10-25 and 10-26 the panel
// named it first. Every input to that measure except the pixels is known before the render: the
// strip windows come from the board and the VO clock (build_evidence.conformed_moves). This
// renders exactly those frames in the same Chrome that renders the film, using the same bundle
// and seek path as label_footprint_probe.cjs, and writes one PNG per requested frame. The
// production source is not instrumented or changed.
//
//   node scripts/held_beat_probe.cjs <options.json> <outdir>
//   node scripts/held_beat_probe.cjs --self-test
//   options: {source, props, frames: [int...], component?, maskType?}
// maskType also writes m<frame>.png, the frame with text and its plates hidden (2026-11-26).
// Exits 1 naming the frame and the exception when the film throws while rendering (2026-11-22).
// Also writes <outdir>/figures.json: {frame: [{id, x, y, w, h, opacity}]} for every visible element
// carrying data-figure (lib <IdleFigure>), measured in frame pixels (machine pass 2026-11-19).
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const {createRequire} = require('module');
const engine = path.resolve(__dirname, '../video-engine'), req = createRequire(path.join(engine, 'package.json'));

async function run(options, outdir) {
  const source = fs.realpathSync(options.source), props = JSON.parse(fs.readFileSync(options.props, 'utf8'));
  const raw = fs.readFileSync(source, 'utf8');
  const exported = options.component || raw.match(/export\s+const\s+(Ep\w+)\s*:/)?.[1];
  if (!exported) throw new Error('No unambiguous episode export; pass component');
  if (!Array.isArray(props.scenes) || !props.scenes.length) throw new Error('Props need scene ranges');
  const total = props.scenes.at(-1).from + props.scenes.at(-1).dur;
  const frames = [...new Set((options.frames || []).map((f) => Math.max(0, Math.min(total - 1, Math.round(f)))))].sort((a, b) => a - b);
  if (!frames.length) throw new Error('No frames requested');
  fs.mkdirSync(outdir, {recursive: true});
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-held-beat-'));
  let browser, server;
  try {
    const entry = path.join(temporary, 'entry.tsx');
    fs.writeFileSync(entry, `import React from "react";
import {registerRoot,Composition} from "remotion";
import {${exported} as Film} from ${JSON.stringify(source)};
class Caught extends React.Component<any, {e: any}> {
  state = {e: null};
  static getDerivedStateFromError(e: any) { return {e}; }
  componentDidCatch(e: any) { (window as any).__heldBeatError = String((e && (e.stack || e.message)) || e); }
  render() { return this.state.e ? null : this.props.children; }
}
const Probed = (p: any) => <Caught><Film {...p}/></Caught>;
registerRoot(()=> <Composition id="HeldBeat" component={Probed} width={1080} height={1920} fps={30} durationInFrames={${total}} defaultProps={${JSON.stringify(props)}}/>);`);
    const {bundle} = req('@remotion/bundler');
    const folder = await bundle({entryPoint: entry, rootDir: engine, outDir: path.join(temporary, 'bundle'), publicDir: path.join(engine, 'public')});
    server = http.createServer((request, response) => {
      const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      const file = path.resolve(folder, '.' + (pathname === '/' ? '/index.html' : pathname));
      if (!file.startsWith(folder + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404); response.end(); return; }
      const mime = {'.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.json': 'application/json'}[path.extname(file)] || 'application/octet-stream';
      response.writeHead(200, {'Content-Type': mime}); fs.createReadStream(file).pipe(response);
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}`;
    const {openBrowser, renderStill} = req('@remotion/renderer');
    browser = await openBrowser('chrome', {logLevel: 'error'});
    let page, closePage;
    const newPage = browser.newPage.bind(browser);
    browser.newPage = async function (args) { page = await newPage(args); closePage = page.close.bind(page); page.close = async () => {}; return page; };
    await renderStill({serveUrl: url, composition: {id: 'HeldBeat', width: 1080, height: 1920, fps: 30, durationInFrames: total, props, defaultProps: props},
      inputProps: props, frame: frames[0], puppeteerInstance: browser, logLevel: 'error', imageFormat: 'png'});
    browser.newPage = newPage;
    const dist = path.dirname(req.resolve('@remotion/renderer'));
    const {seekToFrame} = require(path.join(dist, 'seek-to-frame.js'));
    const {screenshot} = require(path.join(dist, 'puppeteer-screenshot.js'));
    let n = 0;
    const figures = {};
    for (const frame of frames) {
      await seekToFrame({frame, page, composition: 'HeldBeat', timeoutInMilliseconds: 30000, logLevel: 'error', indent: false, attempt: 0});
      await page.evaluate(() => document.fonts.ready.then(() => true));
      // A render-time throw (lib/cropsafe's CROP-UNSAFE, a bad prop) unmounts the film, and every
      // frame from there screenshots BLANK, so held_plan and top_band read 'empty' instead of the
      // exception (machine pass 2026-11-22, queue crop-guard-crash-reads-as-empty: Ep1122 read 87 to
      // 90 percent low-information after 89 s). The entry's error boundary records it; fail with it.
      const thrown = await page.evaluate(() => window.__heldBeatError || null);
      if (thrown) throw new Error(`the film threw while rendering frame ${frame} (${(frame / 30).toFixed(2)} s), so this ` +
        `and every later frame would screenshot blank and read as empty. Fix the throw first: ${String(thrown).slice(0, 800)}`);
      await screenshot({page, type: 'png', path: path.join(outdir, `f${String(frame).padStart(5, '0')}.png`),
        omitBackground: false, width: 1080, height: 1920, scale: 1});
      // TYPE-MASKED twin (machine pass 2026-11-26, queue board-action-carried-by-plate): the same frame with
      // every <text> hidden, and the plate it sits on (its nearest <g> holding a <rect> child, under a quarter
      // of the frame). A plate fading in repaints 30 percent of a strip (Ep1126 S7, 41.8 s) while the doors
      // the board promises never swing, so held_beat_check measures the masked pair too. Restored after.
      if (options.maskType) {
        const hidden = await page.evaluate(() => {
          const els = new Set();
          for (const t of Array.from(document.querySelectorAll('svg text'))) {
            els.add(t);
            for (let g = t.parentElement, d = 0; g && d < 4 && g.tagName.toLowerCase() !== 'svg'; g = g.parentElement, d++) {
              if (g.tagName.toLowerCase() !== 'g') continue;
              const r = g.getBoundingClientRect();
              if (r.width * r.height > 0.25 * 1080 * 1920) break;
              if (Array.from(g.children).some((c) => c.tagName.toLowerCase() === 'rect')) { els.add(g); break; }
            }
          }
          const list = Array.from(els);
          window.__typeMask = list.map((el) => [el, el.style.visibility]);
          list.forEach((el) => { el.style.visibility = 'hidden'; });
          return list.length;
        });
        await screenshot({page, type: 'png', path: path.join(outdir, `m${String(frame).padStart(5, '0')}.png`),
          omitBackground: false, width: 1080, height: 1920, scale: 1});
        await page.evaluate(() => { (window.__typeMask || []).forEach(([el, v]) => { el.style.visibility = v; }); window.__typeMask = null; });
        if (!hidden) fs.writeFileSync(path.join(outdir, `m${String(frame).padStart(5, '0')}.none`), '');
      }
      // Every <IdleFigure> carries data-figure (machine pass 2026-11-19, queue: hero scale): record its
      // projected box, which carries the Frame camera, so held_beat_check can report how tall the
      // figures are drawn on each strip. The page renders the composition at 1080x1920, scale 1.
      figures[frame] = await page.evaluate(() => Array.from(document.querySelectorAll('[data-figure]')).map((el) => {
        const r = el.getBoundingClientRect();
        let op = 1;
        for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.display === 'none' || cs.visibility === 'hidden') op = 0;
          op *= parseFloat(cs.opacity || '1');
        }
        // data-pose (2026-12-18): the head's rest and posed points in the parent's px, mapped to frame px through
        // the parent's screen matrix (camera included), kept as the posed-minus-rest offset so the camera cancels.
        let pose = null;
        const pa = (el.getAttribute('data-pose') || '').split(' ').map(Number);
        const m = el.parentElement && el.parentElement.getScreenCTM ? el.parentElement.getScreenCTM() : null;
        if (pa.length === 4 && pa.every(Number.isFinite) && m) {
          const at = (x, y) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
          const [rx, ry] = at(pa[0], pa[1]), [hx, hy] = at(pa[2], pa[3]);
          pose = {ox: Math.round((hx - rx) * 100) / 100, oy: Math.round((hy - ry) * 100) / 100, sx: Math.round((hx) * 10) / 10, sy: Math.round(hy * 10) / 10};
        }
        return {id: el.getAttribute('data-figure'), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), opacity: Math.round(op * 100) / 100, pose};
      }).filter((b) => b.w > 2 && b.h > 2 && b.opacity > 0.05 && b.x < 1080 && b.x + b.w > 0 && b.y < 1920 && b.y + b.h > 0));
      if (++n % 40 === 0) process.stderr.write(`held beat probe ${n}/${frames.length} frames\n`);
    }
    await closePage();
    fs.writeFileSync(path.join(outdir, 'figures.json'), JSON.stringify(figures));
    return {version: 1, source, frames, total};
  } finally {
    if (browser) await browser.close({silent: true});
    if (server) await new Promise((resolve) => server.close(resolve));
    fs.rmSync(temporary, {recursive: true, force: true});
  }
}
async function selfTest() {
  // A film that throws CROP-UNSAFE from frame 10 must fail at frame 20, not screenshot blank.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'held-beat-selftest-'));
  try {
    fs.writeFileSync(path.join(dir, 'EpCrash.tsx'), `import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
export const EpCrash: React.FC<{scenes: any[]}> = () => {
  const f = useCurrentFrame();
  if (f >= 10) throw new Error('CROP-UNSAFE: "TEST" is authored at y 470..520');
  return <AbsoluteFill style={{backgroundColor: '#c33'}} />;
};
`);
    fs.writeFileSync(path.join(dir, 'props.json'), JSON.stringify({scenes: [{from: 0, dur: 30}]}));
    let message = '';
    try { await run({source: path.join(dir, 'EpCrash.tsx'), props: path.join(dir, 'props.json'), frames: [2, 20]}, path.join(dir, 'out')); }
    catch (error) { message = String(error.message); }
    const ok = /frame 20/.test(message) && /CROP-UNSAFE/.test(message) && fs.existsSync(path.join(dir, 'out', 'f00002.png'));
    process.stdout.write(`held_beat_probe self-test: ${ok ? 'PASS' : 'FAIL'}${ok ? '' : ' (' + (message || 'no error raised') + ')'}\n`);
    return ok;
  } finally { fs.rmSync(dir, {recursive: true, force: true}); }
}
if (require.main === module && process.argv[2] === '--self-test') selfTest().then((ok) => { process.exitCode = ok ? 0 : 1; });
else if (require.main === module) run(JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), process.argv[3])
  .then((data) => process.stdout.write(JSON.stringify(data) + '\n'))
  .catch((error) => { process.stderr.write(error.stack + '\n'); process.exitCode = 1; });
module.exports = {run};
