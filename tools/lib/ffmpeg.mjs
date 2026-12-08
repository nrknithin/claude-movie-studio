// ffmpeg helpers shared by tools/mix.mjs and tools/compose.mjs. Zero dependencies.
import { spawnSync } from 'node:child_process';

// Filter graph from a file: ffmpeg >= 7.1 reads it with "-/filter_complex <file>" (and ffmpeg 8+ dropped -filter_complex_script);
// older ffmpeg (e.g. 6.1 on Ubuntu 24.04) only knows "-filter_complex_script <file>". Git builds ("N-...") count as new.
let cached = null;
export function ffmpegVersion() {
  if (cached) return cached;
  const out = spawnSync('ffmpeg', ['-hide_banner', '-version'], { encoding: 'utf8' }).stdout || '';
  const v = /ffmpeg version n?(\d+)\.(\d+)/.exec(out);
  cached = v ? { major: +v[1], minor: +v[2], text: `${v[1]}.${v[2]}` } : { major: 99, minor: 0, text: 'unknown (assumed new)' };
  return cached;
}
export function filterScriptArgs(file) {
  const v = ffmpegVersion();
  return v.major > 7 || (v.major === 7 && v.minor >= 1) ? ['-/filter_complex', file] : ['-filter_complex_script', file];
}
