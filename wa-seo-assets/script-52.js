
/* Dedicated WHAT A AUCTION EVENT group page, separate from personal creator-load. */
const langebaanShareGroupId='25912ee5-2cc9-4ae7-a7b8-057142d2c1ca';
function whatGroupShareUrl(group){
  return group?.id===langebaanShareGroupId && group.auction_access==='PUBLIC'
    ? new URL('/langebaan-auction.html',location.origin)
    : whatGroupPageUrl(group?.id);
}

const lotFacebookPreviewPages=new Set([
  "975144c4-6c32-4c6a-8220-86643d4ad849",
  "ac299b7b-b102-48bb-823e-6fe0c88ba0f8",
  "43bba171-e5bf-4aba-ae72-e5ffeb8b2374",
  "935f98e5-abce-4cf2-9c07-844cc4bd5542",
  "2331bad3-1216-4a4f-84ea-03a821cb46fd",
  "528dffb8-7b66-444d-8971-ae4cd2a04801",
  "471784a0-9e50-422e-bdfd-5c558e719c59",
  "64c684a7-5492-453a-87d7-8ca4b65112fa",
  "2fb5b6c3-37ba-412c-bc2a-f4e121e7c882"
]);
function configureWhatGroupShare(cluster,group,lotShare,pageAuctionId){
  if(!cluster)return;
  const name=lotShare?.name||group?.name||'Group Auctions';
  const publicPage=!lotShare&&group?.auction_access==='PUBLIC'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(group.id||''))&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(pageAuctionId||''));
  const url=lotShare?.url||(publicPage?new URL('/share/group/'+group.id+'/'+pageAuctionId+'?v=2','https://creator-auction-share.henniegetaway.workers.dev').href:whatGroupShareUrl(group).href);
  const text=lotShare?.text||'Join me at '+name;
  cluster.querySelector('.whatShareWhatsApp').href='https://api.whatsapp.com/send?text='+encodeURIComponent(text+' '+url);
  const facebookUrl=lotShare?.facebookUrl||url;
  cluster.querySelector('.whatShareFacebook').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(facebookUrl);
  cluster.querySelector('.whatEventShareCaption').textContent='SHARE '+name.toUpperCase()+' WITH FRIENDS AND PARTNERS';
  cluster.querySelector('.whatShareWorld').onclick=async()=>{
    if(lotShare?.loadPhoto&&navigator.share&&navigator.canShare){
      openWhatLotSharePhoto(name,text,url,lotShare.loadPhoto);
      return;
    }
    try{
      if(navigator.share){await navigator.share({title:name,text,url});return;}
      if(navigator.clipboard){await navigator.clipboard.writeText(text+' '+url);alert('Auction link copied.');return;}
    }catch(error){
      if(error.name==='AbortError')return;
    }
    window.prompt('Copy the link for '+name,url);
  };
}

function openWhatLotSharePhoto(title,text,url,loadPhoto){
  const popup=document.createElement('dialog');
  popup.className='whatGroupItemPopup';
  popup.setAttribute('aria-label','Share '+title);
  const heading=document.createElement('h3');
  heading.textContent=title;
  const caption=document.createElement('p');
  caption.textContent=text;
  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.textContent='Preparing photo…';
  const actions=document.createElement('div');
  actions.className='whatGroupPhotoChoices';
  const share=document.createElement('button');
  share.type='button';
  share.className='whatGroupSmallButton';
  share.textContent='SHARE PRODUCT';
  share.disabled=true;
  const close=document.createElement('button');
  close.type='button';
  close.className='whatGroupSmallButton';
  close.textContent='CLOSE';
  close.onclick=()=>popup.close();
  actions.append(share,close);
  popup.append(heading,caption,status,actions);
  document.getElementById('whatEventGroupsArea').append(popup);
  popup.addEventListener('close',()=>popup.remove(),{once:true});
  popup.showModal();
  let attachment;
  share.onclick=async()=>{
    try{
      const payload=attachment?{title,text:text+'\n'+url,files:[attachment]}:{title,text,url};
      await navigator.share(payload);
      popup.close();
    }catch(error){
      if(error.name==='AbortError')return;
      if(attachment){
        attachment=null;
        status.textContent='This app could not share the photo. Tap again to share the product link.';
      }else window.prompt('Copy the product link',url);
    }
  };
  void (async()=>{
    try{
      const blob=await loadPhoto();
      const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[blob?.type];
      if(extension){
        const file=new File([blob],'auction-item.'+extension,{type:blob.type});
        if(navigator.canShare({files:[file]}))attachment=file;
      }
    }catch{
      // The exact product link can still be shared.
    }
    if(!popup.open)return;
    status.textContent=attachment?'Photo ready to share.':'The product link is ready to share.';
    share.disabled=false;
    share.focus();
  })();
}

function whatGroupPageUrl(groupId){
  const url=new URL(location.origin+location.pathname);
  url.searchParams.set("page","group-page");
  if(groupId) url.searchParams.set("group",groupId);
  return url;
}

window.openWhatGroupPage=function(groupId=null){
  const page=document.getElementById('pageOwnEvent');
  if(!page)return;
  page.classList.remove('whatCreatorChoice','whatCreatorPersonal');
  page.classList.add('whatGroupPage');
  document.getElementById('whatEventGroupsArea').hidden=false;
  if(typeof showOwnEventPage==='function')void showOwnEventPage();
  // Retain the group-only view when async creator setup finishes.
  auctionRouteUpdate('group-page');
  configureWhatGroupShare(document.querySelector('#whatEventGroupsArea .whatGroupTitleWithSharing .whatEventShareCluster'),null);
  if(!groupId){
    const url=whatGroupPageUrl(null);
    if(new URLSearchParams(location.search).has('group')){
      history.pushState({page:'group-page'},'',url.pathname+url.search);
    }
  }
  if(typeof window.whatEventRefreshGroups==='function')void window.whatEventRefreshGroups(groupId);
  window.scrollTo({top:0,behavior:'instant'});
};
/* Quick navigation uses existing auction editor; no changes to saved auction data. */
(function(){
 function wire(){
  const mine=document.getElementById('whatEventOpenMyAuctions');
  const groups=document.getElementById('whatEventOpenGroups');
  if(mine) mine.addEventListener('click',async function(){
   const page=document.getElementById('pageOwnEvent');
   page?.classList.remove('whatCreatorChoice','whatCreatorPersonal','whatGroupPage');
   document.getElementById('whatEventGroupsArea')?.setAttribute('hidden','');
   try { if(typeof loadMyAuctions==='function') await loadMyAuctions(); }
   catch(e){console.error('Unable to load personal auctions',e);}
   document.querySelector('#pageOwnEvent .creatorPageLayout')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  if(groups) groups.addEventListener('click',function(){window.openWhatGroupPage();});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})();
