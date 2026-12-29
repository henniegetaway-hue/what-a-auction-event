
async function shareCliviaCommunity(){
  const url =
    "https://whatauction.top/clivia-chats.html";

  if(navigator.share){
    try{
      await navigator.share({
        title:"🌸 Clivia Chats — Clivia Dreamers Community",
        text:"Join our Clivia community! Share Clivia flowers, photos, growing advice and friendly discussions.",
        url:url
      });
    }catch(e){
      if(e.name !== "AbortError") console.error(e);
    }
  }else{
    prompt("Copy this Clivia Chats link:",url);
  }
}
