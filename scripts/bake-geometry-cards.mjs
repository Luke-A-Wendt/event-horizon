/** Capture one representative frame directly from each interactive diagram.
 * Usage: node scripts/bake-geometry-cards.mjs MODULE_DIR OUTPUT_DIR [id ...]
 * Build-time dependency: @napi-rs/canvas. No runtime image generation.
 */
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
const [srcPath,outPath,...ids]=process.argv.slice(2);
if(!srcPath||!outPath)throw Error('Expected module and output directories');
const width=640,height=422,output=resolve(outPath);
const sha=data=>createHash('sha256').update(data).digest('hex');
const modules=['collisions','bridges','waves','orbits','metrics'];
// Choose a frame showing both images, the stretched cloud, and the burst peak.
const phases={'cosmic-string-lensing':.5,'tidal-stretching':.91,'gw-merger-waveform':.70,'gw-memory':.77};
const records={};
await mkdir(output,{recursive:true});
for(const family of modules){
 const path=resolve(srcPath,'geometry-'+family+'.js');
 const data=await readFile(path,'utf8');
 const dependencies=Array.from(data.matchAll(/from\s+['"](\.\/[^'"]+)['"]/g),m=>m[1]);
 const deps=await Promise.all(dependencies.map(d=>readFile(resolve(srcPath,d))));
 const sourceHash=sha(Buffer.concat([Buffer.from(data),...deps]));
 const exports=await import(pathToFileURL(path));
 const studies=Object.entries(exports).find(([key])=>key.endsWith('_STUDIES'))?.[1];
 if(!Array.isArray(studies))throw Error('Expected study list in '+path);
 for(const study of studies){
  if(ids.length&&!ids.includes(study.id))continue;
  const canvas=require('@napi-rs/canvas').createCanvas(width,height),ctx=canvas.getContext('2d');
  ctx.fillStyle='#030810';ctx.fillRect(0,0,width,height);
  const time=Number(study.duration)*(phases[study.id]??.36);
  const params=Object.fromEntries((study.controls||[]).map(c=>[c.key,c.value]));
  const start=performance.now();
  study.draw(ctx,width,height,time,params);
  const renderSeconds=(performance.now()-start)/1000;
  const raw=ctx.getImageData(0,0,width,height).data;
  const colors=new Set();
  for(let i=0;i<raw.length;i+=64)colors.add((raw[i]<<16)|(raw[i+1]<<8)|raw[i+2]);
  if(colors.size<10)throw Error('Capture appears empty: '+study.id);
  const bytes=canvas.toBuffer('image/webp',91);
  const record={scene:study.id,backend:'native Skia / live Canvas 2D study',sourceHash,renderHash:sha(raw),imageHash:sha(bytes),width,height,preset:'quick',renderSeconds,compileSeconds:0,completePasses:1,minimumPixelSamples:1,captureTimeSeconds:time};
  await writeFile(join(output,'atlas-'+study.id+'.webp'),bytes);
  records[study.id]=record;
 }
}
for(const id of ids)if(!records[id])throw Error('Unknown study '+id);
await writeFile(join(output,'thumbnail-records.json'),JSON.stringify(records,null,2)+'\n');
console.log('Captured '+Object.keys(records).length+' geometry study thumbnails.');
