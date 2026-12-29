
function syncCreatorPublicPageShare(event,isDraft){
  const row=document.getElementById("creatorPublicPageShare");
  if(!row)return;
  const wa=document.getElementById("creatorPublicPageWhatsApp");
  const fb=document.getElementById("creatorPublicPageFacebook");
  const world=document.getElementById("creatorPublicPageWorld");
  row.hidden=true;
  wa.removeAttribute("href");fb.removeAttribute("href");world.onclick=null;
  if(isDraft||!event||!/^[1-9]\d*$/.test(String(event.id||"")))return;
  const link=new URL("/share/creator/"+event.id,"https://creator-auction-share.henniegetaway.workers.dev");
  // Fresh auction-page preview URL prevents the previous failed Facebook scrape from being reused.
  link.searchParams.set("v","3");
  const url=link.href,title=String(event.name||"What A Auction Event");
  wa.href="https://wa.me/?text="+encodeURIComponent(title+" — "+url);
  fb.href="https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(url);
  world.onclick=async()=>{
    try{if(navigator.share){await navigator.share({title,url});return;}}
    catch(error){if(error?.name==="AbortError")return;}
    try{await navigator.clipboard.writeText(url);alert("Auction page link copied.");}
    catch{window.prompt("Copy this auction page link",url);}
  };
  row.hidden=false;
}
async function showPublicEventFromLink(auctionId, lotNumber) {

  const page = document.getElementById("pagePublicEvent");
  const name = document.getElementById("publicEventName");
  const message = document.getElementById("publicEventMessage");
  const tagline = document.getElementById("publicEventTagline");
  const lotsBox = document.getElementById("publicEventLots");

  if (!page || !name || !message || !tagline || !lotsBox) {
    return;
  }

  showPage("publicEvent");
  syncCreatorPublicPageShare(null,true);
  setOwnEventHeader();
  const publicDescription=document.getElementById("publicEventDescription");
  publicDescription.textContent="";
  publicDescription.hidden=true;
  document.getElementById("creatorAuctionPreviewBack").hidden=true;

  name.textContent = "WHAT A AUCTION EVENT";
  message.textContent = "Loading auction...";
  tagline.textContent = "";
  lotsBox.replaceChildren();

  if (!/^[1-9]\d*$/.test(String(auctionId || ""))) {
    message.textContent = "Invalid auction link.";
    return;
  }

  const { data, error } = await auctionSupabase.rpc(
   "get_public_auction_event",
    { p_auction_id: Number(auctionId) }
  );

  if (error || !data) {
    message.textContent =
      "This auction is not available to the public.";
    return;
  }

  const event = Array.isArray(data) ? data[0] : data;

  if (!event || !event.name) {
    message.textContent = "Auction not found or not published.";
    return;
  }

  renderCreatorAuctionPreview(event,lotNumber,false);
}

 async function groupBidderSessions(){
  const [clivia,auction]=await Promise.all([cliviaSupabase.auth.getSession(),auctionSupabase.auth.getSession()]);
  if(clivia.error||auction.error)throw new Error('Unable to read sign-in status');
  return {bidderToken:clivia.data?.session?.access_token,auctionToken:auction.data?.session?.access_token};
 }
 async function groupBidderRegistrationStatus(){
  const {bidderToken,auctionToken}=await groupBidderSessions();
  if(!bidderToken)return 'REGISTER';
  if(!auctionToken)return 'AUCTION_SIGN_IN';
  const response=await fetch(SUPABASE_URL+'/functions/v1/group-bidder-eligibility',{
   method:'POST',
   headers:{
    apikey:SUPABASE_PUBLISHABLE_KEY,
    Authorization:'Bearer '+auctionToken,
    'x-clivia-session':bidderToken
   }
  });
  const result=await response.json();
  if(!response.ok&&result?.status!=='AUCTION_SIGN_IN')throw new Error('Eligibility check unavailable');
  return result.status;
 }

function attachCreatorBidAccess(strip,lot,isDraft){
  const feedback=document.createElement("div");
  feedback.hidden=true;
  feedback.className="creatorBidFeedback";
  feedback.setAttribute("role","status");
  const message=document.createElement("span");
  const action=document.createElement("a");
  action.hidden=true;
  feedback.append(message,action);
  strip.append(feedback);
  const controls=[...strip.querySelectorAll("button")];
  let checking=false;
  for(const control of controls){
    control.addEventListener("click",async()=>{
      if(checking)return;
      checking=true;
      feedback.hidden=false;
      action.hidden=true;
      message.textContent="Checking bidder access…";
      try{
        if(isDraft){
          message.textContent="This auction is still a draft.";
          return;
        }
        const status=await groupBidderRegistrationStatus();
        if(status==="REGISTER" || status==="AUCTION_SIGN_IN"){
          message.textContent=status==="REGISTER"
            ? "Register before bidding. Bidding capacity up to R2,000 in total is free."
            : "Sign in with your registered bidder email.";
          action.href="?page=register";
          action.textContent="Register or sign in";
          action.hidden=false;
          return;
        }
        const blocked={
          CONFIRM_EMAIL:"Confirm your registered email before bidding.",
          ACCOUNT_MISMATCH:"Sign in with the same email on both accounts.",
          PAYMENT_HOLD:"Your account has a payment hold. Open My Account for details.",
          BANK_OWNERSHIP_REQUIRED:"Confirm ownership of your registered bank account in My Account."
        };
        if(blocked[status]){
          message.textContent=blocked[status];
          return;
        }
        if(status!=="CAPACITY_REACHED" && status!=="ELIGIBLE_FOR_REVIEW"){
          message.textContent="Bidder access could not be verified. No bid was placed.";
          return;
        }
        const max=control===controls.at(-1);
        const input=strip.querySelector("input");
        const amount=max?input.valueAsNumber:Number(lot.startingBid);
        if(status!=="CAPACITY_REACHED" && max && (!Number.isFinite(amount)||amount<=0)){
          message.textContent="Enter your max bid first.";
          input.focus();
          return;
        }
        const {data,error}=await cliviaSupabase.rpc("clivia_my_remaining_capacity_zar");
        if(status==="CAPACITY_REACHED" || (!error && data!=null && Number.isFinite(amount) && amount>Number(data))){
          message.textContent="This amount exceeds your available bidding capacity. Increase your capacity in My Account. Bidding capacity up to R2,000 in total is free.";
        }else if(error || data==null){
          message.textContent="Your remaining capacity could not be verified. No bid was placed.";
        }else{
          message.textContent="Your bidder checks passed. This creator auction is not yet accepting bids.";
        }
      }catch{
        message.textContent="Bidder access could not be checked. No bid was placed.";
      }finally{
        checking=false;
      }
    });
  }
}

function renderCreatorAuctionPreview(event,lotNumber,isDraft){
  syncCreatorPublicPageShare(event,isDraft);
  const name=document.getElementById("publicEventName");
  const message=document.getElementById("publicEventMessage");
  const tagline=document.getElementById("publicEventTagline");
  const lotsBox=document.getElementById("publicEventLots");
  document.getElementById("creatorAuctionPreviewBack").hidden=!isDraft;
  lotsBox.replaceChildren();
  name.textContent = event.name || "Unnamed Auction";
  tagline.textContent = event.tagline || "";
  const publicDescription=document.getElementById("publicEventDescription");
  publicDescription.textContent=event.description || "";
  publicDescription.toggleAttribute("data-wa-public-description",!isDraft);
  if(publicDescription.nextElementSibling?.classList.contains("waPublicTranslation"))publicDescription.nextElementSibling.remove();
  publicDescription.hidden=!publicDescription.textContent.trim();

  setOwnEventHeader();
  document.getElementById("siteBrandName").textContent=name.textContent;
  document.getElementById("siteBrandTagline").textContent=tagline.textContent;
  const logo=validCreatorAuctionLogo(event.logo);
  const logoImage=document.getElementById("siteLogo");
  if(logo){
    logoImage.src=logo;
    logoImage.alt=name.textContent+" logo";
  }
  document.getElementById("auctionStatus").textContent=isDraft?"DRAFT":(event.eventStatus || "PUBLISHED");
  document.getElementById("auctionTitleTop").textContent=[event.auctionDate,event.startTime].filter(Boolean).join(" · ");
  document.getElementById("nextAuctionTop").textContent=event.closeTime
    ? "Closes "+event.closeTime+(event.currency==="ZAR"?" SAST":"")
    : "";
  message.textContent = isDraft ? "Private creator preview" : event.eventStatus === "SCHEDULED"
    ? [event.auctionDate, event.startTime, event.closeTime && "Closes " + event.closeTime + " SAST", "Scheduled"].filter(Boolean).join(" · ")
    : "Published auction";
  message.textContent += " · Bidding unavailable";

  const lots = Array.isArray(event.lots) ? event.lots.filter(lot=>String(lot?.name || "").trim()) : [];

  lots.forEach(function(lot, index) {
    const card = document.createElement("div");
    card.className = "creatorPublicLot";

    const heading = document.createElement("h3");
    heading.textContent =
      "LOT-" + String(lot.lotNumber || index + 1).padStart(3, "0");

    const title = document.createElement("h3");
    title.textContent = lot.name || "Auction lot";

    const description = document.createElement("p");
    description.textContent = lot.description || "";
    if(!isDraft)description.setAttribute("data-wa-public-description","");

    const price = document.createElement("p");
    price.className="creatorPublicLotPrice";
    const amount=Number(lot.startingBid);
    price.textContent="Starting bid: "+(Number.isFinite(amount)&&amount>0
      ? new Intl.NumberFormat("en-ZA",{style:"currency",currency:event.currency||"ZAR"}).format(amount)
      : "—");

    card.append(heading);
    const photos=document.createElement("div");
    photos.className="creatorPublicLotPhotos";
    for(const photo of (Array.isArray(lot.photos)?lot.photos:[])){
      if(typeof photo!=="string" || !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo))continue;
      const image=document.createElement("img");
      image.src=photo;
      image.alt=lot.name || "Auction lot";
      image.loading="lazy";
      photos.append(image);
    }
    if(photos.childElementCount)card.append(photos);
    const bid=document.createElement("fieldset");
    bid.className="creatorPublicLotBid";
    bid.setAttribute("aria-label","Check bidding access");
    bid.innerHTML='<div class="creatorBidActions"><button type="button">Bid</button><button type="button">Pre-bid</button></div><div class="creatorMaxBidRow"><label for="creatorMaxBid'+index+'">Max bid</label><input id="creatorMaxBid'+index+'" type="number" placeholder="R MAX"><button type="button">Set</button></div>';
    attachCreatorBidAccess(bid,lot,isDraft);
    card.append(bid);
    const details=document.createElement("div");
    details.className="creatorPublicLotDetails";
    details.append(price,title,description);
    for(const [label,value] of [["Condition",lot.condition],["Pick-up town",String(lot.pickupTown||lot.pickup_point||"").trim()||"To be arranged"]]){
      if(!value)continue;
      const line=document.createElement("p");
      line.textContent=label+": "+value;
      details.append(line);
    }
    const contact=document.createElement("p");
    contact.textContent="The seller will contact the highest bidder after the auction.";
    details.append(contact);
    const stats=document.createElement("div");
    stats.className="creatorPublicLotStats";
    for(const label of ["🏆 Successful Deals","😊 Happy Buyers"]){
      const line=document.createElement("div");
      line.textContent=label+": —";
      stats.append(line);
    }
    details.append(stats);
    {
      const canShare=!isDraft && /^[1-9]\d*$/.test(String(event.id));
      const url=new URL(location.origin);
      url.search=new URLSearchParams({page:"event",auction:String(event.id),lot:String(lot.lotNumber||index+1)}).toString();
      const richShareUrl=new URL("/share/creator/"+event.id+"/"+(lot.lotNumber||index+1)+"?v=2","https://creator-auction-share.henniegetaway.workers.dev").href;
      const share=document.createElement("div");
      share.className="creatorPublicLotShare";
      share.setAttribute("aria-label",canShare?"Share this lot":"Sharing available after publishing");
      for(const [label,icon,href] of [
        ["Share on WhatsApp","↗","https://wa.me/?text="+encodeURIComponent(title.textContent+" "+richShareUrl)],
        ["Share on Facebook","f","https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(richShareUrl)]
      ]){
        const link=document.createElement(canShare?"a":"button");
        if(label==="Share on WhatsApp"){
          const iconImage=document.createElement("img");
          iconImage.src="https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/whatsapp.svg";
          iconImage.alt="";
          iconImage.width=16;
          iconImage.height=16;
          iconImage.style.filter="brightness(0) invert(1)";
          link.append(iconImage);
        }else{
          const iconImage=document.createElement("img");
          iconImage.src="https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/facebook.svg";
          iconImage.alt="";
          iconImage.width=16;
          iconImage.height=16;
          iconImage.style.filter="brightness(0) invert(1)";
          link.append(iconImage);
        }
        link.title=label;
        link.setAttribute("aria-label",label);
        if(canShare){
          link.href=href;
          link.target="_blank";
          link.rel="noopener noreferrer";
        }else{
          link.type="button";
          link.disabled=true;
          link.title=label+" after publishing";
        }
        share.append(link);
      }
      const copy=document.createElement("button");
      copy.type="button";
      const globe=document.querySelector("#cliviaTopShareMore svg");
      if(globe)copy.append(globe.cloneNode(true));
      else copy.textContent="🌐";
      copy.disabled=!canShare;
      copy.title=canShare?"Share lot link":"Share lot link after publishing";
      copy.setAttribute("aria-label","Share lot link");
      copy.onclick=async()=>{
        try{
          if(navigator.share)await navigator.share({title:title.textContent,url:richShareUrl});
          else{
            await navigator.clipboard.writeText(richShareUrl);
            copy.textContent="✓";
          }
        }catch(error){
          if(error.name!=="AbortError")window.prompt("Copy this lot link",richShareUrl);
        }
      };
      share.append(copy);
      details.append(share);
      const caption=document.createElement("div");
      caption.className="auctionLotShareCaption";
      caption.textContent="INVITE FRIENDS AND PARTNERS";
      details.append(caption);
    }
    card.append(details);
    lotsBox.appendChild(card);

    if (String(lotNumber) === String(lot.lotNumber)) {
      card.style.border = "3px solid #9acd32";
      requestAnimationFrame(()=>card.scrollIntoView({block:"center"}));
    }

  });

  if (!lots.length) {
    message.textContent = isDraft ? "No items saved in this auction yet." : "No published lots available yet.";
  }
}
