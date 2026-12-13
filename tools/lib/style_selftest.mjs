// Selftest of tools/capture_style.mjs: three tiny synthetic "reference reels" built with ffmpeg (no real reel is ever used)
// with known cut times, grades, camera moves and one caption, measured through the same code path as a real capture.
//   A  cold  : 6 shots x 2 s, dark blue noise              (pace 25 cuts/min, ASL 2.0, cold dark grade, no caption)
//   B  moves : 3 shots x 3 s on neutral noise: static, push in, pan right; caption at y 0.78; transcript with one cut on a
//              word start and one inside a word
//   C  warm  : 3 shots x 4 s, warm noise                    (10 cuts/min, ASL 4.0, warm grade)
// The core path is always asserted. The opencv path is asserted when the numpy/opencv venv exists and reported as SKIPPED
// (with how to build it) when it does not; it is never silently dropped.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT } from './manifest_lib.mjs';
import { K, MOTION_GROUPS } from './style.mjs';

const W = 360, H = 640, FPS = 25;
const FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'];

function ff(args) {
  const o = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { encoding: 'utf8' });
  if (o.status !== 0) throw new Error(`ffmpeg ${args.slice(0, 6).join(' ')} ...: ${(o.stderr || '').trim().split('\n').pop()}`);
}
// a noise texture (blocks of blk px) whose mean colour is `base` (0..255 per channel); lo..hi = noise range as a factor of the base
function texture(file, seed, base, w, h, lo, hi, blk = 3) {
  const k = base.map((b) => (b / 128).toFixed(4));
  ff(['-f', 'lavfi', '-i', `nullsrc=s=${Math.ceil(w / blk)}x${Math.ceil(h / blk)}:d=1,format=gray,geq=lum='128*(${lo}+(${hi}-${lo})*(st(0,sin(X*12.9898+Y*78.233+${seed}*37.719)*43758.5453)-floor(ld(0))))'`, '-frames:v', '1',
    '-vf', `scale=${w}:${h}:flags=${blk >= 12 ? 'bicubic' : 'neighbor'},format=rgb24,colorchannelmixer=rr=${k[0]}:gg=${k[1]}:bb=${k[2]}`, file]);
}
function shot(tex, out, secs, vf) {
  ff(['-loop', '1', '-framerate', String(FPS), '-t', String(secs), '-i', tex, '-vf', `${vf},format=yuv420p`, '-c:v', 'libx264', '-crf', '14', '-g', '25', '-pix_fmt', 'yuv420p', '-an', out]);
}
function concat(parts, out, dir, extraVf = null) {
  const list = join(dir, `${out}.txt`); writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
  ff(['-f', 'concat', '-safe', '0', '-i', list, ...(extraVf ? ['-vf', extraVf, '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p'] : ['-c', 'copy']), join(dir, out)]);
}

export function buildFixtures(dir) {
  const crop = (x) => `crop=${W}:${H}:${x}:0`;
  // A cold dark
  const a = [0, 1, 2, 3, 4, 5].map((i) => { const t = join(dir, `a${i}.png`); texture(t, 10 + i, [40, 70, 110], W, H, 0, 2); const o = join(dir, `a${i}.mp4`); shot(t, o, 2, crop(0)); return o; });
  concat(a, 'ref-cold.mp4', dir);
  // C warm
  const c = [0, 1, 2].map((i) => { const t = join(dir, `c${i}.png`); texture(t, 30 + i, [158, 115, 64], W, H, 0.5, 1.5); const o = join(dir, `c${i}.mp4`); shot(t, o, 4, crop(0)); return o; });
  concat(c, 'ref-warm.mp4', dir);
  // B moves: static, pan right (the crop window moves right, content left), push in; captioned
  const t0 = join(dir, 'b0.png'), t1 = join(dir, 'b1.png'), t2 = join(dir, 'b2.png');
  texture(t0, 50, [128, 128, 128], W, H, 0.1, 1.6, 20); texture(t1, 51, [128, 128, 128], 1000, H, 0.1, 1.6, 20); texture(t2, 52, [128, 128, 128], W, H, 0.1, 1.6, 20);
  const font = FONTS.find((f) => existsSync(f));
  const cap = font ? `,drawtext=fontfile='${font.replace(/:/g, '\\:')}':text='THE DOOR OPENED':fontsize=34:fontcolor=white:borderw=3:bordercolor=black:x=(w-text_w)/2:y=${Math.round(H * 0.78)}-text_h/2` : '';
  // order matters for the test only: a fast pan over fine noise decorrelates its own frames, which lowers the scene score of
  // the cut after it (documented limitation in design.md), so the pan is the last shot
  const b = [[t0, crop(100)], [t2, `scale=${W * 4}:${H * 4}:flags=bicubic,zoompan=z='1+0.0024*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${W}x${H}:fps=${FPS}`], [t1, `crop=${W}:${H}:'100+40*t':0`]]
    .map(([t, vf], i) => { const o = join(dir, `b${i}.mp4`); shot(t, o, 3, vf + cap); return o; });
  concat(b, 'ref-moves.mp4', dir);
  writeFileSync(join(dir, 'ref-moves.words.json'), JSON.stringify([{ start: 0.2, end: 0.8, word: 'the' }, { start: 3.0, end: 3.5, word: 'door' }, { start: 5.6, end: 6.4, word: 'opened' }]));
  return { cold: join(dir, 'ref-cold.mp4'), moves: join(dir, 'ref-moves.mp4'), warm: join(dir, 'ref-warm.mp4'), words: join(dir, 'ref-moves.words.json'), caption: !!font };
}

export async function selftest({ keep, pythonStatus, captureRefs, buildStyle }) {
  const dir = mkdtempSync(join(tmpdir(), 'style-selftest-'));
  let bad = 0;
  const check = (name, ok, detail) => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(44)} ${detail}`); };
  const near = (name, got, want, tol) => check(name, got != null && Math.abs(got - want) <= tol, `${got} (want ${want} +-${tol})`);
  try {
    const fx = buildFixtures(dir);
    const py = pythonStatus();
    for (const engine of ['core', 'opencv']) {
      if (engine === 'opencv' && !py.ok) { console.log(`SKIP opencv path: ${py.why}`); continue; }
      console.log(`--- ${engine} path${engine === 'opencv' ? ` (numpy/opencv ${py.versions})` : ' (ffmpeg + Node)'}`);
      const { refs, python } = captureRefs([fx.cold, fx.moves, fx.warm], { transcripts: ['-', fx.words, '-'], usePython: engine === 'opencv' });
      const [cold, moves, warm] = refs;
      near('cold: cuts/min', cold.pace.cuts_per_min, 25, 1.5); near('cold: ASL s', cold.pace.asl_s, 2.0, 0.1); check('cold: 5 cuts', cold.cuts.length === 5, cold.cuts.join(','));
      near('moves: cuts/min', moves.pace.cuts_per_min, 13.33, 1.0); near('moves: first cut s', moves.cuts[0], 3.0, 0.1);
      near('warm: cuts/min', warm.pace.cuts_per_min, 10, 1.0); near('warm: ASL s', warm.pace.asl_s, 4.0, 0.2);
      near('cold: luma mean', cold.grade.luma_mean, 0.2126 * 40 + 0.7152 * 70 + 0.0722 * 110, 8);
      check('cold: cold + dark', cold.grade.warmth < -0.3 && cold.grade.luma_mean < 80, `warmth ${cold.grade.warmth}`);
      near('cold: warmth', cold.grade.warmth, (40 - 110) / 150, 0.08);
      near('warm: warmth', warm.grade.warmth, (158 - 64) / 222, 0.08);
      near('warm: luma mean', warm.grade.luma_mean, 0.2126 * 158 + 0.7152 * 115 + 0.0722 * 64, 8);
      near('warm: saturation', warm.grade.saturation, (158 - 64) / 158, 0.08);
      check('warm brighter and warmer than cold', warm.grade.luma_mean > cold.grade.luma_mean + 30 && warm.grade.warmth > cold.grade.warmth + 0.5, '');
      const cls = moves.camera.shots.map((s) => s.class);
      check('moves: static / push / pan_right', cls[0] === 'static' && cls[1] === 'push' && cls[2] === 'pan_right', cls.join(' / '));
      check('cold: all static', cold.camera.shots.every((s) => s.class === 'static'), cold.camera.shots.map((s) => s.class).join(','));
      if (fx.caption) { near('moves: caption y frac', moves.caption.y_frac, 0.78, 0.04); check('cold: no caption', !cold.caption.found, JSON.stringify(cold.caption.found)); check('moves: caption below the must-read line', moves.caption.found && !moves.caption.above_must_read_line, `y ${moves.caption.y_1920}/1920 vs ${K.CAP_MUST_READ_Y}`); }
      else console.log('SKIP caption: no bold font found on this machine');
      const cow = moves.cuts_on_words;
      near('moves: cuts on a word boundary', cow?.on_word_boundary, 0.5, 0.01); near('moves: cuts inside a word', cow?.inside_word, 0.5, 0.01); check('cold: no transcript -> null', cold.cuts_on_words === null, '');
      if (engine === 'opencv') check('opencv: grain + palette present', refs.every((r) => r.fine && r.fine.grain != null && r.fine.palette?.length === 5), JSON.stringify(refs.map((r) => r.fine?.error || r.fine?.grain?.toFixed(4))));
      const style = buildStyle(`selftest-${engine}`, refs, python);
      near('style: pooled cuts/min', style.pace.cuts_per_min, 9 / 33 * 60, 1.0); check('style: 12 shots', style.pace.shots === 12, String(style.pace.shots));
      check('style: look defaults valid', style.look_defaults.exposure > 0 && style.look_defaults.grade.temperature >= -1, JSON.stringify(style.look_defaults.grade));
      check('style: shares sum to 1', Math.abs(MOTION_GROUPS.reduce((a, g) => a + style.camera.by_shots[g], 0) - 1) < 0.02, '');
    }
    // CLI round trip into a temp styles dir and a temp film: capture, show, use --write, check
    const sd = join(dir, 'styles'), film = join(dir, 'film');
    mkdirSync(join(film, 'direction'), { recursive: true }); writeFileSync(join(film, 'production-manifest.json'), '{}');
    const cli = (args, expect = 0) => { const o = spawnSync(process.execPath, [join(ROOT, 'tools', 'capture_style.mjs'), ...args, '--styles-dir', sd], { encoding: 'utf8', env: process.env }); check(`cli ${args[0]} ${args[1] || ''}`.slice(0, 44), o.status === expect, `exit ${o.status}${o.status !== expect ? ' ' + (o.stderr || o.stdout).trim().split('\n').pop() : ''}`); return o.stdout + o.stderr; };
    const out = cli(['capture', 'selftest', fx.cold, fx.moves, fx.warm, '--film', film, '--transcript', `-,${fx.words},-`]);
    check('cli capture: analysis copies in film/reference', existsSync(join(film, 'reference', 'ref-cold.mp4')), '');
    check('cli capture: names the engine', /opencv: /.test(out), out.split('\n').find((l) => /engines/.test(l)) || '');
    cli(['capture', 'selftest', fx.cold, fx.moves, fx.warm], 2); cli(['capture', 'one', fx.cold], 2);
    cli(['show', 'selftest']); cli(['list']);
    const used = cli(['use', film, 'selftest', '--write']);
    check('cli use: Style row printed', /^\| Style \| selftest /m.test(used), '');
    writeFileSync(join(film, 'direction', 'director-card.md'), `# card\n\n| Item | Value |\n|---|---|\n${/^\| Style .*$/m.exec(used)[0]}\n`);
    cli(['check', film]);
    writeFileSync(join(film, 'direction', 'director-card.md'), '# card\n\n| Item | Value |\n|---|---|\n| Look | x |\n');
    check('cli check: card without a Style row fails', /no "\| Style \| selftest/.test(cli(['check', film], 1)), '');
  } finally { if (!keep) rmSync(dir, { recursive: true, force: true }); else console.log(`kept ${dir}`); }
  console.log(bad ? `capture_style selftest: ${bad} check(s) FAILED` : 'capture_style selftest: all checks ok');
  return bad ? 1 : 0;
}
