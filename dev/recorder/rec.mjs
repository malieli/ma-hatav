// render recorder notes (GM program 74) from a soundfont to WAV, dry
import fs from 'fs';
import {SoundBankLoader,SpessaSynthProcessor,audioToWav,BasicSoundBank} from 'spessasynth_core';
await BasicSoundBank.ready;
const SR=44100,[,,sf,list,vel,hold,out,bk]=process.argv;
const bank=SoundBankLoader.fromArrayBuffer(fs.readFileSync(sf).buffer);
console.log(bank.presets.filter(p=>/record|flute/i.test(p.name)).map(p=>p.name+' '+(p.bankMSB??p.bank)+':'+p.program));
fs.mkdirSync(out,{recursive:true});
for(const m of list.split(',').map(Number)){
  const syn=new SpessaSynthProcessor(SR,{effectsEnabled:false});syn.soundBankManager.addSoundBank(bank,'main');
  if(syn.processorInitialized)await syn.processorInitialized;
  const N=Math.round(SR*(+hold+1)),L=new Float32Array(N),R=new Float32Array(N),B=128;
  if(bk)syn.controllerChange(0,0,+bk);syn.programChange(0,74);syn.controllerChange(0,7,60);syn.noteOn(0,m,+vel);let i=0;const off=Math.round(SR*+hold);
  while(i<N){if(i<=off&&i+B>off)syn.noteOff(0,m);syn.process(L,R,i,Math.min(B,N-i));i+=B}
  fs.writeFileSync(`${out}/${m}.wav`,Buffer.from(audioToWav([L,R],SR)));
}
