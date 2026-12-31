'use strict';
// Computational feasibility pilot, not a human listening test.
// Node 18+; no dependencies. Reuses the existing instrument's unchanged DSP.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const html=fs.readFileSync(path.resolve(__dirname,'../../index.html'),'utf8');
const start=html.indexOf("(function(root) {\n'use strict';"), end=html.indexOf('})(globalThis)',start);
if(start<0||end<0) throw Error('Cannot locate CC engine');
const engine=html.slice(start,end+'})(globalThis)'.length), mod={exports:{}};
new Function('module',engine)(mod); const CC=mod.exports;
const config={train:96,validation:32,test:48,seeds:[7121,8359,9511],duration:2,fftSize:4096,lambda:0.1,penalty:0.002,gammas:[1,.65,1.35,.85,1.15]};
const palette=[[35,24,15],[240,110,30],[240,220,20],[30,190,55],[25,190,190],[30,80,230],[145,50,205],[220,220,220]];
palette.forEach((rgb,i)=>{if(CC.group(...rgb)!==i)throw Error('Invalid palette '+i)});
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length, mae=(a,b)=>avg(a.map((x,i)=>Math.abs(x-b[i])));
function images(n,seed,split){
 const rng=CC.random(seed);
 return Array.from({length:n},(_,k)=>{
  const a=palette.map(()=>-Math.log(Math.max(1e-9,rng()))),sum=a.reduce((s,x)=>s+x,0);
  const widths=a.map(v=>Math.floor(96*v/sum)), left=96-widths.reduce((s,x)=>s+x,0);
  const ranks=a.map((v,i)=>({i,d:96*v/sum-widths[i]})).sort((x,y)=>y.d-x.d);
  for(let i=0;i<left;i++)widths[ranks[i].i]++;
  const order=palette.map((_,i)=>i);for(let i=7;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  const rgba=new Uint8ClampedArray(96*32*4);
  for(let y=0;y<32;y++){let x=0;for(const i of order)for(let j=0;j<widths[i];j++,x++)rgba.set([...palette[i],255],(y*96+x)*4)}
  const data=CC.analyze(rgba,96,32);
  if(data.shares.some((p,i)=>Math.abs(p-widths[i]/96)>1e-12))throw Error('Area invariant failed');
  return {id:split+'-'+String(k+1).padStart(3,'0'),data,shares:data.shares,order,widths};
 });
}
function fftEnergy(signal,offset,N){
 const r=new Float64Array(N),im=new Float64Array(N);
 for(let i=0;i<N;i++)r[i]=signal[offset+i]*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
 for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j)[r[i],r[j]]=[r[j],r[i]]}
 for(let len=2;len<=N;len*=2)for(let j=0;j<len/2;j++){const a=-2*Math.PI*j/len,c=Math.cos(a),s=Math.sin(a);for(let i=j;i<N;i+=len){const k=i+len/2,u=r[k]*c-im[k]*s,v=r[k]*s+im[k]*c;r[k]=r[i]-u;im[k]=im[i]-v;r[i]+=u;im[i]+=v}}
 return Array.from({length:N/2+1},(_,i)=>r[i]*r[i]+im[i]*im[i]);
}
function observe(image,gamma){
 const c={...CC.defaults(),duration:config.duration,focus:0,width:0};
 c.levels=image.shares.map(p=>p===0?1:Math.max(.45,Math.min(2,Math.pow(p*8,(gamma-1)/2))));
 const state=CC.prepare(image.data,c),[L,R]=CC.render(state,0,state.frames);
 const mono=new Float32Array(L.length);let sum=0,peak=0;
 for(let i=0;i<L.length;i++){mono[i]=(L[i]+R[i])/2;sum+=mono[i]**2;peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))}
 const N=config.fftSize,power=new Float64Array(N/2+1);
 for(const t of [.4,.7,1,1.3,1.6])fftEnergy(mono,Math.floor(t*CC.RATE-N/2),N).forEach((v,i)=>power[i]+=v);
 const total=power.reduce((a,b)=>a+b,0);if(!(total>0))throw Error('Silent output');
 const f=Array(36).fill(0),fine=Array(128).fill(0);
 for(let i=1;i<power.length;i++){
  const b=Math.max(0,Math.min(35,Math.floor(36*Math.log((i*CC.RATE/N)/35)/Math.log(16000/35))));
  f[b]+=power[i]/total;fine[Math.min(127,Math.floor(i/16))]+=power[i]/total;
 }
 return {x:f.map(v=>Math.log(v+1e-7)),fine:fine.map(Math.sqrt),rms:Math.sqrt(sum/L.length),peak};
}
// Supervised multioutput ridge regression, with training-only standardization.
function fit(rows){
 const d=rows[0].obs.x.length,n=rows.length,m=d+1;
 const mean=Array.from({length:d},(_,i)=>avg(rows.map(r=>r.obs.x[i])));
 const sd=mean.map((a,i)=>Math.max(1e-8,Math.sqrt(avg(rows.map(r=>(r.obs.x[i]-a)**2)))));
 const feature=x=>[1,...x.map((v,i)=>(v-mean[i])/sd[i])];
 const A=Array.from({length:m},()=>Array(m+8).fill(0));
 for(const r of rows){const z=feature(r.obs.x);for(let i=0;i<m;i++){for(let j=0;j<m;j++)A[i][j]+=z[i]*z[j]/n;for(let j=0;j<8;j++)A[i][m+j]+=z[i]*r.image.shares[j]/n}}
 for(let i=1;i<m;i++)A[i][i]+=config.lambda;
 for(let k=0;k<m;k++){let p=k;for(let i=k+1;i<m;i++)if(Math.abs(A[i][k])>Math.abs(A[p][k]))p=i;[A[p],A[k]]=[A[k],A[p]];const v=A[k][k];if(Math.abs(v)<1e-12)throw Error('Singular');for(let j=k;j<m+8;j++)A[k][j]/=v;for(let i=0;i<m;i++)if(i!==k){const a=A[i][k];for(let j=k;j<m+8;j++)A[i][j]-=a*A[k][j]}}
 const weights=A.map(r=>r.slice(m));
 function predict(x){const z=feature(x),r=Array.from({length:8},(_,j)=>Math.max(0,z.reduce((s,v,i)=>s+v*weights[i][j],0)));const sum=r.reduce((a,b)=>a+b,0);return sum?r.map(v=>v/sum):r.map(()=>.125)}
 return {mean,sd,weights,predict};
}
const train=images(config.train,config.seeds[0],'train'),val=images(config.validation,config.seeds[1],'validation'),test=images(config.test,config.seeds[2],'test');
const allImages=[...train,...val,...test];
if(new Set(allImages.map(r=>r.shares.join(','))).size!==allImages.length)throw Error('Duplicate histograms');
const model=fit(train.map(image=>({image,obs:observe(image,1)})));
function candidates(image){return config.gammas.map(gamma=>{const obs=observe(image,gamma),pred=model.predict(obs.x),error=mae(pred,image.shares);return {gamma,obs,pred,error,objective:error+config.penalty*Math.abs(gamma-1)}})}
const validation=val.map(candidates),validationErrors=config.gammas.map((gamma,i)=>({gamma,i,mae:avg(validation.map(v=>v[i].error))}));
const fixed=[...validationErrors].sort((a,b)=>a.mae-b.mae||a.i-b.i)[0];
const rows=test.map(image=>{const all=candidates(image);return {id:image.id,shares:image.shares,baseline:all[0],fixed:all[fixed.i],adaptive:all.reduce((a,b)=>b.objective<a.objective?b:a)}});
const dist=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0));
function corr(a,b){const ma=avg(a),mb=avg(b);let xy=0,xx=0,yy=0;for(let i=0;i<a.length;i++){const x=a[i]-ma,y=b[i]-mb;xy+=x*y;xx+=x*x;yy+=y*y}return xy/Math.sqrt(xx*yy)}
function metrics(key){
 const v=[],a=[];for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){v.push(dist(rows[i].shares,rows[j].shares));a.push(dist(rows[i][key].obs.fine,rows[j][key].obs.fine))}
 return {mean_absolute_share_error:avg(rows.map(r=>r[key].error)),mean_rms:avg(rows.map(r=>r[key].obs.rms)),max_peak:Math.max(...rows.map(r=>r[key].obs.peak)),spectral_distance_correlation:corr(v,a)};
}
const summary={config,engine_sha256:crypto.createHash('sha256').update(engine).digest('hex'),node:process.version,source:'Controlled synthetic color-bar images; no human data',validation_fixed_gamma:fixed.gamma,validation_candidate_errors:validationErrors,baseline:metrics('baseline'),fixed:metrics('fixed'),adaptive:metrics('adaptive'),adaptive_selection_counts:Object.fromEntries(config.gammas.map(g=>[g,rows.filter(r=>r.adaptive.gamma===g).length])),adaptive_lower_error_than_baseline:rows.filter(r=>r.adaptive.error<r.baseline.error-1e-12).length,adaptive_higher_error_than_baseline:rows.filter(r=>r.adaptive.error>r.baseline.error+1e-12).length};
if(Object.values(summary.adaptive).some(v=>!Number.isFinite(v)))throw Error('Nonfinite metric');
const out=path.join(__dirname,'results');fs.mkdirSync(out,{recursive:true});
const write=(name,obj)=>fs.writeFileSync(path.join(out,name),JSON.stringify(obj,null,2)+'\n');
write('summary.json',summary);write('model.json',{feature_mean:model.mean,feature_sd:model.sd,weights:model.weights});write('manifest.json',allImages.map(({id,shares,order,widths})=>({id,shares,order,widths})));
const keys=['baseline','fixed','adaptive'];
const csv=[['image_id',...palette.map((_,i)=>'share_'+i),...keys.flatMap(k=>[k+'_mae',k+'_gamma',k+'_rms',k+'_peak',...palette.map((_,i)=>k+'_pred_'+i)])].join(','),...rows.map(r=>[r.id,...r.shares,...keys.flatMap(k=>[r[k].error,r[k].gamma,r[k].obs.rms,r[k].obs.peak,...r[k].pred])].join(','))].join('\n')+'\n';
fs.writeFileSync(path.join(out,'heldout.csv'),csv);
const labels=['Baseline','Fixed profile','Learned adaptive'],colors=['#64748b','#b7791f','#197b75'];
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="405" viewBox="0 0 800 405"><rect width="800" height="405" fill="white"/><g font-family="Arial,sans-serif" fill="#182638"><text x="25" y="30" font-size="20" font-weight="bold">Held-out synthetic images (n = '+config.test+')</text><text x="25" y="54" font-size="13">In-loop decoder error and separate spectral-distance correlation</text>';
for(let k=0;k<2;k++){const x=25+k*395;svg+='<text x="'+x+'" y="85" font-size="14" font-weight="bold">'+(k?'Spectral-distance Pearson r (−1 to +1)':'Mean absolute share error (percentage points)')+'</text>';
 keys.forEach((q,i)=>{const raw=k?summary[q].spectral_distance_correlation:summary[q].mean_absolute_share_error*100,y=112+i*70,limit=Math.max(10,...keys.map(q=>summary[q].mean_absolute_share_error*100))*1.15,w=k?Math.abs(raw)*120:raw/limit*250,origin=k?x+120:x,bx=k&&raw<0?origin-w:origin;
 svg+='<text x="'+x+'" y="'+y+'" font-size="13">'+labels[i]+'</text><rect x="'+bx+'" y="'+(y+8)+'" width="'+w+'" height="21" fill="'+colors[i]+'"/><text x="'+(x+263)+'" y="'+(y+24)+'" font-size="13">'+raw.toFixed(k?3:2)+'</text>';if(k)svg+='<line x1="'+origin+'" x2="'+origin+'" y1="'+(y+4)+'" y2="'+(y+32)+'" stroke="#333"/>';});}
svg+='<text x="25" y="350" font-size="13">Decoder error is an optimization proxy, not an independent validation.</text><text x="25" y="373" font-size="13">No human responses, perceptual or aesthetic claims, or environmental concentration estimates.</text></g></svg>\n';
fs.writeFileSync(path.join(out,'comparison.svg'),svg);
console.log(JSON.stringify(summary,null,2));

// Post-selection evaluation. Only baseline training audio enters the reference bank.
const bank = train.map(image => ({
  spectrum: observe(image, 1).fine,
  shares: image.shares
}));
function decodeKNN(spectrum) {
  const neighbors = bank.map(item => ({
    distance: dist(item.spectrum, spectrum), shares: item.shares
  })).sort((a,b) => a.distance - b.distance).slice(0,5);
  return palette.map((_,i) => avg(neighbors.map(item => item.shares[i])));
}
const audit = rows.map(row => keys.map(key => {
  const prediction = decodeKNN(row[key].obs.fine);
  const error = mae(prediction, row.shares);
  if (!Number.isFinite(error) || Math.abs(avg(prediction)*8-1)>1e-10)
    throw Error('Invalid KNN prediction');
  return error;
}));
const scores = keys.map((_,i) => avg(audit.map(a => a[i]))*100);
const changes = audit.map(a => a[2]-a[0]);
const lower = changes.filter(x=>x < -1e-12).length;
const higher = changes.filter(x=>x > 1e-12).length;
const report = [
  '# Transfer to a second decoder',
  '',
  'Run `node research/icad2027/experiment.cjs` from the repository root.',
  'The original mapping choices are finalized before this evaluation runs.',
  'A five-nearest-neighbors regressor averages the color shares of the five closest',
  'baseline training renders using Euclidean distance on the 128 square-root',
  'spectral power features. It uses the same 96 training and 48 test images as ridge.',
  'The choice of five neighbors was fixed before running this follow-up.',
  '',
  '| Mapping | KNN mean absolute error (percentage points) |',
  '|---|---:|',
  ...keys.map((key,i)=>'| '+key+' | '+scores[i].toFixed(4)+' |'),
  '',
  'Adaptive versus baseline across images: '+lower+' lower errors, '+higher+
    ' higher, '+(rows.length-lower-higher)+' tied (tolerance 1e-12 in fractions).',
  '',
  'Compare mappings within this decoder. The assessment is exploratory because',
  'the original results were already known. It shares inputs and FFT frames with',
  'the first analysis. No new test population or human listening data were collected.',
  'A tie can occur when both renders have the same nearest neighbors.',
  '',
  '| Test image | Baseline MAE | Fixed MAE | Adaptive MAE |',
  '|---|---:|---:|---:|',
  ...audit.map((a,i)=>'| '+rows[i].id+' | '+a.map(x=>(100*x).toFixed(5)).join(' | ')+' |'),
  ''
];
fs.writeFileSync(path.join(__dirname,'transfer.md'),report.join('\n'));
console.log(scores, lower, higher);

// Cross the two feature sets with both decoders after freezing all mappings.
const training36 = train.map(image => ({image, obs: observe(image, 1)}));
const ridge128 = fit(training36.map(({image,obs}) => ({image,obs:{x:obs.fine}})));
function knn36(x) {
  const nearest = training36.map(({image,obs}) => ({
    shares:image.shares, distance:dist(x,obs.x)
  })).sort((a,b)=>a.distance-b.distance).slice(0,5);
  return palette.map((_,i)=>avg(nearest.map(n=>n.shares[i])));
}
const decoders = {
  Ridge36: obs => model.predict(obs.x),
  Ridge128: obs => ridge128.predict(obs.fine),
  KNN36: obs => knn36(obs.x),
  KNN128: obs => decodeKNN(obs.fine)
};
const paired = ['decoder,image,baseline_mae_pp,fixed_mae_pp,adaptive_mae_pp'];
const table = [];
for (const [name,decode] of Object.entries(decoders)) {
  const errors = rows.map((row,i)=>keys.map((key,j)=>{
    const e=mae(decode(row[key].obs),row.shares);
    if (!Number.isFinite(e) ||
        (name==='Ridge36' && Math.abs(e-row[key].error)>1e-12) ||
        (name==='KNN128' && Math.abs(e-audit[i][j])>1e-12))
      throw Error('Decoder check failed: '+name);
    return e*100;
  }));
  errors.forEach((e,i)=>paired.push([name,rows[i].id,...e].join(',')));
  const means=keys.map((_,j)=>avg(errors.map(e=>e[j])));
  const delta=errors.map(e=>e[0]-e[2]);
  const counts=[1,0,-1].map(sign=>delta.filter(d=>(Math.abs(d)<1e-10?0:Math.sign(d))===sign).length);
  table.push('| '+[name,...means.map(v=>v.toFixed(4)),avg(delta).toFixed(4),counts.join(' / ')].join(' | ')+' |');
}
fs.writeFileSync(path.join(out,'crossed.csv'),paired.join('\n')+'\n');
fs.writeFileSync(path.join(__dirname,'crossed.md'),[
  '# Decoder and feature comparison','',
  'Mean absolute color-share error in percentage points on the same 48 synthetic images.',
  'Positive gain means lower error with adaptive mapping. Counts compare adaptive with baseline.',
  '','| Decoder | Baseline | Fixed | Adaptive | Gain (pp) | Better / tied / worse |',
  '|---|---:|---:|---:|---:|---:|',...table,'',
  'All cells use the same 96 baseline training renders. The fixed and adaptive choices',
  'remain frozen from Ridge36. Only Ridge36 participates in selection, so its gain',
  'is favored by design. This exploratory comparison cannot isolate a causal algorithm effect.',
  'The 36 features are log powers in log-spaced bands. The 128 are square roots of',
  'linear-band powers. Ridge uses training standardization and lambda 0.1 for both.',
  'KNN uses Euclidean distance on each unstandardized representation with five neighbors.',
  'Feature sets differ in more than dimension. No new test sample or listener data.',
  '','[Paired errors](results/crossed.csv) · Regenerate with the README command.',''
].join('\n'));

// Optional external inputs. Training, validation and all model choices above stay unchanged.
if (process.argv.includes('--photos')) {
  const assert = require('node:assert/strict');
  const {execFileSync} = require('node:child_process');
  const records = ['shore','surface','satellite'].map(id=>{
    const file=path.resolve(__dirname,'../../assets/'+id+'-web.jpg');
    const pixels=execFileSync('python3',['-c',[
      'from PIL import Image','import sys',
      'im=Image.open(sys.argv[1]).convert("RGBA")',
      'sys.stdout.buffer.write(im.width.to_bytes(4,"little")+im.height.to_bytes(4,"little")+im.tobytes())'
    ].join('\n'),file],{maxBuffer:128*1024*1024});
    const w=pixels.readUInt32LE(0), h=pixels.readUInt32LE(4);
    assert.equal(pixels.length,8+4*w*h);
    const data=CC.sampleImage(pixels.subarray(8),w,h);
    const image={id,data,shares:data.shares};
    const all=candidates(image);
    const adaptive=all.reduce((a,b)=>b.objective<a.objective?b:a);
    const selected=[all[0],all[fixed.i],adaptive];
    const errors={};
    for(const [name,decode] of Object.entries(decoders)){
      errors[name]=selected.map(v=>100*mae(decode(v.obs),image.shares));
      assert(errors[name].every(Number.isFinite));
    }
    return {id,sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
      shares:image.shares,gamma:adaptive.gamma,errors};
  });
  const means=Object.keys(decoders).map(name=>[name,...keys.map((_,i)=>
    avg(records.map(r=>r.errors[name][i])))]);
  console.table(means);
  fs.writeFileSync(path.join(out,'photos.json'),JSON.stringify({columns:keys,records,means},null,2)+'\n');
}
