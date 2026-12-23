// A working edit for review, with zero-based frames and exclusive out points.
// Keep millisecond caption boundaries independent of video frame rounding.
const pad = (v,width=2)=>String(v).padStart(width,'0');
const stamp = ms=>pad(Math.floor(ms/3600000))+':'+pad(Math.floor(ms/60000)%60)+':'+
  pad(Math.floor(ms/1000)%60)+','+pad(ms%1000,3);

export function timingFiles(listening, fps) {
  if (!listening || !Number.isFinite(fps) || fps<=0) throw Error('A rehearsal and positive fps are required');
  if (listening.errors.length) throw Error(listening.errors.join('\n'));
  const files = new Map();
  const frame = t=>Math.round(t*fps);
  for (const p of listening.sections) {
    if (!Number.isInteger(p.part) || p.part<1 || files.has('part'+p.part+'.edit.json'))
      throw Error('Invalid or duplicate part number');
    const captions = [];
    const shots = p.shots.map(s=>{
      const start=frame(s.rehearsalStart), end=frame(s.end);
      if (end<=start) throw Error('No picture frames for '+s.id);
      const cues=s.cues.map(c=>{
        const startMs=Math.round(c.start*1000), endMs=Math.round(c.end*1000);
        if (!c.text?.trim() || endMs<=startMs) throw Error('Invalid caption at '+s.id);
        captions.push({text:c.text,startMs,endMs,timestampMs:null,confidence:null});
        return {cue:c.cue,speaker:c.speaker,replay:c.replay,start:frame(c.start),end:frame(c.end),caption:captions.length-1};
      });
      return {id:s.id,start,end,cues};
    });
    const edit={purpose:'rehearsal',part:p.part,fps,audioOffsetMs:Math.round(p.start*1000),frames:frame(p.duration),shots};
    const prefix='part'+p.part;
    files.set(prefix+'.edit.json',JSON.stringify(edit,null,2)+'\n');
    files.set(prefix+'.captions.json',JSON.stringify(captions,null,2)+'\n');
    files.set(prefix+'.srt',captions.map((c,i)=>
      [i+1,stamp(c.startMs)+' --> '+stamp(c.endMs),c.text.trim().replace(/\r?\n\s*\n/g,'\n'),''].join('\n')
    ).join('\n'));
  }
  return files;
}
