
document.addEventListener('DOMContentLoaded',function(){
  function currentCliviaShareUrl(){
    const current=new URL(location.href);
    const url=new URL("https://whatauction.top/");
    const page=current.searchParams.get("page");
    const group=current.searchParams.get("group");
    if(page==="clivia-group" && /^[1-9][0-9]*$/.test(group||"")){
      url.searchParams.set("page",page);
      url.searchParams.set("group",group);
      const auction=current.searchParams.get("groupAuction");
      if(/^[1-5]$/.test(auction||""))url.searchParams.set("groupAuction",auction);
    }else{
      url.searchParams.set("page",page==="clivia-group-register"?page:"clivia-load");
    }
    return url.href;
  }
  const wa=document.getElementById('cliviaTopShareWhatsApp');
  const fb=document.getElementById('cliviaTopShareFacebook');
  function syncLinks(){
    const link=currentCliviaShareUrl();
    if(wa)wa.href='https://api.whatsapp.com/send?text='+encodeURIComponent('Join me at Clivia Auctions: '+link);
    if(fb)fb.href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(link);
  }
  syncLinks();
  window.addEventListener('popstate',syncLinks);
  for(const anchor of [wa,fb]){
    for(const name of ['pointerenter','focus','click','auxclick','contextmenu']){
      anchor?.addEventListener(name,syncLinks);
    }
  }
  document.getElementById('cliviaTopShareMore')?.addEventListener('click',async function(){
    const link=currentCliviaShareUrl();
    try{if(navigator.share){await navigator.share({title:'Clivia Auctions',url:link});return;}}
    catch(e){if(e && e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(link);alert('Clivia Auctions link copied.');}
    catch(e){window.prompt('Copy Clivia Auctions link:',link);}
  });
});
