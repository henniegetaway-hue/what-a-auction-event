
(function(){
  const link='https://whatauction.top/create-auction.html';
  document.getElementById('whatCreatorShareWorld')?.addEventListener('click',async function(){
    try {
      if(navigator.share){await navigator.share({title:'WHAT A AUCTION EVENT',text:'Invite friends and partners',url:link});return;}
      if(navigator.clipboard && window.isSecureContext){await navigator.clipboard.writeText(link);alert('Invitation link copied.');return;}
      window.prompt('Copy invitation link:',link);
    } catch(err) {if(err && err.name==='AbortError')return;window.prompt('Copy invitation link:',link);}
  });
})();
