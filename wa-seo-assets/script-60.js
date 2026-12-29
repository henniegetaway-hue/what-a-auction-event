
(()=>{
const button=document.getElementById('cliviaAdviceChoosePhotos'), input=document.getElementById('cliviaAdvicePhotoFiles'), status=document.getElementById('cliviaAdvicePhotoStatus'), preview=document.getElementById('cliviaAdvicePhotoPreview');
let adviceOwnerVerified=false, busy=false, generation=0;
const adviceViewer=document.createElement('dialog');
adviceViewer.setAttribute('aria-label','Enlarged Clivia photograph');
adviceViewer.style.cssText='position:fixed;inset:0;margin:auto;width:100vw;max-width:none;height:100dvh;max-height:none;padding:12px;border:0;background:rgba(0,0,0,.96);box-sizing:border-box;z-index:2147483647;overflow:auto';
const adviceLarge=document.createElement('img');adviceLarge.style.cssText='display:block;max-width:100%;max-height:calc(100dvh - 24px);width:auto;height:auto;object-fit:contain;margin:auto;cursor:zoom-out';
const adviceClose=document.createElement('button');adviceClose.type='button';adviceClose.textContent='×';adviceClose.setAttribute('aria-label','Close photograph');adviceClose.style.cssText='position:fixed;top:12px;right:12px;z-index:1;border:0;border-radius:50%;width:44px;height:44px;background:white;color:black;font-size:28px;cursor:pointer';
adviceViewer.append(adviceLarge,adviceClose);document.body.append(adviceViewer);
adviceViewer.addEventListener('click',()=>adviceViewer.close());
adviceViewer.addEventListener('close',()=>adviceLarge.removeAttribute('src'));
window.openCliviaPhotoViewer = function(url,alt){adviceLarge.src=url;adviceLarge.alt=alt;if(!adviceViewer.open)adviceViewer.showModal();};

const bucket=()=>cliviaSupabase.storage.from('clivia-advice-photos');
const sign=document.getElementById('adviceOwnerSignIn'), form=document.getElementById('adviceOwnerForm');
form.hidden=true;sign.hidden=true;button.hidden=false;button.disabled=true;
function renderPhoto(path){
 const url=bucket().getPublicUrl(path).data.publicUrl;
 const card=document.createElement('div');card.style.cssText='display:flex;flex-direction:column;gap:4px;padding:5px;background:white;border-radius:8px';
 const img=document.createElement('img');img.src=url;img.alt='Clivia advice photograph';img.style.cssText='width:100%;height:auto;border-radius:5px;cursor:zoom-in';img.tabIndex=0;img.onclick=()=>window.openCliviaPhotoViewer(url,img.alt);img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();window.openCliviaPhotoViewer(url,img.alt);}};card.append(img);
 if(adviceOwnerVerified){const del=document.createElement('button');del.type='button';del.textContent='DELETE';del.style.cssText='align-self:flex-end;background:#b51e25;color:white;border:0;border-radius:5px;padding:5px 9px;font-size:10px;font-weight:bold';del.onclick=async()=>{if(!confirm('Permanently delete this photograph?'))return;del.disabled=true;try{const {error}=await bucket().remove([path]);if(error)throw error;await refresh();}catch(e){status.textContent='Delete failed: '+e.message;del.disabled=false;}};card.append(del);}preview.append(card);
}
async function refresh(){const seq=++generation;let allowed=false;try{const {data,error}=await cliviaSupabase.rpc('clivia_advice_is_owner');allowed=!error&&data===true;}catch{}if(seq!==generation)return;adviceOwnerVerified=allowed;button.hidden=false;button.disabled=!allowed||busy;try{let all=[],offset=0;while(true){const {data,error}=await bucket().list('',{limit:100,offset,sortBy:{column:'name',order:'desc'}});if(error)throw error;all.push(...data.filter(x=>x.id&&/\.(jpg|png|webp)$/i.test(x.name)));if(data.length<100)break;offset+=100;}if(seq!==generation)return;preview.replaceChildren();all.forEach(x=>renderPhoto(x.name));status.textContent=allowed?'Owner recognised. Photographs are saved permanently.':'';}catch(e){status.textContent='Could not load photographs: '+e.message;}}
button.onclick=e=>{e.preventDefault();if(adviceOwnerVerified&&!busy)input.click();else if(!busy)status.textContent='Please sign in with your authorised Owner account to upload photographs.';};
input.onchange=async()=>{if(busy||!adviceOwnerVerified)return;busy=true;button.disabled=true;let saved=0,failed=[];const files=Array.from(input.files);input.value='';try{for(const f of files){const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[f.type];if(!ext||f.size>5242880){failed.push(f.name+': invalid format or over 5 MB');continue;}status.textContent='Saving photograph '+(saved+failed.length+1)+' of '+files.length;const path=Date.now()+'-'+crypto.randomUUID()+'.'+ext;const {error}=await bucket().upload(path,f,{contentType:f.type,upsert:false});if(error)failed.push(f.name+': '+error.message);else saved++;}}catch(e){failed.push(e.message);}finally{busy=false;await refresh();status.textContent=saved+' photograph(s) saved permanently.'+(failed.length?' Failed: '+failed.join('; '):'');}};
refresh();try{cliviaSupabase.auth.onAuthStateChange(()=>{setTimeout(refresh,0);});}catch{}

})();
