
(function(){
 const p=new URLSearchParams(location.search),page=p.get("page");
 const c=document.getElementById("waCanonical");
 const safePages=new Set(["clivia","create-event","chats","rules","groups","event","group-page","clivia-group"]);
 if(!safePages.has(page))return;
 const url=new URL("https://whatauction.top/");
 url.searchParams.set("page",page);
 for(const k of (page==="event"?["auction"]:page==="group-page"||page==="clivia-group"?["group","groupAuction"]:[])){
  const v=p.get(k);if(v&&/^[a-zA-Z0-9_-]{1,80}$/.test(v))url.searchParams.set(k,v);
 }
 c.href=url.href;
 document.querySelector('meta[property="og:url"]').content=url.href;
})();
