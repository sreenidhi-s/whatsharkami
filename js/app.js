import { SHARKS, CATALOGUE_ORDER } from './sharks.js';
import { QUESTIONS, scoreAnswers } from './questions.js';
import { ZONES } from './zones.js';
import { mountBubble } from './bubble.js';
import { mountCursor } from './cursor.js';
import { mountSound, playSound } from './sound.js';
import { mountOcean } from './ocean.js';
import { CARD_CUSTOMIZER_DATA } from './card-customizer-data.js';
import { SHARKFOLIO_PROFILES } from './sharkfolio-data.js';

const app=document.querySelector('#app'), dialog=document.querySelector('#shark-dialog');
const state={page:'home',index:0,answers:[],order:[],result:null,name:sessionStorage.getItem('sharkName')||'',completed:false,completionId:null,hover:null,folioSharkId:null};
state.customization={theme:'navy',border:'star',stickers:[],activeTab:'color',selectedSticker:null};
let revealTimeout=null;
let cardPreviewRevision=0;
let homeWhaleTimers=[];
let homeWhaleBubble=null;
let whaleNodTimer=null;
let whaleBubbleHideTimer=null;
let exploreCleanup=null;
let exploreLoadToken=0;
let exploreDialog=null;
let exploreMap=null;
let exploreJournal=null;

mountBubble(document.querySelector('#site-bubble'),{size:69,src:'assets/bubble.png',muted:true,ariaLabel:'Go to home page',onBurst:()=>setPage('home')});
mountCursor();
mountSound();
mountOcean();

const escape=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function setPage(page){
 if(revealTimeout&&page!=='scanning'){clearTimeout(revealTimeout);revealTimeout=null;}
 if(page!=='home')clearHomeWhale();
 if(state.page==='explore'&&page!=='explore'){exploreLoadToken++;exploreJournal?.destroy();exploreJournal=null;exploreDialog?.destroy();exploreDialog=null;exploreMap?.destroy();exploreMap=null;exploreCleanup?.destroy();exploreCleanup=null;}
 state.page=page;
 const route=page==='explore'?'/explore':page==='sharkfolio'?`/#sharkfolio/${state.folioSharkId||state.result?.primary||'thresher'}`:`/#${page}`;
 history.replaceState(null,'',route); render();
}
function frame(inner,cls=''){return `<section class="panel ${cls}"><div class="panel__inner">${inner}</div></section>`;}

function clearHomeWhale(){
 homeWhaleTimers.forEach(timer=>clearTimeout(timer));homeWhaleTimers=[];whaleNodTimer=null;
 whaleBubbleHideTimer=null;
 homeWhaleBubble?.destroy();homeWhaleBubble=null;
}
function cancelWhaleTimer(timer){
 if(!timer)return;
 clearTimeout(timer);homeWhaleTimers=homeWhaleTimers.filter(item=>item!==timer);
}
function scheduleWhaleTimer(callback,delay){
 const timer=window.setTimeout(()=>{homeWhaleTimers=homeWhaleTimers.filter(item=>item!==timer);callback();},delay);
 homeWhaleTimers.push(timer);return timer;
}
function showWhaleSpeech(speech,message){
 speech.textContent=message;speech.hidden=false;
 speech.classList.remove('is-visible');void speech.offsetWidth;speech.classList.add('is-visible');
}
function scheduleWhaleBlink(whale){
 scheduleWhaleTimer(()=>{
  if(!whale.isConnected)return;
  whale.classList.add('is-blinking');
  scheduleWhaleTimer(()=>whale.classList.remove('is-blinking'),130);
  scheduleWhaleBlink(whale);
 },3200+Math.random()*3200);
}
function scheduleWhaleBubble(host){
 scheduleWhaleTimer(()=>{
  if(!host.isConnected)return;
  host.hidden=false;host.classList.remove('is-rising');void host.offsetWidth;host.classList.add('is-rising');
  whaleBubbleHideTimer=scheduleWhaleTimer(()=>{whaleBubbleHideTimer=null;host.hidden=true;scheduleWhaleBubble(host);},2600);
 },2600+Math.random()*3600);
}

function nav(){
 document.querySelectorAll('.nav__link').forEach(a=>{
  if(a.dataset.page==='sharkfolio')a.hidden=state.page!=='card';
  a.classList.toggle('is-active',a.dataset.page===state.page);
  if(a.dataset.page===state.page)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
}

function render(){
 document.body.classList.toggle('page-why',state.page==='why');
 document.body.classList.toggle('page-who',state.page==='who');
 document.body.classList.toggle('page-where',state.page==='where');
 document.body.classList.toggle('page-quiz',state.page==='quiz');
 document.body.classList.toggle('page-card',state.page==='card');
 document.body.classList.toggle('page-sharkfolio',state.page==='sharkfolio');
 document.body.classList.toggle('page-explore',state.page==='explore');
 nav();
 if(['what','why','who','where'].includes(state.page)) return renderInfo(state.page);
 if(state.page==='scanning')return renderScanning();
 if(state.page==='card')return renderCard();
 if(state.page==='sharkfolio')return renderSharkfolio();
 if(state.page==='explore')return renderExplore();
 if(state.page==='result')return renderResult();
 if(state.page==='quiz')return renderQuiz();
 return renderHome();
}

function renderHome(){
 clearHomeWhale();
 app.innerHTML=frame(`<header class="home-heading"><div class="home-brand"><img class="home-logo-shark" src="assets/home-logo-shark.gif" alt=""/><h1 class="home-title">WHATSHARKAMI</h1></div><p class="home-lead">answer some questions and find a shark that matches you!</p></header><div class="home-row"><form class="home-copy" id="start-form"><label class="home-prompt" for="start-name">enter your name to get started!</label><div class="name-form"><input id="start-name" maxlength="24" autocomplete="given-name" placeholder="your name" value="${escape(state.name)}"/></div><button class="home-start" type="submit"><span class="home-start-label">let’s goo</span><img src="assets/home-heart.gif" alt=""/></button></form><div class="whale-home" id="whale-home"><div class="whale-speech" id="whale-speech" aria-live="polite" hidden></div><img class="mascot whale-shark" src="assets/shark-whale.png" alt="Whale shark mascot"/><span class="whale-eyelids" aria-hidden="true"><i></i><i></i></span><span class="whale-plankton" aria-hidden="true"><i></i><i></i></span><div class="whale-mouth-bubble" id="whale-mouth-bubble" hidden></div></div></div>`,'panel--home');

 const input=app.querySelector('#start-name');
 const whale=app.querySelector('#whale-home');
 const speech=app.querySelector('#whale-speech');
 const mouthBubble=app.querySelector('#whale-mouth-bubble');

 input.addEventListener('pointerdown',()=>input.classList.add('is-pointer-focused'));
 input.addEventListener('blur',()=>input.classList.remove('is-pointer-focused'));

 homeWhaleBubble=mountBubble(mouthBubble,{size:25,src:'assets/bubble.png',muted:true,ariaLabel:'Pop the whale shark’s bubble',onBurst:()=>{
  cancelWhaleTimer(whaleBubbleHideTimer);
  whaleBubbleHideTimer=scheduleWhaleTimer(()=>{whaleBubbleHideTimer=null;mouthBubble.hidden=true;scheduleWhaleBubble(mouthBubble);},820);
 }});
 scheduleWhaleBlink(whale);
 scheduleWhaleBubble(mouthBubble);
 if(state.name.trim())showWhaleSpeech(speech,`hi ${state.name.trim().split(/\s+/)[0].slice(0,14)}! ready?`);

 input.addEventListener('input',()=>{
  state.name=input.value.slice(0,24);
  sessionStorage.setItem('sharkName',state.name);
  whale.classList.remove('is-typing');void whale.offsetWidth;whale.classList.add('is-typing');
  cancelWhaleTimer(whaleNodTimer);
  whaleNodTimer=scheduleWhaleTimer(()=>{whale.classList.remove('is-typing');whaleNodTimer=null;},240);
  const firstName=state.name.trim().split(/\s+/)[0]?.slice(0,14);
  if(firstName)showWhaleSpeech(speech,`hi ${firstName}! ready?`);
  else speech.hidden=true;
 });

 app.querySelector('#start-form').addEventListener('submit',e=>{
  e.preventDefault();
  state.name=input.value.trim().slice(0,24);
  if(!state.name){
   showWhaleSpeech(speech,'i need a name first!');
   whale.classList.remove('is-nudging');void whale.offsetWidth;whale.classList.add('is-nudging');
   scheduleWhaleTimer(()=>whale.classList.remove('is-nudging'),620);
   input.focus();return;
  }
  sessionStorage.setItem('sharkName',state.name);
  state.index=0;
  state.answers=[];
  state.order=[];
  state.completed=false;
  state.completionId=newQuizId();
  setPage('quiz');
 });
}

function openWhatsNew(){
 try{
  if(sessionStorage.getItem('whatsNew:197-324')==='shown')return;
  sessionStorage.setItem('whatsNew:197-324','shown');
 }catch(_){/* allow the announcement if session storage is unavailable */}
 dialog.classList.remove('folio-construction-dialog');
 dialog.classList.add('whats-new-dialog');
 dialog.setAttribute('aria-labelledby','whats-new-title');
 dialog.setAttribute('tabindex','-1');
 dialog.setAttribute('autofocus','');
 dialog.innerHTML=`<header class="wn-header"><img class="wn-logo" src="assets/whats-new-shark.png" alt=""/><h2 id="whats-new-title">what’s new?</h2><button type="button" class="wn-close" aria-label="Close what’s new"><span aria-hidden="true"></span></button></header><div class="wn-divider" aria-hidden="true"></div><section class="wn-updates" aria-label="What’s new"><p class="wn-update wn-update--ui">+ we have updated the <span class="wn-inline-art">UI !! <img src="assets/whats-new-ui.png" alt=""/></span></p><p class="wn-update wn-update--folio">+ newly added feature : sharkfolio! check out your compatible and non compatible <span class="wn-inline-art">sharks! <img src="assets/whats-new-folio.png" alt=""/></span></p><p class="wn-update wn-update--feedback">+ a feedback form, so you could give us your <span class="wn-inline-art">suggestions <img src="assets/whats-new-feedback.png" alt=""/></span></p><p class="wn-update wn-update--construction">+ under construction : an ocean <img src="assets/whats-new-under-construction.png" alt=""/> to explore along with other<br/>users and learn about ocean life !!</p><p class="wn-update wn-update--thanks">+ thank you for all the <span class="wn-inline-art">love <img src="assets/whats-new-thanks.png" alt=""/></span> you guys have shown for this<br/>project! we’ll keep working on to refine it!</p></section>`;
 dialog.showModal();
 dialog.focus({preventScroll:true});
 dialog.querySelector('.wn-close').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  dialog.classList.remove('whats-new-dialog');
  dialog.setAttribute('aria-labelledby','dialog-title');
  dialog.removeAttribute('tabindex');
  dialog.removeAttribute('autofocus');
 },{once:true});
}

function shuffle(){
 const values=[0,1,2,3];
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [values[i],values[j]]=[values[j],values[i]];
 }
 return values;
}

function renderQuiz(){
 const q=QUESTIONS[state.index];
 const questionArt=['quiz-question-shark.png','quiz-question-two.png','quiz-question-3.png','quiz-question-4.png','quiz-question-5.png','quiz-question-6.png','quiz-question-7.png','quiz-question-8.png','quiz-question-9.png','quiz-question-10.png'];

 if(!q){
  return beginReveal();
 }

 if(!state.order.length)state.order=shuffle();

 app.innerHTML=frame(`<h1 class="quiz-head${state.index===0?' quiz-head--first':''}">MAKE YOUR CHOICES</h1><div class="quiz-content"><div class="progress"><span>QUESTION ${state.index+1} OF 10</span><div class="segments" role="progressbar" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${state.index+1}" aria-label="Question ${state.index+1} of 10">${QUESTIONS.map((_,i)=>`<i class="${i<=state.index?'is-on':''}"></i>`).join('')}</div></div><img class="quiz-question-mascot${state.index===0?'':' quiz-question-mascot--large'}" src="assets/${questionArt[state.index]||questionArt[0]}" alt=""/><h2 class="question" id="question-text">${escape(q.text)}</h2><div class="answers" role="group" aria-labelledby="question-text">${state.order.map((n,i)=>`<button class="answer" data-answer="${n}"><b>${'ABCD'[i]}</b><span>${escape(q.answers[n].text)}</span></button>`).join('')}</div><div class="quiz-controls"><button class="text-button" data-action="back">← BACK</button><button class="text-button" data-action="restart">START OVER</button></div></div>`,'panel--quiz');

 app.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
  state.answers[state.index]=Number(b.dataset.answer);
  state.index++;
  state.order=[];
  render();
 });

 const back=app.querySelector('[data-action="back"]');
 if(back)back.onclick=()=>{
  if(state.index){
   state.index--;
   state.order=[];
   render();
  }else setPage('home');
 };

 app.querySelector('[data-action="restart"]').onclick=()=>restart();
}

function beginReveal(){
 state.result=scoreAnswers(state.answers);
 state.page='scanning';
 countCompletion();
 const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?250:2100;
 playSound('scan',duration);
 renderScanning();
 revealTimeout=window.setTimeout(()=>{
  revealTimeout=null;
  if(state.page==='scanning')setPage('result');
 },duration);
}

async function renderScanning(){
 app.innerHTML=frame(`<div class="scan-screen" role="status" aria-label="Preparing your Shark ID"><div class="scan-card" aria-hidden="true"><div class="scan-card-preview"></div><div class="scan-beam"></div></div><div class="scan-progress" aria-hidden="true"><i></i></div></div>`,'panel--scanning');
 const slot=app.querySelector('.scan-card-preview');
 try{
  const card=await createSharkCardCanvas({template:true});
  if(!slot?.isConnected||state.page!=='scanning')return;
  card.className='scan-card-image';
  slot.replaceChildren(card);
 }catch(error){console.error('Could not render the Shark ID scan preview.',error);}
}

function restart(){
 if(revealTimeout){clearTimeout(revealTimeout);revealTimeout=null;}
 state.index=0;
 state.answers=[];
 state.order=[];
 state.result=null;
 state.completed=false;
 state.completionId=newQuizId();
 state.page='quiz';
 render();
}

async function counterRpc(name,params={},options={}){
 const cfg=window.SHARK_COUNTER;
 if(!cfg?.url||!cfg?.anonKey)return null;

 const response=await fetch(`${cfg.url}/rest/v1/rpc/${name}`,{
  method:'POST',
  headers:{
   apikey:cfg.anonKey,
   Authorization:`Bearer ${cfg.anonKey}`,
   'Content-Type':'application/json'
  },
  body:JSON.stringify(params),
  ...options
 });

 if(!response.ok)throw new Error('Counter unavailable');

 const value=await response.json();
 return Number(value);
}

function newQuizId(){
 return crypto.randomUUID?.()||
 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{
  const r=Math.random()*16|0;
  return (c==='x'?r:(r&0x3|0x8)).toString(16);
 });
}


async function countCompletion(){
 console.log('[COUNTER] Function called');
 console.log('[COUNTER] Current state:', {
  completed: state.completed,
  page: state.page,
  index: state.index,
  completionId: state.completionId
 });

 if(state.completed){
  console.log('[COUNTER] Already completed. Skipping.');
  return;
 }

 state.completed=true;

 const id=state.completionId||newQuizId();
 const sharkId=SHARKS[state.result?.primary]?state.result.primary:'thresher';
 state.completionId=id;

 const sharkCountKey=`sharkMatches:${sharkId}`;
 const localSessionKey=`sharkMatchSession:${id}`;
 let sharkCount=Number(localStorage.getItem(sharkCountKey))||0;
 if(localStorage.getItem(localSessionKey)!==sharkId){
  sharkCount++;
  localStorage.setItem(localSessionKey,sharkId);
 }
 localStorage.setItem(sharkCountKey,String(sharkCount));

 console.log('[COUNTER] Sending request:', id);
 console.log('[COUNTER] Config:', window.SHARK_COUNTER);

 try{
  const count=await counterRpc('complete_quiz',{
   p_session_id:id
  });

  console.log('[COUNTER] Supabase response:', count);

  if(Number.isFinite(count)){
   localStorage.setItem('sharksMatched',String(count));
  }
 }catch(error){
  console.error('[COUNTER] Request failed:',error);
 }

 try{
  const perSharkCount=await counterRpc('record_shark_result',{
   p_session_id:id,
   p_shark_id:sharkId
  });
  if(Number.isFinite(perSharkCount)){
   localStorage.setItem(sharkCountKey,String(perSharkCount));
  }
 }catch(error){
  console.error('[COUNTER] Shark result count request failed:',error);
 }
}


function renderResult(){
 playSound('fanfare');
 const primary=SHARKS[state.result?.primary||'thresher'];
 const secondary=SHARKS[state.result?.secondary||'hammerhead'];

 app.innerHTML=frame(`<h1 class="page-title">YOUR SHARK IS...</h1><div class="accent" aria-hidden="true"><i></i><i></i><i></i></div><p class="page-body result-subtitle">You’re a <strong>${escape(primary.name.replace(' Shark',''))}</strong> with <strong>${escape(secondary.name.replace(' Shark',''))}</strong> energy!</p><div class="result-layout"><div class="result-preview result-preview--stamp" style="--shark-color:${ZONES[primary.id].color}"><img src="${primary.image}" alt="Illustration of a ${primary.name}"/><span>YOUR SHARK</span><b>${escape(primary.title)}</b><small>SECONDARY SHARK · ${escape(secondary.name)}</small></div><div class="name-panel"><label for="visitor-name">WHAT SHOULD YOUR SHARK ID SAY?</label><input id="visitor-name" maxlength="24" autocomplete="given-name" placeholder="Your name" value="${escape(state.name)}"/><div class="result-actions"><button class="pixel-button" data-action="make-card">SHARK ID</button><button class="pixel-button pixel-button--secondary" data-action="sharkfolio">SHARKFOLIO</button></div><p class="secondary-line">Secondary shark: <b>${escape(secondary.title)}</b></p><button class="text-button" data-action="retake">↻ TAKE THE QUIZ AGAIN</button></div></div>`,'panel--result');

 app.querySelector('#visitor-name').oninput=e=>{
  state.name=e.target.value.slice(0,24);
  sessionStorage.setItem('sharkName',state.name);
 };

 app.querySelector('[data-action="make-card"]').onclick=()=>{
  state.name=app.querySelector('#visitor-name').value.trim().slice(0,24)||'SHARK FAN';
  sessionStorage.setItem('sharkName',state.name);
  setPage('card');
 };
 app.querySelector('[data-action="sharkfolio"]').onclick=()=>openSharkfolio(primary.id);

 app.querySelector('[data-action="retake"]').onclick=restart;
}

function openSharkfolio(id){
 const sharkId=SHARKS[id]?id:'thresher';
 state.folioSharkId=sharkId;
 if(!state.result)state.result={primary:sharkId,secondary:SHARKFOLIO_PROFILES[sharkId].compatible.id};
 setPage('sharkfolio');
}

function renderSharkfolio(){
 const id=SHARKS[state.folioSharkId]?state.folioSharkId:SHARKS[state.result?.primary]?state.result.primary:'thresher';
 const shark=SHARKS[id],profile=SHARKFOLIO_PROFILES[id];
 const compatible=SHARKS[profile.compatible.id],incompatible=SHARKS[profile.incompatible.id];
 const matches=Number(localStorage.getItem(`sharkMatches:${id}`))||0;
 const matchLabel=count=>`${count.toLocaleString()} number of users have this shark`;
 const relationCard=(relation,kind)=>{
  const other=SHARKS[relation.id];
  const marker=kind==='compatible with'?'compatible':'incompatible';
  return `<button type="button" class="folio-related" data-folio-profile="${other.id}" aria-label="View ${escape(other.name)} profile: ${escape(relation.reason)}"><span class="folio-related-label">${kind}<img src="assets/sharkfolio-${marker}.gif" alt=""/></span><img class="folio-related-shark" src="${other.image}" alt=""/><b>${escape(other.name.replace(' Shark',''))}</b><small>${escape(relation.reason)}</small></button>`;
 };
 app.innerHTML=frame(`<div class="sharkfolio-shell"><header class="folio-header"><img class="folio-logo" src="assets/home-logo-shark.gif" alt=""/><h1>your sharkfolio</h1><nav class="folio-nav" aria-label="Sharkfolio navigation"><button type="button" data-folio-action="back">go back</button><span aria-hidden="true">|</span><button type="button" data-folio-action="card">shark ID</button><span aria-hidden="true">|</span><button type="button" data-folio-action="explore">explore</button></nav></header><div class="folio-divider" aria-hidden="true"></div><main class="folio-main"><section class="folio-left"><h2 class="folio-name">${escape(shark.name)}<span>${escape(shark.nickname)}</span></h2><div class="folio-traits" aria-label="Personality traits">${shark.traits.map(trait=>`<span>[${escape(trait)}]</span>`).join('')}</div><div class="folio-portrait"><img src="${shark.image}" alt="Pixel illustration of ${escape(shark.name)}"/><img class="folio-sparkle" src="assets/sharkfolio-sparkle.gif" alt=""/></div><div class="folio-relations">${relationCard(profile.compatible,'compatible with')}${relationCard(profile.incompatible,'not compatible with')}</div></section><section class="folio-right"><article class="folio-quote folio-glass"><blockquote>“${escape(profile.quote)}”</blockquote></article><div class="folio-strength-grid"><article class="folio-strength"><h3>your strengths are</h3><p>${escape(profile.strength)}</p><img src="assets/sharkfolio-weakness.gif" alt=""/></article><article class="folio-weakness"><h3>your weakness are</h3><p>${escape(profile.weakness)}</p><img src="assets/sharkfolio-strength.gif" alt=""/></article></div><div class="folio-count-row"><div class="folio-match-count"><img src="assets/sharkfolio-count-icon.gif" alt=""/><strong data-folio-match-count aria-live="polite">${matchLabel(matches)}</strong></div><div class="folio-count-art-panel"><img src="assets/sharkfolio-count-art.gif" alt=""/></div></div><article class="folio-about folio-glass"><p>${escape(shark.about)}</p></article></section></main></div>`,'panel--folio');

 counterRpc('get_shark_count',{p_shark_id:id}).then(remote=>{
  if(!Number.isFinite(remote))return;
  localStorage.setItem(`sharkMatches:${id}`,String(remote));
  if(state.page!=='sharkfolio'||state.folioSharkId!==id)return;
  const countNode=app.querySelector('[data-folio-match-count]');
  if(countNode?.isConnected)countNode.textContent=matchLabel(remote);
 }).catch(error=>console.error('[COUNTER] Shark profile count request failed:',error));

 app.querySelector('[data-folio-action="back"]').onclick=()=>setPage('result');
 app.querySelector('[data-folio-action="card"]').onclick=()=>{
  state.result={...(state.result||{}),primary:id,secondary:profile.compatible.id};
  setPage('card');
 };
 app.querySelector('[data-folio-action="explore"]').onclick=()=>openSharkfolioExplore();
 app.querySelectorAll('[data-folio-profile]').forEach(button=>button.onclick=()=>openSharkfolio(button.dataset.folioProfile));
}

function openSharkfolioExplore(){
 setPage('explore');
}

async function renderExplore(){
 const token=++exploreLoadToken;
 app.innerHTML=`<section class="explore-shell" aria-label="Explore the ocean"><nav class="explore-top-nav" aria-label="Explore navigation"><button data-explore-action="journal">JOURNAL</button><button data-explore-action="map">MAP</button><button data-explore-action="folio">SHARKFOLIO</button><button data-explore-action="card">SHARK ID</button></nav><div class="explore-game-frame"><div class="explore-loading" role="status"><span class="explore-loading-bubble" aria-hidden="true"></span><p>PREPARING YOUR OCEAN...</p></div><div class="explore-game" id="explore-game" aria-label="Pixel ocean exploration map"></div></div><details class="explore-tools"><summary>EXPLORE CONTROLS</summary><div class="explore-tool-content"><button data-explore-action="home">BACK TO HOME</button></div></details></section>`;
 app.querySelector('[data-explore-action="home"]').onclick=()=>setPage('home');
 app.querySelector('[data-explore-action="folio"]').onclick=()=>openSharkfolio(state.result?.primary);
 app.querySelector('[data-explore-action="card"]').onclick=()=>state.result?setPage('card'):setPage('home');
 const journalButton=app.querySelector('[data-explore-action="journal"]');
 const mapButton=app.querySelector('[data-explore-action="map"]');
 mapButton.disabled=true;
 journalButton.disabled=true;
 try{
  const [{mountExplore}, {EXPLORE_ZONES,validateRegions}, {EXPLORE_CONFIG}, {createDiscoveries}, {createSharkDialog}, {createMapPreview}, {createJournal}, {createWorldProgress}]=await Promise.all([import('./explore/boot.js'),import('./explore/data.js'),import('./explore/config.js'),import('./explore/discoveries.js'),import('./explore/shark-dialog.js'),import('./explore/map-preview.js'),import('./explore/journal.js'),import('./explore/world.js')]);
  if(token!==exploreLoadToken||state.page!=='explore')return;
  const errors=validateRegions();
  if(errors.length)throw new Error(errors.join('; '));
  let storage;
  try{storage=window.localStorage;}catch{}
  const discoveries=createDiscoveries(storage);
  const progress=createWorldProgress(storage);
  exploreMap=createMapPreview({zones:EXPLORE_ZONES,progress,discoveries,pause:()=>exploreCleanup?.pause(),resume:()=>exploreCleanup?.resume(),onTravel:id=>exploreCleanup?.fastTravel(id)});
  mapButton.disabled=false;
  mapButton.onclick=()=>exploreMap?.open(progress.location?.id);
  exploreDialog=createSharkDialog({
   sharks:SHARKS,profiles:SHARKFOLIO_PROFILES,zones:EXPLORE_ZONES,discoveries,
   pause:()=>exploreCleanup?.pause(),resume:()=>{if(!exploreMap?.isOpen)exploreCleanup?.resume();},
   getCount:async id=>{
    if(!window.SHARK_COUNTER?.url||!window.SHARK_COUNTER?.anonKey)return null;
    return counterRpc('get_shark_count',{p_shark_id:id});
   },
   onMap:id=>exploreMap?.open(id)
  });
  exploreJournal=createJournal({sharks:SHARKS,order:CATALOGUE_ORDER,profiles:SHARKFOLIO_PROFILES,discoveries,
   pause:()=>exploreCleanup?.pause(),resume:()=>exploreCleanup?.resume(),
   onOpenShark:id=>exploreDialog?.open(id)
  });
  journalButton.disabled=false;
  journalButton.onclick=()=>exploreJournal?.open();
  const frame=app.querySelector('.explore-game-frame');
  const loading=frame.querySelector('.explore-loading');
  const regionIndicator=document.createElement('p');
  regionIndicator.className='explore-region-indicator';
  regionIndicator.setAttribute('role','status');
  frame.append(regionIndicator);
  const showError=error=>{
   if(token!==exploreLoadToken)return;
   console.error('[EXPLORE]',error);
   exploreCleanup?.destroy();exploreCleanup=null;
   frame.innerHTML=`<div class="explore-error" role="alert"><h2>THE OCEAN IS TAKING A MOMENT</h2><p>Explore could not start on this device.</p><button class="explore-back-button" data-retry>RETRY</button><a class="explore-back" href="/#home">BACK TO HOME</a></div>`;
   frame.querySelector('[data-retry]').onclick=()=>renderExplore();
   frame.querySelector('a').onclick=e=>{e.preventDefault();setPage('home');};
  };
  const encounters=document.createElement('section');
  encounters.className='explore-encounters';
  encounters.setAttribute('aria-label','Sharks in this region');
  const tools=app.querySelector('.explore-tool-content');
  tools.append(encounters);
  const updateEncounters=region=>{
   const zone=EXPLORE_ZONES.find(item=>item.id===region);
   if(!zone)return;
   regionIndicator.textContent=zone.name;
   encounters.innerHTML=`<p>SHARKS IN ${escape(zone.name.toUpperCase())}</p><div>${zone.sharks.map(id=>`<button type="button" data-encounter="${id}">${escape(SHARKS[id].name)}</button>`).join('')}</div><p class="explore-encounter-status" role="status" aria-live="polite">Select a shark or swim close to it.</p>`;
   encounters.querySelectorAll('[data-encounter]').forEach(button=>button.onclick=()=>exploreCleanup?.interact(button.dataset.encounter));
  };
  exploreCleanup=mountExplore(frame.querySelector('#explore-game'),{config:EXPLORE_CONFIG,zones:EXPLORE_ZONES,progress,playerShark:state.completed?state.result?.primary:null,onRegion:region=>{
   updateEncounters(region);
  },onEncounter:id=>{
   const shark=SHARKS[id];
   if(!shark)return;
   exploreDialog?.open(id);
  },onReady:(error,region)=>{
   if(error){showError(error);return;}
   loading?.remove();
   updateEncounters(region);
   frame.parentElement.querySelectorAll('[data-region]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.region===region)));
  }});
 }catch(error){
  console.error('[EXPLORE] Could not start the exploration scene.',error);
  if(token!==exploreLoadToken)return;
  const stage=app.querySelector('.explore-game-frame');
  if(stage)stage.innerHTML=`<div class="explore-error" role="alert"><h2>THE OCEAN IS TAKING A MOMENT</h2><p>Explore could not start on this device.</p><button class="explore-back-button" data-retry>RETRY</button><a class="explore-back" href="/#home">BACK TO HOME</a></div>`;
  stage?.querySelector('[data-retry]')?.addEventListener('click',()=>renderExplore());
  stage?.querySelector('a')?.addEventListener('click',e=>{e.preventDefault();setPage('home');});
 }
}

async function renderCard(){
 const s=SHARKS[state.result.primary];
 if(!state.name){state.name='SHARK FAN';sessionStorage.setItem('sharkName',state.name);}
 app.innerHTML=frame(`<div class="card-customizer-layout"><div class="card-preview-column"><div class="card-id-stage"><div class="card-preview-wrap"><p class="card-preview-loading">PRINTING YOUR SHARK ID...</p></div></div><div class="card-actions" aria-label="Shark ID actions"><button class="card-pill-button" data-action="download" aria-label="Download Shark ID" title="Download Shark ID"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 3h6v12h6L16 24 7 15h6zM5 25h22v4H5z"/></svg><span>download</span></button><button class="card-pill-button" data-action="share" aria-label="Share Shark ID" title="Share Shark ID"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M18 2h12v12h-5V9L14 20l-4-4L21 5h-3zM4 9h12v5H9v13h14v-7h5v12H4z"/></svg><span>share</span></button><span class="instagram-widget instagram-widget--inline"><a class="instagram-link" href="https://www.instagram.com/theoddbuttons/" target="_blank" rel="noopener noreferrer" aria-label="Check out our Instagram page"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="12" cy="12" r="4"/><circle cx="18" cy="6" r="1" fill="currentColor" stroke="none"/></svg></a><span class="instagram-tooltip" aria-hidden="true">Check out our insta page</span></span><button class="text-button card-retake" data-action="retake">↻ TAKE THE QUIZ AGAIN</button></div></div>${renderCustomizerPanel()}</div>`,'panel--id');

 app.querySelector('[data-action="download"]').onclick=()=>{trackCardAction('download');downloadCard();};
 app.querySelector('[data-action="share"]').onclick=()=>{trackCardAction('share');shareCard();};
 app.querySelector('[data-action="retake"]').onclick=restart;
 bindCustomizerControls();
 await refreshCardPreview(true);
}

function renderCustomizerPanel(){
 const theme=CARD_CUSTOMIZER_DATA.themes.find(item=>item.id===state.customization.theme)||CARD_CUSTOMIZER_DATA.themes[0];
 const tab=state.customization.activeTab;
 const tabButton=(id,label)=>`<button type="button" role="tab" id="custom-tab-${id}" aria-selected="${tab===id}" aria-controls="custom-panel-${id}" data-custom-tab="${id}">${label}</button>`;
 const panels={
  color:`<div class="customizer-swatches">${CARD_CUSTOMIZER_DATA.themes.map(item=>`<button type="button" class="theme-swatch ${theme.id===item.id?'is-selected':''}" data-theme="${item.id}" aria-label="${item.label} theme" aria-pressed="${theme.id===item.id}" style="--swatch:${item.swatch||item.border}"><span></span><b>${item.label}</b></button>`).join('')}</div>`,
  border:`<div class="customizer-shapes">${CARD_CUSTOMIZER_DATA.borders.map(item=>`<button type="button" class="shape-choice ${state.customization.border===item.id?'is-selected':''}" data-border="${item.id}" aria-label="Use ${item.label} border" aria-pressed="${state.customization.border===item.id}"><span class="shape-mask" data-asset="assets/borders/border-${item.id}.png" style="--mask-color:${theme.border}"><canvas width="40" height="40" aria-hidden="true"></canvas><span class="asset-placeholder">${item.label}</span></span><b>${item.label}</b></button>`).join('')}</div>`,
  stickers:`<p class="sticker-limit" aria-live="polite">Choose a sticker to add · ${state.customization.stickers.length}/6</p><div class="customizer-stickers">${CARD_CUSTOMIZER_DATA.stickers.map(item=>`<button type="button" class="sticker-choice" data-sticker="${item.id}" aria-label="Add ${item.label} sticker" ${state.customization.stickers.length>=6?'disabled':''}><span class="sticker-thumb" data-asset="assets/stickers/sticker-${item.id}.png" style="--sticker-color:${item.color}"><img src="assets/stickers/sticker-${item.id}.png" alt="" draggable="false"/><span class="asset-placeholder">${item.label}</span></span><b>${item.label}</b></button>`).join('')}</div><div class="sticker-edit-controls" role="group" aria-label="Selected sticker controls"><button type="button" data-sticker-edit="smaller" aria-label="Make selected sticker smaller" ${state.customization.selectedSticker?'':'disabled'}>−</button><button type="button" data-sticker-edit="larger" aria-label="Make selected sticker larger" ${state.customization.selectedSticker?'':'disabled'}>+</button><button type="button" data-sticker-edit="delete" aria-label="Delete selected sticker" ${state.customization.selectedSticker?'':'disabled'}>Delete</button></div>`,
 };
 return `<aside class="card-customizer" aria-label="Shark ID customization"><div class="customizer-heading"><h2>Customize your ID</h2><button type="button" class="customizer-reset" data-custom-reset aria-label="Reset card customizations">Reset</button></div><div class="customizer-tabs" role="tablist" aria-label="Card customization options">${tabButton('color','Color')}${tabButton('border','Border shape')}${tabButton('stickers','Stickers')}</div><section class="customizer-panel" id="custom-panel-${tab}" role="tabpanel" aria-labelledby="custom-tab-${tab}">${panels[tab]||panels.color}</section></aside>`;
}

function bindCustomizerControls(){
 app.querySelectorAll('[data-custom-tab]').forEach(button=>button.onclick=()=>{
  state.customization.activeTab=button.dataset.customTab;renderCustomizer();
 });
 app.querySelectorAll('[data-custom-tab]').forEach(button=>button.onkeydown=e=>{
  const tabs=[...app.querySelectorAll('[data-custom-tab]')],index=tabs.indexOf(button);
  const next=e.key==='ArrowRight'?(index+1)%tabs.length:e.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:-1;
  if(next>=0){e.preventDefault();tabs[next].click();app.querySelector(`[data-custom-tab="${tabs[next].dataset.customTab}"]`)?.focus();}
 });
 app.querySelectorAll('[data-theme]').forEach(button=>button.onclick=()=>{
  state.customization.theme=button.dataset.theme;renderCustomizer();refreshCardPreview();
 });
 app.querySelectorAll('[data-border]').forEach(button=>button.onclick=()=>{
  state.customization.border=button.dataset.border;renderCustomizer();refreshCardPreview();
 });
 app.querySelectorAll('[data-sticker]').forEach(button=>button.onclick=()=>addSticker(button.dataset.sticker));
 app.querySelectorAll('[data-sticker-edit]').forEach(button=>button.onclick=()=>{
  const item=selectedSticker();if(!item)return;
  if(button.dataset.stickerEdit==='smaller')resizeSelectedSticker(-24);
  else if(button.dataset.stickerEdit==='larger')resizeSelectedSticker(24);
  else deleteSelectedSticker();
 });
 app.querySelector('[data-custom-reset]').onclick=()=>{
  state.customization={theme:'navy',border:'star',stickers:[],activeTab:'color',selectedSticker:null};
  renderCustomizer();refreshCardPreview();
 };
 app.querySelectorAll('.shape-mask').forEach(thumb=>{
  const canvas=thumb.querySelector('canvas');
  loadImageAsset(thumb.dataset.asset).then(image=>{
   if(!thumb.isConnected)return;
   if(!image){thumb.classList.add('is-missing');return;}
   const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,40,40);ctx.drawImage(image,0,0,40,40);
   ctx.globalCompositeOperation='source-in';ctx.fillStyle=getComputedStyle(thumb).getPropertyValue('--mask-color').trim();ctx.fillRect(0,0,40,40);
  });
 });
 app.querySelectorAll('.sticker-thumb').forEach(thumb=>{
  const img=thumb.querySelector('img');
  img.addEventListener('error',()=>thumb.classList.add('is-missing'),{once:true});
 });
}

function renderCustomizer(){
 const old=app.querySelector('.card-customizer');if(!old)return;
 old.outerHTML=renderCustomizerPanel();bindCustomizerControls();
}

function addSticker(kind){
 if(state.customization.stickers.length>=6)return;
 const index=state.customization.stickers.length;
 const size=48;
 const item={id:`sticker-${Date.now()}-${index}`,kind,x:snapCardValue(150+index*66),y:snapCardValue(165+index*48),size};
 state.customization.stickers.push(item);state.customization.selectedSticker=item.id;
 renderStickerLayer();renderCustomizer();refreshCardPreview();
}

function snapCardValue(value){return Math.round(value/6)*6;}
function clampStickerSize(value){return [48,72,96,120,144].reduce((best,size)=>Math.abs(size-value)<Math.abs(best-value)?size:best,48);}
function selectedSticker(){return state.customization.stickers.find(item=>item.id===state.customization.selectedSticker);}
function updateSticker(item,changes={}){
 const focus=describeStickerFocus();
 Object.assign(item,changes);
 item.size=clampStickerSize(item.size);
 item.x=Math.max(90,Math.min(snapCardValue(1110-item.size),snapCardValue(item.x)));
 item.y=Math.max(90,Math.min(snapCardValue(740-item.size),snapCardValue(item.y)));
 renderStickerLayer();renderCustomizer();refreshCardPreview();
 restoreStickerFocus(focus,item.id);
}
function describeStickerFocus(){
 const active=document.activeElement;
 if(active?.dataset?.stickerMove)return{type:'move',value:active.dataset.stickerMove};
 if(active?.dataset?.stickerSize)return{type:'size',value:active.dataset.stickerSize};
 if(active?.dataset?.stickerEdit)return{type:'edit',value:active.dataset.stickerEdit};
 if(active?.dataset?.placement)return{type:'placement',value:active.dataset.placement};
 return null;
}
function restoreStickerFocus(focus,id){
 if(!focus)return;
 requestAnimationFrame(()=>{
  const selector=focus.type==='move'?`[data-sticker-move="${focus.value}"]`:focus.type==='size'?`[data-sticker-size="${focus.value}"]`:focus.type==='edit'?`[data-sticker-edit="${focus.value}"]`:`[data-placement="${id}"]`;
  app.querySelector(selector)?.focus();
 });
}
function moveSelectedSticker(direction){
 const item=selectedSticker();if(!item)return;
 const delta={left:[-6,0],right:[6,0],up:[0,-6],down:[0,6]}[direction];
 updateSticker(item,{x:item.x+delta[0],y:item.y+delta[1]});
}
function resizeSelectedSticker(delta){const item=selectedSticker();if(item)updateSticker(item,{size:item.size+delta});}
function deleteSelectedSticker(){
 const item=selectedSticker();if(!item)return;
 state.customization.stickers=state.customization.stickers.filter(sticker=>sticker!==item);state.customization.selectedSticker=null;
 renderStickerLayer();renderCustomizer();refreshCardPreview();
 requestAnimationFrame(()=>app.querySelector('[data-custom-tab="stickers"]')?.focus());
}

async function refreshCardPreview(animate=false){
 const slot=app.querySelector('.card-preview-wrap');if(!slot)return;
 const revision=++cardPreviewRevision;
 const image=await createSharkCardCanvas();
 if(!slot.isConnected||revision!==cardPreviewRevision)return;
 image.className=`card-preview-img${animate?'':' card-preview-img--live'}`;image.setAttribute('role','img');
 image.setAttribute('aria-label',`Shark ID for ${state.name}, matched with ${SHARKS[state.result.primary].name}`);
 slot.replaceChildren(image,document.createElement('div'));
 const layer=slot.lastElementChild;layer.className='card-sticker-layer';
 renderStickerLayer();
}

function renderStickerLayer(){
 const layer=app.querySelector('.card-sticker-layer');if(!layer)return;
 layer.innerHTML=state.customization.stickers.map(item=>{
  const sticker=CARD_CUSTOMIZER_DATA.stickers.find(entry=>entry.id===item.kind)||{label:item.kind,color:'#CFC2F7'};
  const selected=state.customization.selectedSticker===item.id;
  return `<div class="placed-sticker-group" data-sticker-group="${item.id}" style="left:${item.x/12}%;top:${item.y/7.7}%;width:${item.size/12}%;height:${item.size/7.7}%"><button type="button" class="placed-sticker ${selected?'is-selected':''}" data-placement="${item.id}" aria-label="${sticker.label} sticker. Drag to move. Arrow keys move, plus and minus resize, Delete removes." style="--sticker-color:${sticker.color}"><img src="assets/stickers/sticker-${item.kind}.png" alt="" draggable="false"/><span class="asset-placeholder">${sticker.label}</span></button></div>`;
 }).join('');
 layer.querySelectorAll('.placed-sticker').forEach(button=>{
  button.addEventListener('error',()=>button.classList.add('is-missing'));
  const img=button.querySelector('img');img.addEventListener('error',()=>button.classList.add('is-missing'),{once:true});
  button.onclick=()=>{state.customization.selectedSticker=button.dataset.placement;renderStickerLayer();renderCustomizer();app.querySelector(`[data-placement="${button.dataset.placement}"]`)?.focus();};
  button.onkeydown=e=>{
   const item=state.customization.stickers.find(sticker=>sticker.id===button.dataset.placement);if(!item)return;
   const direction={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];
   if(direction){e.preventDefault();state.customization.selectedSticker=item.id;moveSelectedSticker(direction);}
   else if(e.key==='+'||e.key==='='){e.preventDefault();state.customization.selectedSticker=item.id;resizeSelectedSticker(24);}
   else if(e.key==='-'||e.key==='_'){e.preventDefault();state.customization.selectedSticker=item.id;resizeSelectedSticker(-24);}
   else if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();state.customization.selectedSticker=item.id;deleteSelectedSticker();}
  };
  button.onpointerdown=e=>{
   if(e.button!==0)return;
   const item=state.customization.stickers.find(sticker=>sticker.id===button.dataset.placement);if(!item)return;
   state.customization.selectedSticker=item.id;button.setPointerCapture(e.pointerId);
   const origin={x:e.clientX,y:e.clientY,stickerX:item.x,stickerY:item.y};
   button.onpointermove=move=>{
    if(!button.hasPointerCapture(move.pointerId))return;
    const bounds=layer.getBoundingClientRect();
    item.x=snapCardValue(origin.stickerX+(move.clientX-origin.x)*1200/bounds.width);
    item.y=snapCardValue(origin.stickerY+(move.clientY-origin.y)*770/bounds.height);
    item.x=Math.max(90,Math.min(snapCardValue(1110-item.size),snapCardValue(item.x)));item.y=Math.max(90,Math.min(snapCardValue(740-item.size),snapCardValue(item.y)));
    button.parentElement.style.left=`${item.x/12}%`;button.parentElement.style.top=`${item.y/7.7}%`;
   };
   button.classList.add('is-selected');app.querySelectorAll('.placed-sticker').forEach(sticker=>{if(sticker!==button)sticker.classList.remove('is-selected');});renderCustomizer();
   button.onpointerup=button.onpointercancel=()=>{if(button.hasPointerCapture(e.pointerId))button.releasePointerCapture(e.pointerId);button.onpointermove=null;renderStickerLayer();renderCustomizer();refreshCardPreview();};
   e.preventDefault();
  };
 });
}

async function createSharkCardCanvas({template=false}={}){
 await document.fonts.ready;
 const canvas=document.createElement('canvas');
 canvas.width=1200;
 canvas.height=770;
 const ctx=canvas.getContext('2d');
 ctx.imageSmoothingEnabled=false;
 const s=SHARKS[state.result.primary];
 const theme=CARD_CUSTOMIZER_DATA.themes.find(item=>item.id===state.customization.theme)||CARD_CUSTOMIZER_DATA.themes[0];
 const navy=theme.text,cream='#fbf9ff',blue=theme.tint;
 const card={x:70,y:70,w:1060,h:680},footerY=650;
 let border=theme.border;
 if(theme.borderEnd){
  border=ctx.createLinearGradient(0,card.y,0,card.y+card.h);
  border.addColorStop(0,theme.border);border.addColorStop(1,theme.borderEnd);
 }
 // Leave the canvas outside the card fully transparent.
 ctx.fillStyle='rgba(19,55,94,.18)';steppedRect(ctx,card.x,card.y+12,card.w,card.h,24);ctx.fill();
 ctx.strokeStyle=border;ctx.lineWidth=20;steppedRect(ctx,card.x+10,card.y+10,card.w-20,card.h-20,22);ctx.stroke();
 ctx.fillStyle=cream;steppedRect(ctx,card.x+18,card.y+18,card.w-36,card.h-36,18);ctx.fill();
 ctx.strokeStyle=border;ctx.lineWidth=4;steppedRect(ctx,card.x+21,card.y+21,card.w-42,card.h-42,16);ctx.stroke();

 // Header and membership copy.
 ctx.fillStyle=navy;ctx.beginPath();ctx.arc(600,114,12,0,Math.PI*2);ctx.fill();
 ctx.fillStyle=blue;ctx.beginPath();ctx.arc(600,114,8,0,Math.PI*2);ctx.fill();
 const borderChoice=CARD_CUSTOMIZER_DATA.borders.find(item=>item.id===state.customization.border)||CARD_CUSTOMIZER_DATA.borders[0];
 const borderImage=await loadImageAsset(`assets/borders/border-${borderChoice.id}.png`);
 // Keep the reference card's original decoration: two corner marks and one
 // short row of small marks between the certificate copy and member fields.
 drawBorderDecoration(ctx,borderImage,130,150,44,borderChoice.label,border);
 drawBorderDecoration(ctx,borderImage,1070,150,44,borderChoice.label,border);
 // Keep the entire heading inside the left column so it never collides with the portrait.
 const headingX=415;
 ctx.textAlign='center';ctx.fillStyle=navy;
 ctx.font='600 40px Pixelify Sans';ctx.fillText('SHARK CLUB CARD',headingX,198);
 ctx.font='19px Pixelify Sans';ctx.fillText('SPECIAL IDENTITY CARD',headingX,234);
 ctx.font='12px Pixelify Sans';ctx.fillText('as an authorized member of',headingX,254);
 ctx.font='600 25px Pixelify Sans';ctx.fillText('The Shark Keeper Club',headingX,287);
 ctx.font='11px Pixelify Sans';
 ctx.fillText('THIS CARD CERTIFIES THAT THIS PERSON IS A PERMANENT MEMBER OF',headingX,313);
 ctx.fillText('THE SHARK CLUB AND MUST CARRY THEIR SHARK TO PROVE IT.',headingX,330);

 for(let x=132;x<690;x+=38)drawBorderDecoration(ctx,borderImage,x,366,16,borderChoice.label,border);

 // Name, match, and traits.
 ctx.textAlign='left';ctx.fillStyle=navy;ctx.font='15px Pixelify Sans';
 ctx.fillText('NAME',132,401);ctx.fillText('YOUR SHARK',424,401);
 drawCardField(ctx,132,412,275,46,border,cream);drawCardField(ctx,424,412,275,46,border,cream);
 ctx.font='20px Pixelify Sans';
 if(template){ctx.fillStyle='#8796ab';ctx.fillText('Type name here',147,442);}
 else fitText(ctx,state.name,147,442,245);
 if(!template)fitText(ctx,s.name,439,442,245);
 ctx.fillStyle=navy;ctx.font='15px Pixelify Sans';ctx.fillText('PERSONALITY TRAITS',132,487);
 const traitColors=['#bdf0cf','#f7c6dc','#cfc2f7'];
 s.traits.forEach((trait,i)=>{
  const x=132+i*190;
  ctx.fillStyle=traitColors[i%traitColors.length];ctx.fillRect(x,500,176,42);
  ctx.strokeStyle=border;ctx.lineWidth=3;ctx.strokeRect(x,500,176,42);
  if(!template){ctx.textAlign='center';ctx.font='19px Pixelify Sans';ctx.fillStyle=navy;fitText(ctx,trait,x+88,527,160);}
 });

 ctx.textAlign='left';ctx.fillStyle=navy;ctx.font='15px Pixelify Sans';ctx.fillText('ABOUT THE SHARK',132,575);
 drawCardField(ctx,132,585,567,60,border,cream);
 if(!template){ctx.font='14px Pixelify Sans';wrapText(ctx,s.about,146,608,540,17,2);}

 // Portrait and barcode.
 const portrait={x:745,y:218,w:300,h:300};
 ctx.fillStyle=cream;ctx.fillRect(portrait.x,portrait.y,portrait.w,portrait.h);
 ctx.strokeStyle=border;ctx.lineWidth=5;ctx.strokeRect(portrait.x,portrait.y,portrait.w,portrait.h);
 ctx.clearRect(portrait.x+10,portrait.y+10,portrait.w-20,portrait.h-20);
 ctx.fillStyle=blue;ctx.fillRect(portrait.x+10,portrait.y+10,portrait.w-20,portrait.h-20);
 if(!template){
  try{
   const img=new Image();
   img.src=s.image;
   await img.decode();
   const inset=20,scale=Math.min((portrait.w-inset*2)/img.width,(portrait.h-inset*2)/img.height);
   const w=img.width*scale,h=img.height*scale;
   ctx.drawImage(img,portrait.x+(portrait.w-w)/2,portrait.y+(portrait.h-h)/2,w,h);
  }catch{}
 }
 ctx.textAlign='left';ctx.fillStyle=navy;ctx.font='12px Pixelify Sans';
 ctx.fillText(template?'MEMBER ID NO. 00000-014':`MEMBER ID NO. ${s.id.toUpperCase()}-${String(state.name.length+14).padStart(3,'0')}`,745,544);
 drawBarcode(ctx,745,554,300,42,template?'00000-014':`${state.name}-${s.id}`,navy);

 ctx.save();steppedRect(ctx,card.x+22,card.y+22,card.w-44,card.h-44,16);ctx.clip();
 ctx.fillStyle=border;ctx.fillRect(card.x,footerY,card.w,card.y+card.h-footerY);ctx.restore();
 ctx.textAlign='left';ctx.fillStyle=cream;ctx.font='600 25px Pixelify Sans';ctx.fillText('a life time expiry',112,690);
 ctx.font='16px Pixelify Sans';ctx.fillText('must be shared with all our friends',112,713);
 ctx.beginPath();ctx.fillStyle=theme.tint;ctx.arc(670,690,33,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=cream;ctx.lineWidth=2;ctx.stroke();
 ctx.textAlign='center';ctx.fillStyle=navy;ctx.font='12px Pixelify Sans';ctx.fillText('ONE OF 14',670,694);
 ctx.fillStyle=cream;ctx.fillRect(745,668,300,44);ctx.fillStyle=navy;
 ctx.font='15px Pixelify Sans';ctx.fillText('ALL YOU NEED IS A SHARK',895,696);ctx.textAlign='left';

 if(!template){
  for(const item of state.customization.stickers){
   const sticker=CARD_CUSTOMIZER_DATA.stickers.find(entry=>entry.id===item.kind)||{label:item.kind,color:'#CFC2F7'};
   const image=await loadImageAsset(`assets/stickers/sticker-${item.kind}.png`);
   if(image){ctx.drawImage(image,item.x,item.y,item.size,item.size);}
   else drawStickerPlaceholder(ctx,item,sticker,navy);
  }
 }

 return canvas;
}

async function downloadCard(){
 const canvas=await createSharkCardCanvas();
 canvas.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='my-shark-id.png';
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(a.href),1500);
 });
}

function trackCardAction(action){
 counterRpc('record_card_action',{
  p_event_id:newQuizId(),
  p_action:action
 },{keepalive:true}).catch(error=>console.warn(`Could not record Shark ID ${action} analytics.`,error));
}

function drawCardField(ctx,x,y,width,height,border,fill){
 ctx.save();
 ctx.fillStyle=fill;
 ctx.fillRect(x,y,width,height);
 ctx.strokeStyle=border;
 ctx.lineWidth=3;
 ctx.strokeRect(x,y,width,height);
 ctx.restore();
}

const imageAssetCache=new Map();
function loadImageAsset(src){
 if(imageAssetCache.has(src))return imageAssetCache.get(src);
 const pending=new Promise(resolve=>{
  const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=src;
 });
 imageAssetCache.set(src,pending);return pending;
}

function drawBorderDecoration(ctx,image,x,y,size,label,color){
 if(image){
  const mask=document.createElement('canvas');mask.width=mask.height=size;
  const maskCtx=mask.getContext('2d');maskCtx.imageSmoothingEnabled=false;
  maskCtx.drawImage(image,0,0,size,size);maskCtx.globalCompositeOperation='source-in';maskCtx.fillStyle=color;maskCtx.fillRect(0,0,size,size);
  ctx.drawImage(mask,x-size/2,y-size/2,size,size);return;
 }
 const glyph={star:'★',heart:'♥',bubble:'◉',fish:'◆',shell:'◖',wave:'≈',sparkle:'✦',button:'◎'}[label.toLowerCase()]||'◆';
 ctx.save();ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${Math.max(10,size*.82)}px Pixelify Sans`;ctx.fillText(glyph,x,y);ctx.restore();
}

function drawStickerPlaceholder(ctx,item,definition,borderColor){
 ctx.save();ctx.fillStyle=definition.color;ctx.fillRect(item.x,item.y,item.size,item.size);
 ctx.strokeStyle=borderColor;ctx.lineWidth=3;ctx.strokeRect(item.x+1.5,item.y+1.5,item.size-3,item.size-3);
 ctx.fillStyle=borderColor;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${Math.max(9,Math.min(15,item.size/4))}px Pixelify Sans`;
 ctx.fillText(definition.label.toUpperCase().slice(0,8),item.x+item.size/2,item.y+item.size/2,item.size-6);ctx.restore();
}

function steppedRect(ctx,x,y,width,height,step=16){
 ctx.beginPath();
 ctx.moveTo(x+step,y);ctx.lineTo(x+width-step,y);ctx.lineTo(x+width-step,y+step/2);ctx.lineTo(x+width-step/2,y+step/2);ctx.lineTo(x+width-step/2,y+step);ctx.lineTo(x+width,y+step);
 ctx.lineTo(x+width,y+height-step);ctx.lineTo(x+width-step/2,y+height-step);ctx.lineTo(x+width-step/2,y+height-step/2);ctx.lineTo(x+width-step,y+height-step/2);ctx.lineTo(x+width-step,y+height);
 ctx.lineTo(x+step,y+height);ctx.lineTo(x+step,y+height-step/2);ctx.lineTo(x+step/2,y+height-step/2);ctx.lineTo(x+step/2,y+height-step);ctx.lineTo(x,y+height-step);
 ctx.lineTo(x,y+step);ctx.lineTo(x+step/2,y+step);ctx.lineTo(x+step/2,y+step/2);ctx.lineTo(x+step,y+step/2);ctx.closePath();
}

function fitText(ctx,text,x,y,maxWidth,fontSize=18){
 let size=fontSize;
 while(size>11){ctx.font=`${size}px Pixelify Sans`;if(ctx.measureText(text).width<=maxWidth)break;size-=1;}
 ctx.fillText(text,x,y);
}

function drawBarcode(ctx,x,y,width,height,seed,color='#173d68'){
 let offset=0;ctx.fillStyle=color;
 for(let i=0;i<seed.length*5&&offset<width;i++){
  const code=seed.charCodeAt(i%seed.length),bar=(code>>(i%7))&1,barWidth=(i%4===0)?3:2;
  if(bar)ctx.fillRect(x+offset,y,barWidth,height);
  offset+=barWidth+2;
 }
}

function drawStar(ctx,x,y,r,color='#13375e'){
 ctx.save();
 ctx.translate(x,y);
 ctx.beginPath();
 ctx.fillStyle=color;
 for(let i=0;i<10;i++){
  const a=-Math.PI/2+i*Math.PI/5;
  const rad=i%2?r*.45:r;
  ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
 }
 ctx.closePath();
 ctx.fill();
 ctx.restore();
}

function wrapText(ctx,text,x,y,maxWidth,lineHeight,maxLines=Infinity){
 let line='';
 let lines=0;
 for(const word of text.split(' ')){
  const test=line+word+' ';
  if(ctx.measureText(test).width>maxWidth&&line){
   if(lines>=maxLines-1){ctx.fillText(`${line.trimEnd()}…`,x,y);return;}
   ctx.fillText(line,x,y);
   line=word+' ';
   y+=lineHeight;
   lines++;
  }else line=test;
 }
 ctx.fillText(line,x,y);
}

async function shareCard(){
 const url=new URL(location.href);
 url.hash='card';
 url.searchParams.set('shark',state.result.primary);
 url.searchParams.set('name',state.name);
 url.searchParams.set('theme',state.customization.theme);
 url.searchParams.set('border',state.customization.border);
 url.searchParams.set('stickers',btoa(JSON.stringify(state.customization.stickers.map(({kind,x,y,size})=>({kind,x,y,size})))));
 const data={
  title:'My Shark ID',
  text:`I’m ${SHARKS[state.result.primary].title}! Find your shark:`,
  url:url.toString()
 };

 if(navigator.share){
  try{
   await navigator.share(data);
   return;
  }catch{}
 }

 try{
  await navigator.clipboard.writeText(data.url);
  alert('Quiz link copied!');
 }catch{
  prompt('Copy this quiz link:',data.url);
 }
}

function applySharedCardFromUrl(){
 const params=new URLSearchParams(location.search),shark=params.get('shark');
 if(!shark||!SHARKS[shark])return false;
 const theme=params.get('theme'),border=params.get('border');
 if(CARD_CUSTOMIZER_DATA.themes.some(item=>item.id===theme))state.customization.theme=theme;
 if(CARD_CUSTOMIZER_DATA.borders.some(item=>item.id===border))state.customization.border=border;
 state.name=(params.get('name')||'SHARK FAN').slice(0,24);
 state.result={primary:shark,secondary:shark};state.page='card';
 try{
  const incoming=JSON.parse(atob(params.get('stickers')||'[]'));
  if(Array.isArray(incoming))state.customization.stickers=incoming.slice(0,6).filter(item=>CARD_CUSTOMIZER_DATA.stickers.some(entry=>entry.id===item.kind)&&Number.isFinite(item.x)&&Number.isFinite(item.y)&&Number.isFinite(item.size)).map((item,index)=>{
   const size=clampStickerSize(item.size);
   return{id:`shared-${index}`,kind:item.kind,x:Math.max(90,Math.min(snapCardValue(1110-size),snapCardValue(item.x))),y:Math.max(90,Math.min(snapCardValue(740-size),snapCardValue(item.y))),size};
  });
 }catch{state.customization.stickers=[];}
 return true;
}

function renderInfo(page){
 if(page==='what')return renderWhat();
 if(page==='why')return renderWhy();
 if(page==='who')return renderWho();
 renderWhere();
}

function renderWhat(){
 const count=Number(localStorage.getItem('sharksMatched')||0);

 app.innerHTML=frame(`<div class="what-content"><header class="what-heading"><h1 class="what-title">WHAT IS THIS?</h1><img class="what-title-cat" src="assets/what-title-cat.png" alt=""/></header><div class="what-accent" aria-hidden="true"><i></i><i></i><i></i></div><div class="what-copy"><p>this is a website where you answer some questions, and get a shark that matches your personality, learn and explore ocean life!</p><p>you get a personalized shark ID that you can download and share with your friends :D</p></div><div class="what-steps"><article class="what-step"><div class="what-step-number">1</div><h2>ANSWER</h2><p>10 quick, fun questions</p></article><article class="what-step"><div class="what-step-number">2</div><h2>MEET</h2><p>the shark that is you</p></article><article class="what-step"><div class="what-step-number">3</div><h2>SHARE</h2><p>download your shark ID</p></article></div><div class="what-counter"><img class="what-counter-icon" src="assets/what-counter-shark.png" alt=""/><span class="what-counter-label">SHARKS MATCHED SO FAR</span><div class="what-counter-digits digits" aria-live="polite">${String(count).replace(/\B(?=(\d{3})+(?!\d))/g,',').split('').map(d=>d===','?'<span>,</span>':`<b>${d}</b>`).join('')}</div></div></div>`,'panel--what');

 refreshCounter();
}

async function refreshCounter(){
 const digits=app.querySelector('.digits');
 if(!digits)return;

 let count=Number(localStorage.getItem('sharksMatched')||0);

 try{
  const remote=await counterRpc('get_count');
  if(Number.isFinite(remote)){
   count=remote;
   localStorage.setItem('sharksMatched',String(count));
  }
 }catch{}

 if(!digits.isConnected)return;

 const next=String(count).replace(/\B(?=(\d{3})+(?!\d))/g,',');
 if(digits.textContent!==next){
  digits.innerHTML=next.split('').map(d=>d===','?'<span>,</span>':`<b>${d}</b>`).join('');
 }
}

window.setInterval(()=>{
 if(state.page==='what'&&!document.hidden)refreshCounter();
},60000);

function renderWhy(){
 app.innerHTML=frame(`<div class="why-content"><header class="why-heading"><h1 class="page-title why-title">WHY IS THIS?</h1><img class="why-title-cat" src="assets/why-title-cat.png" alt=""/></header><div class="accent why-accent" aria-hidden="true"><i></i><i></i><i></i></div><div class="stats why-stats"><article class="stat why-stat"><span class="pill pill--pink">PEOPLE vs SHARKS</span><div class="stat__num">70 MILLION</div><p>sharks are killed by people every year (estimated)</p></article><div class="vs">VS</div><article class="stat why-stat"><span class="pill pill--mint">SHARKS vs PEOPLE</span><div class="stat__num">80</div><p>humans are attacked by sharks every year</p></article></div><div class="why-ladder banner"><p>sharks have been mischaracterized so much.&nbsp;&nbsp;<img class="why-ladder-shark" src="assets/why-ladder-shark.png" alt=""/>&nbsp;&nbsp;They are deadly of course, but not as much they have been portrayed to be!</p></div><div class="why-dino banner"><p>sharks have been here even before the dinosaurs, keeping the ecosystem in check. We wish this spot to be safe space for all those who love ocean life&nbsp;&nbsp;<img class="why-dino-fish" src="assets/why-dino-fish.png" alt=""/>&nbsp;&nbsp;and wish learn about them&nbsp;&nbsp;<img class="why-dino-shark" src="assets/why-dino-shark.png" alt=""/>&nbsp;!</p></div></div>`,'panel--why');
}

function renderWho(){
 app.innerHTML=frame(`<div class="who-content"><header class="who-heading"><h1 class="page-title who-title">WHO IS THIS?</h1><img class="who-title-cat" src="assets/who-title-cat.png" alt=""/></header><div class="accent who-accent" aria-hidden="true"><i></i><i></i><i></i></div><p class="subtitle who-subtitle">a catalogue for sharks. 14 of them, and one of them is you.</p><div class="catalogue who-catalogue">${CATALOGUE_ORDER.map(id=>{
  const s=SHARKS[id];
  return `<button class="tile ${state.result?.primary===id?'is-yours':''}" data-shark="${id}" aria-label="Learn about ${escape(s.name)}" style="--shark-color:${ZONES[id].color}"><span class="tile__art"><img src="${s.image}" alt=""/></span><span>${escape(s.name.replace(' Shark','').toUpperCase())}</span>${state.result?.primary===id?'<small>YOUR SHARK</small>':''}</button>`
 }).join('')}</div></div>`,'panel--who');

 app.querySelectorAll('[data-shark]').forEach(b=>b.onclick=()=>openShark(b.dataset.shark));
}

function openShark(id){
 const s=SHARKS[id];

 dialog.classList.remove('folio-construction-dialog');
 dialog.classList.remove('whats-new-dialog');
 dialog.setAttribute('aria-labelledby','dialog-title');

 dialog.innerHTML=`<button class="dialog-close" aria-label="Close">×</button><img class="dialog-art" src="${s.image}" alt="${escape(s.name)}"/><h2 id="dialog-title">${escape(s.name)}</h2><h3>${escape(s.nickname)}</h3><div class="traits">${s.traits.map(t=>`<span class="trait">${escape(t)}</span>`).join('')}</div><p>${escape(s.about)}</p><p><b>FOUND IN</b><br/>${escape(s.found)}</p>`;

 dialog.showModal();
 dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
}

function renderWhere(){
 const markers=[
  ['thresher',-4,166,70,90,-4,176,70,70],['hammerhead',36,276,90,90,46,286,70,70],
  ['whale',676,396,90,90,686,406,70,70],['nurse',376,286,70,70,386,296,50,50],
  ['lemon',236,176,70,70,246,186,50,50],['cookiecutter',916,226,80,90,926,236,70,70],
  ['epaulette',756,356,70,60,766,366,50,50],['greenland',286,66,90,80,296,66,70,70],
  ['spinner',286,316,90,90,296,326,70,70],['tangerine',216,226,50,60,216,246,30,30],
  ['greatwhite',466,416,90,80,476,426,70,60],['tiger',926,366,70,70,936,376,50,50],
  ['goblin',906,116,90,90,916,126,70,70],['wobbegong',916,426,70,70,926,436,50,50]
 ];
 app.innerHTML=frame(`<div class="where-content"><h1 class="page-title where-title">WHERE ARE THEY?</h1><img class="where-title-fish" src="assets/where-title-fish.png" alt=""/><p class="subtitle where-subtitle">hover over a glowing spot to meet the sharks that live there</p><div class="where-map-scroll"><div class="where-map" role="group" aria-label="Map showing where the 14 shark species are found"><img class="where-land" src="assets/where-land.svg" alt="Pixel map of the world"/><img class="where-coast" src="assets/where-coast.svg" alt=""/>${markers.map(([id,rx,ry,rw,rh,sx,sy,sw,sh])=>{const asset=id==='greatwhite'?'great-white':id;return `<button class="where-hotspot" data-where-shark="${id}" aria-label="${escape(SHARKS[id].name)}. ${escape(SHARKS[id].found)}" style="left:${rx*.1}cqw;top:${ry*.1}cqw;width:${rw*.1}cqw;height:${rh*.1}cqw;--shark-left:${(sx-rx)/rw*100}%;--shark-top:${(sy-ry)/rh*100}%;--shark-width:${sw*.1}cqw;--shark-height:${sh*.1}cqw"><img class="where-hotspot-ring" src="assets/where-ring-${asset}.svg" alt=""/>${id==='hammerhead'?'<img class="where-hover-halo" src="assets/where-hover-halo.svg" alt=""/>':''}<img class="where-hotspot-shark" src="assets/where-${asset}.svg" alt=""/></button>`}).join('')}<aside class="map-card" aria-live="polite"></aside></div></div></div>`,'panel--where');

 const wrap=app.querySelector('.where-map');
 const card=app.querySelector('.map-card');

 const show=id=>{
  const s=SHARKS[id];
  card.style.setProperty('--spot',ZONES[id].color);
  card.innerHTML=`<img src="${s.image}" alt="Pixel art ${escape(s.name)}"/><div><h3>${escape(s.name)}</h3><p class="nick">${escape(s.nickname)}</p><p>${escape(s.found)}</p></div>`;
  wrap.classList.add('is-hovering');
 };

 app.querySelectorAll('[data-where-shark]').forEach(b=>{
  b.onpointerenter=()=>show(b.dataset.whereShark);
  b.onfocus=()=>show(b.dataset.whereShark);
  b.onclick=()=>show(b.dataset.whereShark);
 });

 wrap.onpointerleave=()=>wrap.classList.remove('is-hovering');
}

document.querySelectorAll('.nav__link').forEach(a=>a.addEventListener('click',e=>{
 e.preventDefault();
 if(a.dataset.page==='sharkfolio')return openSharkfolio(state.result?.primary);
 setPage(a.dataset.page);
}));

window.addEventListener('hashchange',()=>{
 const p=location.hash.slice(1);
 if(p.startsWith('sharkfolio')){
  const id=p.split('/')[1];if(SHARKS[id])state.folioSharkId=id;
  setPage('sharkfolio');return;
 }
 if(['what','why','who','where','quiz','home'].includes(p))setPage(p);
});

window.addEventListener('popstate',()=>{
 if(location.pathname.replace(/\/$/,'')==='/explore')setPage('explore');
 else if(state.page==='explore')setPage('home');
});

document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&dialog.open)dialog.close();
 if(e.altKey&&e.key==='ArrowLeft'&&state.index>0){
  state.index--;
  state.order=[];
  renderQuiz();
 }
});

const hash=location.hash.slice(1);
if(location.pathname.replace(/\/$/,'')==='/explore')state.page='explore';
else if(!applySharedCardFromUrl()){
 if(hash.startsWith('sharkfolio')){const id=hash.split('/')[1];state.folioSharkId=SHARKS[id]?id:'thresher';state.page='sharkfolio';}
 else if(['what','why','who','where'].includes(hash))state.page=hash;
}
render();
if(state.page==='home')openWhatsNew();

/* Pixel-stepped corners: remember each box's original border paint and width
   (the CSS then redraws the border as a ring so the stepped corners stay continuous). */
const PX_BOXES = '.sound-toggle, .answer, .pixel-button, .field-box, .trait, .about-box, .id-photo, .tile__art';
function liftPixelBoxes() {
  document.querySelectorAll('.panel:not([data-ring]):not(.panel--id):not(.panel--home):not(.panel--what):not(.panel--why):not(.panel--who):not(.panel--where):not(.panel--quiz):not(.panel--folio)').forEach((p) => {
    const cs = getComputedStyle(p);
    p.style.setProperty('--ring-image', cs.backgroundImage);
    p.style.setProperty('--ring-color', cs.backgroundColor);
    p.style.setProperty('--ring', cs.paddingTop);
    p.setAttribute('data-ring', '');
  });
  document.querySelectorAll(`${PX_BOXES}`).forEach((el) => {
    if (el.hasAttribute('data-px')) return;
    const cs = getComputedStyle(el);
    const bw = parseFloat(cs.borderTopWidth);
    if (!bw) return;
    el.style.setProperty('--bc', cs.borderTopColor);
    el.style.setProperty('--bw', `${bw}px`);
    el.setAttribute('data-px', '');
  });
}
new MutationObserver(liftPixelBoxes).observe(document.body, { childList: true, subtree: true });
liftPixelBoxes();
