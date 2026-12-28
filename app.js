import {puzzles} from './puzzles.js';
import {restaurants} from './restaurants.js';

// Set to false before launch. Game changes at 6 AM Eastern.
const PREVIEW = true;
const dates = Object.keys(puzzles).sort();
const $ = id => document.getElementById(id);
const normalize = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const key = 'the-dish-v1-' + (PREVIEW ? 'preview' : 'daily');
const read = () => {try{return JSON.parse(localStorage.getItem(key)) || {}}catch{return {}}};
let records = read();
const write = () => {try{localStorage.setItem(key,JSON.stringify(records))}catch{}};
function easternDate(now = new Date()){
  const f = new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});
  const p = Object.fromEntries(f.formatToParts(now).map(x=>[x.type,x.value]));
  const d = new Date(Date.UTC(+p.year,+p.month-1,+p.day));
  if(+p.hour<6)d.setUTCDate(d.getUTCDate()-1);
  return d.toISOString().slice(0,10);
}
let date = PREVIEW ? dates[0] : easternDate(), puzzle, state, options=[], active=-1;
const names = [...new Set([...restaurants,...Object.values(puzzles).map(p=>p.answer)])].sort((a,b)=>a.localeCompare(b));
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
function selectDate(d){
  date=d;puzzle=puzzles[d];state=records[d] || {shown:1,status:'playing',attempts:[],actions:[]};
  $('guess').value='';$('feedback').textContent='';closeOptions();
  $('days').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.date===d)));
  if(!puzzle){$('gameNumber').textContent='Daily puzzle';$('counter').textContent='';$('progress').replaceChildren();$('clues').replaceChildren();$('playArea').hidden=true;$('result').hidden=false;$('result').replaceChildren(node('p','','No puzzle is scheduled for today. Check back soon.'));return}
  render();
}
function save(){records[date]=state;write()}
function render(){
  $('gameNumber').textContent='Game #'+puzzle.id;
  $('counter').textContent=state.shown+' of 6 clues';
  $('progress').replaceChildren(...puzzle.clues.map((_,i)=>node('div','segment'+(i<state.shown?' used':'')+(state.status==='won'&&i===state.shown-1?' correct':'')+(state.status==='lost'&&i<state.shown?' failed':''))));
  $('clues').replaceChildren(...puzzle.clues.map((clue,i)=>{
    const revealed=i<state.shown || state.status!=='playing';
    const li=node('li',revealed?(state.status==='playing'&&state.shown>1&&i===state.shown-1?'new-clue':''):'locked');li.append(node('span','number',i+1));
    if(revealed){const c=node('div');c.append(node('span','clue-type',clue.type),node('div','clue-text',clue.text));li.append(c)}
    else{li.append(node('span','','Clue '+(i+1)),node('span','lock','🔒'))}
    return li;
  }));
  $('playArea').hidden=state.status!=='playing';$('result').hidden=state.status==='playing';
  $('submit').disabled=!$('guess').value.trim();
  $('skip').firstChild.textContent=state.shown===6?'Give up ':'Reveal next clue ';
  $('history').replaceChildren(...state.attempts.filter(a=>!a.correct).map(a=>node('span','miss','× '+a.text)));
  if(state.status!=='playing')renderResult();
}
function closeOptions(){
  options=[];active=-1;$('suggestions').hidden=true;$('suggestions').replaceChildren();$('guess').setAttribute('aria-expanded','false');$('guess').removeAttribute('aria-activedescendant');
}
function suggest(){
  const q=normalize($('guess').value);closeOptions();$('submit').disabled=!q;if(!q)return;
  options=names.filter(n=>normalize(n).includes(q)).sort((a,b)=>Number(!normalize(a).startsWith(q))-Number(!normalize(b).startsWith(q))||a.localeCompare(b)).slice(0,8);
  if(!options.length)return;
  options.forEach((n,i)=>{const li=node('li','',n);li.id='option-'+i;li.setAttribute('role','option');li.setAttribute('aria-selected','false');li.addEventListener('mousedown',e=>e.preventDefault());li.addEventListener('click',()=>choose(n));$('suggestions').append(li)});
  $('suggestions').hidden=false;$('guess').setAttribute('aria-expanded','true');
}
function choose(n){$('guess').value=n;$('submit').disabled=false;closeOptions();$('guess').focus()}
function highlight(i){active=i;[...$('suggestions').children].forEach((li,j)=>{li.classList.toggle('active',i===j);li.setAttribute('aria-selected',String(i===j))});$('guess').setAttribute('aria-activedescendant','option-'+i);$('suggestions').children[i]?.scrollIntoView({block:'nearest'})}
$('guess').addEventListener('input',suggest);
$('guess').addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeOptions();return}
  if(!options.length)return;
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();highlight(active<0?(e.key==='ArrowDown'?0:options.length-1):(active+(e.key==='ArrowDown'?1:-1)+options.length)%options.length)}
  if(e.key==='Enter'&&active>=0){e.preventDefault();choose(options[active])}
});
document.addEventListener('click',e=>{if(!e.target.closest('.search-wrap'))closeOptions()});
$('guessForm').addEventListener('submit',e=>{
  e.preventDefault();if(state.status!=='playing')return;
  const text=$('guess').value.trim(), guess=normalize(text);if(!guess)return;
  if(state.attempts.some(a=>normalize(a.text)===guess)){$('feedback').textContent='You already tried that restaurant.';return}
  const correct=[puzzle.answer,...puzzle.aliases].some(a=>normalize(a)===guess);
  state.attempts.push({text,correct});state.actions.push(correct?'correct':'wrong');
  $('guess').value='';closeOptions();
  if(correct){state.status='won';$('feedback').textContent=''}else if(state.shown===6){state.status='lost'}else{state.shown++;$('feedback').textContent='Incorrect guess! '+text+' is not the restaurant. Clue '+state.shown+' has been unlocked.'}
  save();render();
  if(!correct&&state.status==='playing'){const field=$('guess');field.classList.remove('guess-shake');void field.offsetWidth;field.classList.add('guess-shake');field.addEventListener('animationend',()=>field.classList.remove('guess-shake'),{once:true});}
});
$('skip').addEventListener('click',()=>{
  if(state.status!=='playing')return;
  state.actions.push('skip');if(state.shown===6){state.status='lost'}else{state.shown++}
  $('feedback').textContent='';$('guess').value='';closeOptions();save();render();
});
function shareText(){
  const cells=Array.from({length:6},(_,i)=>({correct:'🟩',wrong:'🟥',skip:'🟨'}[state.actions[i]]||'⬜')).join('');
  return 'The Dish #'+puzzle.id+' '+(state.status==='won'?state.shown+'/6':'X/6')+'\n'+cells+'\n'+(PREVIEW?'Washingtonian · Team preview':location.origin+location.pathname);
}
async function share(){
  const text=shareText();
  try{if(navigator.share){await navigator.share({text});return}}catch(e){if(e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(text);$('share').textContent='Copied!'}catch{const box=node('textarea');box.value=text;box.readOnly=true;$('result').append(box);box.select();$('share').textContent='Copy the selected results'}
}
function renderResult(){
  const win=state.status==='won';const top=node('div','result-top');
  top.append(node('div','result-tag',win?(state.shown===1?'Perfect score!':'You got it!'):'Today’s answer'),node('h3','',puzzle.answer),node('p','',win?'Solved in '+state.shown+' '+(state.shown===1?'clue':'clues')+' out of 6.':'Better luck next time!'));
  const info=node('div','restaurant-info');info.append(node('strong','',puzzle.address+' · '+puzzle.cuisine),node('p','',puzzle.description));
  const link=node('a','','Read more on Washingtonian →');link.href=puzzle.article;link.target='_blank';link.rel='noopener';info.append(link);
  const elements=[top];if(puzzle.photo){const img=node('img','result-photo');img.src=puzzle.photo;img.alt=puzzle.answer;img.addEventListener('error',()=>img.remove());elements.push(img);if(puzzle.photoCredit)elements.push(node('p','photo-credit',puzzle.photoCredit))}
  elements.push(info);const shareBtn=node('button','primary','Share results');shareBtn.id='share';shareBtn.onclick=share;elements.push(shareBtn);
  const statsBtn=node('button','secondary','View statistics');statsBtn.onclick=showStats;elements.push(statsBtn);
  if(PREVIEW){const idx=dates.indexOf(date);if(idx<dates.length-1){const next=node('button','secondary','Play next preview game →');next.onclick=()=>selectDate(dates[idx+1]);elements.push(next)}
  const reset=node('button','secondary','Reset this preview game');reset.onclick=()=>{delete records[date];write();selectDate(date)};elements.push(reset)}
  $('result').replaceChildren(...elements);
}
function showStats(){
  const finished=Object.entries(records).filter(([d,s])=>puzzles[d]&&s.status!=='playing').sort(([a],[b])=>a.localeCompare(b));
  const wins=finished.filter(([,s])=>s.status==='won');
  let streak=0;let prev=null;for(const [d,s] of finished){if(s.status==='lost'){streak=0;prev=null;continue}const consecutive=prev&&((Date.parse(d)-Date.parse(prev))/86400000===1);streak=consecutive?streak+1:1;prev=d}
  const metrics=[['Played',finished.length],['Win %',finished.length?Math.round(wins.length/finished.length*100):0],['Avg. clues',wins.length?(wins.reduce((n,[,s])=>n+s.shown,0)/wins.length).toFixed(1):'—'],['Streak',streak]];
  const grid=node('div','stats-grid');for(const [label,value] of metrics){const cell=node('div');cell.append(node('strong','',value),node('span','',label));grid.append(cell)}
  const dist=node('div','distribution');dist.append(node('p','','Clue distribution'));const counts=Array.from({length:6},(_,i)=>wins.filter(([,s])=>s.shown===i+1).length);for(const [i,count] of counts.entries()){const row=node('div','dist-row'),bar=node('div','dist-bar');bar.style.width=(count?count/Math.max(...counts,1)*100:0)+'%';row.append(node('span','',i+1),bar,node('span','',count));dist.append(row)}
  $('statsContent').replaceChildren(grid,dist);$('statsDialog').showModal();
}
$('statsBtn').addEventListener('click',showStats);$('helpBtn').addEventListener('click',()=>$('helpDialog').showModal());
document.querySelectorAll('dialog .close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
$('preview').hidden=!PREVIEW;
if(PREVIEW){dates.forEach((d,i)=>{const b=node('button','day','Day '+(i+1));b.dataset.date=d;b.setAttribute('aria-label','Preview day '+(i+1));b.addEventListener('click',()=>selectDate(d));$('days').append(b)})}
selectDate(date);
if(!PREVIEW)setInterval(()=>{const next=easternDate();if(next!==date)selectDate(next)},30000);
