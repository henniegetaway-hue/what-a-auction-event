
// WhatAuction signup continuation. Routing data is never an authorisation decision.
const WA_INTENT_KEY="waRegistrationDestinationV2", WA_PENDING_KEY="waRegistrationPendingV2";
const WA_ALLOWED_PAGES=new Set(["clivia-load","clivia","clivia-group","clivia-group-register","chats","creator-load","create-event","event","group-page","groups","my-auction","best10"]);
const WA_EVENT_ROUTES=new Set(["creator-load","create-event","event","group-page","groups","my-auction","best10"]);
function waSafeDestination(input){
  if(!input||!WA_ALLOWED_PAGES.has(input.page))return null;
  const out={page:input.page};
  for(const k of ["group","groupAuction","groupLot","auction","lot","spaceAuction"]){
    const v=String(input[k]||"");
    if(/^[A-Za-z0-9_-]{1,80}$/.test(v))out[k]=v;
  }
  if(/^ROW[1-6]$/.test(String(input.row||"")))out.row=String(input.row);
  return out;
}
function waRead(key,store=localStorage){
  try{const x=JSON.parse(store.getItem(key)||"null");return x&&x.expires>Date.now()?x:null;}catch{return null;}
}
function waWrite(key,value,store=localStorage){
  try{store.setItem(key,JSON.stringify(value));}catch{}
}
function waClear(key,store=localStorage){try{store.removeItem(key);}catch{}}
function waCurrentDestination(){
  try{
    if(window.cliviaResumeSellerLoadAfterSignIn){
      const space=window.cliviaResumeSellerLoadAfterSignIn.space;
      return waSafeDestination({page:"clivia-load",spaceAuction:space?.auctionId,row:space?.rowKey});
    }
    if(window.cliviaResumeGroupAfterSignIn){
      const x=window.cliviaResumeGroupAfterSignIn;
      return waSafeDestination({page:"clivia-group",group:x.groupId,groupAuction:x.auction});
    }
    if(cliviaPrebidLotAfterSignIn!==null)return waSafeDestination({page:"clivia",lot:cliviaPrebidLotAfterSignIn});
    if(cliviaReturnToChatAfterSignIn)return {page:"chats"};
    const p=Object.fromEntries(new URLSearchParams(location.search));
    if(p.page==="clivia"&&!p.lot&&location.hash.startsWith("#lot-"))p.lot=location.hash.slice(5);
    return waSafeDestination(p);
  }catch{return null;}
}
function waRememberRegistrationDestination(explicit=null){
  const dest=waSafeDestination(explicit)||waCurrentDestination();
  if(dest)waWrite(WA_INTENT_KEY,{dest,expires:Date.now()+86400000},sessionStorage);
  return dest;
}
function waGetRegistrationDestination(){
  return waCurrentDestination()||waSafeDestination(waRead(WA_INTENT_KEY,sessionStorage)?.dest)||{page:"clivia-load"};
}
function waDestinationLabel(dest){
  return ({
    "clivia-load":"Clivia plant loading","clivia":"the Clivia auction","clivia-group":"your Clivia group auction",
    "clivia-group-register":"Clivia group registration","chats":"Clivia chats","creator-load":"your auction loading page",
    "create-event":"Create Your Own Auction","event":"the auction you selected","group-page":"the group auction you selected",
    "groups":"group auctions","my-auction":"your auctions","best10":"Best 10 auctions"
  })[dest?.page]||"your auction";
}
function waShowConfirmationPending(email,dest){
  waWrite(WA_PENDING_KEY,{email:email.toLowerCase(),dest,expires:Date.now()+7*86400000});
  const form=document.getElementById("newBidderRegistration");
  if(form)form.style.display="none";
  closeCliviaLoginPopup();
  waRenderPending();
  waAccountHeader(null,null);
  document.getElementById("waEmailConfirmNotice")?.scrollIntoView({block:"center",behavior:"smooth"});
}
function waRenderPending(){
  const pending=waRead(WA_PENDING_KEY);
  const box=document.getElementById("waEmailConfirmNotice");
  if(!box)return;
  box.hidden=!pending;
  if(pending){
    document.getElementById("waEmailConfirmText").textContent="Registration received. Open your email inbox (or spam/junk folder) and click the confirmation link sent to "+pending.email+". After confirmation, we'll return you to "+waDestinationLabel(pending.dest)+".";
  }
}
function waAccountHeader(clivia,event,bridgeStatus){
  const confirmed=clivia?.email_confirmed_at||event?.email_confirmed_at;
  const matching=clivia?.email_confirmed_at&&event?.email_confirmed_at&&clivia.email?.toLowerCase()===event.email?.toLowerCase();
  for(const node of document.querySelectorAll("#waRegistrationHeaderLink,.waWelcomeAccount")){
    node.textContent=confirmed?"SIGNED IN / MY ACCOUNT":waRead(WA_PENDING_KEY)?"CONFIRM EMAIL ADDRESS":"REGISTER FREE / SIGN IN";
    node.title=clivia?.email_confirmed_at&&bridgeStatus==="separate_sign_in"?"Clivia account confirmed; sign in once to your existing WhatAuction account.":clivia?.email_confirmed_at&&bridgeStatus==="unavailable"?"Clivia account confirmed; WhatAuction connection temporarily unavailable.":"";
  }
  const hint=document.getElementById("waRegistrationAccountHint");
  if(hint)hint.textContent=clivia?.email_confirmed_at?"Signed in — open securely":"Sign in to Open";
  const platform=document.getElementById("waPlatformAccountNotice");
  if(platform){
    platform.hidden=!clivia?.email_confirmed_at;
    platform.textContent=matching?"EMAIL CONFIRMED — signed in to WhatAuction and Clivia Dreamers.":clivia?.email_confirmed_at?(bridgeStatus==="separate_sign_in"?"EMAIL CONFIRMED — Clivia account recognised. Sign in once to your existing WhatAuction account to connect it.":"EMAIL CONFIRMED — Clivia account recognised. Connecting your WhatAuction account…"):"";
    if(clivia?.email_confirmed_at&&bridgeStatus==="unavailable")platform.textContent="EMAIL CONFIRMED — Clivia account recognised. WhatAuction connection is temporarily unavailable. Try again on your auction page.";
  }
}
let waBridgePromise=null,waBridgeLast=null,waAuthGeneration=0,waKnownClivia=null,waKnownEvent=null,waSigningOut=false;
async function waEnsurePlatformSession(){
  if(waBridgePromise)return waBridgePromise;
  waBridgePromise=(async()=>{
    try{
      const [c,e]=await Promise.all([cliviaSupabase.auth.getSession(),auctionSupabase.auth.getSession()]);
      const source=c.data?.session,target=e.data?.session;
      waKnownClivia=source?.user||null;waKnownEvent=target?.user||null;
      if(!source?.user?.email_confirmed_at||waSigningOut||waAuthCallbackType==="recovery"){
        waAccountHeader(waKnownClivia,waKnownEvent);return "none";
      }
      if(target){
        const matched=target.user.email_confirmed_at&&target.user.email?.toLowerCase()===source.user.email?.toLowerCase();
        waAccountHeader(source.user,target.user,matched?"linked":"separate_sign_in");
        if(matched)scheduleSharedAuctionAccountVerification();
        return matched?"linked":"separate_sign_in";
      }
      if(waBridgeLast?.id===source.user.id&&Date.now()-waBridgeLast.at<30000){
        waAccountHeader(source.user,null,waBridgeLast.status);return waBridgeLast.status;
      }
      const generation=waAuthGeneration;
      const response=await fetch(SUPABASE_URL+"/functions/v1/clivia-platform-session",{
        method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY},
        body:JSON.stringify({sourceAccessToken:source.access_token}),
        signal:AbortSignal.timeout(15000)
      });
      const result=await response.json();
      let status=result.status==="separate_sign_in"?"separate_sign_in":"unavailable";
      if(response.ok&&result.status==="linked"&&result.token_hash&&result.user_id){
        // A different account may have signed in while the request was running.
        const [current,existing]=await Promise.all([cliviaSupabase.auth.getSession(),auctionSupabase.auth.getSession()]);
        if(waSigningOut||generation!==waAuthGeneration||current.data?.session?.user?.id!==source.user.id||existing.data?.session)return "none";
        const {data,error}=await auctionSupabase.auth.verifyOtp({token_hash:result.token_hash,type:"email"});
        if(!error&&data?.session?.user?.id===result.user_id&&data.user.email?.toLowerCase()===source.user.email?.toLowerCase()){
          if(waSigningOut||generation!==waAuthGeneration){await auctionSupabase.auth.signOut({scope:"local"});return "none";}
          waKnownEvent=data.user;status="linked";scheduleSharedAuctionAccountVerification();
        }
      }
      waBridgeLast={id:source.user.id,at:Date.now(),status};
      waAccountHeader(source.user,waKnownEvent,status);return status;
    }catch{waAccountHeader(waKnownClivia,waKnownEvent,"unavailable");return "unavailable";}
  })();
  try{return await waBridgePromise;}finally{waBridgePromise=null;}
}
let waResumeRunning=false,waSignupCallbackHandled=false;
function waBuildReturnUrl(dest){
  const safe=waSafeDestination(dest)||{page:"clivia-load"};
  const params=new URLSearchParams();
  for(const k of ["page","auction","lot","group","groupAuction","groupLot"])if(safe[k])params.set(k,safe[k]);
  return location.pathname+"?"+params.toString()+(safe.page==="clivia"&&safe.lot?"#lot-"+encodeURIComponent(safe.lot):"");
}
async function waNavigateToDestination(dest){
  const safe=waSafeDestination(dest)||{page:"clivia-load"};
  if(safe.page==="create-event")safe.page="creator-load";
  closeCliviaLoginPopup();restoreCliviaAccountOverlay();
  window.cliviaResumeSellerLoadAfterSignIn=false;window.cliviaResumeGroupAfterSignIn=null;
  history.replaceState({page:safe.page},"",waBuildReturnUrl(safe));
  if(safe.page==="clivia-load"&&safe.row){
    auctionRouteOpen("clivia-load");
    await openSellerSpaces({auctionId:safe.spaceAuction||null,rowKey:safe.row});
  }else{
    auctionRouteOpen(safe.page);
    if(safe.page==="clivia"&&safe.lot)setTimeout(()=>document.getElementById("lot-"+safe.lot)?.scrollIntoView({block:"center",behavior:"smooth"}),1800);
  }
}
async function waResumeRegistration({explicit=false,signInUser=null}={}){
  if(waResumeRunning||waAuthCallbackType==="recovery")return false;
  waResumeRunning=true;
  try{
    const pending=waRead(WA_PENDING_KEY);
    const route=new URLSearchParams(location.search).get("page");
    const isSignupCallback=!waSignupCallbackHandled&&waAuthCallbackType==="signup"&&waAuthCallbackProject!=="event";
    if(!explicit&&!isSignupCallback&&(!pending||!(["register","account"].includes(route)||!route)))return false;
    const {data,error}=await cliviaSupabase.auth.getUser();
    const user=data?.user;
    if(error||!user?.email_confirmed_at){
      waRenderPending();return false;
    }
    if(signInUser&&signInUser.id!==user.id)return false;
    const matchesPending=pending?.email===user.email?.toLowerCase();
    if(!matchesPending&&!isSignupCallback&&!explicit)return false;
    const dest=waSafeDestination(matchesPending?pending.dest:null)||(isSignupCallback?waSafeDestination(user.user_metadata?.registration_return):null)||waSafeDestination(waRead(WA_INTENT_KEY,sessionStorage)?.dest)||(isSignupCallback||matchesPending?{page:"clivia-load"}:null);
    if(!dest)return false;
    waSignupCallbackHandled=true;
    await refreshBidderSelect();
    if(WA_EVENT_ROUTES.has(dest.page))await waEnsurePlatformSession();
    else void waEnsurePlatformSession();
    // Only valid authenticated members reach this point; existing auction and bank checks still run.
    await waNavigateToDestination(dest);
    if(matchesPending)waClear(WA_PENDING_KEY);
    waClear(WA_INTENT_KEY,sessionStorage);
    waRenderPending();
    waAccountHeader(waKnownClivia||user,waKnownEvent,waBridgeLast?.status);
    return true;
  }catch(e){console.warn("Could not restore registration destination.");return false;}
  finally{waResumeRunning=false;}
}
let waSellerReturnSpace=null;
function waSellerSetupRequired(space){
  openNormalCliviaLoading();
  waSellerReturnSpace=space||null;
  const notice=document.getElementById("waSellerSetupNotice");
  if(notice){notice.hidden=false;notice.scrollIntoView({block:"center",behavior:"smooth"});}
}
async function waOpenVerifiedSellerSetup(){
  const {data,error}=await cliviaSupabase.auth.getUser();
  if(error||!data?.user?.email_confirmed_at){showPage("register");await showRegisteredBidder();return;}
  const user=data.user,meta=user.user_metadata||{};
  history.pushState({page:"seller"},"",location.pathname+"?page=seller");
  auctionRouteOpen("seller");showNewSellerRegistration();
  const fill=(id,value)=>{const x=document.getElementById(id);if(x&&!x.value&&value)x.value=value;};
  fill("sellerEmail",user.email);fill("sellerName",meta.full_name);fill("sellerPhone",meta.whatsapp);
  fill("sellerAddress",meta.address);fill("sellerSuburb",meta.suburb);fill("sellerPostal",meta.postal_code);fill("sellerCountry",meta.country);fill("sellerTown",meta.town);
  document.getElementById("newSellerRegistrationSection")?.scrollIntoView({block:"start"});
}
async function waFinishSellerSetup(){
  if(!document.getElementById("waSellerSetupNotice")?.hidden){
    document.getElementById("waSellerSetupNotice").hidden=true;
    const space=waSellerReturnSpace;waSellerReturnSpace=null;openNormalCliviaLoading();
    if(space)await openSellerSpaces(space);
  }
}
function waSchedulePlatformRefresh(event,session,which){
  // Supabase auth callbacks must not await other auth API requests.
  if(event==="SIGNED_OUT"){
    ++waAuthGeneration;
    const previous=which==="clivia"?waKnownClivia:waKnownEvent;
    const other=which==="clivia"?waKnownEvent:waKnownClivia;
    if(which==="clivia")waKnownClivia=null;else waKnownEvent=null;
    if(previous?.email&&other?.email&&previous.email.toLowerCase()===other.email.toLowerCase()&&!waSigningOut){
      waSigningOut=true;
      setTimeout(async()=>{try{
        await (which==="clivia"?auctionSupabase:cliviaSupabase).auth.signOut({scope:"local"});
      }finally{waSigningOut=false;waBridgeLast=null;waAccountHeader(waKnownClivia,waKnownEvent);}},0);
    }
    waAccountHeader(waKnownClivia,waKnownEvent);return;
  }
  if(which==="clivia"&&waKnownClivia?.id&&session?.user?.id!==waKnownClivia.id)++waAuthGeneration;
  if(which==="clivia")waKnownClivia=session?.user||null;else waKnownEvent=session?.user||null;
  if(!["SIGNED_IN","INITIAL_SESSION","USER_UPDATED"].includes(event))return;
  setTimeout(async()=>{
    if(waSigningOut||waAuthCallbackType==="recovery")return;
    if(which==="clivia"&&session?.user?.email_confirmed_at){
      await waResumeRegistration();
      const before=waKnownEvent?.id;
      const status=await waEnsurePlatformSession();
      const page=new URLSearchParams(location.search).get("page");
      if(status==="linked"&&!before&&page==="creator-load")void showOwnEventPage();
      if(status==="linked"&&!before&&page==="group-page")auctionRouteOpen("group-page");
    }else waAccountHeader(waKnownClivia,waKnownEvent);
  },100);
}
document.addEventListener("DOMContentLoaded",()=>{
  waRenderPending();
  document.querySelectorAll("#waRegistrationHeaderLink,.waWelcomeAccount").forEach(a=>a.addEventListener("click",()=>waRememberRegistrationDestination()));
  document.getElementById("waConfirmContinue")?.addEventListener("click",async()=>{
    if(!await waResumeRegistration({explicit:true})){
      const pending=waRead(WA_PENDING_KEY);
      const field=document.getElementById("bidderLoginEmail");
      if(field&&pending)field.value=pending.email;
      await showRegisteredBidder();
      const msg=document.getElementById("bidderLoginMessage");
      if(msg)msg.textContent="Once you have clicked the confirmation link in your email, sign in here to continue.";
    }
  });
  cliviaSupabase.auth.onAuthStateChange((event,session)=>waSchedulePlatformRefresh(event,session,"clivia"));
  auctionSupabase.auth.onAuthStateChange((event,session)=>waSchedulePlatformRefresh(event,session,"event"));
  setTimeout(async()=>{await waResumeRegistration();void waEnsurePlatformSession();},350);
});

