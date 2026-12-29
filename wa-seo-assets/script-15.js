(function(){
"use strict";
const launcher=document.getElementById('globalSearchLauncher'), overlay=document.getElementById('globalSearchOverlay'), input=document.getElementById('globalSearchInput'), results=document.getElementById('globalSearchResults');
if(!launcher||!overlay||!input||!results)return;
// Search only public auction content already rendered on this device.
// Private group membership, account and admin records must never be indexed.
const permittedPages=['pageLive','pagePublicEvent','pageEventSampleLanding'];
const permittedCards=['.lotCard','.lot-card','.auctionCard','.auction-card','.eventLotCard','.event-lot-card','.plantCard','.plant-card','.eventSampleCard'];
const excluded='input,textarea,select,script,style,[type=password],[contenteditable=true],button,a';
function readable(node){const clone=node.cloneNode(true);clone.querySelectorAll(excluded).forEach(el=>el.remove());return (clone.textContent||'').replace(/\s+/g,' ').trim();}
function publicSearchEntries(){const entries=[];const seen=new Set();
 document.querySelectorAll(permittedPages.map(x=>'#'+x).join(',')).forEach(page=>{
  page.querySelectorAll(permittedCards.join(',')).forEach(card=>{
   if(card.closest('[hidden],[aria-hidden=true]')||card.classList.contains('hidden'))return;
   const t=readable(card).slice(0,380);if(!t||seen.has(t))return;
   seen.add(t);entries.push({text:t,title:t.slice(0,95),page,element:card});
  });
  page.querySelectorAll('h1,h2,h3').forEach(h=>{
   if(h.closest('[hidden],[aria-hidden=true]')||h.classList.contains('hidden'))return;
   const t=readable(h).slice(0,160);if(!t||seen.has(t))return;
   seen.add(t);entries.push({text:t,title:t,page,element:h});
  });
 });return entries;
}
function navigateResult(entry){
 const id=entry.page.id;
 if(id==='pageLive' && typeof window.showPage==='function')window.showPage('live');
 else if(id==='pagePublicEvent' && typeof window.showPage==='function')window.showPage('publicEvent');
 else if(id==='pageEventSampleLanding' && typeof window.showEventSampleLanding==='function')window.showEventSampleLanding();
 else return false;
 overlay.hidden=true;
 requestAnimationFrame(()=>{if(entry.element.isConnected)entry.element.scrollIntoView({behavior:'smooth',block:'center'});});
 return true;
}
function run(){const q=input.value.trim().toLocaleLowerCase();results.replaceChildren();
 if(q.length<2){const p=document.createElement('p');p.textContent='Type at least 2 letters to search.';results.append(p);return;}
 const found=publicSearchEntries().filter(e=>e.text.toLocaleLowerCase().includes(q)).slice(0,60);
 if(!found.length){const p=document.createElement('p');p.textContent='No matching public items currently loaded on this device.';results.append(p);return;}
 found.forEach(e=>{const b=document.createElement('button');b.type='button';const title=document.createElement('strong'),sub=document.createElement('small');title.textContent=e.title;sub.textContent=e.text.slice(0,220);b.append(title,sub);b.addEventListener('click',()=>navigateResult(e));results.append(b);});
}
launcher.addEventListener('click',()=>{overlay.hidden=false;input.value='';run();input.focus();});document.getElementById('globalSearchClose').addEventListener('click',()=>overlay.hidden=true);overlay.addEventListener('click',e=>{if(e.target===overlay)overlay.hidden=true;});document.addEventListener('keydown',e=>{if(e.key==='Escape')overlay.hidden=true;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();launcher.click();}});input.addEventListener('input',run);
})();