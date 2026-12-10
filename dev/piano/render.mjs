// render single piano notes from MuseScore's MS Basic soundfont (MIT) to WAV, dry (no effects)
import fs from 'fs';
import {SoundBankLoader,SpessaSynthProcessor,audioToWav,BasicSoundBank} from 'spessasynth_core';
await BasicSoundBank.ready;
const SR=44100,[,,from,to,vel,hold,out]=process.argv;
const bank=SoundBankLoader.fromArrayBuffer(fs.readFileSync('/home/claude/snd/ms/share/sound/MS Basic.sf3').buffer);
console.log('presets:',bank.presets.slice(0,4).map(p=>p.name));
fs.mkdirSync(out,{recursive:true});
const LIST=from.includes(',')?from.split(',').map(Number):Array.from({length:+to-+from+1},(_,k)=>+from+k);
for(const m of LIST){
  const syn=new SpessaSynthProcessor(SR,{effectsEnabled:false});syn.soundBankManager.addSoundBank(bank,'main');
  if(syn.processorInitialized)await syn.processorInitialized;
  const N=Math.round(SR*(+hold+1.5)),L=new Float32Array(N),R=new Float32Array(N),B=128;
  syn.controllerChange(0,7,90);syn.noteOn(0,m,+vel);let i=0;const off=Math.round(SR*+hold);
  while(i<N){if(i<=off&&i+B>off)syn.noteOff(0,m);syn.process(L,R,i,Math.min(B,N-i));i+=B}
  fs.writeFileSync(`${out}/${m}.wav`,Buffer.from(audioToWav([L,R],SR)));
}
