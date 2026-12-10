const fs=require('fs');const G=fs.readFileSync('/home/claude/ma-hatav/beta/game.js','utf8');
const i=G.indexOf('const MG=');const j=G.indexOf('};',i);eval(G.slice(i,j+2).replace('const MG','global.MG'));
Object.assign(MG,JSON.parse(fs.readFileSync('mg2.json','utf8')));
const {pianoSVG}=require('./piano.js');const bars=JSON.parse(fs.readFileSync('gym_bars.json','utf8'));
const [a,b,per,W]=process.argv.slice(2).map(Number);
const svg=pianoSVG(bars.slice(a,b),{per,W,ks:2,m:'3/4',tempo:a===0?'Lent et douloureux':'',MG,sp:W>400?7:5.4});
fs.writeFileSync('t.html',`<html><body style="margin:20px;background:#fff">${svg}</body></html>`);
