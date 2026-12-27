import { plan } from './plan.mjs';
import { readFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { readGrams } from './grams.mjs';

// Read only the two bounded ranges requested by the browser's comment reader.
async function fromFile(path) {
  if (!/\.(?:gcode|gc|gco)$/i.test(path)) throw Error('Choose a plain-text .gcode, .gc or .gco file.');
  const file = await open(path, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile()) throw Error('Choose a regular G-code file.');
    return await readGrams({
      size:stat.size,
      slice(start,end=stat.size) {
        return {async text() {
          const data = Buffer.alloc(end-start);
          let pos=0;
          while(pos<data.length) {
            const result=await file.read(data,pos,data.length-pos,start+pos);
            if (!result.bytesRead) throw Error('File changed while reading. Retry with a stable copy.');
            pos+=result.bytesRead;
          }
          return data.toString('utf8');
        }};
      }
    });
  } finally {await file.close()}
}

async function run(args) {
  const gcode = args[0]==='--single-material';
  if (gcode) args.shift();
  const [json,...paths]=args;
  if (gcode && (!paths.length || paths.length>12) || !gcode && (paths.length || json?.startsWith('--')))
    throw Error('Use run.mjs batch.json or run.mjs --single-material stock.json one.gcode [two.gcode ...]');
  let input;
  try {
    input=JSON.parse(readFileSync(json || new URL('./example.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
  } catch {throw Error('Cannot read the batch or stock file as UTF-8 JSON.')}
  if(!gcode) return plan(input);
  if(!Array.isArray(input?.spools) || input.jobs !== undefined)
    throw Error('Use a stock file with spools and no jobs. The G-code files supply the queue.');
  const {margin=5,reserve=3}=input;
  const batch={spools:input.spools.map(({gross,tare})=>({gross,tare})),jobs:[],margin,reserve};
  const reported=[];
  for(const [i,path] of paths.entries()){
    try {
      const info=await fromFile(path);
      if(info.grams===null)throw Error('Multiple tools used. Check each roll separately.');
      reported.push(info.reported);
      batch.jobs.push({name:'File '+(i+1),grams:info.grams,qty:1});
    }catch(e){
      throw Error('File '+(i+1)+'. '+(e.code?'Unable to read this file.':e.message));
    }
  }
  return {batch,reported,...plan(batch)};
}
try {console.log(JSON.stringify(await run(process.argv.slice(2)),null,2))}
catch (error) {console.error(error.message);process.exitCode=1}
