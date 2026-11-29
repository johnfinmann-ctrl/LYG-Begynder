/* GolfStart AI – stemmefunktion V1.0 (V5.8). Kun i browseren: Web Speech API (tale til tekst, da-DK) og Speech Synthesis (oplæsning).
   Ingen API-nøgler, ingen nye tjenester, ingen lagring af lyd. Chat-backend (golfstart-chat.js) er uændret bortset fra to hændelser (gs:thinking / gs:answer). */
(()=>{
const $=s=>document.querySelector(s);
const app=$('.app'),input=$('#question'),mic=$('#mic'),stext=$('#vstext'),tgl=$('#vtoggle'),stopB=$('#vstop'),log=$('#messages');
if(!app||!input||!mic)return;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const TTS=('speechSynthesis' in window)&&!!window.speechSynthesis&&typeof window.SpeechSynthesisUtterance!=='undefined';
const TXT={
 tipOk:'Tryk på kuglen for at tale dit spørgsmål.',
 tipNo:'Talegenkendelse understøttes ikke her. Skriv, eller brug telefonens diktering (mikrofonen på tastaturet).',
 listen:'Lytter …',think:'Behandler …',speak:'Læser op …',
 info:'Tale bruger din browsers talegenkendelse, som kan sende lyden til browserleverandørens servere for at omsætte den til tekst. Mikrofonen er kun tændt, mens der står »Lytter«. Vi gemmer ingen lyd. Undlad personlige oplysninger.',
 go:'Start mikrofon',no:'Annuller',
 check:'Kontrollér teksten, ret den om nødvendigt, og tryk Send.',
 nospeech:'Jeg hørte ikke noget. Tryk på kuglen og prøv igen, eller skriv dit spørgsmål.',
 denied:'Mikrofonen er afvist. Giv tilladelse til mikrofon i browserens eller telefonens indstillinger, eller skriv dit spørgsmål. Du kan også bruge telefonens egen diktering (mikrofonen på tastaturet).',
 notallowed:'Talegenkendelse er ikke tilladt eller slået fra på enheden (tjek mikrofontilladelse, og at diktering/Siri er slået til). Skriv dit spørgsmål, eller brug telefonens egen diktering.',
 offline:'Talegenkendelse kræver internetforbindelse. Skriv dit spørgsmål, eller brug telefonens egen diktering.',
 network:'Talegenkendelsen kunne ikke nå sin tjeneste (internet?). Skriv dit spørgsmål, eller prøv igen.',
 nomic:'Jeg kan ikke finde en mikrofon på enheden. Skriv dit spørgsmål.',
 fail:'Talegenkendelsen kunne ikke starte. Skriv dit spørgsmål, eller brug telefonens egen diktering.',
 novoice:'Enheden har ingen dansk stemme installeret, så svaret læses ikke op.',
 ttsfail:'Oplæsning kunne ikke starte på denne enhed.'
};
let state='idle',rec=null,chatBusy=false,closed=false,token=0,readAloud=false,accepted=false,voiceNoted=false,ttsNoted=false,unlocked=false,cur=null;
try{readAloud=localStorage.getItem('lyg-gs-oplaes')==='1'}catch(e){}
try{accepted=sessionStorage.getItem('lyg-gs-mic-ok')==='1'}catch(e){}
function note(t){const d=document.createElement('div');d.className='note';d.textContent=t;log.append(d);log.scrollTop=log.scrollHeight;return d}
function setState(s){state=s;app.dataset.voice=s;mic.setAttribute('aria-pressed',String(s==='listen'));
 stext.textContent=s==='idle'?(SR?TXT.tipOk:TXT.tipNo):TXT[s];stopB.hidden=s!=='speak'}
function grow(){input.dispatchEvent(new Event('input'))}
/* ---------- tale til tekst ---------- */
function stopListen(abort){if(!rec)return;if(abort)rec._ab=true;try{abort?rec.abort():rec.stop()}catch(e){}}
function consent(){
 document.querySelectorAll('.note.consent').forEach(n=>n.remove());
 const d=note(TXT.info);d.classList.add('consent');
 const b1=document.createElement('button');b1.type='button';b1.className='go';b1.textContent=TXT.go;
 const b2=document.createElement('button');b2.type='button';b2.className='no';b2.textContent=TXT.no;
 b1.addEventListener('click',()=>{accepted=true;try{sessionStorage.setItem('lyg-gs-mic-ok','1')}catch(e){}d.remove();startListen()});
 b2.addEventListener('click',()=>d.remove());
 const row=document.createElement('div');row.className='consent-btns';row.append(b1,b2);d.append(row);log.scrollTop=log.scrollHeight}
function startListen(){
 if(!SR||rec&&!rec._ab||chatBusy)return;
 if(navigator.onLine===false){note(TXT.offline);return}
 if(!accepted){consent();return}
 stopSpeak();
 let r;try{r=new SR()}catch(e){note(TXT.fail);return}
 const base=input.value.trim();let err='',got=false;
 r.lang='da-DK';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
 r.onstart=()=>{if(rec===r)setState('listen')};
 r.onspeechend=()=>{if(rec===r&&state==='listen')setState('think')};
 r.onresult=e=>{if(rec!==r||r._ab)return;const t=Array.from(e.results).map(x=>x[0]&&x[0].transcript||'').join(' ').replace(/\s+/g,' ').trim();
  if(t){got=true;input.value=((base?base+' ':'')+t).slice(0,400);grow()}};
 r.onerror=e=>{err=e&&e.error||'error'};
 r.onend=()=>{if(rec!==r)return;const ab=r._ab;rec=null;if(state==='listen'||state==='think')setState(chatBusy?'think':'idle');
  if(ab){}
  else if(err==='not-allowed')note(TXT.denied);
  else if(err==='service-not-allowed')note(TXT.notallowed);
  else if(err==='network')note(TXT.network);
  else if(err==='audio-capture')note(TXT.nomic);
  else if(err==='aborted'){}
  else if(err&&err!=='no-speech')note(TXT.fail);
  else if(!got)note(TXT.nospeech);
  else{note(TXT.check);if(!matchMedia('(pointer:coarse)').matches)input.focus()}};
 rec=r;
 try{r.start()}catch(e){rec=null;setState('idle');note(TXT.fail)}
}
/* ---------- oplæsning ---------- */
function clean(t){return String(t).replace(/\s+/g,' ').replace(/@/g,' snabel-a ').replace(/\.dk\b/gi,' punktum d k').trim()}
function chunks(t){const parts=t.match(/[^.!?]+[.!?]*\s*/g)||[t];const out=[];let c='';
 const push=p=>{while(p.length>180){let i=p.lastIndexOf(',',180);if(i<60)i=p.lastIndexOf(' ',180);if(i<1)i=180;out.push(p.slice(0,i+1).trim());p=p.slice(i+1)}return p};
 for(let p of parts){p=push(p);if((c+p).length>180&&c){out.push(c.trim());c=p}else c+=p}
 if(c.trim())out.push(c.trim());return out.filter(Boolean)}
function pickVoice(){const v=speechSynthesis.getVoices()||[];const da=v.filter(x=>/^da([-_]|$)/i.test(x.lang));
 if(!da.length){if(v.length){if(!voiceNoted){voiceNoted=true;note(TXT.novoice)}return false}return null}
 return da.find(x=>x.localService)||da[0]}
function stopSpeak(){token++;cur=null;if(TTS){try{speechSynthesis.cancel()}catch(e){}}if(state==='speak')setState('idle')}
function speak(text){
 if(!TTS||!readAloud||!text||closed)return;
 try{speechSynthesis.cancel()}catch(e){}
 const my=++token,q=chunks(clean(text));if(!q.length)return;
 const voice=pickVoice();if(voice===false)return;
 setState('speak');
 const done=()=>{if(my===token){token++;cur=null;setState(chatBusy?'think':'idle')}};
 const next=()=>{if(my!==token)return;const s=q.shift();if(!s){done();return}
  const u=new SpeechSynthesisUtterance(s);u.lang='da-DK';if(voice)u.voice=voice;u.rate=1;cur=u;
  u.onend=next;u.onerror=ev=>{if(my!==token)return;if(!(ev&&/canceled|interrupted/.test(ev.error||''))&&!ttsNoted){ttsNoted=true;note(TXT.ttsfail)}done()};
  try{speechSynthesis.speak(u)}catch(e){done()}};
 next()}
function unlock(){if(!TTS||unlocked)return;unlocked=true;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u)}catch(e){}}
function paintToggle(){tgl.textContent='Oplæsning: '+(readAloud?'Til':'Fra');tgl.classList.toggle('on',readAloud)}
/* ---------- opsætning ---------- */
mic.hidden=!SR;
if(!TTS){tgl.hidden=true;stopB.hidden=true}
paintToggle();setState('idle');
mic.addEventListener('click',()=>{unlock();if(rec&&!rec._ab){stopListen(false);return}startListen()});
tgl.addEventListener('click',()=>{readAloud=!readAloud;try{localStorage.setItem('lyg-gs-oplaes',readAloud?'1':'0')}catch(e){}paintToggle();if(readAloud)unlock();else stopSpeak()});
stopB.addEventListener('click',()=>{stopSpeak();tgl.focus()});
document.addEventListener('click',()=>{if(readAloud)unlock()},true);
input.addEventListener('input',e=>{if(e.isTrusted&&rec&&!rec._ab)stopListen(true)}); /* brugeren begynder at skrive: mikrofonen afbrydes, og senere talegenkendelse overskriver ikke det skrevne */
document.addEventListener('gs:thinking',()=>{chatBusy=true;stopListen(true);stopSpeak();setState('think')});
document.addEventListener('gs:answer',e=>{chatBusy=false;stopListen(true);setState('idle');speak(e.detail&&e.detail.text)});
function stopAll(){stopListen(true);stopSpeak();setState(chatBusy?'think':'idle')}
window.addEventListener('message',e=>{if(e.origin!==location.origin)return;
 if(e.data==='lyg-golfstart-stop'){closed=true;stopAll()}
 else if(e.data==='lyg-golfstart-focus')closed=false});
window.addEventListener('pagehide',stopAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll()});
})();
