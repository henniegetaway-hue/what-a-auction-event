
const STORAGE_KEY = "dreamCliviasAuctionV2";
const USER_LOGIN_KEY = "cliviaDreamersRecognisedUser";

// SEPARATE OWNER TEST STORAGE
const OWNER_TEST_STORAGE_KEY = "cliviaDreamersOwnerTestV1";
  // OWNER TEST DATA — SEPARATE FROM REAL AUCTIONS
let ownerTestState = {
  auctions: [],
  lots: [],
  bids: [],
  selectedAuctionId: ""
}; 
 // OWNER TEST BIDS — SAFETY LOCK
function placeOwnerTestBid(lotId, amount) {
  alert(
    "Owner Test bidding is not activated yet. " +
    "Owner verification and a protected TEST ONLY auction are required."
  );
  return;
}     
let state = {
  settings:{
    auctionName:"Clivia Dreamers Live Auction",
    increment:50,
    bank:"",
    accountName:"Clivia Dreamers",
    accountNumber:"",
    branchCode:"",
    open:true
  },
  auctions:[],
  selectedAuctionId:"",
  bidders:[],sellers:[],
  
  selectedBidderId:"",
  auctionTypes:["Clivia","Pots","Seeds","Tools","Mixed"],
  lots:[],
  invoices:[]
};

    function warnRegisteredUser(user,reason){
  console.log("SECURITY WARNING:",reason,user);

  // Later connect to email + WhatsApp notifications.
}

function isHotDeal(lot){
  if(!lot) return false;

  const bidCount = Array.isArray(lot.bids)
    ? lot.bids.length
    : Number(lot.bidCount || 0);

  return bidCount >= 5;
}

/* CHECK EXISTING BANK VERIFICATION DOCUMENT */

async function submitBankOwnershipConfirmation() {
  const checkbox = document.getElementById(
    "confirmBankOwnershipCheckbox"
  );
  const msg = document.getElementById(
    "bankVerificationMessage"
  );

  if (!msg) return;

  if (!checkbox?.checked) {
    msg.textContent =
      "Please confirm that the registered bank account belongs to you.";
    return;
  }

  msg.textContent = "Checking your account...";

  try {
    const { data: authData, error: authError } =
      await cliviaSupabase.auth.getUser();

    if (authError || !authData?.user?.email_confirmed_at) {
      msg.textContent =
        "Please sign in with your verified email.";
      return;
    }

    const { data, error } = await cliviaSupabase.rpc(
      "confirm_my_bank_ownership"
    );

    if (error || data !== true) {
      msg.textContent =
        error?.message || "Confirmation failed.";
      return;
    }

    checkbox.checked = false;
    msg.textContent =
      "Bank ownership declaration recorded. " +
      "This does not approve bank documents or activate bidding.";

  } catch (error) {
    console.error("Bank ownership confirmation:", error);
    msg.textContent =
      "Unable to confirm bank ownership. Please try again.";
  }
}

async function checkExistingBankVerification() {

  const msg = document.getElementById(
    "bankVerificationMessage"
  );

  if (msg) {
    msg.textContent = "Checking your existing bank document...";
  }

  try {

    // Check the member's existing login
    const { data: sessionData, error: sessionError } =
      await cliviaSupabase.auth.getSession();

    const token = sessionData?.session?.access_token;

    if (sessionError || !token) {
      if (msg) {
        msg.textContent =
          "Please sign in to MY ACCOUNT first.";
      }
      return;
    }

    // Ask Supabase to process the previously uploaded document
    const { data, error } =
      await cliviaSupabase.functions.invoke(
        "submit-bank-verification",
        {
          body: {},
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

    if (error) {
      console.error("Bank verification error:", error);

      if (msg) {
        msg.textContent =
          "Unable to check your existing document.";
      }
      return;
    }

    if (msg) {
      msg.textContent =
        data?.message || "Document check completed.";
    }

  } catch (error) {

    console.error("Bank verification failed:", error);

    if (msg) {
      msg.textContent =
        "Bank verification could not be completed.";
    }
  }
}

/* END CHECK EXISTING BANK VERIFICATION */

const ACCOUNT_STORAGE_KEY="cliviaDreamersAccounts";     
function save(){
  try{
    // Save registered accounts separately so they are not lost
    localStorage.setItem(
      ACCOUNT_STORAGE_KEY,
      JSON.stringify(state.bidders||[])
    );

    // Save the rest of the site
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(state)
    );

  }catch(e){
    console.log("Save error:",e);

    alert(
      "Some auction data could not be saved because browser storage is full."
    );
  }
}
 function deleteExpiredAuctions(){

  if(!Array.isArray(state.auctions)) return;

  const now = new Date();

  const expiredAuctionIds = state.auctions
    .filter(function(auction){
      if(!auction.deletionDate) return false;

      const deletionDate = new Date(auction.deletionDate);

      return !isNaN(deletionDate.getTime()) &&
             now >= deletionDate;
    })
    .map(function(auction){
      return auction.id;
    });

  if(expiredAuctionIds.length === 0) return;

 expiredAuctionIds.forEach(function(auctionId){

  const auction = state.auctions.find(function(a){
    return a.id === auctionId;
  });

  if(auction){
    auction.retentionExpired = true;
    auction.retentionExpiredAt = new Date().toISOString();
  }

});
  save();

  console.log(
   "Expired auctions marked for retention review:",
    expiredAuctionIds
  );
}

function load(){
  const raw=localStorage.getItem(STORAGE_KEY);

  if(raw){
    try{
      state=JSON.parse(raw);
    }catch(e){}
  } 
 deleteExpiredAuctions();
 // Repair an empty saved selection when another saved auction owns the plants.
 if(Array.isArray(state.auctions) && Array.isArray(state.lots) && state.lots.length){
   const selectedHasPlants = state.lots.some(l => String(l.auctionId) === String(state.selectedAuctionId));
   if(!selectedHasPlants){
     const withPlants = state.auctions.find(a => state.lots.some(l => String(l.auctionId) === String(a.id)));
     if(withPlants) state.selectedAuctionId = withPlants.id;
   }
 }

 const savedAccounts=localStorage.getItem(ACCOUNT_STORAGE_KEY);

if(savedAccounts){
  try{
    const accounts=JSON.parse(savedAccounts);

    if(Array.isArray(accounts) && accounts.length){
      state.bidders=accounts;
    }
  }catch(e){
    console.log("Could not restore registered accounts",e);
  }
}     

  const savedLogin=localStorage.getItem(USER_LOGIN_KEY);

  if(savedLogin){
    try{
      const login=JSON.parse(savedLogin);

      if(login.bidderId){
        const bidder=(state.bidders||[]).find(
          b=>b.id===login.bidderId
        );

        if(bidder){
          state.selectedBidderId=bidder.id;
        }
      const keepOwnerUnlocked=
  localStorage.getItem("cliviaOwnerStayUnlocked")==="YES";

if(bidder && keepOwnerUnlocked){
  localStorage.setItem("cliviaBidderUnlocked",bidder.id);
}
      }

    }catch(e){
      console.log("Could not restore recognised bidder",e);
    }
  }

    (state.sellers||[]).forEach(seller=>{
  if(seller.completedSales===undefined) seller.completedSales=0;
  if(seller.totalSalesValue===undefined) seller.totalSalesValue=0;
  if(seller.happyBuyers===undefined) seller.happyBuyers=0;
});
}
   const OWN_EVENTS_STORAGE_KEY = "cliviaDreamersOwnEvents";   
  function toggleGeneralEventFields(){
  const type = document.getElementById("newAuctionType")?.value;
  const generalFields = document.getElementById("generalEventBrandingFields");
  const dateButtons = document.getElementById("auctionDateButtons");

  if(generalFields){
    generalFields.style.display = type === "GENERAL" ? "block" : "none";
  }

  if(dateButtons){
    dateButtons.style.display = type === "GENERAL" ? "none" : "flex";
  }
}
  function setOwnEventSEO(){
  document.title = "Create Your Own Online Auction";

  const description = document.getElementById("seoDescription");
  const keywords = document.getElementById("seoKeywords");
  const ogTitle = document.getElementById("seoOgTitle");
  const ogDescription = document.getElementById("seoOgDescription");

  if(description){
    description.content =
      "An online auction platform where you can create and manage your own auction event for vintage cars, racing horses, Clivias, antiques, art, jewellery, machinery, furniture, farm equipment, motorcycles, boats, property, general goods and more.";
  }

  if(keywords){
    keywords.content =
      "create your own auction, create online auction, host your own auction, run your own online auction, online auction platform, auction event, private auction, business auction, vintage car auction, racing horse auction, horse auction, Clivia auction, antique auction, art auction, jewellery auction, machinery auction, furniture auction, farm equipment auction, motorcycle auction, boat auction, property auction, general goods auction, online bidding, South Africa auction";
  }

  if(ogTitle){
    ogTitle.content = "Create Your Own Online Auction";
  }

  if(ogDescription){
    ogDescription.content =
      "Create and manage your own online auction event for cars, horses, plants, antiques, machinery, property, collectables and more.";
  }
}

let creatorAuctionLogo="";
let creatorLogoReading=Promise.resolve();

function validCreatorAuctionLogo(value){
  if(typeof value!=="string"||!value)return "";
  if(/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value))return value;
  try{
    const url=new URL(value,location.origin);
    if(!["http:","https:"].includes(url.protocol)||/\/HORSE%20AUCTION%20LOGO\.png$/i.test(url.pathname))return "";
    return url.href;
  }catch{return "";}
}

function updateOwnEventPreview(){
  const page=document.getElementById("pageOwnEvent");
  if(!page||page.classList.contains("hidden")||page.classList.contains("whatGroupPage"))return;
  const name=document.getElementById("ownEventName")?.value.trim();
  const slogan=document.getElementById("ownEventTagline")?.value.trim();
  setOwnEventHeader();
  if(name)document.getElementById("siteBrandName").textContent=name;
  if(name||slogan)document.getElementById("siteBrandTagline").textContent=slogan||"";
  if(creatorAuctionLogo){
    const logo=document.getElementById("siteLogo");
    logo.src=creatorAuctionLogo;
    logo.alt=name?name+" logo":"Auction logo";
  }
}

function previewOwnEventLogo(input){
  const file=input.files?.[0];
  if(!file)return;
  if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>2*1024*1024){
    alert("Choose a PNG, JPG or WebP logo up to 2 MB.");
    input.value="";
    return;
  }
  creatorLogoReading=new Promise(resolve=>{
    const reader=new FileReader();
    reader.onload=()=>{
      if(input.files?.[0]===file){
        creatorAuctionLogo=validCreatorAuctionLogo(reader.result);
        updateOwnEventPreview();
      }
      resolve();
    };
    reader.onerror=()=>{alert("Could not read the logo. Choose it again.");resolve();};
    reader.onabort=resolve;
    reader.readAsDataURL(file);
  });
}

  function setOwnEventHeader(){
   const siteLogo=document.getElementById("siteLogo");

if(siteLogo){
  siteLogo.src="Colorful%20Auction%20Event%20Emblem.png";
  siteLogo.alt="What A Auction Event";
  siteLogo.style.opacity="1";
  siteLogo.style.filter="none";
}     

  const brandName=document.getElementById("siteBrandName");
  const brandTagline=document.getElementById("siteBrandTagline");
  const titleTop=document.getElementById("auctionTitleTop");
  const nextTop=document.getElementById("nextAuctionTop");
  const status=document.getElementById("auctionStatus");

  if(brandName) brandName.textContent="WHAT A AUCTION EVENT";
  if(brandTagline) brandTagline.textContent="Create • Build • Run Your Own Auction";
  if(titleTop) titleTop.textContent="Create Your Own Online Auction";
  if(nextTop) nextTop.textContent="Build and test your event before going live";
  if(status) status.textContent="CREATE";
}



async function openCreatorRegistration(){
  const creatorNavigationToken = window.__creatorNavigationToken || 0;
  const status=await waEnsurePlatformSession();
  if(creatorNavigationToken !== (window.__creatorNavigationToken || 0))return;
  const {data,error}=await auctionSupabase.auth.getUser();
  if(!error&&data?.user?.email_confirmed_at){showOwnAuctionPage();return;}
  const dest=waCurrentDestination();
  waRememberRegistrationDestination(dest&&WA_EVENT_ROUTES.has(dest.page)?dest:{page:"creator-load"});
  if(status==="separate_sign_in"){
    alert("Your Clivia account is recognised. Please sign in to your existing WhatAuction account once to link it.");
    openEventCreatorSetup();return;
  }
  showPage("register");
  document.body.classList.add("ownEventMode");
  setOwnEventHeader();
  const heading=document.querySelector("#registrationMainPanel h2");
  if(heading)heading.textContent="WhatAuction Platform Registration";
  // The verified common account uses the existing Clivia registration and its rules.
  showNewBidderRegistration();
}

function openEventCreatorSetup() {
  document.getElementById("pageOwnEvent")?.classList.remove("whatCreatorPersonal", "whatCreatorChoice");
  document.getElementById("pageOwnEvent")?.classList.remove("whatGroupPage");
  document.getElementById("whatEventGroupsArea")?.setAttribute("hidden", "");
  showOwnEventPage();

  const page = document.getElementById("pageOwnEvent");

  if (page) {
    page.classList.remove("eventLanding");
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}
async function showOwnEventPage(){
  document.getElementById("pageOwnEvent")
    ?.classList.remove("eventLanding");

  setOwnEventSEO();
  sessionStorage.setItem("loadNowDestination", "CREATOR");    
  document.body.classList.add("ownEventMode");
   setOwnEventHeader();
   // Show the creator page before awaiting Supabase, so a late response
  // cannot accidentally reveal it on top of the sample landing page.
  document.querySelectorAll(".page").forEach(el=>el.classList.add("hidden"));
  document.getElementById("pageOwnEvent")?.classList.remove("hidden");
  updateOwnEventPreview();
  const creatorNavigationToken = ++window.__creatorNavigationToken || (window.__creatorNavigationToken = 1);
  await waEnsurePlatformSession();
  const { data: sessionData } =
  await auctionSupabase.auth.getSession();

if (creatorNavigationToken !== window.__creatorNavigationToken ||
    new URLSearchParams(location.search).get("page") === "create-event") return;

if(sessionData.session?.user){

  const emailInput =
    document.getElementById("ownEventCreatorEmail");

  if(emailInput){
    emailInput.value =
      sessionData.session.user.email || "";

    emailInput.readOnly = true;
  }
}   

  document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden"));
  
document.querySelectorAll("nav button").forEach(x=>{
  x.classList.remove("active");
  x.style.background="";
  x.style.color="";
});


  const page=document.getElementById("pageOwnEvent");
  const btn=document.getElementById("navOwnEvent");

    if(page) page.classList.remove("hidden");
  if(btn) btn.classList.add("active");

    // Restore normal navigation button labels
  document.querySelectorAll("nav button").forEach(button => {
    if(button.dataset.originalLabel){
      button.textContent = button.dataset.originalLabel;
    } else {
      button.textContent =
        button.textContent.trim().replace(/\s+[—-]\s+(OPEN|CLOSED)$/, "");
    }
  });

  await loadMyAuctions();
  if(creatorNavigationToken!==window.__creatorNavigationToken||document.getElementById("pageOwnEvent")?.classList.contains("hidden"))return;
  await renderCreatorLandingOverview();
  if(creatorNavigationToken!==window.__creatorNavigationToken||document.getElementById("pageOwnEvent")?.classList.contains("hidden"))return;
  const creatorRoute=new URLSearchParams(location.search);
  if(creatorRoute.get("page")==="creator-load"&&creatorRoute.has("auction")){
    const wanted=creatorRoute.get("auction");
    const list=document.getElementById("ownEventManagementList");
    const match=[...(list?.children||[])].find(item=>item.dataset.auctionId===wanted);
    const edit=match?.querySelector(".creatorEditWhiteBtn");
    if(edit){
      edit.click();
      document.getElementById("ownEventSetup")?.scrollIntoView({behavior:"auto",block:"start"});
    }else if(list){
      const signedOut=list.textContent.includes("Sign in to view your auctions.");
      const message=document.createElement("p");
      message.textContent=signedOut?"Sign in to open this saved auction.":"This auction is not available under the current creator account.";
      list.prepend(message);
      if(signedOut){
        const signIn=document.createElement("button");
        signIn.id="creatorShortcutRouteSignIn";
        signIn.type="button";
        signIn.textContent="SIGN IN TO YOUR AUCTION ACCOUNT";
        signIn.addEventListener("click",creatorShortcutSignIn);
        message.after(signIn);
      }
    }
    return;
  }

  const selectedLot = Number(
    localStorage.getItem("selectedCreatorLot") || 0
  );

  if(selectedLot > 0){
    const lotCards = document.querySelectorAll(
      "#previewLotsGrid .previewSampleLot"
    );

    const targetLot = lotCards[selectedLot - 1];

    if(targetLot){
      targetLot.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      targetLot.style.outline = "3px solid #9acd32";

      setTimeout(() => {
        targetLot.style.outline = "";
      }, 4000);

      localStorage.removeItem("selectedCreatorLot");
    }
  }
}
function showOwnAuctionPage(){
 document.body.classList.add("ownEventMode");
 setOwnEventHeader();  
  const auctionTitle=document.getElementById("ownAuctionPageTitle");
const eventName=document.getElementById("ownEventName");
 const savedEventName = localStorage.getItem("ownEventName");     

if(auctionTitle){
  auctionTitle.textContent =
    savedEventName ||
    (eventName && eventName.value.trim()) ||
    "YOUR AUCTION";
}
const auctionTagline=document.getElementById("ownAuctionPageTagline");
const eventTagline=document.getElementById("ownEventTagline");
const savedEventTagline = localStorage.getItem("ownEventTagline");      

if(auctionTagline){
  auctionTagline.textContent =
    savedEventTagline ||
    (eventTagline && eventTagline.value.trim()) ||
    "Your created auction will appear here when it is ready to go live.";
}
  document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden"));
 document.querySelectorAll("nav button").forEach(btn=>{
  btn.classList.remove("active");
  btn.style.background="#101810";
  btn.style.color="#fff";
});
      
renderOwnEventAuction();

loadMyAuctions();

const page = document.getElementById("pageOwnAuction");
  const btn = document.getElementById("navOwnAuction");

  if(page) page.classList.remove("hidden");
  if(btn) btn.classList.add("active");
}
function nextAuctionLotPhoto(viewer){

  const lotNumber = viewer.dataset.lot;

  const photos =
    (window.creatorLotPhotoData?.[lotNumber] || []).filter(Boolean);

  if(photos.length <= 1) return;

  let current = Number(viewer.dataset.photo || 0);

  current++;

  if(current >= photos.length){
    current = 0;
  }

  viewer.dataset.photo = current;

  viewer.style.background =
    `url('${photos[current]}') center/cover no-repeat`;
}   
function moveAuctionLotPhoto(event, viewer){

  const photos =
    (window.creatorLotPhotoData?.[viewer.dataset.lot] || []).filter(Boolean);

  if(photos.length <= 1) return;

  const rect = viewer.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;

  const sectionWidth = rect.width / photos.length;

  let photoNumber = Math.floor(mouseX / sectionWidth);

  if(photoNumber < 0) photoNumber = 0;
  if(photoNumber >= photos.length) photoNumber = photos.length - 1;

  if(Number(viewer.dataset.photo) === photoNumber) return;

  viewer.dataset.photo = photoNumber;

  viewer.style.background =
    `url('${photos[photoNumber]}') center/cover no-repeat`;
}      
function renderOwnEventAuction(){

  const display = document.getElementById("ownAuctionDisplay");
  if(!display) return;

  saveOwnEventLots();

  let lots = [];

  try{
    lots = JSON.parse(localStorage.getItem("ownEventLots") || "[]");
  }catch(e){
    lots = [];
  }

  const currency =
    document.getElementById("ownEventCurrency")?.value || "ZAR";

  const symbols = {
    ZAR:"R",
    EUR:"€",
    USD:"$",
    GBP:"£",
    AUD:"A$",
    NZD:"NZ$",
    CAD:"C$"
  };

  const symbol = symbols[currency] || currency;

  display.innerHTML = "";

  display.style.display = "grid";
display.style.gridTemplateColumns =
  window.innerWidth <= 600
    ? "repeat(2, minmax(0, 1fr))"
    : "repeat(4, minmax(0, 1fr))";
display.style.gap = window.innerWidth <= 600 ? "8px" : "12px";
  lots.sort((a, b) =>
  (Number(a.startingBid) || 0) -
  (Number(b.startingBid) || 0)
).forEach((lot, index)=>{

  const lotNumber = index + 1;
const originalLotNumber = lot.lotNumber || index + 1;
 const photos =
  (window.creatorLotPhotoData?.[originalLotNumber] || []).filter(Boolean);

  const firstPhoto =
    photos[0] || "mix%20auction%20lot%20.png";
   const photosToShow = photos.length
  ? photos.slice(0,3)
  : [firstPhoto];   

  const card = document.createElement("div");

  card.className = "ownAuctionLotCard";
   card.style.width = "100%";
card.style.minWidth = "0";     

  card.innerHTML = `
 <div class="auctionPhotoViewer"
     data-lot="${originalLotNumber}"
     data-photo="0"
     onclick="if(window.innerWidth > 600){nextAuctionLotPhoto(this)}"
     onmousemove="moveAuctionLotPhoto(event, this)"
     style="
       height:${window.innerWidth <= 600 ? "125px" : "180px"};
       width:100%;
       min-width:100%;
box-sizing:border-box;
       margin-bottom:8px;
       overflow:hidden;
       border-radius:8px;
       cursor:pointer;
       background:url('${photosToShow[0]}') center/cover no-repeat;
     ">
</div>

    <strong>LOT ${lotNumber}</strong>

    <h3>${lot.name || "Lot / Item Name"}</h3>

    <div>
      Starting Bid:
      <strong>${symbol}${lot.startingBid || "0"}</strong>
    </div>

    <div>
      Minimum Increment:
      <strong>${symbol}${lot.increment || "0"}</strong>
    </div>

    <p>${lot.description || ""}</p>

${!lot.name && !Number(lot.startingBid) ? `
  <button class="goldBtn"
    onclick="localStorage.setItem('selectedCreatorLot', '${originalLotNumber}'); showOwnEventPage();"
    style="width:100%;margin-top:10px;">
       LOAD HERE
  </button>
` : ""}
  `;
   // PHONE ONLY — TAP CARD TO ENLARGE
  card.addEventListener("click", function(event){

    // Keep buttons working normally
    if(event.target.closest("button, input, select, textarea, a")){
      return;
    }

    // Only activate on phone screens
    if(window.innerWidth > 600){
      return;
    }

    const wasExpanded = card.classList.contains("phoneLotExpanded");

    // Close any previously expanded card
    document.querySelectorAll(".phoneLotExpanded").forEach(other=>{
      other.classList.remove("phoneLotExpanded");
    });

    if(!wasExpanded){
      card.classList.add("phoneLotExpanded");
    }

  });

  display.appendChild(card);

});
}
function showOwnBest10Page(){
 document.body.classList.add("ownEventMode"); 
  setOwnEventHeader();    

  document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden"));
  document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));

  const page = document.getElementById("pageOwnBest10");
  const btn = document.getElementById("navOwnBest10");

   renderOwnBest10();   
      
  if(page) page.classList.remove("hidden");
  if(btn) btn.classList.add("active");
}
 function renderOwnBest10(){

  const left = document.getElementById("ownBest10Left");
  const right = document.getElementById("ownBest10Right");
   const seoBox = document.getElementById("ownBest10SEO");

const eventName =
  localStorage.getItem("ownEventName") ||
  "What A Auction Event";
const displayEventName =
  eventName.replace(/\b\w/g, letter => letter.toUpperCase());

const eventType =
  document.getElementById("ownEventType")?.value.trim() ||
  localStorage.getItem("ownEventType") ||
  "online auction";

const displayEventType =
  eventType.replace(/\b\w/g, letter => letter.toUpperCase());
   
  if(seoBox){
  seoBox.innerHTML = `
   <h3>${displayEventName} — Every Auction Leaves a Story Behind</h3>

    <p>
      Discover the standout results from ${eventName}.
      This ${eventType} showcase preserves the lots that attracted
      attention, inspired competitive bidding and achieved memorable results.
    </p>

    <p>
      As the auction develops, qualifying completed lots can earn their
      place among the BEST 10 and become part of the event's lasting history.
    </p>
  `;
}     
const seoDescription = document.getElementById("seoDescription");
const seoKeywords = document.getElementById("seoKeywords");

if(seoDescription){
  seoDescription.content =
    `${eventName} BEST 10 — standout completed results from this ${eventType} auction, presented through What A Auction Event.`;
}

if(seoKeywords){
  seoKeywords.content =
    `${eventName}, ${eventType}, ${eventType} auction, online ${eventType}, auction results, best auction lots, completed auction results, highest selling auction items, create your own auction, online auction event, What A Auction Event`;
}
       
  if(!left || !right) return;

  left.innerHTML = "";
  right.innerHTML = "";
  let lots = [];

try{
  lots = JSON.parse(localStorage.getItem("ownEventLots") || "[]");
}catch(e){
  lots = [];
}

// Only completed, sold results belong in BEST 10. Never fill empty
// positions with duplicate photos or pretend unsold lots are completed.
const completed = lots.filter(lot => {
  const status = String(lot.status || lot.auctionStatus || "").toUpperCase();
  const sold = lot.sold === true || ["SOLD","COMPLETED","CLOSED_SOLD"].includes(status);
  const price = Number(lot.finalPrice ?? lot.soldPrice ?? 0);
  return sold && Number.isFinite(price) && price > 0;
}).sort((a,b) => Number(b.finalPrice ?? b.soldPrice ?? 0) -
                  Number(a.finalPrice ?? a.soldPrice ?? 0));
const best10 = completed.slice(0,10);
if(best10.length === 0){
  best10.push(
    {lotNumber:1,name:"SAMPLE AUCTION ITEM",description:"Waiting for a completed sale.",finalPrice:"0"},
    {lotNumber:2,name:"SAMPLE AUCTION ITEM",description:"Waiting for a completed sale.",finalPrice:"0"}
  );
} else if(best10.length === 1) {
  best10.push({lotNumber:2,name:"SAMPLE AUCTION ITEM",description:"Waiting for another completed sale.",finalPrice:"0"});
}
 const leftBest = best10.filter((lot, index) => index % 2 === 0);
const rightBest = best10.filter((lot, index) => index % 2 === 1); 
     function makeBestCard(lot, position){

  const lotNumber = lot.lotNumber || position;

  const photos =
    (window.creatorLotPhotoData?.[lotNumber] || []).filter(Boolean);

  const samplePhoto =
  position === 1
    ? "BEST-HORSE-SAMPLE.jpg.png"
     : "BEST-VINTAGE-CAR-SAMPLE.jpg.jpg";

  const photo =
    photos[0] || samplePhoto;

  const finalPrice =
    lot.finalPrice ||
    lot.currentBid ||
    lot.startingBid ||
    "0";

  const currency =
    document.getElementById("ownEventCurrency")?.value || "ZAR";

  const symbols = {
    ZAR:"R",
    EUR:"€",
    USD:"$",
    GBP:"£",
    AUD:"A$",
    NZD:"NZ$",
    CAD:"C$"
  };

  const symbol = symbols[currency] || "";  
     const isSample = lot.name === "SAMPLE AUCTION ITEM";

  return `
    <div class="ownBest10Card"
         id="bestCard${position}"
         style="
           background:#07130c;
           border:2px solid #9acd32;
           border-radius:12px;
           overflow:hidden;
           margin-bottom:15px;
         ">

      <div style="
        padding:7px 10px;
        display:flex;
        justify-content:space-between;
        align-items:center;
      ">
        <strong>LOT ${lotNumber}</strong>
      </div>

      <div style="
        position:relative;
        width:100%;
        height:210px;
   background:url('${photo}') center/contain no-repeat;
background-color:#020a05;
      ">
        ${isSample ? `
          <div style="
            position:absolute;
            inset:0;
            background:rgba(0,0,0,.32);
            display:flex;
            align-items:center;
            justify-content:center;
            font-size:22px;
opacity:.65;
transform:rotate(-18deg);
            font-weight:bold;
            letter-spacing:5px;
            color:#fff;
            text-shadow:0 2px 8px #000;
          ">
            SAMPLE
          </div>
        ` : ""}
      </div> 
            <div style="padding:12px;">

        ${!isSample ? `
  <h2 style="margin:0 0 8px 0;">
    ${lot.name || ""}
  </h2>

  <div style="font-size:12px;margin-bottom:10px;">
    ${lot.description || ""}
  </div>
` : ""}

        <div style="
          border:1px solid #9acd32;
          border-radius:8px;
          padding:10px;
          margin-bottom:10px;
        ">
          <div style="font-size:11px;">FINAL SELLING PRICE</div>

          <strong style="font-size:25px;">
            ${symbol}${finalPrice}
          </strong>
        </div>

        <div style="
          display:flex;
          justify-content:space-between;
          gap:6px;
          text-align:center;
        ">
          <div style="flex:1;">
            🏆<br>
            <strong>BEST ${position}</strong><br>
            <small>Auction Result</small>
          </div>

          <div style="flex:1;">
            💰<br>
            <strong>${symbol}${finalPrice}</strong><br>
            <small>Final Value</small>
          </div>

          <div style="flex:1;">
            😊<br>
            <strong>Completed</strong><br>
            <small>Auction</small>
          </div>
        </div>

      </div>
    </div>
  `;
}
 left.innerHTML = leftBest
  .map((lot, index) => makeBestCard(lot, (index * 2) + 1))
  .join("");

right.innerHTML = rightBest
  .map((lot, index) => makeBestCard(lot, (index * 2) + 2))
  .join("");    

}     
function setCliviaSEO(){
  document.title = "Clivia Dreamers Auction";

  const description = document.getElementById("seoDescription");
  const keywords = document.getElementById("seoKeywords");
  const ogTitle = document.getElementById("seoOgTitle");
  const ogDescription = document.getElementById("seoOgDescription");

  if(description){
    description.content =
      "Clivia Dreamers Auction — buy and sell quality Clivia plants through live online auctions in South Africa and internationally.";
  }

  if(keywords){
    keywords.content =
      "Clivia, Clivias, Clivia auction, Clivia plants, Clivia flowers, buy Clivia, sell Clivia, Clivia seeds, rare Clivia, South Africa Clivia, Clivia Dreamers, online plant auction";
  }

  if(ogTitle){
    ogTitle.content = "Clivia Dreamers Auction";
  }

  if(ogDescription){
    ogDescription.content =
      "Buy and sell quality Clivia plants through live online auctions.";
  }
}
   function showCliviaEvents(){
  document.querySelectorAll(".page").forEach(x=>{
    x.classList.add("hidden");
  });

  document.querySelectorAll("nav button").forEach(x=>{
    x.classList.remove("active");
  });

  const registerPage=document.getElementById("pageRegister");
  const eventsPanel=document.getElementById("cliviaEventsPanel");
  const eventsButton=document.getElementById("navCliviaEvents");

  if(registerPage){
    registerPage.classList.remove("hidden");
  }

  if(eventsPanel){
    eventsPanel.style.display="block";
  }

  if(eventsButton){
    eventsButton.classList.add("active");
  }

  window.scrollTo({
    top:0,
    behavior:"smooth"
  });
}  

 
function showPage(page){
  document.body.classList.toggle(
    "showRegistration",
    page === "register"
  );
  
  if(page === "publicEvent"){
    document.querySelectorAll(".page").forEach(function(section){
      section.classList.add("hidden");
    });

    const publicPage = document.getElementById("pagePublicEvent");

    if(publicPage){
      publicPage.classList.remove("hidden");
    }

    document.body.classList.add("ownEventMode");
    return;
  }
    
   if(page === "ownEvent"){
    showEventSampleLanding();
    return;
  }

  if(page === "cliviaChat"){
    window.__creatorNavigationToken = (window.__creatorNavigationToken || 0) + 1;
  } else if(document.title === "Clivia Dreamers Chats"){
    setCliviaSEO();
  }

  if(page === "sellerLoad"){
    renderMyAuctionPlants();
  }      
      
      if(page === "register"){
  updateRegistrationAccountButtons();
}
 
  if(page === "register"){
    const heading = document.querySelector(
      "#registrationMainPanel h2"
    );

    if(heading){
      heading.textContent = "Clivia Dreamers Registration";
    }

    const mode = document.getElementById("registrationMode");
    if(mode) mode.value = "CLIVIA";
   
    const rulesText =
      document.getElementById("registrationRulesText");

    if(rulesText){
      rulesText.textContent =
        "I have read and accept the Clivia Dreamers Buyer Rules & Terms.";
    }

    const rulesCheckbox = document.getElementById("reg");
    if(rulesCheckbox) rulesCheckbox.checked = false;
     
  }
 
      const siteLogo=document.getElementById("siteLogo");

if(siteLogo){
   siteLogo.src="new logo.png";
  siteLogo.alt="Clivia Dreamers logo";

  const rulesPageOpen =
    !document.getElementById("pageRules")?.classList.contains("hidden");

  siteBrandName.textContent = rulesPageOpen
    ? "What a Auction Event Rules"
    : "Clivia Dreamers Auction";

  siteBrandTagline.textContent = rulesPageOpen
    ? "Rules & Terms"
    : "Rare • Exquisite • Timeless";
}
      document.body.classList.remove("ownEventMode");  
      
      // RESTORE NORMAL CLIVIA DREAMERS HEADER
const brandName=document.getElementById("siteBrandName");
const brandTagline=document.getElementById("siteBrandTagline");
const titleTop=document.getElementById("auctionTitleTop");
const nextTop=document.getElementById("nextAuctionTop");
const status=document.getElementById("auctionStatus");
const logo=document.getElementById("siteLogo");

if(brandName) brandName.textContent =
  page === "rules"
    ? "What a Auction Event Rules"
    : "Clivia Dreamers Auction";

if(brandTagline) brandTagline.textContent =
  page === "rules"
    ? "Rules & Terms"
    : "Rare • Exquisite • Timeless";
if(titleTop) titleTop.textContent =
  page === "rules"
    ? "Live Your Dreams"
    : "Clivia Dreamers Live Auction";

if(nextTop) nextTop.textContent =
  page === "rules"
    ? "Create The World Around You"
    : "Next Auction: date to be announced";

if(status){
  if(page === "rules"){
    status.innerHTML = `
      <span class="dreamHearts">
        <span>❤️</span>
        <span>❤️</span>
        <span>❤️</span>
        <span>❤️</span>
      </span>
    `;
  } else {
    status.textContent = "OPEN";
  }

  status.style.background =
    page === "rules" ? "transparent" : "";

  status.style.border =
    page === "rules" ? "none" : "";

  status.style.fontSize =
    page === "rules" ? "26px" : "";
}
if(logo){
  logo.src = page === "rules"
    ? "WHAT-A-AUCTION-LOGO.png"
    : "new logo.png";
}
      
    // Lock account sections whenever another page is opened
  if(page!=="register"){
    const bidderAccount=document.getElementById("registeredBidderSection");
    if(bidderAccount){
      bidderAccount.style.display="none";
    }
  }

  if(page!=="seller"){
    const sellerAccount=document.getElementById("registeredSellerSection");
    if(sellerAccount){
      sellerAccount.style.display="none";
    }
  }    
 if(page !== "admin"){
  const adminArea = document.getElementById("adminArea");
  const adminLogin = document.getElementById("adminLogin");

  if(adminArea){
    adminArea.classList.add("hidden");
  }

  if(adminLogin){
    adminLogin.classList.remove("hidden");
  }
}
  document.querySelectorAll(".page").forEach(x=>x.classList.add("hidden"));
  document.querySelectorAll("nav button").forEach(x=>x.classList.remove("active"));

 const map={
  register:["pageRegister","navRegister"],
  live:["pageLive","navLive"],
  sellerLoad:["pageSellerLoad","navCliviaLoad"],
  cliviaChat:["pageCliviaChat","navCliviaChat"],

  rules:["pageRules","navRules"],
  admin:["pageAdmin","navAdmin"],
};

  
const selectedPage = document.getElementById(map[page][0]);
const selectedButton = document.getElementById(map[page][1]);

if(selectedPage){
  selectedPage.classList.remove("hidden");
}
if(page === "cliviaChat") {
  setCliviaChatsHeader();
  refreshCliviaChatProfile();
  loadCliviaChatMessages();
}
// Hide the main footer on Clivia Registration
const mainAuctionFooter =
  document.getElementById("mainAuctionFooter");

if(mainAuctionFooter){
  mainAuctionFooter.style.display =
    page === "register" || page === "cliviaChat" ? "none" : "";
}
// Show the Clivia-only carry-forward notice on Clivia pages, not Rules or creator pages.
const carryForwardNotice = document.getElementById("cliviaCarryForwardFooter");

if(carryForwardNotice){
  const groupAuctionActive =
    page === "sellerLoad" &&
    document.getElementById("groupAuctionPanel")?.style.display === "block";

  carryForwardNotice.style.display =
  groupAuctionActive ||
  page === "register" ||
  page === "rules" ||
  (page === "cliviaChat" || page === "cliviaAdvice")
    ? "none"
    : "block";
}


if(selectedButton){
  selectedButton.classList.add("active");
  selectedButton.style.background="#9acd32";
  selectedButton.style.color="#000";
}

// Keep the two Clivia buttons correctly coloured
if(page === "sellerLoad"){
  selectCliviaTab("load");
} else {
  selectCliviaTab(page === "live" ? "live" : "");
}

  if(page==="live") {
    // Show cached content immediately, then replace with the authoritative
    // shared auction lots for BOTH phone and desktop, including signed-in users.
    renderLots();
    refreshPublicCliviaLots().catch(error => console.error("Public Clivia lots:", error));
  }
  
if(page==="register" &&
   document.getElementById("registrationMode")?.value !== "CREATOR"){
  Promise.resolve(refreshBidderSelect()).then(async ()=>{

    
   
if(document.getElementById("registrationMode")?.value === "CREATOR"){
  return;
}

    
    const { data, error } = await cliviaSupabase.auth.getUser();
    const user = data?.user;

    const bidder = (state.bidders || []).find(
      b => b.authUserId === user?.id
    );

    const registration =
      document.getElementById("newBidderRegistration");

    const account =
      document.getElementById("registeredBidderSection");
        const accountPopup =
  document.getElementById("cliviaAccountPopup");

if(accountPopup && account && document.getElementById("cliviaAccountOverlay")?.style.display==="flex"){
  accountPopup.appendChild(account);
}

    
if(!error && user?.email_confirmed_at && bidder){
     const newAccountBtn = document.getElementById("newBidderBtn");

if(newAccountBtn){
  newAccountBtn.style.display = "none";
}     
      state.selectedBidderId = bidder.id;

      if(registration) registration.style.display = "none";

     
if(account){
  if(bidderAccountUnlocked){
    account.style.display = "block";
    account.classList.remove("hidden");
  }else{
    account.style.display = "none";
    account.classList.add("hidden");
  }
}


      const bidderSelect = document.getElementById("bidderSelect");
      if(bidderSelect) bidderSelect.value = bidder.id;

   
}else{

  // Visitor or unverified account:
  // Never display private account details.
  if(account){
    account.style.display = "none";
    account.classList.add("hidden");
  }

  // Keep the registration and sign-in options available.
  const loginBox =
    document.getElementById("bidderLoginBox");

  if(loginBox){
    loginBox.style.display = "block";
  }

}

   }).catch(error=>{
    console.error("Account display error:", error);
  }).finally(()=>{
    updateRegistrationAccountButtons();
  });
}   
 if(page==="admin"){
  renderAdminLots();
  loadAdminRegistrationFees();
}
if(page==="invoices") renderInvoices();

if(page==="cliviaChat"){
  window.scrollTo(0, 0);
}

if(page==="rules"){
  const auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);

  const cliviaRules=document.getElementById("cliviaRulesContent");
  const generalRules=document.getElementById("generalRulesContent");
  const generalTitle=document.getElementById("generalRulesTitle");
  const generalText=document.getElementById("generalRulesText");

  if(auction && auction.type==="GENERAL"){
    cliviaRules.style.display="none";
    generalRules.style.display="block";

    generalTitle.textContent=
      (auction.generalEventName || auction.name) + " — Rules & Terms";

    generalText.textContent=
      auction.generalEventRules || "No event-specific rules have been entered.";
  }else{
    cliviaRules.style.display="block";
    generalRules.style.display="none";
  }
}
}
function selectCliviaTab(selected){

  const load = document.getElementById("navCliviaLoad");
  const live = document.getElementById("navLive");

  if(!load || !live) return;

  load.style.setProperty(
    "background",
    selected === "load" ? "#ffcc80" : "#111",
    "important"
  );

  live.style.setProperty(
    "background",
    selected === "live" ? "#9acd32" : "#111",
    "important"
  );

  load.style.setProperty("color",
    selected === "load" ? "#111" : "#fff", "important");

  live.style.setProperty("color",
    selected === "live" ? "#111" : "#fff", "important");

}   

/* GROUP AUCTION PUBLISH, CARDS AND SECURE PRE-BID */
async function publishGroupPlantFromEditor(){
  const c=window.cliviaGroupEditContext, msg=document.getElementById('groupPlantSaveMessage');
  if(!c?.existing?.id)return;
  if(Number(window.selectedCliviaGroupId)!==c.groupId){msg.textContent='Group changed. Reopen the plant editor before publishing.';return;}
  if(document.getElementById('cliviaGroupPlantForm')?.dataset.unsavedChanges==='true'){
    msg.textContent='You have unsaved plant changes. SAVE GROUP PLANT before publishing.';
    return;
  }
  if(!confirm('Publish this plant and open PRE-BID to approved group bidders?'))return;
  if(window.cliviaGroupEditContext!==c || Number(window.selectedCliviaGroupId)!==c.groupId){msg.textContent='Group or editor changed. Reopen the plant before publishing.';return;}
  const btn=document.getElementById('groupPlantPublishButton');
  if(btn.disabled || document.getElementById('groupPlantSaveButton')?.disabled)return;
  btn.disabled=true;
  btn.dataset.publishing='true';
  try{
    const {error}=await cliviaSupabase.rpc('clivia_group_publish_lot',{p_lot_id:c.existing.id});
    if(error)throw error;
    if(window.cliviaGroupEditContext!==c)return;
    msg.textContent='Published. PRE-BID is open.';
    refreshGroupAuctionCards(c.number);
    setTimeout(()=>{const el=document.getElementById('cliviaGroupPlantEditor');if(el && window.cliviaGroupEditContext===c)el.style.display='none';},900);
  }catch(error){
    if(window.cliviaGroupEditContext===c){msg.textContent='Publish failed: '+(error?.message||'Connection error');btn.disabled=false;}
  }finally{delete btn.dataset.publishing;}
}
async function openGroupAuctionDisplay(auction,publishedOnly=false){
  const managementArea=document.getElementById("cliviaGroupAuctionLoadingArea");
  const fullArea=document.getElementById("cliviaGroupAuctionFullArea");
  const fullPage=document.getElementById("pageCliviaGroupAuction");
  const sellerPage=document.getElementById("pageSellerLoad");
  const area=publishedOnly?fullArea:managementArea;
  if(!area){alert('Group Auction display is unavailable');return;}
  // Never erase the current display for an invalid or missing group selection.
  const selectedGroup=Number(window.selectedCliviaGroupId);
  const auctionNumber=Number(auction);
  if(!Number.isSafeInteger(selectedGroup)||selectedGroup<1||
     !Number.isSafeInteger(auctionNumber)||auctionNumber<1||auctionNumber>5){
    alert('Select a valid group and auction (1–5) before loading plants.');return;
  }
  const url=new URL(location.href);
  if(url.searchParams.get("page")==="clivia-group" && Number(url.searchParams.get("group"))===selectedGroup){
    if(publishedOnly)url.searchParams.set("groupAuction",String(auctionNumber));
    else url.searchParams.delete("groupAuction");
    history.replaceState(history.state,"",url);
  }
  document.getElementById("groupAuctionLotGrid")?.remove();
  area.style.display="block";
  area.replaceChildren();
  if(publishedOnly){
    document.querySelectorAll(".page").forEach(page=>page.classList.add("hidden"));
    fullPage.classList.remove("hidden");
  }else if(!fullPage.classList.contains("hidden")){
    fullPage.classList.add("hidden");
    sellerPage.classList.remove("hidden");
    document.getElementById("nextAuctionTop").textContent="Next Auction: date to be announced";
  }
  if(publishedOnly){
    const headerDate=document.getElementById("nextAuctionTop");
    headerDate.textContent="Loading auction start…";
    const isViewingAuction=()=>!fullPage.classList.contains("hidden") && location.href===url.href;
    void (async()=>{
      try{
        const {data,error}=await cliviaSupabase.from("clivia_group_auction_schedule")
          .select("starts_at").eq("group_id",selectedGroup).eq("auction_number",auctionNumber).maybeSingle();
        if(error)throw error;
        if(!isViewingAuction())return;
        headerDate.textContent=data?.starts_at?"Auction starts: "+new Intl.DateTimeFormat("en-ZA",{
          timeZone:"Africa/Johannesburg",day:"numeric",month:"short",year:"numeric",
          hour:"2-digit",minute:"2-digit",hourCycle:"h23"
        }).format(new Date(data.starts_at))+" SAST":"Auction start date and time to be announced";
      }catch{
        if(isViewingAuction())headerDate.textContent="Auction start date and time unavailable";
      }
    })();
  }else{
    const title=document.createElement("h2");
    title.textContent="GROUP AUCTION "+auctionNumber+" — LOAD AND MANAGE PLANTS";
    title.style.cssText="overflow-wrap:anywhere;font-size:clamp(16px,4vw,24px)";
    area.appendChild(title);
  }
  // min(100%,180px) prevents a fixed minimum column from overflowing a narrow phone.
  const grid=document.createElement('div');grid.id='groupAuctionLotGrid';grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,130px),1fr));gap:8px;min-width:0;max-width:100%';area.appendChild(grid);
  if(publishedOnly){
    const back=document.createElement("a");
    back.textContent="BACK TO GROUP AUCTIONS";
    back.href="?page=clivia-group&group="+encodeURIComponent(selectedGroup);
    back.style.cssText="display:inline-block;background:white;color:black;border-radius:5px;padding:6px 9px;font-size:11px;text-decoration:none;font-weight:bold;";
    const footer=document.createElement("div");
    footer.style.cssText="margin-top:12px;text-align:right;";
    footer.append(back);
    area.append(footer);
  }
  grid.dataset.publishedOnly=String(publishedOnly);
  await refreshGroupAuctionCards(auction,grid);
  if(area.contains(grid) && Number(grid.dataset.groupAuctionNumber)===Number(auction) &&
     Number(grid.dataset.groupAuctionGroupId)===Number(window.selectedCliviaGroupId))
    if(publishedOnly){
      const position=new URL(url).searchParams.get("lot");
      const linkedCard=/^(?:[1-9]|1[0-9]|2[0-4])$/.test(position||"")
        ? grid.querySelector('[data-shared-lot-position="'+position+'"]') : null;
      if(linkedCard)linkedCard.scrollIntoView({block:"center"});
      else window.scrollTo(0,0);
    }
    else area.scrollIntoView({behavior:'smooth',block:'start'});
}
async function refreshGroupAuctionCards(auction,providedGrid){
  const groupId=Number(window.selectedCliviaGroupId),grid=providedGrid||document.getElementById('groupAuctionLotGrid');
  if(!grid||!Number.isInteger(groupId)||groupId<1)return;
  // Never replace a different auction's visible grid during a delayed save/publish refresh.
  // The first explicit grid refresh establishes which auction this grid represents.
  if(!providedGrid && grid.dataset.groupAuctionNumber &&
     (Number(grid.dataset.groupAuctionNumber)!==Number(auction) ||
      Number(grid.dataset.groupAuctionGroupId)!==groupId))return;
  grid.dataset.groupAuctionNumber=String(auction);
  grid.dataset.groupAuctionGroupId=String(groupId);
  // Invalidate older refreshes when a member switches groups or reloads cards.
  const refreshToken=(Number(grid.dataset.groupRefreshToken)||0)+1;
  grid.dataset.groupRefreshToken=String(refreshToken);
  const isCurrent=()=>grid.dataset.groupRefreshToken===String(refreshToken) && Number(window.selectedCliviaGroupId)===groupId;
  grid.textContent='Loading Group Auction plants...';
  const publishedOnly=grid.dataset.publishedOnly==="true";
  let query=cliviaSupabase.from('clivia_group_lots').select('*').eq('group_id',groupId).eq('auction_number',auction);
  if(publishedOnly)query=query.in('status',['PREBID','LIVE','CLOSED']);
  const {data:lots,error}=await query.order('lot_position');
  if(!isCurrent())return;
  if(error){grid.textContent='Unable to display Group Auction plants: '+error.message;return;}
  grid.textContent='Checking group permissions...';
  // UI eligibility is advisory; the database RPC enforces every bid rule.
  const {data:groupAuth,error:groupAuthError}=await cliviaSupabase.auth.getUser();
  const groupUser=groupAuthError?null:groupAuth?.user;
  let groupCanBid=false;
  let groupCanLoad=false;
  let groupIsPresident=false;
  if(groupUser?.email_confirmed_at){
    const [groupPresidentResult,groupMemberResult]=await Promise.all([
      cliviaSupabase.from('clivia_groups').select('president_user_id').eq('id',groupId).maybeSingle(),
      cliviaSupabase.from('clivia_group_members').select('status,can_bid,can_load_plants').eq('group_id',groupId).eq('member_user_id',groupUser.id).maybeSingle()
    ]);
    // A president must not lose bidding access because the optional membership lookup failed.
    // A regular member must still have a successful, approved membership lookup.
    const isGroupPresident=!groupPresidentResult.error &&
      groupPresidentResult.data?.president_user_id===groupUser.id;
    const isApprovedBidder=!groupMemberResult.error &&
      groupMemberResult.data?.status==='APPROVED' && groupMemberResult.data?.can_bid===true;
    groupIsPresident=isGroupPresident;
    groupCanBid=isGroupPresident || isApprovedBidder;
    groupCanLoad=isGroupPresident || (!groupMemberResult.error &&
      groupMemberResult.data?.status==='APPROVED' && groupMemberResult.data?.can_load_plants===true);
  }
  if(!isCurrent())return;
  // Request highest bids concurrently rather than waiting for each plant in sequence.
  // Every result remains tied to its own lot ID, and failures disable only that lot's bid controls.
  const prebidLots=(lots||[]).filter(l=>l.status==='PREBID');
  const highestByLot=new Map();
  if(groupUser?.email_confirmed_at && groupCanBid && prebidLots.length){
    grid.textContent='Checking Group Auction pre-bids...';
    // Limit simultaneous RPC calls to avoid overwhelming mobile connections.
    // Retain per-lot error isolation and stop requesting if the group changed.
    const batchSize=6;
    for(let start=0;start<prebidLots.length;start+=batchSize){
      if(!isCurrent())return;
      const batch=prebidLots.slice(start,start+batchSize);
      const highestResults=await Promise.all(batch.map(async lot=>{
        try{
          return {id:lot.id,result:await cliviaSupabase.rpc('clivia_group_highest_prebid',{p_lot_id:lot.id})};
        }catch(error){return {id:lot.id,result:{data:null,error}};}
      }));
      if(!isCurrent())return;
      for(const entry of highestResults)highestByLot.set(entry.id,entry.result);
    }
  }
  grid.replaceChildren();
  let visibleLots=lots||[];
  if(publishedOnly && groupCanLoad){
    let drafts=cliviaSupabase.from("clivia_group_lots").select("*")
      .eq("group_id",groupId).eq("auction_number",auction).eq("status","LOADING");
    if(!groupIsPresident)drafts=drafts.eq("owner_user_id",groupUser.id);
    const {data,error}=await drafts;
    if(!isCurrent())return;
    if(!error){
      const publishedPositions=new Set(visibleLots.map(lot=>Number(lot.lot_position)));
      visibleLots=[...visibleLots,...(data||[]).filter(lot=>!publishedPositions.has(Number(lot.lot_position)))];
    }
  }
  const byPosition=new Map(visibleLots.map(lot=>[Number(lot.lot_position),lot]));
  const lastOccupied=Math.max(0,...byPosition.keys());
  const displayedSlots=publishedOnly?Math.min(24,Math.ceil((lastOccupied+(groupCanLoad?1:0))/4)*4||4):24;
  function appendCard(card,lot){
    if(publishedOnly && lot && lot.status!=="LOADING"){
      const share=document.querySelector(".cliviaTopShare")?.cloneNode(true);
      if(share){
        share.classList.add("cliviaGroupCardShare");
        const whatsapp=share.querySelector("#cliviaTopShareWhatsApp");
        const facebook=share.querySelector("#cliviaTopShareFacebook");
        const more=share.querySelector("#cliviaTopShareMore");
        for(const control of [whatsapp,facebook,more])control.removeAttribute("id");
        const url=new URL("https://whatauction.top/");
        url.search=new URLSearchParams({page:"clivia-group",group:String(groupId),groupAuction:String(auction),lot:String(lot.lot_position)});
        const link=url.href;
        const title=lot.plant_name || "Clivia Group Auction";
        whatsapp.title="Share group auction on WhatsApp";
        facebook.title="Share group auction on Facebook";
        whatsapp.href="https://api.whatsapp.com/send?text="+encodeURIComponent(title+" | Clivia Group Auction: "+link);
        facebook.href="https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(link);
        more.onclick=async()=>{
          try{
            if(navigator.share){await navigator.share({title,url:link});return;}
          }catch(error){if(error.name==="AbortError")return;}
          try{await navigator.clipboard.writeText(link);alert("Group auction link copied.");}
          catch{window.prompt("Copy group auction link:",link);}
        };
        card.append(share);
      }
    }
    grid.appendChild(card);
  }
  for(let position=1;position<=displayedSlots;position++){
    if(!isCurrent())return;
    const lot=byPosition.get(position);
    const card=document.createElement('div');
    card.className="cliviaGroupLoadingCard";
    card.style.cssText='background:#111;color:#fff;border:1px solid #ffd700;border-radius:9px;padding:6px;min-width:0;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere';
    if(publishedOnly){
      card.removeAttribute("style");
      card.className="cliviaGroupGalleryCard";
      if(lot && lot.status!=="LOADING")card.dataset.sharedLotPosition=String(position);
    }
    const label=document.createElement("strong");
    label.textContent=publishedOnly?(lot?"LOT-"+String(position).padStart(3,"0"):"EMPTY LOT "+String(position).padStart(3,"0")):"PLANT SPACE "+position;
    card.appendChild(label);
    if(publishedOnly&&!lot){
      const empty=document.createElement("div");
      empty.className="cliviaGroupGalleryEmpty";
      const prompt=document.createElement("div");
      prompt.className="cliviaGroupGalleryEmptyPrompt";
      if(groupCanLoad){
        const load=document.createElement("button");
        load.type="button";
        load.textContent="LOAD HERE";
        load.onclick=()=>{if(isCurrent())void openGroupAuctionDisplay(auction);};
        prompt.append(load);
      }
      const joinLink=document.createElement("a");
      const invitation=new URL("/",location.origin);
      invitation.searchParams.set("joinGroup",String(groupId));
      joinLink.href=invitation.href;
      joinLink.textContent="Please join the group to load";
      const createGroupLink=document.createElement("a");
      createGroupLink.href="/?page=clivia-group-register";
      createGroupLink.textContent="Or create your own group with members";
      prompt.append(joinLink,createGroupLink);
      empty.append(prompt);
      card.append(empty);
      appendCard(card,lot);
      continue;
    }
    if(!lot){
      if(groupCanLoad){const b=document.createElement('button');b.textContent='LOAD HERE';b.onclick=()=>{if(!isCurrent()){alert('Group changed. Open the current group auction before loading a plant.');return;}openGroupPlantLoading(auction,position);};card.appendChild(b);}
    }else{
      const heading=document.createElement('h3');heading.textContent=lot.plant_name;if(!publishedOnly)card.appendChild(heading);
      const photo=lot.flower_image_url||lot.plant_image_url;
      if(photo){
        const img=document.createElement('img');
        img.alt=lot.plant_name||'Clivia plant';
        img.loading='lazy';
        img.decoding='async';
        img.style.cssText=publishedOnly?'display:block;width:100%;aspect-ratio:1;object-fit:cover;background:#0e1712;':'display:block;width:100%;max-width:100%;height:82px;object-fit:contain';
        const photos=[];
        if(lot.flower_image_url)photos.push([lot.flower_image_url,"Flower photo"]);
        if(lot.plant_image_url && lot.plant_image_url!==lot.flower_image_url){
          photos.push([lot.plant_image_url,"Plant photo"]);
        }
        const frame=document.createElement("div");
        frame.className="cliviaGroupLotPhoto";
        const buttons=[];
        let selected=0;
        function showPhoto(index){
          selected=index;
          const [url,label]=photos[index];
          img.alt=(lot.plant_name||"Clivia plant")+" - "+label;
          buttons.forEach((button,i)=>button.setAttribute("aria-pressed",String(i===index)));
          img.src=url;
        }
        frame.append(img);
        if(publishedOnly && photos.length>1){
          const choices=document.createElement("div");
          choices.className="cliviaGroupPhotoChoices";
          photos.forEach(([,label],index)=>{
            const button=document.createElement("button");
            button.type="button";
            button.textContent=String(index+1);
            button.setAttribute("aria-label",label);
            button.onclick=()=>showPhoto(index);
            buttons.push(button);
            choices.append(button);
          });
          frame.append(choices);
        }
        const failed=new Set();
        img.onerror=()=>{
          failed.add(selected);
          if(buttons[selected])buttons[selected].disabled=true;
          const available=photos.findIndex((_,index)=>!failed.has(index));
          if(available!==-1){showPhoto(available);return;}
          img.onerror=null;
          const note=document.createElement("p");
          note.textContent="Plant photograph unavailable.";
          frame.replaceChildren(note);
        };
        showPhoto(0);
        card.append(frame);
      }
      let openPrebidEntry;
      let currentBid;

      if(publishedOnly){
        const strip=document.createElement("div");
        strip.className="cliviaGroupCardBidStrip";
        strip.innerHTML='<div><div class="cliviaGroupCurrentBid"><b>CURRENT BID</b><strong>—</strong></div><button type="button" data-action="bid"></button></div><div><b>AUTO LIMIT</b><input aria-label="Maximum bid (R)" placeholder="R MAX" disabled><button type="button" data-action="max">Set</button></div><div role="status" hidden></div>';
        const message=strip.querySelector("[role=status]");
        const show=text=>{message.textContent=text;message.hidden=false;};
        const bidButton=strip.querySelector('[data-action=bid]');
        bidButton.textContent=lot.status==="PREBID"?"PRE-BID":"BID";
        currentBid=strip.querySelector(".cliviaGroupCurrentBid strong");
        strip.querySelector('[data-action=max]').onclick=()=>show("Automatic max bidding is not available for this group auction.");
        bidButton.onclick=()=>{
          if(lot.status==="LIVE"){show("Live bidding is not available for this group auction.");return;}
          if(openPrebidEntry){openPrebidEntry();return;}
          if(lot.status==="LOADING")show("Publish this plant to open pre-bidding.");
          else if(lot.status!=="PREBID")show("Pre-bidding is closed for this plant.");
          else if(lot.owner_user_id===groupUser?.id)show("You cannot bid on your own plant.");
          else if(!groupUser?.email_confirmed_at)show("Sign in with a confirmed email to pre-bid.");
          else if(!groupCanBid)show("Group bidding approval is required.");
          else show("Pre-bidding is temporarily unavailable for this plant.");
        };
        card.append(strip);
        const prices=document.createElement("div");
        prices.className="cliviaGroupBidPrices";
        const start=document.createElement("div");
        const startingAmount=document.createElement("strong");
        startingAmount.className="cliviaGroupStartingAmount";
        startingAmount.textContent="R"+Number(lot.starting_bid).toLocaleString("en-ZA");
        start.append("Starting bid: ",startingAmount);
        prices.append(start);
        card.append(prices);
      }
      if(publishedOnly){
        card.append(heading);
        for(const [label,value] of [["",lot.description],["Breeding",lot.breeding],["Breeder",lot.breeder],["Leaves",lot.leaves],["Offsets",lot.offsets]]){
          if(value==null||value==="")continue;
          const detail=document.createElement("p");
          detail.textContent=label?label+": "+value:String(value);
          if(!label&&lot.status==="PUBLISHED")detail.setAttribute("data-wa-public-description","");
          card.append(detail);
        }
      }
      const price=document.createElement('p');price.textContent='Starting bid R'+Number(lot.starting_bid).toLocaleString('en-ZA');if(!publishedOnly)card.appendChild(price);
      if(publishedOnly){
        const stats=document.createElement('div');
        stats.className='cliviaGroupLotStats';
        for(const label of ['🏆 Successful Deals: —','😊 Happy Buyers: —']){
          const row=document.createElement('div');row.textContent=label;stats.append(row);
        }
        card.append(stats);
      }
      if(!publishedOnly){
        const status=document.createElement('p');
        status.textContent=lot.status==='LOADING'?'DRAFT · NOT PUBLISHED':'STATUS: '+lot.status;
        card.appendChild(status);
      }
      if(lot.status==='LOADING'){
        if(!publishedOnly && groupCanLoad && (groupIsPresident || lot.owner_user_id===groupUser?.id)){
          const b=document.createElement('button');b.textContent='EDIT / PUBLISH';b.onclick=()=>{if(!isCurrent()){alert('Group changed. Open the current group auction before loading a plant.');return;}openGroupPlantLoading(auction,position);};card.appendChild(b);
        }
      }else if(lot.status==='PREBID'){
        const highest=currentBid||document.createElement('p');
        if(!currentBid){highest.textContent='Checking highest pre-bid...';card.appendChild(highest);}
        if(!groupUser?.email_confirmed_at){
          highest.textContent='Sign in with a confirmed email to view group pre-bids.';
          appendCard(card,lot);continue;
        }
        if(!groupCanBid){highest.textContent='Group bidding approval is required to view pre-bids.';appendCard(card,lot);continue;}
        const {data:amount,error:highestError}=highestByLot.get(lot.id)||{data:null,error:new Error('Highest pre-bid unavailable')};
        if(highestError){
          highest.textContent=publishedOnly?'Unavailable':'Unable to check highest pre-bid. Bidding temporarily unavailable.';
          appendCard(card,lot);
          continue;
        }
        highest.textContent=(publishedOnly?'':'HIGHEST PRE-BID: ')+(amount===null?'No bids yet':'R'+Number(amount).toLocaleString('en-ZA'));
        if(!groupCanBid || !groupUser || lot.owner_user_id===groupUser.id){
          const note=document.createElement('p');
          note.textContent=lot.owner_user_id===groupUser?.id?'You cannot bid on your own plant.':
            (!groupUser?'Sign in with a confirmed email to place a pre-bid.':'Group bidding approval is required.');
          if(!publishedOnly || lot.owner_user_id!==groupUser?.id)card.appendChild(note);
          appendCard(card,lot);
          continue;
        }
        // A missing or invalid starting price must not turn into a R50 opening bid.
        const startingBid=Number(lot.starting_bid);
        if(lot.starting_bid===null || lot.starting_bid===undefined || lot.starting_bid==='' ||
           !Number.isSafeInteger(startingBid) || startingBid<=0){
          const note=document.createElement('p');
          note.textContent='Starting bid unavailable. The seller must correct this plant before pre-bidding.';
          card.appendChild(note);
          appendCard(card,lot);
          continue;
        }
        const minimum=amount===null?startingBid:Number(amount)+50;
        if(!Number.isSafeInteger(minimum) || minimum<=0){
          const note=document.createElement('p');note.textContent='Bid amount unavailable. Please try again later.';
          card.appendChild(note);appendCard(card,lot);continue;
        }
        const input=document.createElement('input');input.type='number';input.min=String(minimum);input.step='50';input.placeholder='Your bid (R) — R50 minimum, higher allowed';input.style.cssText='width:100%;box-sizing:border-box;margin:6px 0';card.appendChild(input);
        if(publishedOnly)openPrebidEntry=()=>{
          input.scrollIntoView({behavior:"smooth",block:"nearest"});
          input.focus({preventScroll:true});
        };
        const b=document.createElement('button');b.textContent='PLACE PRE-BID';b.onclick=async()=>{
          if(!isCurrent()){alert('Group changed. Please reopen this group auction before bidding.');return;}
          const value=Number(input.value);
          const minimum=Number(input.min);
          if(!Number.isSafeInteger(value)||value<minimum||((value-minimum)%50)!==0){
            alert('Enter R'+minimum+' or more, in R50 steps (R100 and larger increases are allowed).');
            return;
          }
          if(!confirm('Place Group Auction pre-bid of R'+value+'?'))return;
          if(!isCurrent()){alert('Group changed. Pre-bid not submitted.');return;}
          b.disabled=true;
          try{
            // Another member may have raised the group pre-bid while the
            // confirmation was open. Check the latest price and lot status;
            // never raise or resubmit the member's confirmed amount silently.
            const [latestHighestResult,latestGroupLotResult]=await Promise.all([
              cliviaSupabase.rpc('clivia_group_highest_prebid',{p_lot_id:lot.id}),
              cliviaSupabase.from('clivia_group_lots')
                .select('id,status,starting_bid,group_id,auction_number')
                .eq('id',lot.id).maybeSingle()
            ]);
            if(!isCurrent())return;
            if(latestHighestResult.error || latestGroupLotResult.error || !latestGroupLotResult.data){
              alert('Unable to check the current Group Auction price. No pre-bid was submitted.');
              return;
            }
            const latestLot=latestGroupLotResult.data;
            if(latestLot.status!=='PREBID' || Number(latestLot.group_id)!==groupId ||
               Number(latestLot.auction_number)!==Number(auction)){
              alert('This Group Auction plant is no longer available for pre-bidding. No bid was submitted.');
              await refreshGroupAuctionCards(auction,grid);
              return;
            }
            const latestHighest=latestHighestResult.data;
            const latestStart=Number(latestLot.starting_bid);
            const latestMinimum=latestHighest==null?latestStart:Number(latestHighest)+50;
            if(!Number.isSafeInteger(latestMinimum) || latestMinimum<=0 ||
               value<latestMinimum || (value-latestMinimum)%50!==0){
              alert('The Group Auction minimum has changed to R'+
                (Number.isSafeInteger(latestMinimum)?latestMinimum.toLocaleString('en-ZA'):'an unavailable amount')+
                '. Your previous bid was not submitted. Please review and bid again.');
              await refreshGroupAuctionCards(auction,grid);
              return;
            }
            // The RPC independently validates eligibility, increments and
            // concurrent bids. This UI recheck is advisory, not a security lock.
            const {error}=await cliviaSupabase.rpc('clivia_group_place_prebid',{p_lot_id:lot.id,p_amount:value});
            if(error){alert('Bid not accepted: '+error.message);await refreshGroupAuctionCards(auction,grid);return;}
            alert('Pre-bid accepted.');await refreshGroupAuctionCards(auction,grid);
          }catch(err){
            alert('Unable to submit pre-bid: '+(err?.message||'Connection error'));
            await refreshGroupAuctionCards(auction,grid);
          }finally{b.disabled=false;}
        };card.appendChild(b);
      }
    }
    appendCard(card,lot);
  }
}
/* GROUP PLANT LOADING — independent of ordinary Clivia lots */
async function openGroupPlantLoading(auctionNumber, lotPosition){
  const activeSave=document.getElementById('groupPlantSaveButton');
  const activePublish=document.getElementById('groupPlantPublishButton');
  if(activeSave?.disabled || activePublish?.dataset.publishing==='true'){alert('Please wait for the current plant operation to finish.');return;}
  const currentEditor=document.getElementById('cliviaGroupPlantEditor');
  const previousContext=window.cliviaGroupEditContext;
  const samePlant=previousContext && Number(previousContext.groupId)===Number(window.selectedCliviaGroupId) &&
    Number(previousContext.number)===Number(auctionNumber) && Number(previousContext.position)===Number(lotPosition);
  if(currentEditor?.style.display!=='none' && currentEditor && !samePlant &&
     document.getElementById('cliviaGroupPlantForm')?.dataset.unsavedChanges==='true' &&
     !confirm('This plant has unsaved changes. Discard them and open another plant?'))return;
  const openRequest=(Number(window.cliviaGroupEditorOpenRequest)||0)+1;
  window.cliviaGroupEditorOpenRequest=openRequest;
  const groupId=Number(window.selectedCliviaGroupId);
  const stillCurrent=()=>window.cliviaGroupEditorOpenRequest===openRequest && Number(window.selectedCliviaGroupId)===groupId;
  const number=Number(auctionNumber), position=Number(lotPosition);
  if(!Number.isInteger(groupId)||groupId<1){alert("Select your Clivia Group first.");return;}
  if(!Number.isInteger(number)||number<1||number>5||
     !Number.isInteger(position)||position<1||position>24){alert("Invalid Group Auction plant space.");return;}
  const {data:auth,error:authError}=await cliviaSupabase.auth.getUser();
  if(!stillCurrent())return;
  if(authError||!auth?.user){alert("Please sign in to your Clivia account first.");return;}
  if(!auth.user.email_confirmed_at){alert("Confirm your email before loading plants.");return;}
  const {data:group,error:groupError}=await cliviaSupabase.from("clivia_groups")
    .select("id,group_name,president_user_id").eq("id",groupId).maybeSingle();
  if(!stillCurrent())return;
  if(groupError||!group){alert("Unable to verify Group access.");return;}
  const isPresident=group.president_user_id===auth.user.id;
  if(!isPresident){
    const {data:member,error:memberError}=await cliviaSupabase.from("clivia_group_members")
      .select("status,can_load_plants").eq("group_id",groupId)
      .eq("member_user_id",auth.user.id).maybeSingle();
    if(!stillCurrent())return;
    if(memberError||member?.status!=="APPROVED"||member?.can_load_plants!==true){
      alert("Group President approval is required before loading plants.");return;
    }
  }
  const {data:existing,error:loadError}=await cliviaSupabase.from("clivia_group_lots")
    .select("*").eq("group_id",groupId).eq("auction_number",number)
    .eq("lot_position",position).maybeSingle();
  if(!stillCurrent())return;
  if(loadError){alert("Cannot load this Group plant space: "+loadError.message);return;}
  if(existing && existing.owner_user_id!==auth.user.id && !isPresident){
    alert("This plant space is already assigned to another seller.");return;
  }
  if(existing && existing.status!=="LOADING"){
    alert("This plant is already published or locked and cannot be overwritten.");return;
  }
  if(!stillCurrent())return;
  window.cliviaGroupEditContext={groupId,number,position,existing,userId:auth.user.id,isPresident};
  let panel=document.getElementById("cliviaGroupPlantEditor");
  if(!panel){
    panel=document.createElement("div");
    panel.id="cliviaGroupPlantEditor";
    panel.style.cssText="position:fixed;inset:0;z-index:999999;background:rgba(0,0,0,.9);overflow:auto;padding:16px;color:#fff";
    panel.innerHTML=`<form id="cliviaGroupPlantForm" style="max-width:1000px;margin:20px auto;padding:20px;background:#101912;border:2px solid #9cff57;border-radius:14px">
      <button type="button" onclick="if(document.getElementById('groupPlantSaveButton')?.disabled || document.getElementById('groupPlantPublishButton')?.dataset.publishing==='true'){alert('Wait until the plant operation finishes.');return;}if(document.getElementById('cliviaGroupPlantForm')?.dataset.unsavedChanges==='true' && !confirm('Discard unsaved plant changes?'))return;document.getElementById('cliviaGroupPlantEditor').style.display='none'" style="float:right;background:#333;color:white;padding:8px">CLOSE ×</button>
      <h2 id="cliviaGroupPlantHeading">Group Plant Loading</h2>
      <label>Plant / Flower Name *</label><input id="groupPlantName" maxlength="120" required>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">
      <div><label>Breeding</label><input id="groupPlantBreeding" maxlength="200"></div>
      <div><label>Breeder</label><input id="groupPlantBreeder" maxlength="160"></div>
      <div><label>Number of Leaves</label><input id="groupPlantLeaves" type="number" min="0" step="1"></div>
      <div><label>Number of Offsets</label><input id="groupPlantOffsets" type="number" min="0" step="1"></div>
      <div><label>Year First Flowered</label><input id="groupPlantFirstFlowered" type="number" min="1900" max="2100"></div>
      </div>
      <label>Plant Description</label><textarea id="groupPlantDescription" maxlength="2000" rows="4"></textarea>
      <label for="groupPlantStartingBid">Starting Bid (R) *</label>
      <input id="groupPlantStartingBid" type="number" min="0" step="1" required>
      <div role="group" aria-label="Starting bid options" style="display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 9px;">
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='300';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 300</button>
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='400';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 400</button>
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='500';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 500</button>
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='600';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 600</button>
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='800';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 800</button>
        <button type="button" class="goldBtn" style="width:auto;margin:0;padding:6px 9px;" onclick="const field=document.getElementById('groupPlantStartingBid');if(!field.disabled){field.value='1000';field.dispatchEvent(new Event('input',{bubbles:true}));}">R 1 000</button>
      </div>
      <label>Flower Photo (JPG, PNG, WebP; max 5 MB)</label><input id="groupPlantFlowerPhoto" type="file" accept="image/jpeg,image/png,image/webp">
      <label>Plant Photo (JPG, PNG, WebP; max 5 MB)</label><input id="groupPlantWholePhoto" type="file" accept="image/jpeg,image/png,image/webp">
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:16px 0">
        <div class="panel" style="padding:10px"><strong>FLOWER PREVIEW</strong><img id="groupFlowerPreview" alt="Flower preview" style="width:100%;max-height:260px;object-fit:contain;display:none"></div>
        <div class="panel" style="padding:10px"><strong>PLANT PREVIEW</strong><img id="groupWholePreview" alt="Plant preview" style="width:100%;max-height:260px;object-fit:contain;display:none"></div>
      </div>
      <p id="groupPlantSaveMessage" role="status"></p>
      <button class="goldBtn" type="submit" id="groupPlantSaveButton">SAVE GROUP PLANT</button>
      <button class="goldBtn" type="button" id="groupPlantPublishButton" style="background:#9cff57;color:#111" onclick="publishGroupPlantFromEditor()">PUBLISH PLANT — OPEN PRE-BID</button>
    </form>`;
    document.body.appendChild(panel);
    const groupForm=document.getElementById("cliviaGroupPlantForm");
    groupForm.addEventListener("submit",saveGroupPlantFromEditor);
    // Publishing must never silently discard edits made after the last save.
    const markGroupUnsaved=()=>{
      groupForm.dataset.unsavedChanges='true';
      const publish=document.getElementById('groupPlantPublishButton');
      if(publish)publish.disabled=true;
      const notice=document.getElementById('groupPlantSaveMessage');
      if(notice)notice.textContent='Unsaved changes. Save this plant before publishing.';
    };
    groupForm.addEventListener('input',event=>{
      if(event.target.matches('input,textarea,select'))markGroupUnsaved();
    });
    groupForm.addEventListener('change',event=>{
      if(event.target.matches('input,textarea,select'))markGroupUnsaved();
    });
    for(const [fileId,imgId] of [["groupPlantFlowerPhoto","groupFlowerPreview"],["groupPlantWholePhoto","groupWholePreview"]]){
      document.getElementById(fileId).addEventListener("change",function(){
        const img=document.getElementById(imgId);
        if(img.dataset.previewUrl)URL.revokeObjectURL(img.dataset.previewUrl);
        delete img.dataset.previewUrl;
        const file=this.files?.[0];
        if(file && ["image/jpeg","image/png","image/webp"].includes(file.type)){
          const url=URL.createObjectURL(file);img.src=url;img.dataset.previewUrl=url;img.style.display="block";
        }else{img.removeAttribute("src");img.style.display="none";}
      });
    }
  }
  panel.style.display="block";
  document.getElementById("cliviaGroupPlantHeading").textContent=
    group.group_name+" — Auction "+number+" — Space "+position;
  document.getElementById("groupPlantName").value=existing?.plant_name||"";
  document.getElementById("groupPlantDescription").value=existing?.description||"";
  for(const [field,key] of [["groupPlantBreeding","breeding"],["groupPlantBreeder","breeder"],["groupPlantLeaves","leaves"],["groupPlantOffsets","offsets"],["groupPlantFirstFlowered","first_flowered"]])
    document.getElementById(field).value=existing?.[key]??"";
  for(const [imgId,key] of [["groupFlowerPreview","flower_image_url"],["groupWholePreview","plant_image_url"]]){
    const img=document.getElementById(imgId);
    if(img.dataset.previewUrl)URL.revokeObjectURL(img.dataset.previewUrl);
    delete img.dataset.previewUrl;
    if(existing?.[key]){img.src=existing[key];img.style.display="block";}
    else{img.removeAttribute("src");img.style.display="none";}
  }
  document.getElementById("groupPlantStartingBid").value=existing?.starting_bid??"";
  document.getElementById("groupPlantFlowerPhoto").value="";
  document.getElementById("groupPlantWholePhoto").value="";
  document.getElementById("groupPlantSaveMessage").textContent="";
  document.getElementById('cliviaGroupPlantForm').dataset.unsavedChanges='false';
  document.getElementById("groupPlantPublishButton").disabled=!existing;
}
async function saveGroupPlantFromEditor(event){
  event.preventDefault();
  const c=window.cliviaGroupEditContext;
  if(!c)return;
  const msg=document.getElementById("groupPlantSaveMessage");
  const btn=document.getElementById("groupPlantSaveButton");
  const name=document.getElementById("groupPlantName").value.trim();
  const description=document.getElementById("groupPlantDescription").value.trim();
  const startingBidRaw=document.getElementById("groupPlantStartingBid").value.trim();
  const startingBid=Number(startingBidRaw);
  if(name.length<2||startingBidRaw===""||!Number.isSafeInteger(startingBid)||startingBid<0){msg.textContent="Enter a plant name and valid starting bid.";return;}
  // Validate all fields and both selected photos BEFORE any storage upload.
  // A failed numeric field must not leave uploaded but unreferenced images behind.
  const readOptionalInteger=id=>{
    const raw=document.getElementById(id).value.trim();
    return raw===""?null:Number(raw);
  };
  const validatedLeaves=readOptionalInteger('groupPlantLeaves');
  const validatedOffsets=readOptionalInteger('groupPlantOffsets');
  const validatedYear=readOptionalInteger('groupPlantFirstFlowered');
  if([validatedLeaves,validatedOffsets].some(v=>v!==null&&(!Number.isSafeInteger(v)||v<0)) ||
     (validatedYear!==null&&(!Number.isSafeInteger(validatedYear)||validatedYear<1900||validatedYear>2100))){
    msg.textContent='Check the leaves, offsets and flowering year before saving.';return;
  }
  for(const photoId of ['groupPlantFlowerPhoto','groupPlantWholePhoto']){
    const file=document.getElementById(photoId).files?.[0];
    if(file && (file.size>5*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(file.type))){
      msg.textContent='Use JPG, PNG or WebP photos of 5 MB or less.';return;
    }
  }
  if(Number(window.selectedCliviaGroupId)!==c.groupId){msg.textContent="Group changed. Reopen the plant editor before saving.";return;}
  if(btn.disabled)return;
  btn.disabled=true;
  const publishBtn=document.getElementById('groupPlantPublishButton');
  if(publishBtn)publishBtn.disabled=true;
  // Freeze editor inputs during asynchronous uploads and database writes.
  // Otherwise a seller can edit a field after SAVE starts, and the older
  // response can incorrectly mark those newer changes as saved.
  const form=document.getElementById('cliviaGroupPlantForm');
  const editorFields=Array.from(form?.querySelectorAll('input,textarea,select')||[]);
  const previouslyDisabled=editorFields.map(field=>field.disabled);
  editorFields.forEach(field=>{field.disabled=true;});
  try{
    const {data:auth,error:authError}=await cliviaSupabase.auth.getUser();
    if(authError||auth?.user?.id!==c.userId)throw new Error("Your sign-in has expired. Sign in again.");
    if(Number(window.selectedCliviaGroupId)!==c.groupId || window.cliviaGroupEditContext!==c)throw new Error("Group or plant editor changed. Reopen the plant before saving.");
    async function uploadPhoto(inputId,kind,previous){
      const file=document.getElementById(inputId).files?.[0];
      if(!file)return previous||null;
      if(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))
        throw new Error("Use JPG, PNG or WebP photos of 5 MB or less.");
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
      const path=c.userId+"/groups/"+c.groupId+"/"+c.number+"/"+c.position+"/"+kind+"-"+Date.now()+"."+ext;
      const {error}=await cliviaSupabase.storage.from("lot-photos").upload(path,file,{contentType:file.type,upsert:false});
      if(error)throw error;
      return cliviaSupabase.storage.from("lot-photos").getPublicUrl(path).data.publicUrl;
    }
    msg.textContent="Saving plant...";
    const flower=await uploadPhoto("groupPlantFlowerPhoto","flower",c.existing?.flower_image_url);
    const plant=await uploadPhoto("groupPlantWholePhoto","plant",c.existing?.plant_image_url);
    if(!flower && !plant)throw new Error("Please upload at least one plant photograph.");
    const leaves=validatedLeaves, offsets=validatedOffsets, firstFlowered=validatedYear;
    const payload={plant_name:name,description,starting_bid:startingBid,
      breeding:document.getElementById("groupPlantBreeding").value.trim(),
      breeder:document.getElementById("groupPlantBreeder").value.trim(),
      leaves,offsets,first_flowered:firstFlowered,
      flower_image_url:flower,plant_image_url:plant,updated_at:new Date().toISOString()};
    if(Number(window.selectedCliviaGroupId)!==c.groupId || window.cliviaGroupEditContext!==c)throw new Error("Group or plant editor changed. Plant not saved.");
    let result;
    if(c.existing){
      result=await cliviaSupabase.from("clivia_group_lots").update(payload)
        .eq("id",c.existing.id).eq("status","LOADING").select("id").single();
    }else{
      result=await cliviaSupabase.from("clivia_group_lots").insert({
        ...payload,group_id:c.groupId,auction_number:c.number,
        lot_position:c.position,owner_user_id:c.userId,status:"LOADING"
      }).select("id").single();
    }
    if(result.error)throw result.error;
    if(window.cliviaGroupEditContext!==c)return;
    msg.textContent="Group plant saved successfully. Publish it to open PRE-BID.";
    // Preserve the saved photo URLs and fields for subsequent edits in this same session.
    // Without this, a second SAVE after creating a lot can wrongly report
    // "Please upload at least one plant photograph" because existing only held an ID.
    c.existing={...(c.existing||{}),...payload,id:result.data.id,status:"LOADING"};
    // A successful save must not upload the same selected files again on the next save.
    // Switch previews from temporary blob URLs to the persisted storage URLs.
    for(const [fileId,imgId,url] of [
      ["groupPlantFlowerPhoto","groupFlowerPreview",flower],
      ["groupPlantWholePhoto","groupWholePreview",plant]
    ]){
      const fileInput=document.getElementById(fileId);
      const preview=document.getElementById(imgId);
      if(preview.dataset.previewUrl){URL.revokeObjectURL(preview.dataset.previewUrl);delete preview.dataset.previewUrl;}
      fileInput.value="";
      if(url){preview.src=url;preview.style.display="block";}
      else{preview.removeAttribute("src");preview.style.display="none";}
    }
    document.getElementById('cliviaGroupPlantForm').dataset.unsavedChanges='false';
    document.getElementById("groupPlantPublishButton").disabled=false;
    const editor=document.getElementById("cliviaGroupPlantEditor");
    if(editor)editor.style.display="none";
    refreshGroupAuctionCards(c.number);
    void refreshCliviaGroupAuctionOverview().catch(console.error);
  }catch(err){if(window.cliviaGroupEditContext===c)msg.textContent="Could not save: "+(err?.message||String(err));}
  finally{
    editorFields.forEach((field,index)=>{field.disabled=previouslyDisabled[index];});
    if(window.cliviaGroupEditContext===c){
      btn.disabled=false;
      if(publishBtn)publishBtn.disabled=!c.existing?.id || document.getElementById('cliviaGroupPlantForm')?.dataset.unsavedChanges==='true';
    }
  }
}
async function openSellerLoadFromLot(auctionId, rowKey){

  await openSellerSpaces({auctionId, rowKey});
}

function selectSellerLotSpace(auctionId, rowKey){
  const auctionSelect =
    document.getElementById("sellerLotAuction");

  const rowSelect =
    document.getElementById("sellerLotStartRow");

  if(auctionSelect && auctionId &&
     Array.from(auctionSelect.options).some(o=>String(o.value)===String(auctionId))){
    auctionSelect.value = auctionId;
    state.selectedAuctionId=auctionId;
  }

  if(rowSelect && rowKey){

    const row = String(rowKey).toUpperCase();

    if(["ROW1","ROW2","ROW3","ROW4","ROW5","ROW6"].includes(row)){
      rowSelect.value = row;
      updateSellerLotStartBid();
    }
  }
}
// CHECK ACCOUNT BEFORE OPENING PLANT LOADING
async function openSellerSpaces(space = null){

  let user;
  try {
    user = await cliviaVerifiedGroupUser();
  } catch(error){
    console.error("Account check failed:",error);
    if(error?.name !== "AuthSessionMissingError" && error?.status !== 401 && error?.status !== 403){
      alert("Unable to verify your existing session. Please try again when connected.");
      return;
    }
  }
  if(user && !user.email_confirmed_at){
    alert("Please confirm your email before loading a plant.");
    return;
  }
  if(!user){
    window.cliviaResumeGroupAfterSignIn=null;
    window.cliviaResumeSellerLoadAfterSignIn = {space};
    auctionOriginalShowPage("register");
    await showRegisteredBidder();
    return;
  }
  closeCliviaLoginPopup();
  window.cliviaResumeSellerLoadAfterSignIn=false;
  document.getElementById("bidderLoginBox")?.removeAttribute("data-seller-login-pending");

  // Resolve registration from the shared database, not browser-only state.
  const [bidderResult, sellerResult] = await Promise.all([
    cliviaSupabase.from("bidders").select("id,auth_user_id,email").eq("auth_user_id",user.id).limit(1),
    cliviaSupabase.from("sellers").select("id,auth_user_id,name,email").eq("auth_user_id",user.id).limit(1)
  ]);
  if(bidderResult.error || sellerResult.error){
    alert("Could not verify your Clivia account: " +
      (bidderResult.error || sellerResult.error).message);
    return;
  }
  const registeredBidder=bidderResult.data?.[0];
  const registeredSeller=sellerResult.data?.[0];
  if(!registeredBidder && !registeredSeller){
    alert("Your signed-in account has no linked Clivia registration. Please contact the administrator; do not register again.");
    return;
  }
  if(registeredSeller){
    state.sellers=state.sellers||[];
    if(!state.sellers.some(s=>String(s.id)===String(registeredSeller.id))){
      state.sellers.push({id:registeredSeller.id,authUserId:user.id,name:registeredSeller.name,email:registeredSeller.email});
    }
    state.selectedSellerId=registeredSeller.id;
    save();
  } else {
    waSellerSetupRequired(space);
    return;
  }

   const auctionConnected =
    await connectExistingCliviaAuction();

  if(!auctionConnected){
    alert(
      "Unable to find the active Clivia auction. " +
      "Please try again later."
    );
    return;
  }

  openNormalCliviaLoading();

  const loadBtn =
    document.getElementById("navCliviaLoad");

  const liveBtn =
    document.getElementById("navLive");

  if(loadBtn){
    loadBtn.style.setProperty(
      "background","#ffcc80","important"
    );
    loadBtn.style.setProperty(
      "color","#111","important"
    );
    loadBtn.style.setProperty(
      "border","2px solid #ffd700","important"
    );
  }

  if(liveBtn){
    liveBtn.style.setProperty(
      "background","#111","important"
    );
    liveBtn.style.setProperty(
      "color","#fff","important"
    );
    liveBtn.style.setProperty(
      "border","2px solid #ffd700","important"
    );
  }

  if(typeof showSellerLotForm === "function"){
    showSellerLotForm();
    if(space) selectSellerLotSpace(space.auctionId, space.rowKey);
  }

  const form =
    document.getElementById("sellerLotForm");

  if(form){

    form.style.display = "block";

    setTimeout(() => {
      form.scrollIntoView({
        behavior:"smooth",
        block:"start"
      });
    },150);
  }
}


function showSellerBankPhoneChange(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  if(!seller){
    alert("No registered seller selected.");
    return;
  }

  const unpaidInvoice=(state.invoices||[]).find(inv=>
    inv.sellerId===seller.id &&
    inv.status!=="PAID"
  );

  if(unpaidInvoice){
    alert(
      "CHANGE NOT ALLOWED\n\n"+
      "All outstanding invoices must be paid before your bank account or WhatsApp number can be changed."
    );
    return;
  }

  const box=document.getElementById("sellerBankPhoneChangeBox");

  if(!box) return;

  document.getElementById("changeSellerPhone").value=seller.phone || "";
  document.getElementById("changeSellerAccountNumber").value=seller.accountNumber || "";

  box.style.display="block";

  box.scrollIntoView({
    behavior:"smooth",
    block:"start"
  });
}      
function saveSellerBankPhoneChange(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  if(!seller){
    alert("No registered seller selected.");
    return;
  }

  const unpaidInvoice=(state.invoices||[]).find(inv=>
    inv.sellerId===seller.id &&
    inv.status!=="PAID"
  );

  if(unpaidInvoice){
    alert(
      "CHANGE NOT ALLOWED\n\n"+
      "All outstanding invoices must be paid before your bank account or WhatsApp number can be changed."
    );
    return;
  }

  const phone=document.getElementById("changeSellerPhone").value.trim();
  const accountNumber=document.getElementById("changeSellerAccountNumber").value.trim();
  const msg=document.getElementById("sellerBankPhoneChangeMsg");

  if(!phone || !accountNumber){
    if(msg){
      msg.textContent="Please enter both WhatsApp number and bank account number.";
    }
    return;
  }

  seller.phone=phone;
  seller.accountNumber=accountNumber;

  // Changed bank account must be verified again
  seller.bankConfirmed=false;

  save();
  refreshSellerSelect();
  if(typeof showSellerLotForm === "function"){
  showSellerLotForm();
}    

  document.getElementById("sellerBankPhoneChangeBox").style.display="none";

  alert(
    "Details updated successfully.\n\n"+
    "Your new bank account must be verified again."
  );
}
      function toggleRulesVisibility(){
  state.settings.rulesVisible = state.settings.rulesVisible===false ? true : false;
  save();

  const btn=document.getElementById("navRules");
  if(btn){
    btn.style.display=state.settings.rulesVisible===false ? "none" : "";
  }

  alert(state.settings.rulesVisible===false ? "Rules are now hidden." : "Rules are now visible.");
}
function setCliviaChatsHeader(){
  document.body.classList.remove("ownEventMode");
  document.getElementById("siteBody")?.style.removeProperty("background");
  document.title = "Clivia Dreamers Chats";

  const labels = {
    siteBrandName: "Clivia Dreamers Chats",
    siteBrandTagline: "Where Clivia Friends Meet",
    auctionTitleTop: "",
    nextAuctionTop: "",
    auctionStatus: "CHATS"
  };
  for(const [id, text] of Object.entries(labels)){
    const element = document.getElementById(id);
    if(element) element.textContent = text;
  }

  const logo = document.getElementById("siteLogo");
  if(logo){
    logo.src = "new logo.png";
    logo.alt = "Clivia Dreamers logo";
  }
}

function updateHeader(){
  if(document.getElementById("pageOwnEvent")?.classList.contains("whatGroupPage") &&
     !document.getElementById("pageOwnEvent").classList.contains("hidden") &&
     new URLSearchParams(location.search).get("page")==="group-page") return;

  const chat = document.getElementById("pageCliviaChat");
  if(chat && !chat.classList.contains("hidden")){
    setCliviaChatsHeader();
    return;
  }

  const eventLanding = document.getElementById("pageEventSampleLanding");
  if (eventLanding && !eventLanding.classList.contains("hidden") && document.body.classList.contains("ownEventMode")) {
    setOwnEventHeader();
    return;
  }
  const selectedAuction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);

const siteLogo=document.getElementById("siteLogo");
const siteBrandName=document.getElementById("siteBrandName");
const siteBrandTagline=document.getElementById("siteBrandTagline");

if(selectedAuction && selectedAuction.type==="GENERAL"){
  const siteBody=document.getElementById("siteBody");

if(siteBody && selectedAuction.generalEventBanner){
  siteBody.style.background=
    'linear-gradient(rgba(0,0,0,.35),rgba(0,0,0,.35)), url("' +
    selectedAuction.generalEventBanner +
    '") center top / cover fixed';
}
  siteLogo.src=selectedAuction.generalEventLogo || "new logo.png";
  siteLogo.alt=(selectedAuction.generalEventName || selectedAuction.name)+" logo";

  siteBrandName.textContent=
    selectedAuction.generalEventName || selectedAuction.name;

  siteBrandTagline.textContent=
    selectedAuction.generalEventDescription || "";
}else{
  const siteBody=document.getElementById("siteBody");

  if(siteBody){
    siteBody.style.background=
      'linear-gradient(rgba(2,20,10,.35),rgba(2,20,10,.35)), url("ChatGPT%20Image%20Sep%204%2C%202026%2C%2004_42_00%20PM.png") center top / cover fixed';
  }

  siteLogo.src="new logo.png";
  siteLogo.alt="Clivia Dreamers logo";
  siteBrandName.textContent="Clivia Dreamers Auction";
  siteBrandTagline.textContent="Rare • Exquisite • Timeless";
}
 document.getElementById("navRules").style.display="";
  const displayAuctionName=
  selectedAuction && selectedAuction.type==="GENERAL"
    ? (selectedAuction.generalEventName || selectedAuction.name)
    : state.settings.auctionName;

document.getElementById("auctionTitleTop").textContent=displayAuctionName;
document.getElementById("liveTitle").textContent=displayAuctionName;
  document.getElementById("liveDefaultIncrement").textContent=state.settings.increment;
let headerStatus="CLOSED";

if(state.settings.open && selectedAuction && selectedAuction.auctionDate && selectedAuction.auctionTime){
  const startTime=new Date(selectedAuction.auctionDate+"T"+selectedAuction.auctionTime+":00+02:00").getTime();
  const closeTime=selectedAuction.auctionCloseTime
    ? new Date(selectedAuction.auctionDate+"T"+selectedAuction.auctionCloseTime+":00+02:00").getTime()
    : 0;

  if(Date.now()<startTime) headerStatus="UPCOMING";
  else if(!closeTime || Date.now()<=closeTime) headerStatus="OPEN";
  else if((state.lots||[]).some(lot=>
  lot.auctionId===selectedAuction.id &&
  lot.extendedCloseUntil &&
  new Date(lot.extendedCloseUntil).getTime()>Date.now()
)) headerStatus="HOT BIDDING";
}

document.getElementById("auctionStatus").textContent="VIEWING & SELLER LOADING OPEN";
  if(headerStatus==="UPCOMING" || headerStatus==="OPEN" || headerStatus==="HOT BIDDING"){
  setTimeout(updateHeader,1000);
}
}
  const now=Date.now();
const nextAuction=(state.auctions||[]).filter(a=>a.auctionDate && a.auctionTime && new Date(a.auctionDate+"T"+a.auctionTime+":00+02:00").getTime()>now).sort((a,b)=>new Date(a.auctionDate+"T"+a.auctionTime+":00+02:00")-new Date(b.auctionDate+"T"+b.auctionTime+":00+02:00"))[0];
document.getElementById("nextAuctionTop").textContent=
  nextAuction
    ? (nextAuction.status==="FULL" ? "Next Auction: " : "Possible Auction Date: ")
      +new Date(nextAuction.auctionDate+"T00:00:00").toLocaleDateString("en-ZA",{day:"numeric",month:"long",year:"numeric"})
      +" at "+nextAuction.auctionTime
    : "Possible Auction Date: to be announced";
function setBidderNotifyChoice(choice){
  state.bidderNotifyChoice=choice;
  save();
}

function setSellerNotifyChoice(choice){
  state.sellerNotifyChoice=choice;
  save();
}

 function selectSellerEntityType(type){
  const hidden=document.getElementById("sellerEntityType");

  if(hidden){
    hidden.value=type;
  }

  const common=document.getElementById("sellerCommonFields");
  if(common){
    common.style.display="block";
  }

  toggleSellerBusinessFields();
}
function toggleSellerBusinessFields(){
  const type=document.getElementById("sellerEntityType").value;
  const box=document.getElementById("sellerBusinessFields");

  if(!box) return;

  box.style.display=type==="COMPANY" ? "block" : "none";
}
 function setSellerNotifyChoice(choice){
  state.sellerNotifyChoice=choice;
  save();
}
  function toggleExporterDocs(){
  const isExporter=document.getElementById("sellerIsExporter").checked;
  const box=document.getElementById("exporterDocsBox");

  if(!box) return;

  box.style.display=isExporter ? "block" : "none";
}
  function updateSellerRetailCountries(){

  const country =
    document.getElementById("sellerCountry")?.value || "";

  const allowed = {
    "South Africa": [
      "Checkers", "SPAR", "Shoprite",
      "Pick n Pay", "PEP", "Boxer"
    ],
    "United States": ["Walmart Bill Pay"],
    "United Kingdom": ["PayPoint"],
    "Australia": ["Australia Post Billpay"]
  };

  const services = allowed[country] || [];

  document.querySelectorAll(
    '#sellerRetailPaymentChoices input[type="checkbox"]'
  ).forEach(box => {

    const show = services.includes(box.value);

    box.closest("label").style.display =
      show ? "inline-flex" : "none";

    if(!show){
      box.checked = false;
    }

  });

}    
async function registerSeller(){
      const { data: { user }, error: authError } =
    await cliviaSupabase.auth.getUser();

  if (authError || !user || !user.email_confirmed_at) {
    alert("Please sign in to your verified Clivia Dreamers account before registering as a seller.");
    return;
  }  
  const name=document.getElementById("sellerName").value.trim();
  const phone=document.getElementById("sellerPhone").value.trim();
  const companyName=document.getElementById("sellerCompanyName").value.trim();
const businessPhone=document.getElementById("sellerBusinessPhone").value.trim();
  const email=document.getElementById("sellerEmail").value.trim();
  const businessName=document.getElementById("sellerBusinessName").value.trim();
const companyReg=document.getElementById("sellerCompanyReg").value.trim();
const vatNumber=document.getElementById("sellerVatNumber").value.trim();
  const entityType=document.getElementById("sellerEntityType").value;
if(!entityType){
  alert("Please select Private Individual or Company / CC.");
  return;
}
if(entityType==="COMPANY" && (!companyName || !businessPhone)){
  alert("Company / CC sellers must enter the registered company / CC name, company registration number and company WhatsApp number.");
  return;
}
  const address=document.getElementById("sellerAddress").value.trim();
const suburb=document.getElementById("sellerSuburb").value.trim();
const postal=document.getElementById("sellerPostal").value.trim();
  if(!validPhoneNumber(phone)){
  alert("Please enter a valid phone / WhatsApp number.");
  return;
}
  if(entityType==="COMPANY" && !validPhoneNumber(businessPhone)){
  alert("Please enter a valid Company / Trading As WhatsApp number.");
  return;
}
  const country=document.getElementById("sellerCountry").value.trim();
  const accountNumber=document.getElementById("sellerAccountNumber").value.trim();
  
const acceptRetailPayments =
  document.getElementById("sellerAcceptRetailPayments")?.checked || false;

const retailPaymentServices = Array.from(
  document.querySelectorAll(
    '#sellerRetailPaymentChoices input[type="checkbox"]:checked'
  )
).map(box => box.value).join(", ");

const retailPaymentInstructions =
  document.getElementById("sellerRetailPaymentInstructions")?.value.trim() || "";

const retailPaymentConfirmed =
  document.getElementById("sellerRetailPaymentConfirmed")?.checked || false;

if(acceptRetailPayments &&
   (!retailPaymentServices ||
    !retailPaymentInstructions ||
    !retailPaymentConfirmed)){

  alert(
    "To offer Retail Voucher, Money Transfer payments, please enter your accepted services, payment instructions and confirm that you are authorised to receive these payments."
  );

  return;
}
    
const rulesAccepted=document.getElementById("sellerRulesAccepted").checked;
  const isExporter=document.getElementById("sellerIsExporter").checked;
const exporterDocs=document.getElementById("sellerExporterDocs").files;
const exporterRulesAccepted=document.getElementById("sellerExporterRulesAccepted").checked;

if(isExporter && (!exporterDocs || exporterDocs.length===0 || !exporterRulesAccepted)){
  alert("Export sellers must upload exporter documentation and accept the export rules before registering.");
  return;
}
if(!name || !phone || !email || !address || !suburb || !postal || !country || !accountNumber || !rulesAccepted){
    alert("Please complete all required seller details, including your full physical address, country and bank account number, and accept the Rules & Terms.");
    return;
  }
const duplicateBankUser=[
  ...(state.bidders||[]),
  ...(state.sellers||[])
].find(u=>
  accountNumber.trim() !== "" &&
  String(u.accountNumber||"").replace(/\s/g,"")===String(accountNumber||"").replace(/\s/g,"") &&
  (
    String(u.name||"").trim().toLowerCase()!==name.trim().toLowerCase() ||
    String(u.phone||"").replace(/\s/g,"")!==phone.replace(/\s/g,"")
  )
);

if(duplicateBankUser){
  alert("REGISTRATION BLOCKED: This bank account is already registered to different personal details.");
  return;
}
  const duplicatePhoneUser=[
 
  ...(state.bidders||[]),
  ...(state.sellers||[])
].find(u=>
  String(u.phone||"").replace(/\s/g,"")===phone.replace(/\s/g,"") &&
  (
    String(u.name||"").trim().toLowerCase()!==name.trim().toLowerCase() ||
String(u.phone||"").replace(/\s/g,"")!==phone.replace(/\s/g,"")
  )
);

if(duplicatePhoneUser){
  alert("REGISTRATION BLOCKED: This phone / WhatsApp number is already registered to different personal details.");
  return;
}
  const seller={
    id:"S"+Date.now(),
    authUserId:user.id,  
    name,
    phone,
    email,
    entityType,
    businessName,
    companyName,
businessPhone,
companyReg,
vatNumber,
address,
suburb,
postal,
    town:document.getElementById("sellerTown").value.trim(),
    country:document.getElementById("sellerCountry").value.trim(),
    isExporter:isExporter,
exporterDocsSubmitted:isExporter && exporterDocs.length>0,
exporterRulesAccepted:isExporter ? exporterRulesAccepted : false,
exporterApproved:false,
    
    accountNumber,
    bankConfirmed:false,

    // Optional Retail Voucher, Money Transfer payment methods
    acceptRetailPayments: acceptRetailPayments,
    retailPaymentServices: acceptRetailPayments
      ? retailPaymentServices
      : "",
    retailPaymentInstructions: acceptRetailPayments
      ? retailPaymentInstructions
      : "",
    retailPaymentConfirmed: acceptRetailPayments
      ? retailPaymentConfirmed
      : false,

    completedSales:0,

totalSalesValue:0,
happyBuyers:0,
    bankChangePending:false,
    rulesAccepted:rulesAccepted,
rulesAcceptedDate:new Date().toISOString(),
notifyNextAuction:state.sellerNotifyChoice || "none",
selectedNotificationAuctions:[],  
  };

const { error: sellerError } = await cliviaSupabase
  .from("sellers")
  .insert({
    id: seller.id,
    auth_user_id: user.id,
    name: seller.name,
    phone: seller.phone,
    email: seller.email,
    bank_confirmed: false
  });

if (sellerError) {
  alert("Seller registration could not be saved: " + sellerError.message);
  return;
}

state.sellers = state.sellers || [];
state.sellers.push(seller);
save();
refreshSellerSelect();
 alert("Seller registration successful.\n\nYour bank account is awaiting administrator verification. You can list plants once your bank account has been approved.");
 await waFinishSellerSetup();
  }
 async function becomeSellerFromBidder(){
  const {data:{user},error} = await cliviaSupabase.auth.getUser();

  if(error || !user || !user.email_confirmed_at){
    alert("Please sign in to your verified Clivia Dreamers account first.");
    return;
  }
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No recognised bidder found.");
    return;
  }
  if(bidder.authUserId !== user.id){
    alert("This bidder account does not belong to the signed-in user.");
    return;
  }
  const existingSeller=(state.sellers||[]).find(
    s=>s.phone===bidder.phone
  );

 if(existingSeller){
  state.selectedSellerId=existingSeller.id;
   save();
  refreshSellerSelect();

   const auctionConnected =
    await connectExistingCliviaAuction();

  if(!auctionConnected){
    alert("Unable to find the active Clivia auction. Please try again later.");
    return;
  }

  showPage("sellerLoad");
  setTimeout(()=>{
    const form=document.getElementById("sellerLotForm");
    if(form){
      form.scrollIntoView({
        behavior:"smooth",
        block:"start"
      });
    }
  },100);

  return;
}

  const seller={
    id:"S"+Date.now(),
    name:bidder.name || "",
    phone:bidder.phone || "",
    email:bidder.email || "",
    address:bidder.address || "",
    suburb:bidder.suburb || "",
    postal:bidder.postal || "",
    country:bidder.country || "",
    accountNumber:bidder.accountNumber || "",
   bankConfirmed:false,
    authUserId:user.id,
    entityType:bidder.entityType || "PRIVATE",
    companyName:bidder.companyName || "",
    businessPhone:bidder.businessPhone || "",
    companyReg:bidder.companyReg || "",
    vatNumber:bidder.vatNumber || "",
    exporterApproved:false,
    isExporter:false
  };
  const { error: sellerSaveError } = await cliviaSupabase
    .from("sellers")
    .insert({
      id: seller.id,
      auth_user_id: user.id,
      name: seller.name,
      phone: seller.phone,
      email: seller.email,
      bank_confirmed: false
    });

  if(sellerSaveError){
    alert(
      "Seller registration could not be saved to Supabase:\n" +
      sellerSaveError.message
    );
    return;
  }
  state.sellers=state.sellers||[];
  state.sellers.push(seller);
  state.selectedSellerId=seller.id;

  save();
  refreshSellerSelect();

   const auctionConnectedNewSeller =
    await connectExistingCliviaAuction();

  if(!auctionConnectedNewSeller){
    alert("Unable to find the active Clivia auction. Please try again later.");
    return;
  }

  showPage("sellerLoad");

setTimeout(()=>{
  const form=document.getElementById("sellerLotForm");
  if(form){
    form.scrollIntoView({
      behavior:"smooth",
      block:"start"
    });
  }
},100);
}    
function showNewSellerRegistration(){
  document.getElementById("registeredSellerSection").style.display="none";
  document.getElementById("newSellerRegistrationSection").style.display="block";

  document.getElementById("sellerCommonFields").style.display="none";
  document.getElementById("sellerBusinessFields").style.display="none";
  document.getElementById("sellerEntityType").value="";
  document.querySelectorAll('input[name="sellerEntityChoice"]').forEach(radio=>{
  radio.checked=false;
});    
}
function showSellerForgotPassword(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  const radio=document.querySelector(
    'input[name="sellerForgotChoice"]'
  );

  if(!seller){
    if(radio) radio.checked=false;

    alert(
      "No registered seller is recognised on this device.\n\nPlease create a NEW ACCOUNT first."
    );
    return;
  }

  const box=document.getElementById("sellerForgotPasswordBox");
  const phone=document.getElementById("sellerForgotPhone");
  const msg=document.getElementById("sellerForgotMsg");

  if(box){
    box.style.display="block";
  }

  if(msg){
    msg.textContent="";
  }

  if(phone){
    phone.value="";
    setTimeout(()=>phone.focus(),100);
  }
}
 function sendSellerPasswordReset(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  const phoneInput=document.getElementById("sellerForgotPhone");
  const msg=document.getElementById("sellerForgotMsg");

  if(!seller){
    if(msg) msg.textContent="No registered seller is recognised.";
    return;
  }

  const entered=(phoneInput?.value || "").replace(/\D/g,"");
  const registered=String(seller.phone || "").replace(/\D/g,"");

  if(!entered){
    if(msg) msg.textContent=
      "Please enter your registered WhatsApp number.";
    return;
  }

  if(entered!==registered){
    if(msg) msg.textContent=
      "The WhatsApp number does not match the registered account.";
    return;
  }

  if(msg){
    msg.textContent=
      "WhatsApp number confirmed. Password reset can now be sent.";
  }
}     
      
    function updateSellerAIKeywords(){
  const name =
    document.getElementById("sellerLotName")?.value || "";

  const category =
    document.getElementById("sellerLotCategory")?.value || "";

  const breeding =
    document.getElementById("sellerLotBreeding")?.value || "";

  const breeder =
    document.getElementById("sellerLotBreeder")?.value || "";

  const description =
    document.getElementById("sellerLotDescription")?.value || "";

  const keywordBox =
    document.getElementById("sellerLotKeywords");

  if(!keywordBox) return;

  const combined = [
    name,
    category,
    breeding,
    breeder,
    description
  ]
  .join(" ")
  .replace(/[×]/g," cross ")
  .replace(/[^\w\s-]/g," ")
  .split(/\s+/)
  .map(word=>word.trim())
  .filter(word=>word.length>2);

  const uniqueKeywords = [...new Set(combined)];

  keywordBox.value = uniqueKeywords.join(", ");
}  
   function updateSellerLotStartBid(){
  const row = document.getElementById("sellerLotStartRow")?.value;
  const input = document.getElementById("sellerLotStart");

  if(!input) return;

  if(row === "ROW1"){
    input.value = "200";
    input.min = "200";
    input.max = "300";
    input.step = "50";
    input.readOnly = false;
  }
  else if(row === "ROW2"){
    input.value = "400";
    input.min = "400";
    input.max = "400";
    input.readOnly = true;
  }
  else if(row === "ROW3"){
    input.value = "600";
    input.min = "600";
    input.max = "600";
    input.readOnly = true;
  }
  else if(row === "ROW4"){
    input.value = "800";
    input.min = "800";
    input.max = "800";
    input.readOnly = true;
  }
  else if(row === "ROW5" || row === "ROW6"){
    input.value = "1000";
    input.min = "1000";
    input.removeAttribute("max");
    input.step = "100";
    input.readOnly = false;
  }
    else{
    input.value = "";
    input.removeAttribute("max");
    input.readOnly = false;
  }

  // UPDATE LIVE PLANT PREVIEW
  const previewBid = document.getElementById("sellerPreviewBid");

   if(previewBid){
    previewBid.textContent =
      "Starting Bid: R" + (input.value || "0");
  }

}

function showSellerLotForm(){

  const form = document.getElementById("sellerLotForm");
  if(!form) return;
      const auctionSelect =
  document.getElementById("sellerLotAuction");
  if(auctionSelect){
    auctionSelect.innerHTML =
      '<option value="">-- SELECT UPCOMING AUCTION --</option>';

    (state.auctions || [])
      .filter(auction =>
        auction &&
        !["CLOSED", "COMPLETED", "CANCELLED"].includes(
          String(auction.status || "").toUpperCase()
        )
      )
      .forEach(auction => {
        const option = document.createElement("option");

        option.value = auction.id;

        const date =
          auction.auctionDate ||
          auction.date ||
          "Date to be announced";

        const time =
          auction.auctionTime ||
          auction.preferredAuctionTime ||
          "Time to be announced";

        option.textContent =
          date + " — " + time + " — Available";

        auctionSelect.appendChild(option);
      });
   }

  const categorySelect =
    document.getElementById("sellerLotCategory");
  if(categorySelect){
    categorySelect.innerHTML =
      '<option value="">-- Select Category --</option>';

    const categories = [
      "Miniata",
      "Interspecific",
      "Caulescens",
      "Gardenii",
      "Nobilis",
      "Robusta",
      "Other"
    ];

    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      categorySelect.appendChild(option);
    });
  }

  restoreCliviaSellerDraft();

  form.style.display = "block";
       
if(typeof renderBestSellers === "function"){
  renderBestSellers();
}      
  form.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function restoreCliviaSellerDraft(){
  try {
    const draft = JSON.parse(localStorage.getItem("cliviaSellerLotDraft"));
    if(!draft || typeof draft !== "object") return;
    const fields = {
      sellerLotAuction: "auctionId",
      sellerLotCategory: "category",
      sellerLotName: "name",
      sellerLotBreeding: "breeding",
      sellerLotBreeder: "breeder",
      sellerLotLeaves: "leaves",
      sellerLotOffsets: "offsets",
      sellerLotFirstFlowered: "firstFlowered",
      sellerLotDescription: "description",
      sellerLotKeywords: "keywords",
      sellerLotStartRow: "startRow"
    };
    for(const [id, key] of Object.entries(fields)){
      const field = document.getElementById(id);
      if(field && key in draft && (field.tagName !== "SELECT" ||
         Array.from(field.options).some(option => option.value === String(draft[key])))){
        field.value = draft[key] ?? "";
      }
    }
    updateSellerLotStartBid();
    const startBid = document.getElementById("sellerLotStart");
    if(startBid && !startBid.readOnly && draft.startBid !== undefined) startBid.value = draft.startBid;
    const previewBid = document.getElementById("sellerPreviewBid");
    if(previewBid) previewBid.textContent = "Starting Bid: R" + (startBid?.value || "0");
    const msg = document.getElementById("sellerLotMsg");
    if(msg) msg.textContent = "Draft restored. Select your photos again if the photo fields are empty.";
  } catch(error) {
    console.warn("Could not restore seller draft:", error);
  }
}
window.addEventListener("DOMContentLoaded", restoreCliviaSellerDraft);

function renderBestSellers(){
  const box=document.getElementById("bestSellersList");

  if(!box) return;

  // Only completed/sold lots
  const soldLots=(state.lots||[])
    .filter(lot=>
      lot &&
      (
        lot.status==="SOLD" ||
        lot.sold===true ||
        lot.saleCompleted===true
      )
    )
    .sort((a,b)=>{
      const aPrice=Number(a.currentBid || a.winningBid || a.finalBid || 0);
      const bPrice=Number(b.currentBid || b.winningBid || b.finalBid || 0);
      return bPrice-aPrice;
    })
    .slice(0,4);

if(!soldLots.length){

  const featuredFlowers = [
    {
      name:"White / Green Throat",
      photo:"flw2.png",
      description:"Cream-white Clivia with a fresh contrasting green throat.",
      keywords:"Clivia, white, cream, green throat, collector flower",
      exporter:false
    },
    {
      name:"Yellow / Green Throat",
      photo:"featured-yellow (1).png",
      description:"Bright yellow Clivia with a strong contrasting green centre.",
      keywords:"Clivia, yellow, green throat, bright flower, collector flower",
      exporter:false
    },
    {
      name:"Peach / Cream Throat",
      photo:"featured-peach (3).png",
      description:"Soft peach-pink Clivia with a lighter cream throat and pastel colouring.",
      keywords:"Clivia, peach, pink, pastel, cream throat, collector flower",
      exporter:false
    },
    {
      name:"Red-Brown / Cream Throat",
      photo:"featured-red.png",
      description:"Deep red-brown Clivia with a contrasting pale cream throat.",
      keywords:"Clivia, red, brown, bronze, cream throat, collector flower, export",
      exporter:true
    }
  ];

  box.innerHTML = featuredFlowers.map((flower,index)=>`
    <div class="bestSellerCard">

      <div class="bestSellerRank">
        🌟 #${index+1}
      </div>

      <img
        src="${flower.photo}"
        class="bestSellerPhoto"
        alt="${flower.name}"
      >

      <div class="bestSellerDetails">

        ${flower.exporter ? `
          <div style="
            color:#ff9f1c;
            font-weight:bold;
            margin-bottom:5px;
          ">
            🌍 EXPORTER
          </div>
        ` : ""}

        <strong>${flower.name}</strong>

        <div class="small" style="margin-top:5px;">
          <b>Description:</b><br>
          ${flower.description}
        </div>

        <div class="small" style="margin-top:7px;">
          <b>Keywords:</b><br>
          ${flower.keywords}
        </div>

      </div>

    </div>
  `).join("");

  return;
}

  box.innerHTML=soldLots.map((lot,index)=>{

    const name=
      lot.name ||
      lot.plantName ||
      "Clivia";

    const price=Number(
      lot.currentBid ||
      lot.winningBid ||
      lot.finalBid ||
      0
    );

    const photo=
      lot.flowerImage ||
      lot.flowerPhoto ||
      lot.photo ||
      lot.image ||
      "";

    const breeding=
      lot.breeding ||
      "Breeding not supplied";

    return `
      <div class="bestSellerCard">

        <div class="bestSellerRank">
          🏆 #${index+1}
        </div>

        ${photo ? `
          <img
            src="${photo}"
            class="bestSellerPhoto"
            alt="${name}"
          >
        ` : `
          <div class="bestSellerNoPhoto">
            CLIVIA
          </div>
        `}

        <div class="bestSellerDetails">
          <strong>${name}</strong>

          <div class="small">
            ${breeding}
          </div>

          <div class="bestSellerPrice">
            Sold R${price.toLocaleString()}
          </div>
        </div>

      </div>
    `;
  }).join("");
}

      
function closeSellerLotForm(){
  const form = document.getElementById("sellerLotForm");

  if(!form) return;

  form.style.display = "none";
}   
 function saveSellerLotDraft(){
  const draft = {
    auctionId:
      document.getElementById("sellerLotAuction")?.value || "",

    name:
      document.getElementById("sellerLotName")?.value.trim() || "",

    category:
      document.getElementById("sellerLotCategory")?.value || "",

    breeding:
      document.getElementById("sellerLotBreeding")?.value.trim() || "",

    breeder:
      document.getElementById("sellerLotBreeder")?.value.trim() || "",
    leaves:
      document.getElementById("sellerLotLeaves")?.value === ""
        ? null
        : Number(document.getElementById("sellerLotLeaves")?.value),

    offsets:
      document.getElementById("sellerLotOffsets")?.value === ""
        ? null
        : Number(document.getElementById("sellerLotOffsets")?.value),
    firstFlowered:
      document.getElementById("sellerLotFirstFlowered")?.value || "",
    description:
      document.getElementById("sellerLotDescription")?.value.trim() || "",

    keywords:
      document.getElementById("sellerLotKeywords")?.value.trim() || "",

    startRow:
      document.getElementById("sellerLotStartRow")?.value || "",

    startBid:
      document.getElementById("sellerLotStart")?.value || "",

    savedDate:
      new Date().toISOString()
  };

  const msg = document.getElementById("sellerLotMsg");
  try {
    localStorage.setItem("cliviaSellerLotDraft", JSON.stringify(draft));
    if(msg) msg.textContent = "Draft saved in this browser. After reopening, select your photos again before publishing.";
  } catch(error) {
    if(msg) msg.textContent = "This browser could not save the draft. Keep this page open to retain your entries.";
  }
}     

/* SHARED MEMBER AUTHENTICATION
   CLIVIA DREAMERS + WHAT A AUCTION EVENT */

async function getSharedAuctionMember() {
  const { data, error } =
    await cliviaSupabase.auth.getUser();

  if (error || !data?.user) {
    throw new Error(
      "Please sign in to your registered auction account."
    );
  }

  if (!data.user.email_confirmed_at) {
    throw new Error(
      "Please confirm your email address before continuing."
    );
  }

  return {
    id: data.user.id,
    email: data.user.email
  };
}
  
/* CENTRAL CLIVIA PLANT SAVING */


/* CENTRAL CLIVIA PLANT SAVING */

async function saveCliviaPlantToSupabase(plant) {
  const member = await getSharedAuctionMember();

  if (!plant?.id || !plant?.name) {
    throw new Error("Plant ID and name are required.");
  }

  if (!plant.auctionId || !plant.sellerId) {
    throw new Error("Auction or seller is missing.");
  }

  // Supabase clivia_assign_lot_number() assigns this atomically on INSERT.

  const { data: seller, error: sellerError } =
    await cliviaSupabase
      .from("sellers")
      .select("id")
      .eq("id", String(plant.sellerId))
      .eq("auth_user_id", member.id)
      .maybeSingle();

  if (sellerError || !seller) {
    throw new Error(
      "Seller does not belong to the signed-in member."
    );
  }

  const { data: auction, error: auctionError } =
    await cliviaSupabase
      .from("auctions")
      .select("id, status")
      .eq("legacy_auction_id", String(plant.auctionId))
      .maybeSingle();

  if (auctionError || !auction) {
    throw new Error("Auction not found in Supabase.");
  }

  if (!["LOADING", "PREBID"].includes(auction.status)) {
    throw new Error("Auction is not accepting plants.");
  }

  const { data: existing, error: lookupError } =
    await cliviaSupabase
      .from("lots")
      .select("id")
      .eq("website_lot_id", String(plant.id))
      .maybeSingle();

  if (lookupError) {
    throw new Error(lookupError.message);
  }

  if (existing) {
    throw new Error("This plant is already registered.");
  }

  const { data, error } = await cliviaSupabase
    .from("lots")
    .insert({
      website_lot_id: String(plant.id),
      live_auction_id: auction.id,
      seller_id: seller.id,
      name: plant.name,
      description: plant.description || "",
      breeding: plant.breeding || "",
breeder: plant.breeder || "",
leaves: plant.leaves ?? null,
offsets: plant.offsets ?? null,
keywords: plant.keywords || "",
category: plant.category || "",
auction_appearances: plant.auctionAppearances ?? 1,    
      flower_image_url: plant.flower || null,
      plant_image_url: plant.plant || null,
      starting_bid: Number(plant.startBid),
      minimum_increment: 50,
      start_row: plant.startRow || null,
      export_eligible: plant.exportEligible === true,
      status: "PREBID",
      listing_fee: Number(plant.listingFee || 0),
      listing_currency: plant.listingCurrency || "ZAR"
    })
    .select()
    .single();

  if (error) {
    throw new Error(
      "Plant could not be saved: " + error.message
    );
  }

  return data;
}

    
// Prevent repeated taps while the plant is uploading and being saved.
let cliviaPlantPublishInProgress = false;
async function publishSellerLot(){
  const msg = document.getElementById("sellerLotMsg");
  if(cliviaPlantPublishInProgress){
    if(msg) msg.textContent = "This plant is already being published. Please wait.";
    return;
  }
  cliviaPlantPublishInProgress = true;
  try {
    return await publishSellerLotInternal();
  } catch (error) {
    console.error("Clivia publishing could not finish:", error);
    if(msg) msg.textContent = "Publishing could not finish. Check My Loaded Auction Plants before trying again.";
  } finally {
    cliviaPlantPublishInProgress = false;
  }
}

function selectCliviaPublishingSeller(records, selectedId, rememberedId){
  const sellers = records || [];
  if(selectedId) return sellers.find(seller => String(seller.id) === String(selectedId));
  return sellers.find(seller => String(seller.id) === String(rememberedId)) ||
    (sellers.length === 1 ? sellers[0] : undefined);
}

async function publishSellerLotInternal(){

  const auction = document.getElementById("sellerLotAuction")?.value || "";

  const selectedAuction = (state.auctions || []).find(a =>
    String(a.id) === String(auction || state.selectedAuctionId)
  );

  if(!selectedAuction){
    const msg = document.getElementById("sellerLotMsg");
    if(msg){
      msg.textContent = "Please select a valid Clivia auction before publishing.";
    }
    return;
  }
  const name = document.getElementById("sellerLotName")?.value.trim() || "";
  const category = document.getElementById("sellerLotCategory")?.value || "";
  const startRow = document.getElementById("sellerLotStartRow")?.value || "";
const start = Number(document.getElementById("sellerLotStart")?.value || 0);     
  const photo1 = document.getElementById("sellerLotPhoto1")?.files?.[0];
  const photo2 = document.getElementById("sellerLotPhoto2")?.files?.[0];  
  const breeding =
  document.getElementById("sellerLotBreeding")?.value.trim() || "";

const breeder =
  document.getElementById("sellerLotBreeder")?.value.trim() || "";
 const leavesValue =
  document.getElementById("sellerLotLeaves")?.value ?? "";

const offsetsValue =
  document.getElementById("sellerLotOffsets")?.value ?? "";

const leaves = leavesValue === "" ? null : Number(leavesValue);
const offsets = offsetsValue === "" ? null : Number(offsetsValue);      

const description =
  document.getElementById("sellerLotDescription")?.value.trim() || "";

const keywords =
  document.getElementById("sellerLotKeywords")?.value.trim() || "";

const terms =
  document.getElementById("sellerLotTerms")?.checked;

  const msg = document.getElementById("sellerLotMsg");
const { data: sellerAuthData, error: sellerAuthError } =
  await cliviaSupabase.auth.getUser();

const signedInSeller = sellerAuthData?.user;

if (
  sellerAuthError ||
  !signedInSeller ||
  !signedInSeller.email_confirmed_at
) {
  if (msg) msg.textContent =
    "Please sign in with your confirmed Clivia account before loading plants.";
  return;
}

const sellerSelectId = document.getElementById("sellerSelect")?.value || "";
const { data: sellerRecords, error: verifySellerError } = await cliviaSupabase
  .from("sellers")
  .select("id, auth_user_id")
  .eq("auth_user_id", signedInSeller.id);

if (verifySellerError) {
  if (msg) msg.textContent = "Could not check your seller account. Please try again.";
  return;
}

const verifiedSeller = selectCliviaPublishingSeller(sellerRecords, sellerSelectId, state.selectedSellerId);
if (!verifiedSeller) {
  if (msg) msg.textContent = sellerRecords?.length
    ? "Please select a seller account linked to your Clivia sign-in."
    : "Your Clivia sign-in has no linked seller account. Open seller registration before publishing.";
  return;
}

const seller = (state.sellers || []).find(s => String(s.id) === String(verifiedSeller.id));

    if(!startRow){
  if(msg) msg.innerHTML = "<b>Please select a Starting Bid Row.</b>";
  return;
}

if(!start || start < 200){
  if(msg) msg.innerHTML = "<b>Please enter a valid Starting Bid.</b>";
  return;
}

if(startRow === "ROW1" && (start < 200 || start > 300)){
  if(msg) msg.innerHTML = "<b>Row 1 must start between R200 and R300.</b>";
  return;
}

 if(startRow === "ROW2" && start !== 400){
  if(msg) msg.innerHTML = "<b>Row 2 starting bid must be R400.</b>";
  return;
}

if(startRow === "ROW3" && start !== 600){
  if(msg) msg.innerHTML = "<b>Row 3 starting bid must be R600.</b>";
  return;
}

if(startRow === "ROW4" && start !== 800){
  if(msg) msg.innerHTML = "<b>Row 4 starting bid must be R800.</b>";
  return;
}

if((startRow === "ROW5" || startRow === "ROW6") && start < 1000){
  if(msg) msg.innerHTML =
    "<b>This row requires a starting bid of at least R1000.</b>";
  return;
}

if(typeof getStartRowSpacesLeft === "function"){
  if(getStartRowSpacesLeft(startRow) <= 0){
    if(msg){
      msg.innerHTML =
        "<b>That Starting Bid Row is FULL. Please choose another row.</b>";
    }
    return;
  }
}
  if(!photo1){
    if(msg) msg.innerHTML = "<b>Please upload the Main Photo.</b>";
    return;
  }

  if(!terms){
    if(msg) msg.innerHTML = "<b>Please accept the Rules & Terms.</b>";
    return;
  }
    
/* VERIFY SELECTED AUCTION IN SUPABASE */

const { data: databaseAuction, error: auctionLookupError } =
  await cliviaSupabase
    .from("auctions")
    .select("id, legacy_auction_id, status")
    .eq("legacy_auction_id", String(selectedAuction.id))
    .maybeSingle();

if (auctionLookupError || !databaseAuction) {
  if (msg) {
    msg.textContent =
      "This auction is not connected to Supabase yet. " +
      "Plant publishing has been stopped to protect your records.";
  }
  return;
}

if (
  databaseAuction.status !== "LOADING" &&
  databaseAuction.status !== "PREBID"
) {
  if (msg) {
    msg.textContent =
      "This auction is not accepting new plants.";
  }
  return;
}
   
   const normalizePlantField = value =>
     String(value ?? "").trim().replace(/\s+/g," ").toLocaleLowerCase();

   // An identical file and plant description gets the same stable submission ID.
   // The existing unique database index on website_lot_id then rejects concurrent
   // duplicate submissions from separate tabs/devices, not just repeated taps.
   // Different photographs or details may represent genuinely different plants.
   if(!globalThis.crypto?.subtle){
     if(msg) msg.textContent = "Secure duplicate verification is unavailable in this browser. Nothing was published.";
     return;
   }
   const photoBytes = await photo1.arrayBuffer();
   const photoDigest = await crypto.subtle.digest("SHA-256", photoBytes);
   const photoHex = Array.from(new Uint8Array(photoDigest), byte =>
     byte.toString(16).padStart(2,"0")).join("");
   const duplicateIdentity = [
     verifiedSeller.id, databaseAuction.id, normalizePlantField(name),
     normalizePlantField(breeding), normalizePlantField(breeder),
     String(start), photoHex
   ].join("|");
   const identityDigest = await crypto.subtle.digest(
     "SHA-256", new TextEncoder().encode(duplicateIdentity));
   const stablePlantId = "LOT-" + Array.from(new Uint8Array(identityDigest), byte =>
     byte.toString(16).padStart(2,"0")).join("");

   // Check the stable photo-and-details identity before uploading photos.
   const {data:alreadyPublished,error:identityLookupError} = await cliviaSupabase
     .from("lots")
     .select("id,lot_number")
     .eq("website_lot_id", stablePlantId)
     .maybeSingle();
   if(identityLookupError){
     if(msg) msg.textContent = "Duplicate verification failed. Nothing was published.";
     return;
   }
   if(alreadyPublished){
     if(msg) msg.textContent =
       "This exact plant was already published as LOT-" +
       String(alreadyPublished.lot_number).padStart(3,"0") +
       ". Nothing was published again.";
     return;
   }

   // The database BEFORE INSERT trigger atomically assigns lot numbers.
   // Do not guess a number from a stale browser or a separate SELECT.

   const photoPath = signedInSeller.id + "/lots/" + Date.now() + "-" + photo1.name.replace(/[^a-zA-Z0-9._-]/g, "_");


const compressedPhotoData = await fileToDataURL(photo1);

const compressedPhotoBlob = await (
  await fetch(compressedPhotoData)
).blob();

const compressedPhotoPath =
  photoPath.replace(/\.[^.]+$/, "") + ".jpg";

const { error: photoUploadError } =
  await cliviaSupabase.storage
    .from("lot-photos")
    .upload(compressedPhotoPath, compressedPhotoBlob, {
      contentType: "image/jpeg",
      upsert: false
    });


if(photoUploadError){
  if(msg) msg.textContent =
    "Main photo could not be uploaded: " + photoUploadError.message;
  return;
}

const { data: photoPublicData } =
  cliviaSupabase.storage
    .from("lot-photos")
    .getPublicUrl(compressedPhotoPath);

const flower = photoPublicData.publicUrl;

/* UPLOAD ACTUAL PLANT PHOTO TO SUPABASE */

let plant = "";

if (photo2) {
  const plantPhotoData = await fileToDataURL(photo2);

  const plantPhotoBlob = await (
    await fetch(plantPhotoData)
  ).blob();

  const plantPhotoPath =
    signedInSeller.id + "/lots/" +
    Date.now() +
    "-plant-" +
    Math.random().toString(36).slice(2) +
    ".jpg";

  const { error: plantPhotoError } =
    await cliviaSupabase.storage
      .from("lot-photos")
      .upload(plantPhotoPath, plantPhotoBlob, {
        contentType: "image/jpeg",
        upsert: false
      });

  if (plantPhotoError) {
    if (msg) {
      msg.textContent =
        "Actual plant photo upload failed: " +
        plantPhotoError.message;
    }
    return;
  }

  const { data: plantPhotoPublicData } =
    cliviaSupabase.storage
      .from("lot-photos")
      .getPublicUrl(plantPhotoPath);

  plant = plantPhotoPublicData.publicUrl;
}
  

 const exportEligible = seller?.exporterApproved === true;

const listingCurrency =
  selectedAuction.currency === "EUR" ? "EUR" : "ZAR";

const listingFee =
  listingCurrency === "EUR" ? 5 : 50;

const newLot = {
  id: stablePlantId,
  auctionId: selectedAuction.id,
  sellerId: verifiedSeller.id,

  exportEligible: exportEligible,

  listingFee: listingFee,
  listingCurrency: listingCurrency,

  lotNumber: null,

   name: name,
  breeding: breeding,
  breeder: breeder,
  leaves: leaves,
  offsets: offsets,
  description: description,
keywords: keywords,
category: category,

  startRow: startRow,
  startBid: start,

  increment:
  selectedAuction.currency === "EUR" ? 5 : 100,

    flower: flower,
  plant: plant,

 // Every published plant accepts pre-bids
acceptPreBids: true,

  bids: [],
  auctionAppearances: 1
};

// SAVE PLANT TO SUPABASE FIRST
try {
const savedLot = await saveCliviaPlantToSupabase(newLot);

const confirmedLotNumber = Number(savedLot?.lot_number);

if (!Number.isInteger(confirmedLotNumber) || confirmedLotNumber < 1) {
  throw new Error(
    "Supabase saved the plant, but its lot number could not be confirmed. Contact the administrator before trying again."
  );
}

newLot.lotNumber = confirmedLotNumber;
newLot.supabaseLotId = savedLot.id;
newLot.supabaseSellerId = verifiedSeller.id;
newLot.sharedPublished = true;
newLot.status = savedLot.status;
} catch (error) {
  console.error("Clivia plant publishing failed:", error);

  if (msg) {
    msg.textContent =
      (String(error?.message || "").includes("duplicate key") ||
       String(error?.message || "").includes("23505")
        ? (String(error?.message || "").includes("lots_live_auction_lot_number_unique")
            ? "Another plant took this lot number. Please retry publishing; no duplicate was created."
            : "This plant may already have been published. Refresh your existing plants before trying again.")
        : "Plant not published: " + (error?.message || "Database save failed."));
  }

  return;
}

// ONLY ADD THE PLANT AFTER SUPABASE CONFIRMS SUCCESS
state.lots = state.lots || [];
if(!state.lots.some(l => String(l.id) === String(newLot.id))) state.lots.push(newLot);

selectedAuction.lots = selectedAuction.lots || [];
if(!selectedAuction.lots.some(l => String(l.id) === String(newLot.id))) selectedAuction.lots.push(newLot);

updateAuctionHalfFullStatus(selectedAuction);
scheduleAuctionAtHalfFull(selectedAuction);
updateAuctionFullStatus(selectedAuction);

save();
localStorage.removeItem("cliviaSellerLotDraft");

if(typeof renderMyAuctionPlants === "function"){
  renderMyAuctionPlants();
}
       

[
  "sellerLotName",
  "sellerLotBreeding",
  "sellerLotBreeder",
  "sellerLotLeaves",
  "sellerLotOffsets",
  "sellerLotDescription",
  "sellerLotKeywords",
  "sellerLotStart"
].forEach(id => {
  const el = document.getElementById(id);
  if(el) el.value = "";
});

document.getElementById("sellerLotCategory").value = "";
document.getElementById("sellerLotStartRow").value = "";
document.getElementById("sellerLotPhoto1").value = "";
document.getElementById("sellerLotPhoto2").value = "";
showSellerPreviewPhoto(1);
document.getElementById("sellerLotTerms").checked = false;
 const previewLeaves = document.getElementById("sellerPreviewLeaves");
const previewOffsets = document.getElementById("sellerPreviewOffsets");

if(previewLeaves) previewLeaves.textContent = "—";
if(previewOffsets) previewOffsets.textContent = "—";      
       
if(msg){
  msg.innerHTML = "<b>Plant published successfully.</b>";
}
}   
/* LOAD PUBLISHED SELLER PLANTS FROM CLIVIA SUPABASE */
async function fetchMyCliviaPlantsFromSupabase() {
  const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  const user = authData?.user;

  if (authError && authError.name !== "AuthSessionMissingError") throw authError;
  if (!user) return {signInRequired:true};
  if (!user.email_confirmed_at) return {emailConfirmationRequired:true};

  const { data: sellers, error: sellerError } =
    await cliviaSupabase
      .from("sellers")
      .select("id")
      .eq("auth_user_id", user.id);

  if (sellerError) throw sellerError;

  const sellerIds = (sellers || []).map(s => s.id);

  if (!sellerIds.length) return {userId:user.id, lots:[]};

  const { data: lots, error: lotsError } =
    await cliviaSupabase
      .from("lots")
      .select("*")
      .in("seller_id", sellerIds)
      .order("id", { ascending: true });

  if (lotsError) throw lotsError;

  return {userId:user.id, lots:lots || []};
}      
function renderMyAuctionPlants(){
  // Always render from the authenticated seller's Supabase records.
  // Local state may be empty or stale after a phone refresh.
  return refreshMyPublishedCliviaPlants();
}
window.addEventListener("DOMContentLoaded", renderMyAuctionPlants);
// Read the authenticated seller's actual saved lots rather than relying only
// on the page's temporary state (which can be empty on mobile or after reload).
let sellerPlantsRequestVersion=0;
function showSellerPlantsSignIn(box){
  box.innerHTML='<p>Sign in to view your auction plants.</p><button type="button" class="goldBtn">SIGN IN</button>';
  box.querySelector('button').addEventListener('click',cliviaShowSellerSignIn);
}
async function refreshMyPublishedCliviaPlants(){
  const requestVersion=++sellerPlantsRequestVersion;
  const box=document.getElementById('myAuctionPlantsGrid');
  if(!box || typeof cliviaSupabase==='undefined') return;
  try {
    const result=await fetchMyCliviaPlantsFromSupabase();
    if(requestVersion!==sellerPlantsRequestVersion) return;
    if(result.signInRequired){
      showSellerPlantsSignIn(box);
      return;
    }
    if(result.emailConfirmationRequired){
      box.textContent='Confirm your email address to view your auction plants.';
      return;
    }
    // Check against the account used for the original database request.
    // Comparing two new sessions here would miss a rapid account switch.
    const {data:currentAuth,error:currentAuthError}=await cliviaSupabase.auth.getUser();
    if(requestVersion!==sellerPlantsRequestVersion) return;
    if(currentAuthError?.name !== "AuthSessionMissingError" && currentAuthError) throw currentAuthError;
    if(!currentAuth?.user){
      showSellerPlantsSignIn(box);
      return;
    }
    if(currentAuth.user.id !== result.userId || !currentAuth.user.email_confirmed_at){
      box.textContent='Checking your current account. Reopen Clivia Loading to refresh your plants.';
      return;
    }
    const lots=Array.isArray(result.lots)?result.lots:[];
    if(!lots.length){
      box.innerHTML='<p>No published plants yet.</p>';
      return;
    }
    const safeText=(value)=>escapeHtml(String(value??''));
    const safeImage=(value)=>{
      try {
        const url=new URL(String(value||''),location.href);
        return url.protocol==='https:' || (url.protocol==='http:' && url.hostname===location.hostname)
          ? url.href : '';
      } catch {return '';}
    };
    box.innerHTML=lots.map(lot=>{
      const img=safeImage(lot.flower_image_url||lot.plant_image_url);
      const price=Number(lot.starting_bid||0);
      const current=Number(lot.current_bid||0);
      return `<article class="lotCard" style="padding:10px;min-width:0;overflow-wrap:anywhere">
        <strong>LOT-${safeText(lot.lot_number??lot.id)}</strong>
        ${img?`<img src="${safeText(img)}" alt="Clivia plant" loading="lazy" style="width:100%;aspect-ratio:1/1;object-fit:cover">`:''}
        <div><strong>${safeText(lot.name||'Clivia')}</strong></div>
        <div>Starting bid: R${Number.isFinite(price)?price.toLocaleString('en-ZA'):'—'}</div>
        <div>Current bid: ${current>0?'R'+current.toLocaleString('en-ZA'):'No bids yet'}</div>
        <div>Status: ${safeText(lot.status||'Scheduled')}</div>
        <div>Breeding: ${safeText(lot.breeding||'—')}</div>
        <div>Breeder: ${safeText(lot.breeder||'—')}</div>
        <button type="button" class="goldBtn" data-edit-breeder>EDIT BREEDER</button>
      </article>`;
    }).join('');
    box.querySelectorAll('[data-edit-breeder]').forEach((button,i)=>{
      button.addEventListener('click',()=>correctSavedCliviaBreeder(lots[i],result.userId,button));
    });
  } catch(err) {
    if(requestVersion!==sellerPlantsRequestVersion) return;
    console.warn('Unable to refresh seller plants:',err);
    box.innerHTML='<p>Unable to load saved plants right now. Please try again.</p><button type="button" class="goldBtn" id="retrySellerPlantsBtn">RETRY LOADING PLANTS</button>';
    box.querySelector('#retrySellerPlantsBtn')?.addEventListener('click',refreshMyPublishedCliviaPlants);
  }
}

// Correct only the breeder field on an authenticated seller's saved lot.
async function correctSavedCliviaBreeder(lot,expectedUserId,button){
  if(!lot || button.disabled) return;
  const answer=prompt('Correct breeder name for '+(lot.name||'this plant')+':',lot.breeder||'');
  if(answer===null) return;
  const breeder=answer.trim();
  if(!breeder || breeder.length>200){alert('Enter a breeder name of 1–200 characters.');return;}
  if(breeder===lot.breeder) return;
  if(!confirm('Correct the breeder name only? Bids and auction results will not be changed.')) return;
  button.disabled=true;
  try{
    const {data,error}=await cliviaSupabase.auth.getUser();
    if(error || !data?.user?.email_confirmed_at || data.user.id!==expectedUserId) throw new Error('Sign in again with the original seller account.');
    const {data:seller,error:sellerError}=await cliviaSupabase.from('sellers').select('id').eq('id',lot.seller_id).eq('auth_user_id',expectedUserId).maybeSingle();
    if(sellerError || !seller) throw new Error('Seller ownership could not be verified.');
    let query=cliviaSupabase.from('lots').update({breeder}).eq('id',lot.id).eq('seller_id',seller.id);
    query=lot.breeder==null?query.is('breeder',null):query.eq('breeder',lot.breeder);
    const {data:updated,error:updateError}=await query.select('id,breeder').maybeSingle();
    if(updateError || !updated || updated.breeder!==breeder) throw new Error(updateError?.message||'Database refused the correction or the record changed.');
    await refreshMyPublishedCliviaPlants();
    if(typeof refreshPublicCliviaLots==='function') await refreshPublicCliviaLots();
    alert('Breeder name saved to the database.');
  }catch(err){alert('Unable to confirm breeder correction: '+err.message);}
  finally{button.disabled=false;}
}

// Refresh after login, and immediately clear seller data on logout.
// Defer Supabase calls outside the auth callback to avoid auth-lock contention.
cliviaSupabase.auth.onAuthStateChange((event)=>{
  if(event==='SIGNED_OUT'){
    ++sellerPlantsRequestVersion;
    const box=document.getElementById('myAuctionPlantsGrid');
    if(box) showSellerPlantsSignIn(box);
  } else if(['SIGNED_IN','USER_UPDATED','INITIAL_SESSION'].includes(event)){
    setTimeout(refreshMyPublishedCliviaPlants,0);
  }
});
   
    function editSellerPlant(lotId){
  const lot = (state.lots || []).find(
    l => String(l.id) === String(lotId)
  );

  if(!lot){
    alert("Plant not found.");
    return;
  }

  if(String(lot.sellerId) !== String(state.selectedSellerId)){
    alert("Only the registered seller can edit this plant.");
    return;
  }

  const fields = {
    name: "Plant name",
    breeding: "Breeding",
    breeder: "Breeder",
    description: "Description",
    leaves: "Leaves",
    offsets: "Offsets"
  };

  const changes = {};

  for(const [field,label] of Object.entries(fields)){
    const answer = prompt(label, lot[field] ?? "");

    if(answer === null) return;

    if(field === "leaves" || field === "offsets"){
      if(answer.trim() !== "" &&
         (!Number.isInteger(Number(answer)) || Number(answer) < 0)){
        alert("Please enter a valid number.");
        return;
      }
      changes[field] = answer.trim() === "" ? null : Number(answer);
    }else{
      changes[field] = answer.trim();
    }
  }
  if(Array.isArray(lot.bids) && lot.bids.length > 0){
  alert(
    "PRE-BID SETTINGS LOCKED.\n\n" +
    "This plant already has a bid. " +
    "The PRE-BID YES/NO selection cannot be changed."
  );
  return;
}        
 
const preBidAnswer = prompt(
  "ACCEPT PRE-BIDS BEFORE THE LIVE AUCTION?\n\n" +
  "Type YES to accept pre-bids.\n" +
  "Type NO to refuse pre-bids.\n\n" +
  "Enter YES or NO:"
);

if(preBidAnswer === null){
  return;
}

const preBidChoice = preBidAnswer.trim().toUpperCase();

if(preBidChoice !== "YES" && preBidChoice !== "NO"){
  alert("Please enter YES or NO.");
  return;
}

changes.acceptPreBids = preBidChoice === "YES";

  if(!confirm("Save changes to " + lot.name + "?")) return;

  Object.assign(lot, changes);
  save();

  renderMyAuctionPlants();

  if(typeof renderLots === "function"){
    renderLots();
  }

  alert("Plant information updated successfully.");
}
function showRegisteredSeller(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  if(!seller){
    alert("No registered seller is recognised on this device yet.");
    return;
  }

  const enteredPassword=prompt(
    "MY SELLER ACCOUNT\n\nPlease enter your seller password:"
  );

  if(enteredPassword===null){
    return;
  }

  if(enteredPassword!==seller.password){
    alert("Incorrect seller password.");
    return;
  }

  document.getElementById("newSellerRegistrationSection").style.display="none";
  document.getElementById("registeredSellerSection").style.display="block";

  document.getElementById("sellerSelect").value=seller.id;
  selectSeller();

  document.getElementById("registeredSellerSection").scrollIntoView({
    behavior:"smooth",
    block:"start"
  });
}  
  function showSellerAddressChange(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  if(!seller){
    alert("No registered seller selected.");
    return;
  }

  const box=document.getElementById("sellerAddressChangeBox");

  if(!box) return;

  document.getElementById("changeSellerAddress").value=seller.address || "";
  document.getElementById("changeSellerSuburb").value=seller.suburb || "";
  document.getElementById("changeSellerPostal").value=seller.postal || "";
  document.getElementById("changeSellerCountry").value=seller.country || "";

  box.style.display="block";

  box.scrollIntoView({
    behavior:"smooth",
    block:"start"
  });
}    
    function saveSellerAddressChange(){
  const seller=(state.sellers||[]).find(
    s=>s.id===state.selectedSellerId
  );

  if(!seller){
    alert("No registered seller selected.");
    return;
  }

  const address=document.getElementById("changeSellerAddress").value.trim();
  const suburb=document.getElementById("changeSellerSuburb").value.trim();
  const postal=document.getElementById("changeSellerPostal").value.trim();
  const country=document.getElementById("changeSellerCountry").value.trim();
  const msg=document.getElementById("sellerAddressChangeMsg");

  if(!address || !suburb || !postal || !country){
    if(msg){
      msg.textContent="Please complete all address fields.";
    }
    return;
  }

  seller.address=address;
  seller.suburb=suburb;
  seller.postal=postal;
  seller.country=country;

  save();
  refreshSellerSelect();

  if(msg){
    msg.textContent="✅ Address updated successfully.";
  }

  document.getElementById("sellerAddressChangeBox").style.display="none";
}  function refreshSellerSelect(){
  const select=document.getElementById("sellerSelect");
  const adminSelect=document.getElementById("adminSellerSelect");

  // Keep old Seller page working temporarily
  if(select){
    select.innerHTML='<option value="">Select seller</option>';

    (state.sellers||[]).forEach(seller=>{
      const option=document.createElement("option");
      option.value=seller.id;
      option.textContent=seller.name;
      select.appendChild(option);
    });

      if(state.selectedSellerId){
  select.value = state.selectedSellerId;
}  
  }

  // Admin exporter approval now uses registered accounts
  if(adminSelect){
    adminSelect.innerHTML='<option value="">Select account</option>';

    (state.bidders||[]).forEach(account=>{
      const option=document.createElement("option");
      option.value=account.id;
      option.textContent=
        account.name +
        (account.isExporter ? " — EXPORTER" : "");

      adminSelect.appendChild(option);
    });
  }
}
 function showSelectedExporterStatus(){
  const accountId=document.getElementById("adminSellerSelect").value;

  const account=(state.bidders||[]).find(
    b=>b.id===accountId
  );

  const status=document.getElementById("adminExporterStatus");

  if(!status) return;

  if(!account){
    status.textContent="Select an account to review exporter status.";
    return;
  }

  if(!account.isExporter){
    status.textContent=
      "This account is not registered for international export.";
    return;
  }

  if(account.exporterApproved){
    status.textContent=
      "✅ EXPORTER APPROVED: "+account.name;
    return;
  }

  status.textContent=
    "Exporter application waiting for Admin approval.";
}

function approveSelectedExporter(){
  const accountId=document.getElementById("adminSellerSelect").value;

  const account=(state.bidders||[]).find(
    b=>b.id===accountId
  );

  const status=document.getElementById("adminExporterStatus");

  if(!account){
    alert("Please select an account first.");
    return;
  }

  if(!account.isExporter){
    alert(
      "This account has not applied for international export."
    );
    return;
  }

  if(
    !account.exporterDocsSubmitted ||
    !account.exporterRulesAccepted
  ){
    alert(
      "Exporter documents and export-rules acceptance are required before approval."
    );
    return;
  }

  account.exporterApproved=true;
  account.exporterApprovedDate=new Date().toISOString();

  save();

  if(status){
    status.textContent=
      "✅ EXPORTER APPROVED: "+account.name;
  }

  alert("Exporter approved successfully.");
}
   function selectSeller(){
  const sellerId=document.getElementById("sellerSelect").value;
  const seller=(state.sellers||[]).find(s=>s.id===sellerId);
  const notice=document.getElementById("selectedSellerNotice");

 if(!seller){
  if(notice){
    notice.textContent="No seller selected yet.";
  }

  return;
}

  state.selectedSellerId=seller.id;
  save();

  if(notice){
    notice.textContent="Selected seller: " + seller.name;
  }
  if(typeof renderSellerRolloverNotifications==="function"){
  renderSellerRolloverNotifications();
}       
}
   function renderSellerRolloverNotifications(){

  const panel=document.getElementById("sellerRolloverPanel");
  const list=document.getElementById("sellerRolloverList");
  const sellerId=document.getElementById("sellerSelect")?.value;

  if(!panel || !list) return;

  const lots=(state.lots||[]).filter(lot=>
    lot.sellerId===sellerId &&
    Number(lot.carryForwardCount||0)>0 &&
    Number(lot.carryForwardCount||0)<=3
  );

  if(!sellerId || lots.length===0){
    panel.style.display="none";
    list.innerHTML="";
    return;
  }

  panel.style.display="block";
  list.innerHTML="";

  lots.forEach(lot=>{

    const auction=(state.auctions||[]).find(
      a=>a.id===lot.auctionId
    );

    const item=document.createElement("div");
    item.style.cssText=
      "padding:12px;margin:10px 0;border:1px solid #555;border-radius:8px;";

    const heading=document.createElement("strong");
    heading.textContent=lot.name||"Unsold plant";

    const details=document.createElement("p");
    details.textContent=
      "Next auction: "+
      (auction?.auctionDate||"To be scheduled")+
      " "+(auction?.auctionTime||"")+
      " | Starting price: "+
      (auction?.currency==="EUR"?"€":"R")+
      Number(lot.startBid||0)+
      " | Carry-forward "+lot.carryForwardCount+" of 3";

    const label=document.createElement("label");
    label.textContent="Change starting price (optional)";

    const input=document.createElement("input");
    input.type="number";
    input.min="0";
    input.step="1";
    input.value=lot.startBid;
    input.style.marginTop="6px";

    const button=document.createElement("button");
    button.type="button";
    button.className="goldBtn";
    button.textContent="SAVE NEW PRICE";
    button.style.marginTop="8px";

    button.onclick=()=>{

      const newPrice=Number(input.value);

      if(!Number.isFinite(newPrice) || newPrice<=0){
        alert("Please enter a valid starting price.");
        return;
      }

      const currentAuction=(state.auctions||[]).find(
        a=>a.id===lot.auctionId
      );

      if(currentAuction?.auctionDate && currentAuction?.auctionTime){
        const start=new Date(
          currentAuction.auctionDate+"T"+
          currentAuction.auctionTime+":00+02:00"
        ).getTime();

        if(Date.now()>=start){
          alert("The auction has started. The price can no longer be changed.");
          return;
        }
      }

      lot.startBid=newPrice;
      lot.rolloverNotificationPending=false;
      save();
      renderSellerRolloverNotifications();

      alert("New starting price saved.");
    };

    item.append(heading,details,label,input,button);
    list.appendChild(item);

  });
}   
  function confirmSellerBank(){
  const sellerId=document.getElementById("sellerSelect").value;
  const seller=(state.sellers||[]).find(s=>s.id===sellerId);

  if(!seller){
    alert("Please select a seller first.");
    return;
  }

  const last4=String(seller.accountNumber||"").slice(-4);

  const ok=confirm(
    "Please confirm your seller bank account ending in " + last4 + " is correct."
  );

  if(!ok) return;

  
seller.bankDetailsAcknowledged = true;
seller.bankDetailsAcknowledgedDate = new Date().toISOString();

// Seller confirmation is NOT bank verification.
seller.bankConfirmed = false;
seller.bankConfirmedDate = null;

save();

alert(
  "Your banking details have been acknowledged.\n\n" +
  "Bank verification is still pending administrator approval."
);

}
  function updateInternationalBidderNotice(){
  const country=(document.getElementById("regCountry").value||"").trim().toLowerCase();
  const notice=document.getElementById("internationalBidderNotice");
  if(!notice) return;

  const isSouthAfrica=
    country==="south africa" ||
    country==="sa" ||
    country==="rsa";

  notice.style.display = country && !isSouthAfrica ? "block" : "none";
}
function toggleBidderAuctionNotifications(){
  const checked=
    document.querySelector('input[name="bidderNotifyChoice"]:checked');

  const choice=checked ? checked.value : "none";
  const box=document.getElementById("bidderSelectedAuctionsBox");
  const select=document.getElementById("bidderSelectedAuctions");

  if(!box || !select) return;

  box.style.display=choice==="selected" ? "block" : "none";

  if(choice==="selected"){
    select.innerHTML="";

    (state.auctions||[]).forEach(auction=>{
      const option=document.createElement("option");
      option.value=auction.id;
      option.textContent=auction.name+" - "+auction.auctionDate;
      select.appendChild(option);
    });
  }
}
  
async function updateRegistrationAccountButtons(){
  const newButton = document.getElementById("newBidderBtn");
  const accountButton = document.getElementById("accountDetailsBtn");
  const popupButton = document.getElementById("waPopupRegisterBtn");
  const loginBox = document.getElementById("bidderLoginBox");
  if(!newButton || !accountButton || !loginBox) return;

  // Guest actions are available immediately, even on a slow connection.
  // A remembered email is not proof that the visitor already has an account.
  newButton.style.display = "inline-block";
  accountButton.style.display = "inline-block";
  if(popupButton) popupButton.style.display = "block";

  const overlay = document.getElementById("cliviaAccountOverlay");
  const popupOpen = overlay && overlay.style.display === "flex";
  if (!popupOpen && !window.cliviaResumeSellerLoadAfterSignIn &&
      !window.cliviaResumeGroupAfterSignIn &&
      !loginBox.classList.contains("cliviaAccountPopupOpen")) {
    loginBox.style.display = "none";
  }

  try {
    const {data,error} = await cliviaSupabase.auth.getUser();
    if(!error && data?.user){
      await refreshBidderSelect();
      const bidder = (state.bidders || []).find(b => b.authUserId === data.user.id);
      if(bidder && data.user.email_confirmed_at){
        newButton.style.display = "none";
        if(popupButton) popupButton.style.display = "none";
      }
    }
  } catch(err){
    console.error("Account recognition error:",err);
  }
}

async function viewOwnerOriginalRegistration(){

  const ownerArea = document.getElementById("ownerArea");

  if(!ownerArea || ownerArea.classList.contains("hidden")){
    alert("Please open your Owner Account first.");
    return;
  }

  const {data: ownerData, error: ownerError} =
    await auctionSupabase.auth.getUser();

  if(ownerError || !ownerData?.user){
    alert("Owner authentication required.");
    return;
  }

  const {data: role, error: roleError} =
    await auctionSupabase
      .from("user_roles")
      .select("role")
      .eq("user_id", ownerData.user.id)
      .maybeSingle();

  if(roleError || role?.role !== "OWNER"){
    alert("Owner access required.");
    return;
  }

  const {data: memberData, error: memberError} =
    await cliviaSupabase.auth.getUser();

  if(memberError || !memberData?.user){
    alert("Please sign in to your Clivia Dreamers account.");
    return;
  }

  const bidder = (state.bidders || []).find(
    b => b.authUserId === memberData.user.id
  );

  if(!bidder){
    alert("Your saved registration was not found on this device.");
    return;
  }

  const safeDetails = Object.entries(bidder)
    .filter(([key]) =>
      !/password|token|secret|otp|hash|bank|accountnumber|iban/i.test(key)
    );

  const viewer = document.createElement("div");
  viewer.className = "panel";

  const heading = document.createElement("h2");
  heading.textContent = "MY ORIGINAL REGISTRATION";
  viewer.appendChild(heading);

  safeDetails.forEach(([key,value]) => {
    if(value === null || typeof value === "object") return;

    const line = document.createElement("p");
    line.textContent = key + ": " + String(value);
    viewer.appendChild(line);
  });

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "CLOSE";
  closeButton.onclick = () => viewer.remove();
  viewer.appendChild(closeButton);

  ownerArea.prepend(viewer);
  viewer.scrollIntoView({behavior:"smooth",block:"start"});
}
  
  // Restore the original, unique account controls after exiting the menu overlay.
  function restoreCliviaAccountOverlay(){
    const overlay = document.getElementById("cliviaAccountOverlay");
    if(overlay) overlay.style.display = "none";
    for(const [id, markerId] of [
      ["bidderLoginBox","waLoginHomeMarker"],
      ["registeredBidderSection","waAccountHomeMarker"]
    ]){
      const element = document.getElementById(id);
      const marker = document.getElementById(markerId);
      if(element && marker) marker.after(element);
    }
    const login = document.getElementById("bidderLoginBox");
    if(login){
      login.classList.remove("cliviaAccountPopupOpen");
      login.style.removeProperty("display");
      login.style.display="none";
      login.style.removeProperty("max-width");
      login.style.maxWidth="330px";
      login.style.margin="15px auto";
    }
  }

  function rememberCliviaAccountHome(element,markerId){
    if(!element || document.getElementById(markerId)) return;
    const marker=document.createElement("span");
    marker.id=markerId;
    marker.hidden=true;
    marker.style.display="none";
    element.before(marker);
  }

  async function openPublicCliviaRegistration(){
    // Do not replace a recognised member/owner account with another person's signup.
    try {
      const {data} = await cliviaSupabase.auth.getSession();
      if(data?.session?.user || bidderAccountUnlocked){
        alert("You are already signed in. To register a different person, open an InPrivate or incognito window first.");
        return;
      }
    } catch(error){
      alert("Unable to check your account session. Please reload and try again.");
      return;
    }
    waRememberRegistrationDestination();
    document.getElementById("cliviaNavigationMenu")?.remove();
    closeCliviaLoginPopup();
    restoreCliviaAccountOverlay();
    showPage("register");
    showNewBidderRegistration();
  }

  function showNewBidderRegistration(){

  const mode =
    document.getElementById("registrationMode")?.value || "CLIVIA";

  if(mode === "CLIVIA"){
    document.querySelectorAll(
      "#newBidderRegistration .cliviaOnly"
    ).forEach(el => {
      el.style.display =
        el.id === "internationalBidderNotice" ? "none" : "block";
    });
  }

  const showOrHide = (id, display) => {
    const element = document.getElementById(id);
    if(element) element.style.display = display;
  };

  showOrHide("newBidderRegistration", "block");
  showOrHide("registeredBidderSection", "none");
  showOrHide("bidderForgotChoiceRow", "none");
  showOrHide("bidderForgotPasswordBox", "none");

  // Automatically open PRIVATE registration
  showOrHide("bidderAddressFields", "block");
  showOrHide("bidderPrivateFields", "block");
  showOrHide("bidderBusinessFields", "none");
  showOrHide("bidderCommonFields", "block");

  const entityType = document.getElementById("regEntityType");
  if(entityType) entityType.value = "PRIVATE";

  const privateRadio = document.querySelector(
    'input[name="bidderEntityChoice"][value="PRIVATE"]'
  );

  if(privateRadio){
    privateRadio.checked = true;
    privateRadio.dispatchEvent(
      new Event("change", {bubbles:true})
    );
  }

  document.getElementById("newBidderRegistration")
    ?.scrollIntoView({
      behavior:"smooth",
      block:"start"
    });
}
      function startBidderPasswordReset(){
  const box=document.getElementById("bidderPasswordResetBox");
  const msg=document.getElementById("bidderResetMsg");
  const phone=document.getElementById("bidderResetPhone");

  if(box){
    box.style.display="block";
  }

  if(msg){
    msg.textContent="";
  }

  if(phone){
    phone.value="";
    setTimeout(()=>phone.focus(),100);
  }
}
      function requestBidderResetCode(){
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  const phoneInput=document.getElementById("bidderResetPhone");
  const msg=document.getElementById("bidderResetMsg");

  if(!bidder){
    if(msg) msg.textContent="No registered account is recognised.";
    return;
  }

  const entered=(phoneInput?.value || "").replace(/\D/g,"");
  const registered=String(bidder.phone || "").replace(/\D/g,"");

  if(!entered){
    if(msg) msg.textContent=
      "Please enter your registered WhatsApp number.";
    return;
  }

  if(entered!==registered){
    if(msg) msg.textContent=
      "The WhatsApp number does not match the registered account.";
    return;
  }

  if(msg){
    msg.textContent=
      "WhatsApp number confirmed. Ready to send your OTP.";
  }
}
    function unlockReturningBidder(){
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const passwordInput=document.getElementById("returningBidderPassword");
  const notice=document.getElementById("bidderUnlockNotice");

  const enteredPassword=passwordInput ? passwordInput.value : "";

  if(!enteredPassword){
    if(notice){
      notice.textContent="Please enter your Account password.";
    }
    return;
  }

  if(enteredPassword!==bidder.password){
    if(notice){
      notice.textContent="Incorrect Account password.";
    }

    if(passwordInput){
      passwordInput.value="";
      passwordInput.focus();
    }
    return;
  }

 localStorage.setItem("cliviaBidderUnlocked",bidder.id);

  if(notice){
    notice.textContent="Password accepted. Account unlocked for this visit.";
  }

  if(passwordInput){
    passwordInput.value="";
  }

  refreshBidderSelect();

  const pendingLot=sessionStorage.getItem("cliviaPendingBidLot");

  if(pendingLot){
    sessionStorage.removeItem("cliviaPendingBidLot");
    showPage("live");

    setTimeout(()=>{
      const lot=document.getElementById("lot-"+pendingLot);
      if(lot){
        lot.scrollIntoView({
          behavior:"smooth",
          block:"center"
        });
      }
    },300);
  }
}  
  function showBidderForgotPassword(){
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  const radio=document.querySelector(
    'input[name="bidderForgotChoice"]'
  );

  if(!bidder){
    if(radio) radio.checked=false;

    alert(
      "No registered account is recognised on this device.\n\nPlease create a NEW ACCOUNT first."
    );
    return;
  }

  const box=document.getElementById("bidderForgotPasswordBox");
  const msg=document.getElementById("bidderForgotMsg");

  if(box){
    box.style.display="block";
  }

  if(msg){
    msg.textContent="";
  }
}
async function saveCliviaNewPassword(){
  const password =
    document.getElementById("cliviaNewPassword").value;

  const confirmPassword =
    document.getElementById("cliviaConfirmPassword").value;

  const msg =
    document.getElementById("cliviaPasswordRecoveryMsg");

  if(password.length < 8){
    msg.textContent = "Password must contain at least 8 characters.";
    return;
  }

  if(password !== confirmPassword){
    msg.textContent = "Passwords do not match.";
    return;
  }

  const { data: sessionData } =
    await cliviaSupabase.auth.getSession();

  if(!sessionData.session){
    msg.textContent =
      "Recovery session expired. Please request a new reset link.";
    return;
  }

  const { error } = await cliviaSupabase.auth.updateUser({
    password: password
  });

  if(error){
    msg.textContent = "Password update failed: " + error.message;
    return;
  }

  msg.textContent = "Password updated successfully.";

  document.getElementById("cliviaNewPassword").value = "";
  document.getElementById("cliviaConfirmPassword").value = "";

  await cliviaSupabase.auth.signOut();

  setTimeout(() => {
    document.getElementById("cliviaPasswordRecoveryBox")
      .classList.add("hidden");
  }, 1500);
}   
  
let bankDocumentSubmissionRunning = false;

async function submitBankDocumentFromMyAccount(){

  const source = document.getElementById("bidderBankStatement");
  const target = document.getElementById("bankVerificationFile");
  const accountInput = document.getElementById("bankVerificationAccountNumber");
  const accountMsg = document.getElementById("bidderBankStatementMsg");
  const verificationMsg = document.getElementById("bankVerificationMessage");

  if(bankDocumentSubmissionRunning) return;

  if(!source?.files?.length){
    if(accountMsg) accountMsg.textContent =
      "Please select your bank document first.";
    return;
  }

  if(!target || !accountInput || !verificationMsg){
    if(accountMsg) accountMsg.textContent =
      "Bank verification form not found.";
    return;
  }

  bankDocumentSubmissionRunning = true;

  try {
    const { data: authData, error: authError } =
      await cliviaSupabase.auth.getUser();

    const user = authData?.user;

    if(authError || !user || !user.email_confirmed_at){
      if(accountMsg) accountMsg.textContent =
        "Please sign in with your confirmed email.";
      return;
    }

    const { data: bank, error: bankError } =
      await cliviaSupabase
        .from("bidder_bank_details")
        .select("account_number")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    if(bankError || !bank?.account_number){
      if(accountMsg) accountMsg.textContent =
        "Please register your bank account number first.";
      return;
    }

    accountInput.value = bank.account_number;

    const transfer = new DataTransfer();
    transfer.items.add(source.files[0]);
    target.files = transfer.files;

    if(accountMsg) accountMsg.textContent =
      "Submitting bank document...";

    await uploadBankVerificationDocument();

    if(accountMsg){
      accountMsg.textContent = verificationMsg.textContent;
    }

    if(!target.files.length){
      source.value = "";
    }

  } catch(error){
    console.error("Bank verification error:", error);

    if(accountMsg) accountMsg.textContent =
      "Unable to submit your document. Please try again.";

  } finally {
    bankDocumentSubmissionRunning = false;
  }
}
    
   async function uploadBankVerificationDocument(){
  const input = document.getElementById("bankVerificationFile");
  const msg = document.getElementById("bankVerificationMessage");
  const accountNumber = document
  .getElementById("bankVerificationAccountNumber")
  ?.value.replace(/\s+/g, "").trim();

if(!accountNumber){
  msg.textContent = "Please enter your Bank Account / IBAN Number.";
  return;
}   
  if(!/^[A-Za-z0-9]+$/.test(accountNumber)){
  msg.textContent =
    "Please enter a valid Bank Account / IBAN Number using letters and numbers only.";
  return;
}       
  const file = input?.files?.[0];

  if(!file){
    msg.textContent = "Please select a bank document.";
    return;
  }

  const allowed = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf"
  ];

  if(!allowed.includes(file.type) || file.size > 5 * 1024 * 1024){
    msg.textContent = "Please select a JPG, PNG, WebP or PDF under 5 MB.";
    return;
  }

  const { data: { user }, error: authError } =
    await cliviaSupabase.auth.getUser();

  if(authError || !user || !user.email_confirmed_at){
    msg.textContent = "Please sign in with your verified email.";
    return;
  }
const { data: registeredBidder, error: bidderError } =
  await cliviaSupabase
    .from("bidders")
.select("id, full_name")
    .eq("auth_user_id", user.id)
    .eq("email_verified", true)
    .maybeSingle();

if(bidderError || !registeredBidder){
  msg.textContent =
    "Please complete and verify your bidder registration first.";
  return;
}
 if(!registeredBidder.full_name?.trim()){
  msg.textContent =
    "Your registered full name is missing. Please update your account before bank verification.";
  return;
}        
         const { data: existingBank, error: bankLookupError } =
  await cliviaSupabase
    .from("bidder_bank_details")
    .select("auth_user_id, account_number")
    .eq("auth_user_id", user.id)
    .maybeSingle();

if(bankLookupError){
  msg.textContent = "Unable to check your bank registration. Please try again.";
  return;
}

if(existingBank){
  const registeredNumber =
    String(existingBank.account_number || "")
      .replace(/\s+/g, "")
      .toUpperCase();

  if(accountNumber.toUpperCase() !== registeredNumber){
    msg.textContent =
      "This number does not match your registered bank account.";
    return;
  }
}
  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "application/pdf": "pdf"
  }[file.type];

  const path = user.id + "/" +
    crypto.randomUUID() + "." + extension;

  msg.textContent = "Uploading securely...";

  const { error } = await cliviaSupabase.storage
    .from("bank-verification")
    .upload(path, file, {
      contentType: file.type,
      upsert: false
    });

  if(error){
    msg.textContent = "Upload failed: " + error.message;
    return;
  }
 if(!existingBank){        
const { error: bankSaveError } = await cliviaSupabase
  .from("bidder_bank_details")
  .insert({
    auth_user_id: user.id,
    account_number: accountNumber,
    default_number: null,
    bank_confirmed: false
  });

if(bankSaveError){
  console.error("Bank registration error:", bankSaveError);

  msg.textContent =
    "Bank registration failed. Error code: " +
    (bankSaveError.code || "unknown") +
    ". Bidding remains locked.";

  return;
}
 }      

  msg.textContent = "Recording bank verification request...";

  const { data: verificationData, error: verificationError } =
    await cliviaSupabase.functions.invoke(
      "submit-bank-verification",
      {
        body: {
          documentPath: path
        }
      }
    );

  if (verificationError) {
    console.error("Verification request error:", verificationError);
    msg.textContent =
      "Document uploaded, but verification request failed. Bidding remains locked.";
    return;
  }

  input.value = "";

  msg.textContent =
    verificationData?.message ||
    "Verification request submitted. Bidding remains locked.";
}

 async function showBankVerificationPopup(){

  const popup =
    document.getElementById("bankVerificationPopup");

  const accountOverlay =
    document.getElementById("cliviaAccountOverlay");

  if(!popup){
    alert("Bank verification window not found.");
    return;
  }

 // Bank verification access is checked against
// the authenticated Supabase user.
const { data: authData, error: authError } =
  await cliviaSupabase.auth.getUser();

const signedInUser = authData?.user;

if(authError || !signedInUser || !signedInUser.email_confirmed_at){
  alert("Please sign in to your verified account first.");
  showPage("register");
  return;
}

const selectedBidder = (state.bidders || []).find(
  b => b.id === state.selectedBidderId
);

if(!selectedBidder ||
   selectedBidder.authUserId !== signedInUser.id){
  alert("Please open your registered account first.");
  showPage("register");
  return;
}

  // Load the signed-in member's saved bank details
  const { data: savedBank, error: savedBankError } =
    await cliviaSupabase
      .from("bidder_bank_details")
      .select("account_number, bank_confirmed")
      .eq("auth_user_id", signedInUser.id)
      .maybeSingle();

  if(savedBankError){
    console.error("Unable to load bank details:", savedBankError);
  }

  const popupAccountInput =
    popup.querySelector('input[id="bankVerificationAccountNumber"]');

  if(popupAccountInput && savedBank?.account_number){
    popupAccountInput.value = savedBank.account_number;
  }

  if(savedBank?.bank_confirmed === true){
    alert("Your bank account is already verified.");
    return;
  }

  // Hide the account window temporarily
  if(accountOverlay){
    accountOverlay.style.display = "none";
  }

  // Show bank verification in front
  document.body.appendChild(popup);

  popup.style.setProperty("display", "block", "important");
  popup.style.setProperty("position", "fixed", "important");
  popup.style.setProperty("inset", "0", "important");
  popup.style.setProperty("z-index", "2147483647", "important");
}
   async function saveCliviaBankDetails(){
  const msg = document.getElementById("cliviaBankDetailsMsg");
  const accountInput = document.getElementById("cliviaBankAccountNumber");
  const defaultInput = document.getElementById("cliviaBankDefaultNumber");

  const accountNumber = accountInput.value.trim();
  const defaultNumber = defaultInput.value.trim();

  if(!accountNumber){
    msg.textContent = "Please enter your bank account or IBAN number.";
    return;
  }

  const { data: { user }, error: userError } =
    await cliviaSupabase.auth.getUser();

  if(userError || !user || !user.email_confirmed_at){
    msg.textContent =
      "Please confirm your email and sign in before submitting banking details.";
    return;
  }

  const { data: bidder, error: bidderError } =
    await cliviaSupabase
      .from("bidders")
      .select("id")
      .eq("auth_user_id", user.id)
      .eq("email_verified", true)
      .maybeSingle();

  if(bidderError || !bidder){
    msg.textContent = "Your verified bidder account could not be found.";
    return;
  }

  const { error } = await cliviaSupabase
    .from("bidder_bank_details")
    .insert({
      auth_user_id: user.id,
      account_number: accountNumber,
      default_number: defaultNumber || null
    });

  if(error){
    msg.textContent =
      error.code === "23505"
        ? "Banking details have already been submitted. Contact support to request a change."
        : "Unable to submit banking details. Please try again.";
    return;
  }

  accountInput.value = "";
  defaultInput.value = "";

  msg.textContent =
    "Banking details submitted successfully. Verification is still required before bidding.";
}   
async function sendBidderPasswordReset(){
  const email = prompt(
    "RESET PASSWORD\n\nEnter your registered email address:"
  );

  if(email === null) return;

  const registeredEmail = email.trim().toLowerCase();

  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registeredEmail)){
    alert("Please enter a valid email address.");
    return;
  }

  const { error } = await cliviaSupabase.auth.resetPasswordForEmail(
    registeredEmail,
    {
      redirectTo: location.hostname === "henniegetaway-hue.github.io"
        ? "https://henniegetaway-hue.github.io/what-a-auction-event/"
        : "https://whatauction.top/"
    }
  );

  if(error){
   alert("Password reset failed: " + error.message);
    return;
  }

  alert(
    "If this email address is registered, a password reset link will be sent."
  );
}
   
let bidderAccountUnlocked = false;
let bidderAccountLastActivity = 0;

const BIDDER_ACCOUNT_TIMEOUT = 20 * 60 * 1000;

function lockBidderAccount(){
  bidderAccountUnlocked = false;
  bidderAccountLastActivity = 0;
  
  const loginBox = document.getElementById("bidderLoginBox");

  if(loginBox){
    loginBox.style.display = "none";
  }

  const passwordFields = document.querySelectorAll(
    "#bidderLoginPassword, #bidderPassword, #bidderPasswordConfirm"
  );

  passwordFields.forEach(field => {
    field.value = "";
    field.type = "password";
  });
    

  const account = document.getElementById(
    "registeredBidderSection"
  );

  if(account){
    account.style.display = "none";
    account.classList.add("hidden");
  }

  const detailsBtn = document.getElementById(
    "accountDetailsBtn"
  );

  if(detailsBtn){
  detailsBtn.style.display = "none";
}

  const password = document.getElementById(
    "bidderLoginPassword"
  );

  if(password){
    password.value = "";
  }
}
const originalCliviaBranding = {
  name: "Clivia Dreamers Auction",
  tagline: "Rare • Exquisite • Timeless",
  logo: "new logo.png"
};

function restoreNormalCliviaBranding(){

  const name = document.getElementById("siteBrandName");
  const tagline = document.getElementById("siteBrandTagline");
  const logo = document.getElementById("siteLogo");

  if(name) name.textContent = originalCliviaBranding.name;
  if(tagline) tagline.textContent = originalCliviaBranding.tagline;

  if(logo){
    logo.src = originalCliviaBranding.logo;
    logo.alt = "Clivia Dreamers logo";
  }
}
function unlockBidderAccount(){
  bidderAccountUnlocked = true;
  bidderAccountLastActivity = Date.now();
}
let cliviaGroupSessionCheck = null;
async function cliviaVerifiedGroupUser(){
  if(cliviaGroupSessionCheck) return cliviaGroupSessionCheck;
  cliviaGroupSessionCheck=(async()=>{
    const mobile=matchMedia("(max-width: 768px)").matches;
    const attempts=mobile?6:3;
    for(let i=0;i<attempts;i++){
      const {data,error}=await cliviaSupabase.auth.getSession();
      if(error && error.name!=="AuthSessionMissingError") throw error;
      if(data?.session){
        const verified=await cliviaSupabase.auth.getUser();
        if(verified.error) throw verified.error;
        return verified.data?.user || null;
      }
      if(i<attempts-1) await new Promise(r=>setTimeout(r,500));
    }
    return null;
  })();
  try{return await cliviaGroupSessionCheck;}finally{cliviaGroupSessionCheck=null;}
}
async function cliviaGroupSignIn(groupId=null,auction=null){
  // Recheck after mobile navigation before showing a sign-in dialog.
  if(matchMedia("(max-width: 768px)").matches){
    try {
      const verified=await cliviaVerifiedGroupUser();
      if(verified){
        closeCliviaLoginPopup();
        if(groupId && auction) return openSharedCliviaGroupAuction(groupId,auction);
        if(groupId) return openSelectedCliviaGroup(groupId);
        return openMyCliviaGroups();
      }
    } catch(error){
      alert("Unable to verify your existing session. Please retry when connected.");
      return;
    }
  }
  window.cliviaResumeSellerLoadAfterSignIn=false;
  document.getElementById("bidderLoginBox")?.removeAttribute("data-seller-login-pending");
  window.cliviaResumeGroupAfterSignIn={groupId,auction};
  auctionOriginalShowPage("register");
  await showRegisteredBidder();
  const msg=document.getElementById("bidderLoginMessage");
  if(msg) msg.textContent="Sign in once in this browser to open your group. Your registered account is not lost.";
}
let cliviaGroupOverviewRequest=0;
async function refreshCliviaGroupAuctionOverview(){
  const group=Number(window.selectedCliviaGroupId);
  if(!group)return;
  const request=++cliviaGroupOverviewRequest;
  const blocks=[...document.querySelectorAll("#cliviaGroupAuctionBlocks [data-clivia-auction]")];
  for(const block of blocks){
    block.querySelector(".cliviaGroupScheduleForm").hidden=true;
    block.querySelector(".cliviaGroupAuctionDate").textContent="Loading date…";
    for(const square of block.querySelectorAll("[data-lot-position]"))square.style.background="#222";
  }
  const [lots,dates,auth,owner]=await Promise.all([
    cliviaSupabase.from("clivia_group_lots").select("auction_number,lot_position").eq("group_id",group),
    cliviaSupabase.from("clivia_group_auction_schedule").select("auction_number,starts_at").eq("group_id",group),
    cliviaSupabase.auth.getUser(),
    cliviaSupabase.from("clivia_groups").select("president_user_id").eq("id",group).maybeSingle()
  ]);
  if(request!==cliviaGroupOverviewRequest || Number(window.selectedCliviaGroupId)!==group)return;
  const occupied=new Set((lots.data||[]).map(lot=>lot.auction_number+":"+lot.lot_position));
  const startsByAuction=new Map((dates.data||[]).map(item=>[String(item.auction_number),item.starts_at]));
  const isPresident=Boolean(auth.data?.user?.id && auth.data.user.id===owner.data?.president_user_id);
  for(const block of blocks){
    const auction=block.dataset.cliviaAuction;
    for(const square of block.querySelectorAll("[data-lot-position]")){
      const used=occupied.has(auction+":"+square.dataset.lotPosition);
      square.style.background=used?"#9acd32":"#222";
      square.title="Lot "+square.dataset.lotPosition+(used?" · Saved":lots.error?" · Status unavailable":" · Empty");
    }
    const begins=startsByAuction.get(auction);
    const date=block.querySelector(".cliviaGroupAuctionDate");
    date.textContent=dates.error?"Date unavailable":begins?"Date: "+new Date(begins).toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"})+" SAST":"Date: To be set";
    const schedule=block.querySelector(".cliviaGroupScheduleForm");
    schedule.hidden=!isPresident;
    schedule.querySelector("input").value=begins?new Date(Date.parse(begins)+7200000).toISOString().slice(0,16):"";
  }
}

async function openSharedCliviaGroupAuction(groupId,auction){
  groupId=Number(groupId);
  auction=Number(auction);
  if(!Number.isSafeInteger(groupId)||groupId<1||!Number.isInteger(auction)||auction<1||auction>5)return;
  const user=await cliviaVerifiedGroupUser();
  if(!user){
    await cliviaGroupSignIn(groupId,auction);
    return;
  }
  if(!user.email_confirmed_at){alert("Please confirm your email to view this group auction.");return;}
  const [group,membership]=await Promise.all([
    cliviaSupabase.from("clivia_groups").select("id,group_name").eq("id",groupId)
      .eq("president_user_id",user.id).maybeSingle(),
    cliviaSupabase.from("clivia_group_members").select("status").eq("group_id",groupId)
      .eq("member_user_id",user.id).maybeSingle()
  ]);
  if(group.data){
    await openSelectedCliviaGroup(groupId);
    if(Number(window.selectedCliviaGroupId)!==groupId)return;
  }else{
    if(group.error||membership.error){alert("Unable to verify group access. Please try again.");return;}
    if(membership.data?.status!=="APPROVED"){
      const invite=new URL("/",location.origin);
      invite.searchParams.set("joinGroup",String(groupId));
      location.assign(invite.href);
      return;
    }
    restoreNormalCliviaBranding();
    document.getElementById("siteBrandName").textContent="CLIVIA GROUP AUCTION";
    window.selectedCliviaGroupId=groupId;
    window.selectedCliviaGroupName="";
  }
  return openGroupAuctionDisplay(auction,true);
}
async function openSelectedCliviaGroup(groupId, groupName){
  let user;
  try { user=await cliviaVerifiedGroupUser(); }
  catch(e){ alert("Unable to verify your session. Please try again: "+e.message); return; }
  if(!user){ await cliviaGroupSignIn(groupId); return; }
  if(!user.email_confirmed_at){ alert("Please confirm your email first."); return; }
  const authData={user};
  const { data: group, error } =
    await cliviaSupabase
      .from("clivia_groups")
      .select("id, group_name, logo_url, auction_access")
      .eq("id", groupId)
      .eq("president_user_id", authData.user.id)
      .maybeSingle();

  if(error || !group){
    alert("You are not authorised to manage this group.");
    return;
  }
  closeCliviaLoginPopup();
  window.cliviaResumeGroupAfterSignIn=null;
  auctionOriginalShowPage("sellerLoad");
  const groupUrl=new URL(location.href);
  groupUrl.searchParams.set("page","clivia-group");
  groupUrl.searchParams.set("group",String(group.id));
  groupUrl.searchParams.delete("joinGroup");
  if(groupUrl.href!==location.href) history.pushState({page:"clivia-group"},"",groupUrl);
// Remember the selected Clivia Group
window.selectedCliviaGroupId = group.id;
const inviteBox=document.getElementById("cliviaGroupInviteBox");
if(inviteBox)inviteBox.hidden=Number(group.id)===1;
void refreshCliviaGroupAuctionOverview().catch(console.error);
window.selectedCliviaGroupName = group.group_name;
  document.getElementById("sellerLoadGrid").style.display = "none";
  document.getElementById("groupAuctionPanel").style.display = "block";
  document.getElementById("cliviaCarryForwardFooter").style.display = "none";

  const groupNameField = document.getElementById("cliviaGroupName");

  if(groupNameField){
    groupNameField.value = group.group_name;
  }

  const brand = document.getElementById("siteBrandName");

  if(brand){
    brand.textContent = group.group_name;
  }

  const registration = document.getElementById("groupPresidentRegistration");
const management = document.getElementById("cliviaGroupManagement");
const title = document.getElementById("cliviaGroupManagementTitle");

if(registration) registration.style.display = "none";
document.getElementById("cliviaGroupPresidentDashboard").hidden=false;
  document.getElementById("cliviaRegistrationFeesAndRules").hidden=true;

if(management){
  management.style.display = "block";
}

bindExistingCliviaGroupLogo(group);
bindExistingCliviaGroupInfo(group);

if(title){
  title.textContent = "🌸 " + group.group_name;
  title.hidden = Number(group.id) === 1;
}

let groupChatButton =
  document.getElementById("openCliviaGroupChatBtn");

if(!groupChatButton){
  groupChatButton = document.createElement("button");
  groupChatButton.id = "openCliviaGroupChatBtn";
  groupChatButton.type = "button";

  title?.insertAdjacentElement("afterend", groupChatButton);
}

groupChatButton.textContent =
  "💬 OPEN " + group.group_name + " CHAT";

groupChatButton.onclick = function(){
  openCliviaGroupChat(group.id, group.group_name);
};

management?.scrollIntoView({
  behavior: "smooth",
  block: "start"
});
 // HANDOVER CLUB selected — MY GROUPS is active
const groupBtn = document.getElementById("groupCliviaLoadBtn");
const myGroupsBtn = document.getElementById("myCliviaGroupsBtn");
const normalBtn = document.getElementById("normalCliviaLoadBtn");

if(groupBtn){
  groupBtn.style.background = "#111";
  groupBtn.style.color = "#fff";
}

if(normalBtn){
  normalBtn.style.background = "#111";
  normalBtn.style.color = "#fff";
}

if(myGroupsBtn){
  myGroupsBtn.style.background = "#c0c0c0";
  myGroupsBtn.style.color = "#000";
}          
} 
  
function bindExistingCliviaGroupInfo(group){
  const form=document.getElementById("cliviaExistingGroupInfoForm");
  const name=form.elements.namedItem("groupName");
  const access=form.elements.namedItem("auctionAccess");
  const save=form.querySelector("button");
  const status=form.querySelector("[role=status]");
  name.value=group.group_name;
  access.value=group.auction_access;
  save.disabled=false;
  status.textContent="";
  form.onsubmit=async event=>{
    event.preventDefault();
    const nextName=name.value.trim();
    const nextAccess=access.value;
    const isCurrent=()=>String(window.selectedCliviaGroupId)===String(group.id);
    if(save.disabled||!isCurrent())return;
    if(!nextName||!["PUBLIC","PRIVATE"].includes(nextAccess)){
      status.textContent="Enter a group name and choose its auction access.";
      return;
    }
    if(nextAccess!==group.auction_access && !confirm("Change auction access to "+nextAccess.toLowerCase()+"?"))return;
    save.disabled=true;
    status.textContent="Saving group information…";
    try{
      const {data,error}=await cliviaSupabase.from("clivia_groups")
        .update({group_name:nextName,auction_access:nextAccess})
        .eq("id",group.id).eq("group_name",group.group_name).eq("auction_access",group.auction_access)
        .select("id").maybeSingle();
      if(error)throw error;
      if(!data)throw new Error("The group changed. Open it again before saving.");
      if(!isCurrent())return;
      await openSelectedCliviaGroup(group.id);
      if(isCurrent())status.textContent="Group information saved.";
    }catch(error){
      if(isCurrent())status.textContent=error.message || "Could not save group information.";
    }finally{
      if(isCurrent())save.disabled=false;
    }
  };
}

function bindExistingCliviaGroupLogo(group){
  const form=document.getElementById("cliviaExistingGroupLogoForm");
  const input=document.getElementById("cliviaExistingGroupLogoFile");
  const status=form.querySelector("[role=status]");
  const save=form.querySelector("button");
  const siteLogo=document.getElementById("siteLogo");
  if(group.logo_url){
    siteLogo.src=group.logo_url;
    siteLogo.alt=group.group_name+" logo";
  }
  input.value="";
  status.textContent="";
  save.disabled=false;
  form.onsubmit=async event=>{
    event.preventDefault();
    const file=input.files?.[0];
    const extensions={"image/png":"png","image/jpeg":"jpg","image/webp":"webp"};
    const ext=extensions[file?.type];
    if(save.disabled)return;
    if(!ext || file.size>2*1024*1024){
      status.textContent="Choose a PNG, JPG or WebP logo up to 2 MB.";
      return;
    }
    const isCurrent=()=>String(window.selectedCliviaGroupId)===String(group.id);
    if(!isCurrent())return;
    save.disabled=true;
    status.textContent="Saving logo…";
    try{
      const path=group.id+"/logo-"+crypto.randomUUID()+"."+ext;
      const logos=cliviaSupabase.storage.from("clivia-group-logos");
      const {error:uploadError}=await logos.upload(path,file,{contentType:file.type,upsert:false});
      if(uploadError)throw uploadError;
      const {error}=await cliviaSupabase.rpc("save_clivia_group_logo",{p_group_id:group.id,p_logo_path:path});
      if(error)throw error;
      if(!isCurrent())return;
      siteLogo.src=logos.getPublicUrl(path).data.publicUrl;
      siteLogo.alt=group.group_name+" logo";
      input.value="";
      status.textContent="Group logo saved.";
    }catch(error){
      if(isCurrent())status.textContent=error.message || "Could not save the group logo.";
    }finally{
      if(isCurrent())save.disabled=false;
    }
  };
}

async function openCliviaGroupChat(groupId, groupName){

  let panel = document.getElementById("cliviaPrivateGroupChat");

  if(!panel){
    panel = document.createElement("div");
    panel.id = "cliviaPrivateGroupChat";
    panel.style.cssText =
      "background:#fff;color:#000;padding:15px;" +
      "border:2px solid #9acd32;border-radius:10px;" +
      "margin:15px 0;";

    panel.innerHTML = `
      <h3 id="privateGroupChatTitle"></h3>
      <div id="privateGroupChatMessages"
        style="height:250px;overflow-y:auto;
        border:1px solid #ccc;padding:10px;margin-bottom:12px;">
      </div>
      <textarea id="privateGroupChatInput"
        maxlength="2000"
        placeholder="Type your group message..."
        style="width:100%;min-height:80px;"></textarea>
      <button type="button" class="goldBtn"
        id="privateGroupChatSendBtn">
        SEND MESSAGE
      </button>
    `;

    document.getElementById("cliviaGroupManagement")
      ?.appendChild(panel);
  }

  document.getElementById("privateGroupChatTitle")
    .textContent = "💬 " + groupName + " — PRIVATE CHAT";

document.getElementById("privateGroupChatTitle")
  .style.setProperty("color", "#000000", "important");

  document.getElementById("privateGroupChatMessages")
    .textContent = "Loading messages...";

  document.getElementById("privateGroupChatSendBtn")
    .onclick = () => sendCliviaGroupChatMessage(groupId);

  panel.style.display = "block";
  panel.scrollIntoView({behavior:"smooth",block:"start"});

  await loadCliviaGroupChatMessages(groupId);
}
   
async function sendCliviaGroupChatMessage(groupId){

  const input = document.getElementById("privateGroupChatInput");
  const button = document.getElementById("privateGroupChatSendBtn");
  const message = input?.value.trim();

  if(!message){
    alert("Please type a message first.");
    return;
  }

  if(button) button.disabled = true;

  try {
    const { data: authData, error: authError } =
      await cliviaSupabase.auth.getUser();

    if(authError || !authData?.user){
      alert("Please sign in first.");
      return;
    }

    const { error } = await cliviaSupabase
      .from("clivia_group_chat_messages")
      .insert({
        group_id: groupId,
        auth_user_id: authData.user.id,
        message_text: message
      });

    if(error){
      alert("Message not sent: " + error.message);
      return;
    }

    input.value = "";
    await loadCliviaGroupChatMessages(groupId);

  } catch(error){
    console.error("Group chat send error:", error);
    alert("Unable to send message.");
  } finally {
    if(button) button.disabled = false;
  }
}
 
async function loadCliviaGroupChatMessages(groupId){

  const box = document.getElementById(
    "privateGroupChatMessages"
  );

  if(!box) return;

  const { data, error } = await cliviaSupabase
    .from("clivia_group_chat_messages")
    .select("id, auth_user_id, message_text, created_at")
    .eq("group_id", groupId)
    .order("created_at", { ascending: true })
    .limit(200);

  if(error){
    box.textContent = "Unable to load messages: " + error.message;
    return;
  }

  box.replaceChildren();

  if(!data || data.length === 0){
    box.textContent = "No messages yet. Start the conversation!";
    return;
  }

  const { data: authData } =
    await cliviaSupabase.auth.getUser();

  const currentUserId = authData?.user?.id;

  for(const message of data){

    const item = document.createElement("div");

    item.style.cssText =
      "padding:10px;margin:8px 0;" +
      "background:#FFF3E2;border-radius:8px;";

    const sender = document.createElement("strong");

    sender.textContent =
      message.auth_user_id === currentUserId
        ? "YOU"
        : "GROUP MEMBER";

    const body = document.createElement("div");
    body.textContent = message.message_text;

    const time = document.createElement("small");
    time.textContent = new Date(
      message.created_at
    ).toLocaleString();

    item.append(sender, body, time);
    box.appendChild(item);
  }

  box.scrollTop = box.scrollHeight;
}

    async function requestToJoinCliviaGroup(){

  const groupId = getInvitedCliviaGroupId();

  if(!groupId){
    alert("No Group invitation link found.");
    return;
  }

  const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  const user = authData?.user;

  if(authError || !user || !user.email_confirmed_at){
    alert(
      "Please sign in to your verified Clivia Dreamers account first."
    );
    return;
  }

const warning = document.getElementById("bankNumberMismatchWarning");

const { data: savedBank, error: bankError } =
  await cliviaSupabase
    .from("bidder_bank_details")
    .select("account_number")
    .eq("auth_user_id", user.id)
    .maybeSingle();

if(bankError){
  msg.textContent = "Unable to check your registered bank details.";
  return;
}

const registeredNumber = String(
  savedBank?.account_number || ""
).replace(/\s+/g, "").toUpperCase();

if(!registeredNumber ||
   accountNumber.toUpperCase() !== registeredNumber){

  if(warning) warning.style.display = "block";
  msg.textContent = "";
  return;
}

if(warning) warning.style.display = "none";

  const { data: existing, error: checkError } =
    await cliviaSupabase
      .from("clivia_group_members")
      .select("status")
      .eq("group_id", groupId)
      .eq("member_user_id", user.id)
      .maybeSingle();

  if(checkError){
    alert("Unable to check membership: " + checkError.message);
    return;
  }

  if(existing){
    alert("Your membership status is: " + existing.status);
    return;
  }

  const { error } =
    await cliviaSupabase
      .from("clivia_group_members")
      .insert({
        group_id: groupId,
        member_user_id: user.id,
        status: "PENDING",
        can_load_plants: false,
        can_bid: false
      });

  if(error){
    alert("Membership request failed: " + error.message);
    return;
  }

  alert(
    "Your request to join this Clivia Group has been submitted.\n\n" +
    "The Group President must approve your membership."
  );
}  
      

async function showCliviaGroupJoinButton(){

  const groupId = getInvitedCliviaGroupId();
  if(!groupId) return;

  let button = document.getElementById("cliviaGroupJoinButton");

  if(!button){
    button = document.createElement("button");
    button.id = "cliviaGroupJoinButton";
    button.type = "button";
    button.className = "goldBtn";

    button.style.cssText =
      "display:block;margin:20px auto;padding:15px;max-width:95%;";

    document.body.prepend(button);
  }

  button.style.display = "none";

  const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  if(authError || !authData?.user){
    button.textContent = "🌿 SIGN IN TO REQUEST GROUP MEMBERSHIP";
    button.onclick = () => alert(
      "Please sign in or register first, then reopen your invitation link."
    );
    button.style.display = "block";
    return;
  }

  const userId = authData.user.id;

  const { data: membership, error } =
    await cliviaSupabase
      .from("clivia_group_members")
      .select("status")
      .eq("group_id", groupId)
      .eq("member_user_id", userId)
      .maybeSingle();

  if(error){
    console.error("Membership check failed:", error);
    return;
  }

  if(membership?.status === "APPROVED"){
    button.remove();
    return;
  }

  if(membership?.status === "PENDING"){
    button.textContent = "⏳ WAITING FOR GROUP APPROVAL";
    button.onclick = () => alert(
      "Your membership request is waiting for the Group President."
    );
  } else if(membership?.status === "BLOCKED"){
    button.remove();
    return;
  } else {
    button.textContent = "🌿 REQUEST TO JOIN CLIVIA GROUP";
    button.onclick = requestToJoinCliviaGroup;
  }

  button.style.display = "block";
}


window.addEventListener("DOMContentLoaded", showCliviaGroupJoinButton);

     function getInvitedCliviaGroupId(){

  const params = new URLSearchParams(window.location.search);
  const groupId = params.get("joinGroup");

  if(!groupId) return null;

  return groupId;
} 
  async function shareCliviaGroupWhatsApp(){

  const groupId = window.selectedCliviaGroupId;
  const groupName = window.selectedCliviaGroupName;

  if(!groupId || !groupName){
    alert("Please select your registered Clivia Group first.");
    return;
  }

  const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  if(authError || !authData?.user){
    alert("Please sign in first.");
    return;
  }

  const userId = authData.user.id;

  const { data: group, error: groupError } =
    await cliviaSupabase
      .from("clivia_groups")
      .select("president_user_id")
      .eq("id", groupId)
      .single();

  if(groupError || !group){
    alert("Unable to verify Group access.");
    return;
  }

  if(group.president_user_id !== userId){

    const { data: membership, error: memberError } =
      await cliviaSupabase
        .from("clivia_group_members")
        .select("status, can_load_plants")
        .eq("group_id", groupId)
        .eq("member_user_id", userId)
        .maybeSingle();

    if(
      memberError ||
      !membership ||
      membership.status !== "APPROVED" ||
      membership.can_load_plants !== true
    ){
      alert("You are not authorised to load plants for this Group.");
      return;
    }
  }

  const joinLink = new URL(window.location.href);
  joinLink.search = "";
  joinLink.hash = "";
  joinLink.searchParams.set("joinGroup", groupId);

  const message =
    "🌸 YOU ARE INVITED!\n\n" +
    "Join our Clivia Group: " + groupName +
    "\n\nOpen this link:\n" +
    joinLink.toString() +
    "\n\nPlease register or sign in to Clivia Dreamers to request membership.";

  window.open(
    "https://wa.me/?text=" + encodeURIComponent(message),
    "_blank",
    "noopener,noreferrer"
  );
}   

async function loadCliviaGroupInternationalSetting(){

  const groupId = window.selectedCliviaGroupId;
  const toggle = document.getElementById(
    "cliviaGroupInternationalToggle"
  );
  const status = document.getElementById(
    "cliviaGroupInternationalStatus"
  );

  if(!toggle || !status) return;

  toggle.disabled = true;
  toggle.value = "NO";
  status.textContent = "Checking Group President permissions...";

  if(!groupId){
    status.textContent = "Please select your Group first.";
    return;
  }

  const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  if(authError || !authData?.user){
    status.textContent = "Please sign in first.";
    return;
  }

  const userId = authData.user.id;

  const { data: group, error } =
    await cliviaSupabase
      .from("clivia_groups")
      .select("id, president_user_id, international_bidding")
      .eq("id", groupId)
      .maybeSingle();

  if(error || !group){
    status.textContent = "Unable to load Group settings.";
    return;
  }

  if(String(window.selectedCliviaGroupId) !== String(group.id)){
    status.textContent = "Group selection changed. Please reopen.";
    return;
  }

  const enabled = group.international_bidding === true;
  toggle.value = enabled ? "YES" : "NO";

  if(group.president_user_id !== userId){
    status.textContent = "Only the Group President may change this setting.";
    return;
  }

  toggle.disabled = false;
  status.textContent = enabled
    ? "International membership applications allowed."
    : "International bidding is OFF.";

  toggle.onchange = async function(){

    const newValue = toggle.value === "YES";
    const oldValue = !newValue;

    toggle.disabled = true;

    const approved = confirm(
      newValue
        ? "Allow international membership applications for this Group?\n\nEach international member must still be approved individually.\n\nThis does NOT activate bidding."
        : "Turn OFF international bidding for this Group?\n\nThis will prevent international bidding permission for this Group."
    );

    if(!approved){
      toggle.value = oldValue ? "YES" : "NO";
      toggle.disabled = false;
      return;
    }

    status.textContent = "Saving Group setting...";

    const { data: saved, error: saveError } =
      await cliviaSupabase
        .from("clivia_groups")
        .update({
          international_bidding: newValue
        })
        .eq("id", group.id)
        .eq("president_user_id", userId)
        .select("id, international_bidding")
        .maybeSingle();

    if(saveError || !saved){
      alert("Setting could not be saved.");
    } else {
      alert("International bidding setting saved.");
    }

    await loadCliviaGroupInternationalSetting();
  };
}

async function loadCliviaGroupMembers(){

  const groupId = window.selectedCliviaGroupId;
  const list = document.getElementById("cliviaGroupMembersList");

  if(!groupId || !list) return;

list.textContent = "Checking Group President access...";

const { data: authData, error: authError } =
  await cliviaSupabase.auth.getUser();

if(authError || !authData?.user){
  list.textContent = "Please sign in first.";
  return;
}

const { data: presidentGroup, error: presidentError } =
  await cliviaSupabase
    .from("clivia_groups")
    .select("id")
    .eq("id", groupId)
    .eq("president_user_id", authData.user.id)
    .maybeSingle();

if(presidentError || !presidentGroup){
  list.textContent =
    "Only the Group President may manage membership requests.";
  return;
}

list.textContent = "Loading group members...";

  const { data, error } = await cliviaSupabase
    .from("clivia_group_members")
    .select("id, status")
    .eq("group_id", groupId)
    .order("created_at", { ascending: true });

  if(error){
    list.textContent = "Error: " + error.message;
    return;
  }

  list.replaceChildren();

  if(!data || data.length === 0){
    list.textContent = "No membership requests yet.";
    return;
  }

  data.forEach((member,index) => {

    const card = document.createElement("div");
    card.style.cssText =
      "padding:12px;margin:10px 0;border:1px solid #9acd32;border-radius:8px;";

    const details = document.createElement("p");
    details.textContent =
      "Member " + (index+1) +
      " | Status: " + member.status;

    card.appendChild(details);

    if(member.status === "PENDING"){

      const button = document.createElement("button");
      button.className = "goldBtn";
      button.textContent = "APPROVE MEMBER";

      button.onclick = () =>
        approveCliviaGroupMember(member.id);

      card.appendChild(button);
    }

    list.appendChild(card);
  });
}

async function approveCliviaGroupMember(memberId){

  if(!window.selectedCliviaGroupId){
    alert("Please select your Clivia Group first.");
    return;
  }

  if(!confirm("Approve this member for your Clivia Group?")){
    return;
  }

  const { error } = await cliviaSupabase.rpc(
    "approve_clivia_group_member",
    { p_member_id: memberId }
  );

  if(error){
    alert("Approval failed: " + error.message);
    return;
  }

  alert("Group member approved successfully!");

  await loadCliviaGroupMembers();
}
      
  function openCliviaGroupMembers(){

  const groupId = window.selectedCliviaGroupId;
  const groupName = window.selectedCliviaGroupName;

  if(!groupId){
    alert("Please select your registered Clivia Group first.");
    return;
  }

  const panel = document.getElementById("cliviaGroupMembersPanel");
  const title = document.getElementById("groupMembersGroupName");

  if(!panel || !title){
    alert("Group Members panel not found.");
    return;
  }

  title.textContent = "🌸 " + groupName;

  panel.style.display = "block";
loadCliviaGroupInternationalSetting();        
loadCliviaGroupMembers();
        
  panel.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}
   async function openMyCliviaGroups(){

  const button = document.getElementById("myCliviaGroupsBtn");

  let dropdown = document.getElementById("myCliviaGroupsDropdown");

  if(dropdown){
  dropdown.remove();

  button.style.background = "#111";
  button.style.color = "#fff";

  return;
}

  let user;
  try { user=await cliviaVerifiedGroupUser(); }
  catch(e){ alert("Unable to verify your session. Please try again: "+e.message); return; }
  if(!user){ await cliviaGroupSignIn(); return; }
  if(!user.email_confirmed_at){ alert("Please confirm your email first."); return; }
  const authData={user};

  const { data: groups, error } =
    await cliviaSupabase
      .from("clivia_groups")
      .select("id, group_name")
      .eq("president_user_id", authData.user.id)
      .order("group_name");

  if(error){
    alert("Unable to load your groups: " + error.message);
    return;
  }

  if(matchMedia("(max-width: 768px)").matches && groups?.length === 1){
    return openSelectedCliviaGroup(groups[0].id);
  }
  // Offer a choice when there are multiple groups.
  dropdown = document.createElement("div");
  dropdown.id = "myCliviaGroupsDropdown";

 dropdown.style.cssText = `
  background:#111;
  border:2px solid #ffd700;
  border-radius:8px;
  padding:6px;
  margin-top:5px;
  width:190px;
  max-width:90vw;
  box-sizing:border-box;
  position:absolute;
  top:100%;
  right:0;
  margin-left:0;
  margin-right:0;
  z-index:1000;
`;

  if(!groups?.length){
    dropdown.textContent = "No registered groups found.";
    dropdown.style.color = "#fff";
  } else {

    groups.forEach(group => {

      const item = document.createElement("button");

      item.type = "button";
      item.className = "goldBtn";
      item.textContent = "🌸 " + group.group_name;

      item.style.cssText = `
        display:block;
        width:100%;
        margin:5px 0;
        text-align:left;
      `;

     item.onclick = (event) => {
  event.stopPropagation();
  dropdown.remove();

  button.style.background = "#111";
  button.style.color = "#fff";

  openSelectedCliviaGroup(group.id, group.group_name);
};

      dropdown.appendChild(item);

    });
  }

  button.style.position = "relative";
let anchor = button.parentElement;
if (!anchor.classList.contains("myGroupsAnchor")) {
  anchor = document.createElement("div");
  anchor.className = "myGroupsAnchor";
  anchor.style.cssText = "position:relative;display:inline-flex;align-self:center;flex:0 0 auto;max-width:100%;";
  button.before(anchor);
  anchor.appendChild(button);
}
anchor.appendChild(dropdown);
button.style.background = "#c0c0c0";
button.style.color = "#000";   
 document.getElementById("normalCliviaLoadBtn").style.background = "#111";
document.getElementById("normalCliviaLoadBtn").style.color = "#fff";        
}   
function openNormalCliviaLoading(){
  // Leaving registration must close any stale sign-in dialog, not sign out.
  closeCliviaLoginPopup();
  window.cliviaResumeSellerLoadAfterSignIn=false;
  window.cliviaResumeGroupAfterSignIn=null;
  document.getElementById("bidderLoginBox")?.removeAttribute("data-seller-login-pending");
  restoreCliviaAccountOverlay();
  showPage("sellerLoad");
  restoreNormalCliviaBranding();
  document.getElementById("myCliviaGroupsDropdown")?.remove();
  document.getElementById("sellerLoadGrid").style.display="grid";
  document.getElementById("groupAuctionPanel").style.display="none";
  document.getElementById("cliviaGroupManagement").style.display="none";
  document.getElementById("cliviaCarryForwardFooter").style.display="block";
  for(const id of ["normalCliviaLoadBtn","groupCliviaLoadBtn","myCliviaGroupsBtn"]){
    const b=document.getElementById(id); b.style.background=id==="normalCliviaLoadBtn"?"#c0c0c0":"#111"; b.style.color=id==="normalCliviaLoadBtn"?"#000":"#fff";
  }
}
function openCliviaGroupRegistration(){
  auctionOriginalShowPage("sellerLoad");
  auctionRouteUpdate("clivia-group-register");
  document.getElementById("myCliviaGroupsDropdown")?.remove();
  document.getElementById("sellerLoadGrid").style.display="none";
  document.getElementById("groupAuctionPanel").style.display="block";
  document.getElementById("groupPresidentRegistration").style.display="block";
  document.getElementById("cliviaGroupPresidentDashboard").hidden=true;
  document.getElementById("cliviaRegistrationFeesAndRules").hidden=false;
  document.getElementById("cliviaGroupManagement").style.display="none";
  document.getElementById("cliviaCarryForwardFooter").style.display="none";
  document.getElementById("siteBrandName").textContent="CLIVIA GROUP AUCTIONS";
  for(const id of ["normalCliviaLoadBtn","groupCliviaLoadBtn","myCliviaGroupsBtn"]){
    const b=document.getElementById(id); b.style.background=id==="groupCliviaLoadBtn"?"#c0c0c0":"#111"; b.style.color=id==="groupCliviaLoadBtn"?"#000":"#fff";
  }
  void checkCliviaGroupPresident();
  requestAnimationFrame(()=>document.getElementById("groupPresidentRegistration").scrollIntoView({block:"start",behavior:"auto"}));
}
async function checkCliviaGroupPresident(){

  const status = document.getElementById(
    "cliviaGroupPresidentStatus"
  );

  if(!status) return;

  status.textContent = "Checking President account...";

  try {
    const user = await cliviaVerifiedGroupUser();

   if(!user || !user.email_confirmed_at){

      status.textContent =
        "🔒 Please sign in to your verified Clivia Dreamers account first.";
      return;
    }

    await refreshBidderSelect();

    const bidder = (state.bidders || []).find(
      b => b.authUserId === user.id
    );

    if(!bidder){
      status.textContent =
        "🔒 Registered account not found.";
      return;
    }

    status.textContent =
      "✅ Group President account verified: " +
      (bidder.name || user.email);

  } catch(error){
    console.error("Group President check:", error);

    status.textContent =
      "Unable to verify President account.";
  }
}
 async function verifyCliviaGroupRegistration(){

  const { data, error } =
    await cliviaSupabase.auth.getUser();

  const user = data?.user;

if(error || !user || !user.email_confirmed_at){

    alert(
      "Please sign in to your verified Clivia Dreamers account first."
    );

    return false;
  }

  const { data: bidder, error: bidderError } =
    await cliviaSupabase
      .from("bidders")
      .select("auth_user_id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

  if(bidderError || !bidder){
    alert("Registered Clivia Dreamers account not found.");
    return false;
  }

  return true;
}    
async function registerCliviaGroup(){
  const registerButton =
    document.getElementById("cliviaGroupRegisterButton");

  if(registerButton?.dataset.processing === "yes"){
    return;
  }
  const verified = await verifyCliviaGroupRegistration();

  if(!verified) return;

    const groupName =
    document.getElementById("cliviaGroupName")?.value.trim();

  const subscription =
    document.getElementById("cliviaGroupSubscription")?.value;

  const auctionAccess =
    document.getElementById("cliviaGroupVisibility")?.value;

  const international =
    document.getElementById("cliviaGroupInternational")?.value;

  if(!groupName || !subscription || !auctionAccess){
    alert("Please complete all required Group registration fields.");
    return;
  }

   const { data: authData, error: authError } =
    await cliviaSupabase.auth.getUser();

  if(authError || !authData?.user){
    alert("Please sign in again.");
    return;
  }
const logoFile =   
  document.getElementById("cliviaGroupLogo")?.files[0];
      
if(!logoFile){
  alert("Please select your Club Logo before registering.");
  return;
}
      
if(logoFile){
  if(
    !["image/png", "image/jpeg", "image/webp"].includes(logoFile.type)
    || logoFile.size > 2 * 1024 * 1024
  ){
    alert("Club logo must be PNG, JPG or WebP, maximum 2 MB.");
    return;
  }
}
      if(registerButton){
    registerButton.dataset.processing = "yes";
  }
    try {  
      const { data: existingGroups, error: checkError } =
    await cliviaSupabase
      .from("clivia_groups")
      .select("id, group_name, logo_url")
      .eq("president_user_id", authData.user.id)
      .ilike("group_name", groupName)
      .limit(1);

  if(checkError){
    alert("Unable to check existing club registrations: " + checkError.message);
    return;
  }

if(existingGroups?.length){
  const existingClub = existingGroups[0];

  if(existingClub.logo_url){
    alert(
      "This club is already registered successfully.\n\n" +
      existingClub.group_name
    );
    return;
  }

  const extension =
    logoFile.type === "image/png" ? "png" :
    logoFile.type === "image/webp" ? "webp" : "jpg";

  const logoPath =
    existingClub.id + "/logo-" + Date.now() + "." + extension;

  const { error: uploadError } =
    await cliviaSupabase.storage
      .from("clivia-group-logos")
      .upload(logoPath, logoFile, {
        contentType: logoFile.type,
        upsert: false
      });

  if(uploadError){
    alert("Logo upload failed: " + uploadError.message);
    return;
  }

  const { error: saveLogoError } =
    await cliviaSupabase.rpc("save_clivia_group_logo", {
      p_group_id: existingClub.id,
      p_logo_path: logoPath
    });

  if(saveLogoError){
    alert(
      "Logo uploaded, but saving its address failed: " +
      saveLogoError.message +
      "\nPlease try again. Do not register another club."
    );
    return;
  }

  alert("Club logo saved successfully: " + existingClub.group_name);
  return;
}

  const { data, error } = await cliviaSupabase
    .from("clivia_groups")
    .insert({
      group_name: groupName,
      president_user_id: authData.user.id,
      subscription_plan: subscription,
      auction_access: auctionAccess,
      international_bidding: international === "YES"
    })
    .select("id, group_name")
    .single();
  if(error){
    alert("Group registration failed: " + error.message);
    return;
      }
      
      if(logoFile){
    const extension =
      logoFile.type === "image/png" ? "png" :
      logoFile.type === "image/webp" ? "webp" : "jpg";

    const logoPath =
      data.id + "/logo-" + Date.now() + "." + extension;

    const { error: uploadError } =
      await cliviaSupabase.storage
        .from("clivia-group-logos")
        .upload(logoPath, logoFile, {
          contentType: logoFile.type,
          upsert: false
        });

    if(uploadError){
      alert(
        "Club record created, but logo upload failed: " +
        uploadError.message +
        "\nDo not register the club again."
      );
      return;
    }

    const { data: logoData } =
      cliviaSupabase.storage
        .from("clivia-group-logos")
        .getPublicUrl(logoPath);

       const { error: saveLogoError } =
      await cliviaSupabase.rpc("save_clivia_group_logo", {
        p_group_id: data.id,
        p_logo_path: logoPath
      });

    if(saveLogoError){
      alert(
        "Club record created, but saving the logo address failed: " +
        saveLogoError.message +
        "\nDo not register the club again."
      );
      return;
    }
  }    

   alert("Group registered successfully: " + data.group_name);
          
    await openSelectedCliviaGroup(data.id, data.group_name);      

    } catch(error) {
    console.error("Clivia Group registration error:", error);

    alert(
      "A connection or registration error occurred.\n\n" +
      "Please try again. If the club was already created, " +
      "the system will check its existing registration."
    );

  } finally {
    if(registerButton){
      registerButton.dataset.processing = "no";
    }
  }
}
["click", "keydown", "input", "scroll"].forEach(eventName => {
  document.addEventListener(eventName, () => {
    if(bidderAccountUnlocked){
      bidderAccountLastActivity = Date.now();
    }
  });
});

setInterval(() => {
  if(
    bidderAccountUnlocked &&
    Date.now() - bidderAccountLastActivity >=
      BIDDER_ACCOUNT_TIMEOUT
  ){
    lockBidderAccount();
    alert(
      "Your account has been locked after " +
      "20 minutes of inactivity.\n\n" +
      "Please enter your password again."
    );
  }
}, 30000);

let cliviaPrebidLotAfterSignIn = null;
let cliviaReturnToChatAfterSignIn = false;
async function showCliviaPrebidSignIn(lotId){
  window.cliviaResumeSellerLoadAfterSignIn = false;
  window.cliviaResumeGroupAfterSignIn = null;
  cliviaPrebidLotAfterSignIn = lotId;
  auctionOriginalShowPage("register");
  await showRegisteredBidder();
}

async function signInCliviaBidder(){

  const signInButton = document.querySelector('#bidderLoginBox button[onclick="signInCliviaBidder()"]');
  if(signInButton?.disabled) return;
  if(signInButton) signInButton.disabled = true;
  try {
  const password =
    document.getElementById("bidderLoginPassword")?.value || "";

  const msg =
    document.getElementById("bidderLoginMessage");

  if(!password){
    if(msg) msg.textContent = "Please enter your password.";
    return;
  }
  if(msg) msg.textContent = "Checking your Clivia Dreamers account…";

  
const emailField = document.getElementById("bidderLoginEmail");
let email = (emailField?.value || localStorage.getItem("cliviaRememberedEmail") || "")
  .trim().toLowerCase();
if(!email){
  const sessionResult = await cliviaSupabase.auth.getSession();
  email = (sessionResult.data?.session?.user?.email || "").trim().toLowerCase();
  if(emailField && email) emailField.value = email;
}

if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
  if(msg) msg.textContent = "Enter your registered email address above, then sign in.";
  document.getElementById("bidderLoginEmail")?.focus();
  return;
}

  const { data: loginData, error: loginError } =
    await cliviaSupabase.auth.signInWithPassword({
      email: email,
      password: password
    });

  document.getElementById("bidderLoginPassword").value = "";

  if(loginError || !loginData?.user){
    if(msg){
      msg.textContent =
       loginError?.message || "Login failed. Please try again.";
    }
    return;
  }

  if(!loginData.user.email_confirmed_at){
    if(msg) msg.textContent = "Please confirm your email first.";
    return;
  }

  if(await waResumeRegistration({explicit:true,signInUser:loginData.user}))return;
  if(cliviaReturnToChatAfterSignIn){
    closeCliviaLoginPopup();
    showPage("cliviaChat");
    document.getElementById("cliviaChatText")?.focus();
    return;
  }

  if(msg) msg.textContent = "Signed in. Checking your registered member record…";
  await refreshBidderSelect();

  const bidder = (state.bidders || []).find(
    b => b.authUserId === loginData.user.id
  );

  if(!bidder){
    if(cliviaPrebidLotAfterSignIn !== null){
      if(msg) msg.textContent = "Signed in. A linked Clivia bidder registration is required to pre-bid.";
      return;
    }
    // Authentication succeeded. Do not turn a missing bidder profile into a failed sign-in.
    // Seller loading is authorized independently using the authenticated seller row.
    if(msg) msg.textContent = "Signed in. Bidder profile not linked; seller loading can still be checked.";
    try { localStorage.setItem("cliviaRememberedEmail", loginData.user.email.toLowerCase()); } catch(e) {}
    unlockBidderAccount();
    document.getElementById("bidderLoginBox").classList.remove("cliviaAccountPopupOpen");
    document.getElementById("bidderLoginBox").style.display = "none";
    await updateRegistrationAccountButtons();
    if(window.cliviaResumeGroupAfterSignIn){
  const pending=window.cliviaResumeGroupAfterSignIn;
  window.cliviaResumeGroupAfterSignIn=null;
  closeCliviaLoginPopup();
  auctionOriginalShowPage("sellerLoad");
  if(pending.auction) await openSharedCliviaGroupAuction(pending.groupId,pending.auction);
  else if(pending.groupId) await openSelectedCliviaGroup(pending.groupId);
  else { document.getElementById("myCliviaGroupsDropdown")?.remove(); await openMyCliviaGroups(); }
  return;
}
if(window.cliviaResumeSellerLoadAfterSignIn){
      const {space}=window.cliviaResumeSellerLoadAfterSignIn;
      window.cliviaResumeSellerLoadAfterSignIn=false;
      document.getElementById("bidderLoginBox")?.removeAttribute("data-seller-login-pending");
      await openSellerSpaces(space);
    }
    return;
  }

  state.selectedBidderId = bidder.id;
save();

unlockBidderAccount();

await checkCliviaGroupPresident();
 // Show the verified member's account information
const memberInfo =
  document.getElementById("registeredBidderInfo");

if(memberInfo){
  memberInfo.textContent =
    "ACCOUNT OPEN — " + (bidder.fullName || bidder.name || loginData.user.email);
}

// Show bank verification only after password login
const bankBox =
  document.getElementById("cliviaBankDetailsBox");

if(bankBox){
  bankBox.style.display = "block";
}     
  
localStorage.setItem(
  "cliviaRememberedEmail",
  loginData.user.email.toLowerCase()
);

const newAccountButton =
  document.getElementById("newBidderBtn");

if(newAccountButton){
  newAccountButton.style.display = "none";
}
    

  const account =
    document.getElementById("registeredBidderSection");

  if(account){
    account.style.display = "block";
    account.classList.remove("hidden");
  }

  const registration =
    document.getElementById("newBidderRegistration");

  if(registration) registration.style.display = "none";

  const loginBox =
    document.getElementById("bidderLoginBox");

 const prebidLotId = cliviaPrebidLotAfterSignIn;
 closeCliviaLoginPopup();

await updateRegistrationAccountButtons();

if(prebidLotId !== null){
  showPage("live");
  requestAnimationFrame(() => document.getElementById("lot-" + prebidLotId)?.scrollIntoView({block:"center"}));
  return;
}

if(window.cliviaResumeGroupAfterSignIn){
  const pending=window.cliviaResumeGroupAfterSignIn;
  window.cliviaResumeGroupAfterSignIn=null;
  auctionOriginalShowPage("sellerLoad");
  if(pending.auction) await openSharedCliviaGroupAuction(pending.groupId,pending.auction);
  else if(pending.groupId) await openSelectedCliviaGroup(pending.groupId);
  else { document.getElementById("myCliviaGroupsDropdown")?.remove(); await openMyCliviaGroups(); }
  return;
}

if(window.cliviaResumeSellerLoadAfterSignIn){
  const {space}=window.cliviaResumeSellerLoadAfterSignIn;
  window.cliviaResumeSellerLoadAfterSignIn=false;
  document.getElementById("bidderLoginBox")?.removeAttribute("data-seller-login-pending");
  await openSellerSpaces(space);
  return;
}

if(msg) msg.textContent = "Signed in successfully to Clivia Dreamers.";

  account?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
} catch (error) {
    console.error("Clivia mobile sign-in failed:", error);
    if(msg) msg.textContent = "Sign-in could not finish: " + (error?.message || "connection error");
  } finally {
    if(signInButton) signInButton.disabled = false;
  }
}

function closeCliviaLoginPopup(){
  cliviaPrebidLotAfterSignIn = null;
  cliviaReturnToChatAfterSignIn = false;
  const box=document.getElementById("bidderLoginBox");
  if(box){box.classList.remove("cliviaAccountPopupOpen");box.style.display="none";}
  const password=document.getElementById("bidderLoginPassword");
  if(password) password.value="";
}
async function showRegisteredBidder(){
  waRememberRegistrationDestination();
  restoreCliviaAccountOverlay();

  const loginBox =
    document.getElementById("bidderLoginBox");

  const registrationForm =
    document.getElementById("newBidderRegistration");

  const forgotChoiceRow =
    document.getElementById("bidderForgotChoiceRow");

  const forgotPasswordBox =
    document.getElementById("bidderForgotPasswordBox");

  if(registrationForm){
    registrationForm.style.display = "none";
  }

  if(forgotChoiceRow){
    forgotChoiceRow.style.display = "block";
  }

  if(forgotPasswordBox){
    forgotPasswordBox.style.display = "none";
  }

  if(loginBox){
    loginBox.classList.add("cliviaAccountPopupOpen");
    loginBox.style.display = "block";
    // Account-button refreshes may finish asynchronously; keep sign-in visible
    // while the seller's original LOAD HERE action is pending.
    if (window.cliviaResumeSellerLoadAfterSignIn) {
      loginBox.setAttribute("data-seller-login-pending", "true");
    }
    loginBox.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }

  const emailField = document.getElementById("bidderLoginEmail");
  if(emailField && !emailField.value){
    emailField.value = localStorage.getItem("cliviaRememberedEmail") || "";
  }

  const passwordField =
    document.getElementById("bidderLoginPassword");

  if(passwordField){
    passwordField.value = "";
    passwordField.focus();
  }
}
  function saveBidderAddressChange(){
   
  if(!bidderAccountUnlocked){
    alert(
      "ACCOUNT LOCKED\n\nPlease sign in before changing your account details."
    );
    return;
  }
     
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const address=document.getElementById("changeBidderAddress").value.trim();
  const suburb=document.getElementById("changeBidderSuburb").value.trim();
  const postal=document.getElementById("changeBidderPostal").value.trim();
  const country=document.getElementById("changeBidderCountry").value.trim();
  const msg=document.getElementById("bidderAddressChangeMsg");

  if(!address || !suburb || !postal || !country){
    if(msg){
      msg.textContent="Please complete all address fields.";
    }
    return;
  }

  bidder.address=address;
  bidder.suburb=suburb;
  bidder.postal=postal;
  bidder.country=country;

  save();
  refreshBidderSelect();

  if(msg){
    msg.textContent="✅ Address updated successfully.";
  }

  document.getElementById("bidderAddressChangeBox").style.display="none";
}  
   function showBidderBankPhoneChange(){
       
  if(!bidderAccountUnlocked){
    alert(
      "ACCOUNT LOCKED\n\nPlease sign in before viewing or changing your banking details."
    );
    return;
  }
  
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const unpaidInvoice=(state.invoices||[]).find(inv=>
    inv.bidderId===bidder.id &&
    inv.status!=="PAID"
  );

  if(unpaidInvoice){
    alert(
      "CHANGE NOT ALLOWED\n\n"+
      "All outstanding invoices must be paid before your bank account or WhatsApp number can be changed."
    );
    return;
  }

  const box=document.getElementById("bidderBankPhoneChangeBox");

if(!box) return;

document.getElementById("changeBidderPhone").value=bidder.phone || "";
document.getElementById("changeBidderAccountNumber").value=bidder.accountNumber || "";

box.style.display="block";

box.scrollIntoView({
  behavior:"smooth",
  block:"start"
});
}   
 function saveBidderBankPhoneChange(){
 
  if(!bidderAccountUnlocked){
    alert(
      "ACCOUNT LOCKED\n\nPlease sign in before changing your banking or WhatsApp details."
    );
    return;
  }
      
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const unpaidInvoice=(state.invoices||[]).find(inv=>
    inv.bidderId===bidder.id &&
    inv.status!=="PAID"
  );

  if(unpaidInvoice){
    alert(
      "CHANGE NOT ALLOWED\n\n"+
      "All outstanding invoices must be paid before your bank account or WhatsApp number can be changed."
    );
    return;
  }

  const phone=document.getElementById("changeBidderPhone").value.trim();
  const accountNumber=document.getElementById("changeBidderAccountNumber").value.trim();
  const msg=document.getElementById("bidderBankPhoneChangeMsg");

  if(!phone || !accountNumber){
    if(msg){
      msg.textContent="Please enter both WhatsApp number and bank account number.";
    }
    return;
  }

  bidder.phone=phone;
  bidder.accountNumber=accountNumber;

  // A changed bank account must be verified again
  bidder.bankConfirmed=false;

  save();
  refreshBidderSelect();

  document.getElementById("bidderBankPhoneChangeBox").style.display="none";

  alert(
    "Details updated successfully.\n\n"+
    "Your new bank account must be verified before bidding is enabled again."
  );
}     
   function showBidderAddressChange(){
    
  if(!bidderAccountUnlocked){
    alert(
      "ACCOUNT LOCKED\n\nPlease sign in before viewing or changing your address."
    );
    return;
  }
     
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const box=document.getElementById("bidderAddressChangeBox");

  if(!box) return;

  document.getElementById("changeBidderAddress").value=bidder.address || "";
  document.getElementById("changeBidderSuburb").value=bidder.suburb || "";
  document.getElementById("changeBidderPostal").value=bidder.postal || "";
  document.getElementById("changeBidderCountry").value=bidder.country || "";

  box.style.display="block";

  box.scrollIntoView({
    behavior:"smooth",
    block:"start"
  });
}   
    function selectBidderEntityType(type){
  const hidden=document.getElementById("regEntityType");
  if(hidden){
    hidden.value=type;
  }

   const common=document.getElementById("bidderCommonFields");
if(common) common.style.display="block";       
  toggleBidderRegistrationFields();
}  
  function toggleBidderRegistrationFields(){
  const type=document.getElementById("regEntityType").value;
  document.getElementById("bidderPrivateFields").style.display = type === "PRIVATE" ? "block" : "none";
  document.getElementById("bidderBusinessFields").style.display = type === "COMPANY" ? "block" : "none";
 document.getElementById("bidderAddressFields").style.display = (type === "PRIVATE" || type === "COMPANY") ? "block" : "none";
}
  function validPhoneNumber(phone){
  const cleaned = String(phone || "").replace(/[\s()-]/g, "");

  return /^\+?[0-9]{7,15}$/.test(cleaned);
}
  async function registerBidder(){
  
  const registrationMode =
    document.getElementById("registrationMode")?.value || "CLIVIA";

  if(registrationMode === "CREATOR"){
    document.getElementById("regMsg").textContent =
      "Auction Creator registration is being connected. Please do not submit this form yet.";
    return;
  }
      
 const name=document.getElementById("regName").value.trim();
const phone=document.getElementById("regPhone").value.trim();

const chatName =
  document.getElementById("regChatName")?.value.trim() || "";

if(
  chatName.length < 3 ||
  chatName.length > 30 ||
  /@|https?:\/\/|www\.|[0-9]{7,}/i.test(chatName)
){
  document.getElementById("regMsg").textContent =
    "Choose a Chat Name of 3–30 characters. " +
    "No email addresses, links or phone numbers.";
  return;
}
    const businessName=document.getElementById("regBusinessName").value.trim();
    const businessPhone=document.getElementById("regBusinessPhone").value.trim();
    const companyName=document.getElementById("regCompanyName").value.trim();
const companyReg=document.getElementById("regCompanyReg").value.trim();
const vatNumber=document.getElementById("regVatNumber").value.trim();
 const entityType=document.getElementById("regEntityType").value;
   const bidderEmail =
  document.getElementById("regEmail").value.trim().toLowerCase();

if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bidderEmail)){
  document.getElementById("regMsg").textContent =
    "Please enter a valid email address to register your account.";
  return;
}     
const bidderPassword=document.getElementById("bidderPassword").value;
const bidderPasswordConfirm=document.getElementById("bidderPasswordConfirm").value;
if(!bidderPassword || bidderPassword.length < 8){
  document.getElementById("regMsg").textContent=
    "Please create an account password with at least 8 characters.";
  return;
}

if(bidderPassword !== bidderPasswordConfirm){
  document.getElementById("regMsg").textContent=
    "Account passwords do not match.";
  return;
}        
if(!entityType){
  document.getElementById("regMsg").textContent="Please select Private Name or Company / CC.";
  return;
}
   const notifyChoice =
  document.querySelector('input[name="bidderNotifyChoice"]:checked')?.value || "none";
const selectedAuctions=document.getElementById("bidderSelectedAuctions");

if(notifyChoice==="selected" && selectedAuctions.selectedOptions.length===0){
  document.getElementById("regMsg").textContent="Please select at least one auction for notifications.";
  return;
} 


if(entityType==="PRIVATE" && (!name || !phone)){
  document.getElementById("regMsg").textContent=
    "Private bidders must enter Full name and WhatsApp number.";
  return;
}
if(entityType==="COMPANY" && (!companyName || !businessPhone || !companyReg)){
    document.getElementById("regMsg").textContent=
      "Trading As / Company / CC bidders must enter the registered company / CC name and company WhatsApp number.";
    return;
}
if(entityType==="PRIVATE" && !validPhoneNumber(phone)){
  alert("Please enter a valid phone / WhatsApp number.");
  return;
}
 if(entityType==="COMPANY" && !validPhoneNumber(businessPhone)){
  alert("Please enter a valid Company / Trading As WhatsApp number.");
  return;
}   
  const address=document.getElementById("regAddress").value.trim();
const suburb=document.getElementById("regSuburb").value.trim();
const postal=document.getElementById("regPostal").value.trim();
const country=document.getElementById("regCountry").value.trim();
 const normalizedCountry=country.toLowerCase();

const isSouthAfrica=
  normalizedCountry==="south africa" ||
  normalizedCountry==="sa" ||
  normalizedCountry==="rsa";

const isInternational=!isSouthAfrica;   
const accountNumber =
  document.getElementById("regAccountNumber")?.value.trim() || "";

if(!/^[A-Za-z0-9]{1,34}$/.test(accountNumber)){
  document.getElementById("regMsg").textContent =
    "BANK ACCOUNT / IBAN NUMBER IS COMPULSORY. Enter a valid account number using letters and numbers only.";
  return;
}

const defaultNumber =
  document.getElementById("regDefaultNumber")?.value.trim() || "";
const rulesAccepted=document.getElementById("reg").checked;

if(!address || !suburb || !postal || !country || !rulesAccepted){
  const regMsg=document.getElementById("regMsg");

  regMsg.innerHTML=
    '<span style="' +
    'color:#000;' +
    'font-size:14px;' +
    'font-weight:400;' +
    'line-height:1.35;' +
    'text-align:center;' +
'display:block;' +
'width:100%;' +    
    '-webkit-text-stroke:2px #fff;' +
    'paint-order:stroke fill;' +
    'text-shadow:0 0 2px #fff;' +
    '">' +
    'Please complete all required buyer details, including full address and bank account number, and accept the Rules & Terms.' +
    '</span>';

  return;
}
    const bidderName=entityType==="COMPANY" ? companyName : name;
const bidderPhone=entityType==="COMPANY" ? businessPhone : phone;
// Banking details are collected after email verification.
// Do not compare empty bank account numbers during registration.

// Check for an existing local phone number without using bank details.
const duplicatePhoneUser = [
  ...(state.bidders || []),
  ...(state.sellers || [])
].find(u =>
  String(u.phone || "").replace(/\s/g, "") ===
  bidderPhone.replace(/\s/g, "") &&
  String(u.name || "").trim().toLowerCase() !==
  bidderName.trim().toLowerCase()
);

if(duplicatePhoneUser){
  document.getElementById("regMsg").textContent =
    "This WhatsApp number is already associated with different registration details.";
  return;
}
// SECURE CLIVIA DREAMERS REGISTRATION
const regMsg = document.getElementById("regMsg");
const submitButton = document.getElementById("waSubmitCliviaRegistration");
if(submitButton?.disabled) return;
// Turnstile renders a hidden response input. The server still checks the token,
// single-use validity and hostname. Do not send a signup without verification.
const turnstileToken = document.querySelector('#cliviaTurnstile input[name="cf-turnstile-response"]')?.value
  || document.querySelector('#newBidderRegistration input[name="cf-turnstile-response"]')?.value || "";
if(!turnstileToken){
  regMsg.textContent = "Please complete the security verification above, then select REGISTER ACCOUNT again.";
  document.getElementById("cliviaTurnstile")?.scrollIntoView({block:"center",behavior:"smooth"});
  return;
}
if(submitButton) submitButton.disabled = true;
regMsg.textContent = "Submitting registration...";

let registrationResponse;
const registrationDestination=waGetRegistrationDestination();

try {
  registrationResponse = await fetch(
    CLIVIA_SUPABASE_URL +
      "/functions/v1/register-member-securely",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": CLIVIA_REGISTRATION_ANON_JWT,
        "Authorization": "Bearer " + CLIVIA_REGISTRATION_ANON_JWT
      },
      body: JSON.stringify({
        email: bidderEmail,
        password: bidderPassword,
        full_name: bidderName,
        whatsapp: bidderPhone,
        account_number: accountNumber,
        turnstile_token: turnstileToken,
        registration_return: registrationDestination,
        entity_type: entityType,
        company_name: companyName || "",
        trading_name: businessName || "",
        business_whatsapp: businessPhone || "",
        company_registration_number: companyReg || "",
        vat_number: vatNumber || "",
        address: address,
        suburb: suburb,
        postal_code: postal,
        country: country,
        town:
          document.getElementById("regTown")?.value.trim() || "",
        province:
          document.getElementById("regProvince")?.value || ""
      })
    }
  );
  const registrationResult = await registrationResponse.json().catch(() => ({}));
  if (!registrationResponse.ok) {
    regMsg.textContent = registrationResult.message ||
      "Registration could not be completed. Please try again or contact support.";
    return;
  }
  regMsg.textContent = "Registration received. Please check your email (including spam) and confirm your email address before signing in.";
  document.getElementById("bidderPassword").value="";
  document.getElementById("bidderPasswordConfirm").value="";
  waShowConfirmationPending(bidderEmail,registrationDestination);
} catch (error) {
  regMsg.textContent = "Registration service unavailable. Please try again later.";
} finally {
  if(submitButton) submitButton.disabled = false;
  try { window.turnstile?.reset("#cliviaTurnstile"); } catch(error) {}
}
return;
}

function selectedBidderNotice(){
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  const notice=document.getElementById("selectedBidderNotice");
  const capacityNotice=document.getElementById("bidderCapacityNotice");
  const capacityControl=document.getElementById("bidderCapacityControl");
  const selectedCapacity=document.getElementById("bidderSelectedCapacity");
  const testNotice=document.getElementById("ownerTestModeNotice");

  if(!bidder){
  if(notice){
    notice.textContent="No account selected yet.";
  }

  if(capacityNotice){
    capacityNotice.textContent=
      "Select an account to see bidding capacity.";
  }

    if(capacityControl){
      capacityControl.style.display="none";
    }

    if(testNotice){
      testNotice.textContent="Owner Test Mode: OFF";
    }

    return;
  }

  if(testNotice){
    testNotice.textContent=bidder.isOwnerTest
      ? "OWNER TEST MODE: ON — payment and security fee checks are bypassed for this test bidder."
      : "Owner Test Mode: OFF";
  }

  const auction=(state.auctions||[]).find(
    a=>a.id===state.selectedAuctionId
  );

  const auctionFirstBid=Number(auction?.firstBid)||0;
  const isEUR=auction && auction.currency==="EUR";
  const fee=isEUR ? 15 : 150;
  const bracket = isEUR ? 100 : 2000;

  const paidSteps=Math.floor(
    Number(
      isEUR
        ? bidder.securityFeesPaidEUR||0
        : bidder.securityFeesPaidZAR||0
    ) / fee
  );

   const capacity = isEUR
    ? bracket + (paidSteps * bracket)
    : Number(bidder.approvedBidCapacity || 0);

  if(capacityControl){
    capacityControl.style.display="block";
  }

  if(capacityNotice){
    capacityNotice.textContent=
      "Current bidding capacity: "+
      (isEUR ? "€" : "R")+
      (capacity > 0 ? capacity.toLocaleString() : "unavailable — refresh your account");

    if(
      bidder.securityProofStatus==="PENDING_AI" &&
      bidder.securityProofCurrency===(isEUR ? "EUR" : "ZAR")
    ){
      capacityNotice.textContent+=
        " | "+
        (bidder.securityProofCurrency==="EUR" ? "€" : "R")+
        Number(bidder.securityProofAmount||0)+
        " payment proof: WAITING FOR VERIFICATION";
    }
  }

 if(notice){
  let bankStatus;

  if(bidder.bankConfirmed){
    bankStatus = " - ✅ BANK DOCUMENT VERIFIED";
  } else if(bidder.bankOwnershipConfirmed){
    bankStatus =
      " - ✅ BANK OWNERSHIP CONFIRMED - R1,800 DOCUMENT EXEMPTION";
  } else {
    bankStatus =
      " - 🔴 BANK OWNERSHIP NOT CONFIRMED";
  }

  notice.textContent =
    "Account: " + bidder.name + bankStatus +
    " - LIVE BIDDING NOT YET ACTIVATED";
}
} 
  
function openCliviaBankOwnershipConfirmation() {
  if (typeof showBankVerificationPopup !== "function") {
    alert("Bank verification window is unavailable.");
    return;
  }

  showBankVerificationPopup();
}
    
 function increaseBidderCapacity(){
  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );

  if(!bidder){
    alert("No registered account selected.");
    return;
  }

  const auction=(state.auctions||[]).find(
    a=>a.id===state.selectedAuctionId
  );

  const isEUR=auction && auction.currency==="EUR";

  const fee=isEUR ? 15 : 150;
  const bracket = isEUR ? 100 : 2000;

  const currentPaid=isEUR
    ? Number(bidder.securityFeesPaidEUR||0)
    : Number(bidder.securityFeesPaidZAR||0);

  const currentCapacity=isEUR
    ? bracket + Math.floor(currentPaid/fee)*bracket
    : Number(bidder.approvedBidCapacity || 0);

  if(!Number.isFinite(currentCapacity) || (!isEUR && currentCapacity < 2000)){
    alert("Approved bidding capacity unavailable. Refresh your account.");
    return;
  }
  const nextCapacity=isEUR ? currentCapacity+bracket
    : (Math.floor(currentCapacity/5000)+1)*5000;

  const ok=confirm(
    "Increase bidding capacity from "+
    (isEUR ? "€" : "R")+currentCapacity+
    " to "+
    (isEUR ? "€" : "R")+nextCapacity+
    "?\n\nSecurity fee: "+
    (isEUR ? "€" : "R")+fee
  );

  if(!ok) return;

    alert(
    "CAPACITY INCREASE PENDING\n\n"+
    "Automatic capacity approval is not yet available. No upgrade request or fee has been submitted."
  );
     return;
}    
async function refreshBidderSelect(){
  const select=document.getElementById("bidderSelect");
   const { data: { session }, error: authError } =
    await cliviaSupabase.auth.getSession();

const user = session?.user || null;

  if(authError || !user || !user.email_confirmed_at){
    state.bidders = [];
    state.selectedBidderId = "";
  } else {
    const { data: account, error: accountError } =
      await cliviaSupabase
        .from("bidders")
        .select("*")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    if(accountError){
      console.error("Unable to load bidder account:", accountError.message);
      state.bidders = [];
      state.selectedBidderId = "";
   
} else if(account){
  const { data: bankDetails, error: bankError } =
    await cliviaSupabase
      .from("bidder_bank_details")
      .select("bank_confirmed, ownership_confirmed")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if(bankError){
    console.error("Unable to check bank verification:", bankError.message);
  }

    // LOAD APPROVED BIDDING CAPACITY SECURELY
  const { data: capacityRecord, error: capacityError } =
    await cliviaSupabase
      .rpc("get_my_bidding_capacity")
      .maybeSingle();

  if(capacityError){
    console.error(
      "Unable to load bidding capacity:",
      capacityError.message
    );
  }

  // The approved-capacity record is not the member's effective limit:
  // verified members without a paid tier still receive the R2,000 default.
  // Read the same server calculation used by the bidding transaction.
  const {data:effectiveCapacity,error:effectiveCapacityError} =
    await cliviaSupabase.rpc("clivia_my_capacity_zar");
  if(effectiveCapacityError){
    console.error("Unable to load effective bidding capacity:",effectiveCapacityError.message);
  }
  const approvedBidCapacity = !effectiveCapacityError &&
    Number.isFinite(Number(effectiveCapacity)) && Number(effectiveCapacity)>=2000
      ? Number(effectiveCapacity)
      : 0;

  const bidder = {

        id: String(account.id),
        authUserId: account.auth_user_id,
        name: account.full_name,
        phone: account.whatsapp,
        email: account.email,
        address: account.address || "",
        suburb: account.suburb || "",
        postal: account.postal_code || "",
        country: account.country || "",
        companyName: account.company_name || "",
        businessPhone: account.business_whatsapp || "",
            bankConfirmed: !bankError && bankDetails?.bank_confirmed === true,
bankOwnershipConfirmed: !bankError && bankDetails?.ownership_confirmed === true,
       approvedBidCapacity: approvedBidCapacity
      };

      state.bidders = [bidder];
      state.selectedBidderId = bidder.id;
    } else {
      state.bidders = [];
      state.selectedBidderId = "";
    }
  }   
  const recognitionNotice=document.getElementById("bidderRecognitionNotice");
  const liveStatus=document.getElementById("liveBidderStatus");

  if(!select){
    if(recognitionNotice){
      recognitionNotice.textContent=
        "No registered account is recognised on this device."
    }
    return;
  }

  select.innerHTML='<option value="">— Select bidder —</option>';

  (state.bidders||[]).forEach(b=>{
    const option=document.createElement("option");
    option.value=b.id;
    option.textContent=b.name+" — "+b.phone;
    select.appendChild(option);
  });

  const bidder=(state.bidders||[]).find(
    b=>b.id===state.selectedBidderId
  );
const sellBtn=document.getElementById("bidderWantToSellBtn");
if(sellBtn){ sellBtn.style.display = "none";} 
  if(!bidder){
    select.value="";

    if(recognitionNotice){
      recognitionNotice.textContent=
        "No registered account recognised on this device.";
    }

    if(liveStatus){
      liveStatus.textContent=
        "No registered account recognised on this device.";
    }

    selectedBidderNotice();
    return;
  }
const info=document.getElementById("registeredBidderInfo");

if(info){
  info.innerHTML=
    "<b>REGISTERED ACCOUNT INFORMATION</b><br><br>"+
    "Name / Company: "+(bidder.name || bidder.companyName || "-")+"<br>"+
    "WhatsApp: "+(bidder.phone || bidder.businessPhone || "-")+"<br>"+
    "Email: "+(bidder.email || "-")+"<br>"+
    "Address: "+(bidder.address || "-")+"<br>"+
    "Suburb: "+(bidder.suburb || "-")+"<br>"+
    "Postal Code: "+(bidder.postal || "-")+"<br>"+
    "Country: "+(bidder.country || "-")+"<br>"+
    "Bank Status: " + (
  bidder.bankConfirmed
    ? "✅ BANK DOCUMENT VERIFIED"
    : bidder.bankOwnershipConfirmed
      ? "✅ BANK OWNERSHIP CONFIRMED — R1,800 DOCUMENT EXEMPTION"
      : "🔴 BANK OWNERSHIP NOT CONFIRMED"
);
}
  select.value=bidder.id;

  const unlocked=
  localStorage.getItem("cliviaBidderUnlocked")===bidder.id;

  if(recognitionNotice){
    recognitionNotice.innerHTML=
      "✅ REGISTERED ACCOUNT — "+bidder.name+
      "<br>"+
      "";
  }

 if(liveStatus){
  liveStatus.style.display="none";
  liveStatus.innerHTML="";
}

  selectedBidderNotice();
  const recognisedBidder=(state.bidders||[]).find(
  b=>b.id===state.selectedBidderId
);

 const bidderForgotRow=document.getElementById("bidderForgotChoiceRow");

if(bidderForgotRow){
  bidderForgotRow.style.display = recognisedBidder ? "block" : "none";
}     
}
function refreshLotCategorySelect(){
  const select=document.getElementById("lotCategory");
  if(!select) return;

  const auction=(state.auctions||[]).find(
    a=>a.id===state.selectedAuctionId
  );

  const incrementSelect=document.getElementById("lotIncrement");

  if(auction && incrementSelect){
    if(auction.currency==="EUR"){
      incrementSelect.innerHTML='<option value="5">€5</option>';
    }

    if(auction.currency==="ZAR"){
      incrementSelect.innerHTML=
        '<option value="50">R50</option><option value="100">R100</option>';
    }
  }

  select.innerHTML='<option value="">Select category</option>';

  if(!auction) return;

  (auction.categories||[]).forEach(category=>{
    const option=document.createElement("option");
    option.value=category;
    option.textContent=category;
    select.appendChild(option);
  });
}
      async function selectAccountAction(action){
  const { data, error } =
    await cliviaSupabase.auth.getUser();

  const user = data?.user;

if(error || !user || !user.email_confirmed_at){

  showPage("register");

  if(!user){
    // New visitor: open the existing registration form
    if(typeof showNewBidderRegistration === "function"){
      showNewBidderRegistration();
    }
  }else{
    // Existing account: email confirmation required
    alert("Please confirm your email address before loading plants.");
  }

  return;
}

  const account = (state.bidders || []).find(
    b => b.id === state.selectedBidderId &&
         b.authUserId === user.id
  );

  if(!account){
    alert("Please open your registered account first.");
    showPage("register");
    return;
  }

  // Open the plant-loading page immediately
  showPage("sellerLoad");

  setTimeout(() => {

    if(typeof showSellerLotForm === "function"){
      showSellerLotForm();
    }

    const form =
      document.getElementById("sellerLotForm");

    if(form){
      form.style.display = "block";

      form.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }

    document.getElementById("sellerLotName")?.focus();

  },150);
}
async function openSellerLoadFromBidder(){
  await openSellerSpaces();
}
  function isCategoryFull(auction,category){
  const count=(state.lots||[]).filter(lot=>lot.auctionId===auction.id && lot.category===category).length;
  return count >= (auction.categoryCapacity||12);
}
function isAuctionFull(auction){
  if(!auction || !auction.categories || auction.categories.length===0) return false;
const totalLots=(state.lots||[]).filter(lot=>lot.auctionId===auction.id).length;
if(totalLots>=48) return true;
  return auction.categories.every(category=>
    isCategoryFull(auction,category)
  );
}  
  function updateAuctionFullStatus(auction){
  if(isAuctionFull(auction)){
    auction.status="FULL";
    if(!auction.fullDate){
      auction.fullDate=new Date().toISOString();
    }
    save();
    updateHeader();
  }
}
function isAuctionHalfFull(auction){
  if(!auction) return false;

  const currentLots=(state.lots||[])
    .filter(lot=>lot.auctionId===auction.id).length;

  return currentLots>=39;
}
  function getNextAuctionSlot(preferredTime){

  const times=["15:00","17:00","19:00"];
  const now=new Date();
  const cutoff=now.getTime()+3*24*60*60*1000;

  const weekends=[];

  // Find Friday/Saturday dates over the next 8 weeks
  for(let i=0;i<56;i++){

    const date=new Date(now);
    date.setDate(now.getDate()+i);

    if(date.getDay()!==5 && date.getDay()!==6) continue;

    const dateKey=
      date.getFullYear()+"-"+
      String(date.getMonth()+1).padStart(2,"0")+"-"+
      String(date.getDate()).padStart(2,"0");

    weekends.push(dateKey);
  }

  // Fill Friday, then Saturday, then later time brackets.
  // Prefer the earliest weekend before moving further ahead.
  for(let i=0;i<weekends.length;i+=2){

    const weekendDates=weekends.slice(i,i+2);

    const preferredValid=times.includes(preferredTime);

    const orderedTimes=preferredValid
      ? [preferredTime,...times.filter(t=>t!==preferredTime)]
      : times;

    for(const time of orderedTimes){

      for(const dateKey of weekendDates){

        const start=new Date(
          dateKey+"T"+time+":00+02:00"
        ).getTime();

        if(start<=cutoff) continue;

        const end=start+2*60*60*1000;

        const occupied=(state.auctions||[]).some(a=>{

          if(!a.auctionDate || !a.auctionTime) return false;

          const otherStart=new Date(
            a.auctionDate+"T"+a.auctionTime+":00+02:00"
          ).getTime();

          const otherEnd=otherStart+2*60*60*1000;

          return start<otherEnd && end>otherStart;
        });

        if(!occupied){

          const closeHour=
            (Number(time.split(":")[0])+2)%24;

          return {
            date:dateKey,
            time:time,
            closeTime:
              String(closeHour).padStart(2,"0")+":00"
          };
        }
      }
    }
  }

  return null;
}
  function updateAuctionHalfFullStatus(auction){
  if(isAuctionHalfFull(auction) && !auction.eightyPercentDate){
  auction.eightyPercentDate=new Date().toISOString();
    auction.status="SCHEDULING";
    save();
    updateHeader();
  }
}
function scheduleAuctionAtHalfFull(auction){
  if(!isAuctionHalfFull(auction)) return;
  if(auction.auctionDate || auction.auctionTime || auction.auctionCloseTime) return;

const preferredTimes=(state.lots||[])
  .filter(l=>l.auctionId===auction.id && l.preferredAuctionTime)
  .map(l=>l.preferredAuctionTime);

const preferredTime=auction.preferredAuctionTime || (
  preferredTimes.length
    ? ["15:00","17:00","19:00"].sort((a,b)=>preferredTimes.filter(t=>t===b).length-preferredTimes.filter(t=>t===a).length)[0]
    : ""
);
const slot=getNextAuctionSlot(preferredTime);
  if(!slot) return;

  auction.auctionDate=slot.date;
  auction.auctionTime=slot.time;
  auction.auctionCloseTime=slot.closeTime;
  auction.preferredAuctionTime="";
  auction.status="SCHEDULED";
  save();
  if(state.selectedAuctionId===auction.id){
  document.getElementById("selectedAuctionNotice").textContent=
  "Selected auction: "+auction.name+" ("+auction.type+") | "+auction.auctionDate+" | "+auction.auctionTime+" - "+auction.auctionCloseTime;
}
  updateHeader();
}  
function fillSettings(){
  document.getElementById("setAuctionName").value=state.settings.auctionName;
  document.getElementById("setIncrement").value=state.settings.increment;
   
}

function saveSettings(){
  state.settings.auctionName=document.getElementById("setAuctionName").value.trim() || "Clivia Dreamers Live Auction";
  state.settings.increment=Number(document.getElementById("setIncrement").value)||50;
  
  

  save();
  updateHeader();
  alert("Settings saved.");
}


function fileToDataURL(file){
  return new Promise((resolve,reject)=>{
    if(!file){resolve("");return;}

    if(!file.type.startsWith("image/")){
      reject(new Error("Please select an image file."));
      return;
    }

    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = function(){
      try{
        const maxSize = 1400;
        const scale = Math.min(
          1,
          maxSize / Math.max(img.width,img.height)
        );

        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        const ctx = canvas.getContext("2d");
        if(!ctx) throw new Error("Image processing unavailable");

        ctx.drawImage(img,0,0,canvas.width,canvas.height);

        const compressed = canvas.toDataURL("image/jpeg",0.75);
        URL.revokeObjectURL(url);
        resolve(compressed);
      }catch(e){
        URL.revokeObjectURL(url);
        reject(e);
      }
    };

    img.onerror = function(){
      URL.revokeObjectURL(url);
      reject(new Error("Could not read the photo."));
    };

    img.src = url;
  });
}


 function getStartRowSpacesLeft(rowKey){
  const auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);
  if(!auction){
  console.warn("No auction selected for row:", rowKey);
  return 0;
}

  const lots=(state.lots||[]).filter(lot=>
    lot.auctionId===auction.id &&
    lot.startRow===rowKey
  );

  const maxPerRow=8;
  return Math.max(0,maxPerRow-lots.length);
}
      function updateLotStartBidOptions(){
  const row=document.getElementById("lotStartRow").value;
 const rowSelect=document.getElementById("lotStartRow");

["ROW1","ROW2","ROW3","ROW4","ROW5","ROW6"].forEach(rowKey=>{
  const option=rowSelect.querySelector(`option[value="${rowKey}"]`);
  if(!option) return;

  const spaces=getStartRowSpacesLeft(rowKey);

  option.disabled=spaces===0;
  option.textContent=option.textContent.split(" — ")[0] +
    " — " + (spaces===0 ? "FULL" : spaces+" spaces left");
});           
  const input=document.getElementById("lotStart");

  if(!input) return;

  if(row==="ROW1"){
    input.value="";
    input.min="200";
    input.max="300";
    input.step="50";
    input.readOnly=false;
    input.placeholder="Choose R200 to R300";
  }
  else if(row==="ROW2"){
    input.value="400";
    input.min="400";
    input.max="400";
    input.readOnly=true;
  }
  else if(row==="ROW3"){
    input.value="600";
    input.min="600";
    input.max="600";
    input.readOnly=true;
  }
  else if(row==="ROW4"){
    input.value="800";
    input.min="800";
    input.max="800";
    input.readOnly=true;
  }
  else if(row==="ROW5"){
    input.value="1000";
    input.min="1000";
    input.removeAttribute("max");
    input.step="100";
    input.readOnly=false;
    input.placeholder="R1000 or higher";
  }
  else if(row==="ROW6"){
    input.value="1000";
    input.min="1000";
    input.removeAttribute("max");
    input.step="100";
    input.readOnly=false;
    input.placeholder="R1000 or higher";
  }
  else{
    input.value="";
    input.readOnly=false;
  }
}    
async function addLot(){
   const account=(state.bidders||[]).find(
  b=>b.id===state.selectedBidderId
);

if(!account){
  alert("Please register or open your account before loading an item.");
  showPage("register");
  return;
}
 // SELLER LOAD — VERIFY THE SUPABASE SESSION
// No repeated password entry for signed-in members.
const {data:{user},error:authError} =
  await cliviaSupabase.auth.getUser();

if(authError || !user || !user.email_confirmed_at ||
   String(account.authUserId) !== String(user.id)){
  alert("Please sign in to your registered account before loading a plant.");
  showPage("register");
  return;
}     
   let auction=(state.auctions||[]).find(a=>String(a.id)===String(state.selectedAuctionId));
  const name=document.getElementById("lotName").value.trim();
   const breeding=document.getElementById("lotBreeding").value.trim();
      const breeder=document.getElementById("lotBreeder").value.trim();
const trophy=document.getElementById("lotTrophy").value.trim();   
  const preferredAuctionTime=document.getElementById("lotAuctionTime").value;
  const category=document.getElementById("lotCategory").value;
  const start=Number(document.getElementById("lotStart").value);
   const startRow=document.getElementById("lotStartRow").value;
      if(startRow && getStartRowSpacesLeft(startRow)<=0){
  document.getElementById("lotMsg").textContent=
    "That Starting Bid Row is FULL. Please choose another row.";
  return;
}

if(!startRow){
  document.getElementById("lotMsg").textContent=
    "Please select a Starting Bid Row.";
  return;
}   
      if(startRow==="ROW1" && (start<200 || start>300)){
  document.getElementById("lotMsg").textContent=
    "Row 1 starting bid must be between R200 and R300.";
  return;
}

if(startRow==="ROW2" && start!==400){
  document.getElementById("lotMsg").textContent=
    "Row 2 starting bid must be R400.";
  return;
}

if(startRow==="ROW3" && start!==600){
  document.getElementById("lotMsg").textContent=
    "Row 3 starting bid must be R600.";
  return;
}

if(startRow==="ROW4" && start!==800){
  document.getElementById("lotMsg").textContent=
    "Row 4 starting bid must be R800.";
  return;
}

if((startRow==="ROW5" || startRow==="ROW6") && start<1000){
  document.getElementById("lotMsg").textContent=
    "This row requires a starting bid of at least R1000.";
  return;
}
  const flowerFile=document.getElementById("lotFlower").files[0];
  const plantFile=document.getElementById("lotPlant").files[0];
  const sellerId=state.selectedBidderId;

const seller=(state.bidders||[]).find(
  b=>b.id===sellerId
);

if(!seller){
  document.getElementById("lotMsg").textContent=
    "Please open your registered account before loading a plant.";
  return;
}
  const exportEligible=document.getElementById("lotExportEligible").checked;

if(exportEligible && !seller.exporterApproved){
  document.getElementById("lotMsg").textContent=
    "Only an approved export seller may mark a plant as available for international export.";
  return;
}
  if(!auction){
  document.getElementById("lotMsg").textContent="Please select an auction first.";
  return;
}
  if(preferredAuctionTime && !auction.auctionTime && !auction.preferredAuctionTime){
  auction.preferredAuctionTime=preferredAuctionTime;
}
 
  if(preferredAuctionTime && (auction.auctionTime || auction.preferredAuctionTime) && preferredAuctionTime!==(auction.auctionTime || auction.preferredAuctionTime)){
  const matchingAuction=(state.auctions||[]).find(a=>
    a.id!==auction.id &&
    a.auctionDate===auction.auctionDate &&
    (a.auctionTime===preferredAuctionTime || a.preferredAuctionTime===preferredAuctionTime)
  );
        
  if(!matchingAuction){
  document.getElementById("lotMsg").textContent =
    "No auction is available at that preferred time. Please choose Automatic / next available.";
  return;
}

auction=matchingAuction;

if(!auction.auctionTime && !auction.preferredAuctionTime){
  auction.preferredAuctionTime=preferredAuctionTime;
}
    if(isAuctionFull(auction)){
  alert("The "+preferredAuctionTime+" auction is already full. Please choose another time.");
  return;
}
}
// STOP LOADING WHEN AUCTION HAS STARTED
if(auction.auctionDate && auction.auctionTime){

  const auctionStart=new Date(
    auction.auctionDate+"T"+auction.auctionTime+":00+02:00"
  );

  if(Date.now()>=auctionStart.getTime()){
    document.getElementById("lotMsg").textContent=
      "This auction has started. No more plants can be added.";
    return;
  }
}

// MAXIMUM 48 PLANTS PER AUCTION
const auctionLotCount=(state.lots||[]).filter(
  lot=>lot.auctionId===auction.id
).length;

if(auctionLotCount>=48){
  document.getElementById("lotMsg").textContent=
    "This auction is FULL (48 plants). Please select another auction.";
  return;
}
   // CHECK 8 SPACES IN THE FINAL SELECTED AUCTION
const selectedRowCount=(state.lots||[]).filter(lot=>
  lot.auctionId===auction.id &&
  lot.startRow===startRow
).length;

if(selectedRowCount>=8){
  document.getElementById("lotMsg").textContent=
    "This starting bid row is FULL (8 plants). Please choose another available row.";
  return;
}   
 // CLIVIA SELLER LIMIT — NEW LOADS ONLY

const upcomingAuctions = (state.auctions || [])
  .filter(a => {
    if (!a.auctionDate) return true;

    const closeTime = a.auctionCloseTime || a.auctionTime || "23:59";
    const closeDate = new Date(a.auctionDate + "T" + closeTime + ":00+02:00");

    return closeDate.getTime() > Date.now();
  })
  .sort((a, b) => {
    const dateA = (a.auctionDate || "9999-12-31") + "T" + (a.auctionTime || "23:59");
    const dateB = (b.auctionDate || "9999-12-31") + "T" + (b.auctionTime || "23:59");
    return dateA.localeCompare(dateB);
  });

const auctionPosition = upcomingAuctions.findIndex(a => a.id === auction.id);

const maxNewLots = auctionPosition >= 0 && auctionPosition < 2 ? 2 : 1;

const sellerNewLotsInRow = (state.lots || []).filter(lot =>
  lot.auctionId === auction.id &&
  lot.sellerId === sellerId &&
  lot.startRow === startRow &&
  lot.auctionAppearances === 1
).length;

if (sellerNewLotsInRow >= maxNewLots) {
  document.getElementById("lotMsg").textContent =
    "Seller limit reached. You may load only " +
    maxNewLots +
    " NEW plant(s) in this row for this auction. " +
    "Automatically rolled-over plants do not count.";
  return;
}     
const listingCurrency=auction && auction.currency==="EUR" ? "EUR" : "ZAR";
const listingFee=listingCurrency==="EUR" ? 5 : 50;
   
const unpaidAccountInvoice=(state.invoices||[]).find(inv=>
  inv.status!=="PAID" &&
  (
    inv.bidderId===seller.id ||
    inv.sellerId===seller.id
  )
);

if(unpaidAccountInvoice){
  document.getElementById("lotMsg").textContent=
    "You have an outstanding invoice. Please pay all outstanding invoices before loading another item for sale.";
  return;
}
  if(!seller.bankConfirmed){
  document.getElementById("lotMsg").textContent="Please confirm the seller's bank account before listing a plant.";
  return;
}
 if(!name || !category || !start || !flowerFile){
    document.getElementById("lotMsg").textContent="Please enter name, category, start bid and flower photo.";
    return;
  }
 if(isCategoryFull(auction,category)){
  document.getElementById("lotMsg").textContent="This category is full. Please choose another category.";
  return;
}
  const flower=await fileToDataURL(flowerFile);
  const plant=plantFile ? await fileToDataURL(plantFile) : "";

  // Reject accidental double loading of exactly the same plant. This checks
  // the photo contents, not merely the filename. Do not delete any existing lot.
  const duplicatePlant=(state.lots||[]).find(existing=>
    String(existing.auctionId)===String(auction.id) &&
    String(existing.sellerId)===String(sellerId) &&
    String(existing.name||'').trim().toLowerCase()===String(name).trim().toLowerCase() &&
    Number(existing.startBid)===Number(start) &&
    Boolean(existing.flower) && existing.flower===flower &&
    !['DELETED','WITHDRAWN','CANCELLED'].includes(String(existing.status||'').toUpperCase())
  );
  if(duplicatePlant){
    document.getElementById('lotMsg').textContent=
      'This plant appears to be loaded already as LOT-'+
      String(duplicatePlant.lotNumber||'?').padStart(3,'0')+
      '. Duplicate not saved. Open the existing plant instead.';
    return;
  }

  state.lots.push({
    id:"L"+Date.now(),
    auctionId:auction.id,
    sellerId:sellerId,
    exportEligible:exportEligible,
    listingFee:listingFee,
listingCurrency:listingCurrency,
    lotNumber:Math.max(0,...(state.lots||[]).map(l=>Number(l.lotNumber)||0))+1,
    name,
breeding,
breeder,
trophy,
    category:document.getElementById("lotCategory").value,
    leaves:Number(document.getElementById("lotLeaves").value)||0,
    offsets:Number(document.getElementById("lotOffsets").value)||0,
    startRow:document.getElementById("lotStartRow").value,    
    startBid:start,
    increment:auction.currency==="EUR" ? 5 : Number(document.getElementById("lotIncrement").value)||50,
    flower,
    plant,
    preferredAuctionTime:preferredAuctionTime,
    bids:[],
        auctionAppearances:1,
  });
  
const newLot=state.lots[state.lots.length-1];
auction.lots=auction.lots||[];
auction.lots.push(newLot);

updateAuctionHalfFullStatus(auction);
scheduleAuctionAtHalfFull(auction);
  updateAuctionFullStatus(auction);
  save();
  // Keep the original browser copy until the server confirms the save.
  try {
    document.getElementById("lotMsg").textContent="Plant saved locally. Publishing to the shared auction…";
    await syncOneCliviaLocalLot(newLot);
  } catch(syncError) {
    console.error("Clivia plant remains safely saved in this browser:",syncError);
    document.getElementById("lotMsg").textContent="Saved on this computer only. Publishing failed: "+syncError.message;
    return;
  }

  ["lotName","lotBreeding","lotBreeder","lotTrophy","lotLeaves","lotOffsets","lotStart"].forEach(id=>{
    document.getElementById(id).value="";
   document.getElementById("lotStartRow").value="";     
  });

  document.getElementById("lotFlower").value="";
  document.getElementById("lotPlant").value="";
  document.getElementById("lotExportEligible").checked=false;
  document.getElementById("lotAuctionTime").value="";
  document.getElementById("lotMsg").textContent=
  "Plant published to shared auction. Listing fee: " +
  (listingCurrency==="ZAR" ? "R"+listingFee : "€"+listingFee);

 renderAdminLots();
}

function scrollAuctionRow(button,direction){
  const wrapper=button.parentElement;
  const row=wrapper.querySelector(".auctionRowScroll");

  if(!row) return;

  const amount=row.clientWidth * 0.9;

  row.scrollBy({
    left:direction * amount,
    behavior:"smooth"
  });
}
function isCliviaPrebidOpen(lot, auction){
  return lot?.sharedPublished === true &&
    String(lot.status || "").toUpperCase() === "PREBID" &&
    ["LOADING", "PREBID"].includes(String(auction?.status || "").toUpperCase());
}
function shareLotWhatsApp(id){
  const lot=(state.lots||[]).find(l=>String(l.id)===String(id));
  if(!lot) return;

  const auction=(state.auctions||[]).find(
    a=>String(a.id)===String(lot.auctionId)
  );

  const seller=(state.sellers||[]).find(
    s=>String(s.id)===String(lot.sellerId)
  );

  const symbol=auction?.currency==="EUR" ? "€" : "R";
  const price=typeof currentBid==="function"
    ? currentBid(lot)
    : lot.startBid;

  const lotNumber="LOT-"+String(lot.lotNumber||1).padStart(3,"0");

  const successfulDeals=Number(seller?.completedSales||0);
  const happyBuyers=Math.min(
    Number(seller?.happyBuyers||0),
    successfulDeals
  );

  const auctionDate=auction?.auctionDate||"To be announced";
  const auctionTime=
    auction?.auctionTime||
    auction?.preferredAuctionTime||
    "To be announced";

  const lotUrl=
    window.location.origin+
    window.location.pathname+
    "#lot-"+encodeURIComponent(id);

  const shareUrl=
    "https://mynwscjggvhjrtprogmq.supabase.co/functions/v1/lot-share"+
    "?title="+encodeURIComponent(lot.name||"Auction Lot")+
    "&image="+encodeURIComponent(lot.flower||"")+
    "&description="+encodeURIComponent(
      lotNumber+" | Current bid: "+symbol+price
    )+
    "&url="+encodeURIComponent(lotUrl);

 const message=[
    "Plant: "+(lot.name||"Clivia"),
    "Lot Number: "+lotNumber,
    "Current Bid: "+symbol+price,
    ...(isCliviaPrebidOpen(lot, auction) ? ["OPEN FOR PRE-BIDS"] : []),
    "",
    "Successful Deals by Seller: "+successfulDeals,
    "Happy Buyers: "+happyBuyers,
    "",
    "Auction Date: "+auctionDate,
    "Auction Time: "+auctionTime,
    "",
  "Visit Clivia Dreamers Auction:",
   shareUrl
  ].join("\n");

  window.open(
    "https://wa.me/?text="+encodeURIComponent(message),
    "_blank",
    "noopener,noreferrer"
  );
}
 
function shareLotFacebook(id){
  const lot = (state.lots || []).find(
    l => String(l.id) === String(id)
  );

  if(!lot) return;

  const auction = (state.auctions || []).find(
    a => String(a.id) === String(lot.auctionId)
  );

  const symbol = auction?.currency === "EUR" ? "€" : "R";

  const price = typeof currentBid === "function"
    ? currentBid(lot)
    : lot.startBid;

  const lotNumber = "LOT-" +
    String(lot.lotNumber || 1).padStart(3, "0");

  const lotPage = new URL(window.location.href);
  lotPage.hash = "lot-" + encodeURIComponent(id);
  const lotUrl = lotPage.toString();

  const shareUrl =
    "https://mynwscjggvhjrtprogmq.supabase.co/functions/v1/lot-share" +
    "?title=" + encodeURIComponent(lot.name || "Clivia Auction Lot") +
    "&image=" + encodeURIComponent(lot.flower || "") +
    "&description=" + encodeURIComponent(
      lotNumber + " | Current bid: " + symbol + price
    ) +
    "&url=" + encodeURIComponent(lotUrl);

  window.open(
    "https://www.facebook.com/sharer/sharer.php?u=" +
      encodeURIComponent(shareUrl),
    "_blank",
    "noopener,noreferrer"
  );
}

  function shareLot(id){
  const lot=(state.lots||[]).find(l=>l.id===id);
  if(!lot) return;
const seller=(state.sellers||[]).find(s=>s.id===lot.sellerId);
  const url=window.location.origin+window.location.pathname+"#lot-"+encodeURIComponent(id);
  const text="🌸 Clivia Dreamers Auction 🌸\n"+lot.name+
(seller ? "\n🏆 "+Number(seller.completedSales||0)+" Completed Sales | 💰 R"+Number(seller.totalSalesValue||0).toLocaleString()+" Total Sales | 🙂 "+Math.min(Number(seller.happyBuyers||0),Number(seller.completedSales||0))+" Happy Buyers" : "")+
(seller && Number(seller.completedSales||0)>=5 ? "\n✅ Trusted Seller" : "")+
 (seller ? "\n😊 "+Math.min(Number(seller.happyBuyers||0),Number(seller.completedSales||0))+" Happy Buyers" : "")+   
"\nView this plant and place your bid:"+
"\n"+url;

  if(navigator.share){
    navigator.share({
      title:"Clivia Dreamers Auction",
      text:text,
      url:url
    });
  }else{
    navigator.clipboard.writeText(url);
    alert("Auction link copied. You can now share it.");
  }
}
  function currentBid(lot){
  // Published Supabase lots have authoritative current_bid, even when their
  // browser-side bid history is empty or stale. Never display a cached bid
  // as the current price of a published plant.
  if(lot?.supabaseDisplayOnly){
    const serverBid=Number(lot.currentBid);
    const opening=Number(lot.startBid);
    if(Number.isFinite(serverBid) && serverBid>=0) return Math.max(serverBid,opening||0);
    return Number.isFinite(opening) ? opening : 0;
  }
  if(!lot.bids || lot.bids.length===0) return lot.startBid;
  return Math.max(...lot.bids.map(b=>Number(b.amount)));
}

function nextBid(lot){
  const auction=(state.auctions||[]).find(a=>a.id===lot.auctionId);
  const increment=auction && auction.currency==="EUR" ? 5 : 50;
  // For published cloud lots, use the authoritative current_bid fetched from
  // Supabase; browser-stored bid arrays may be missing or out of date.
  if(lot.supabaseDisplayOnly){
    const start=Number(lot.startBid);
    const highest=Number(lot.currentBid);
    if(!Number.isSafeInteger(start) || start<=0 ||
       !Number.isSafeInteger(highest) || highest<0) return NaN;
    return lot.currentBidderId != null ? Math.max(start,highest+increment) : start;
  }
  if(!lot.bids || lot.bids.length===0) return lot.startBid;
  return currentBid(lot)+increment;
}
      function renderLots(){
  // Auction 1 is the sole current public Clivia auction. This affects display
  // selection only; it does not modify the other auction records or bids.
  const firstPublicAuction=(state.auctions||[]).find(a=>String(a.id)==="AUC-1792928367476");
  // Select the public auction by default only when no valid auction is
  // already selected. Do not override a member's Group Auction selection
  // every time a lot, price or bid is refreshed.
  const selectedAuctionStillExists=(state.auctions||[]).some(
    a=>String(a.id)===String(state.selectedAuctionId)
  );
  if(!selectedAuctionStillExists && firstPublicAuction){
    state.selectedAuctionId=firstPublicAuction.id;
  }
  const box=document.getElementById("lotsGrid");
  let auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);
const currencySymbol=auction && auction.currency==="EUR" ? "€" : "R";
const viewerBidder=(state.bidders||[]).find(
  b=>b.id===state.selectedBidderId
);
const upcomingSellerAuctions=(state.auctions||[])
  .filter(a=>
    a.auctionDate &&
    a.status!=="CLOSED"
  )
  .sort((a,b)=>{
    const aDate=new Date(
      a.auctionDate+"T"+(a.auctionTime || a.preferredAuctionTime || "00:00")
    );

    const bDate=new Date(
      b.auctionDate+"T"+(b.auctionTime || b.preferredAuctionTime || "00:00")
    );

    return aDate-bDate;
  });

const sellerAuctionChoicesHtml=upcomingSellerAuctions.map(a=>{
  const lotsInAuction=(state.lots||[]).filter(
    lot=>lot.auctionId===a.id
  ).length;

  const spacesLeft=Math.max(0,48-lotsInAuction);

  return `
    <div class="notice" style="display:none;
      <b>${a.auctionDate || "Date to be announced"}</b><br>
      Time: ${a.auctionTime || a.preferredAuctionTime || "To be announced"}<br>
      Spaces left: <b>${spacesLeft}</b><br>
      ${
        spacesLeft>0
          ? `<button type="button"
                     class="goldBtn"
                     style="margin-top:8px;"
                     onclick="selectSellerAuction('${a.id}')">
               VIEW AVAILABLE SPACES
             </button>`
          : `<b>FULL</b>`
      }
    </div>
  `;
}).join("");            

// All visitors and recognised members must see the same published plants.
// International eligibility is checked when placing a bid, not when browsing.
const visibleAuctionLots=state.lots.filter(lot=>
  String(lot.auctionId)===String(state.selectedAuctionId) &&
  !["DELETED","WITHDRAWN","CANCELLED","TEST ONLY"].includes(String(lot.status||"").toUpperCase())
);
// LOT-005 was confirmed by the owner as an accidental duplicate of LOT-004.
// Suppress it only when both cards have the same seller, photo and starting bid.
// This changes public display only; it never deletes records, bids or photos.
const originalLot004=visibleAuctionLots.find(l=>Number(l.lotNumber)===4);
const auctionLots=visibleAuctionLots.filter(l=>{
  if(Number(l.lotNumber)!==5 || !originalLot004) return true;
  const photo=x=>String(x.flower||x.flower_image_url||x.sharedFlowerUrl||x.plant||x.plant_image_url||x.sharedPlantUrl||'').trim();
  const sameSeller=String(l.sellerId||'')===String(originalLot004.sellerId||'');
  const samePhoto=Boolean(photo(l)) && photo(l)===photo(originalLot004);
  const samePrice=Number(l.startBid)===Number(originalLot004.startBid);
  // Browser-cached copies can contain different photo URLs for the same image.
  // The owner's confirmed LOT-004/LOT-005 pair also shares breeder, breeding
  // and plant name. Use these additional fields only for this exact pair.
  const norm=v=>String(v||'').trim().toLocaleLowerCase();
  const samePlantDetails=Boolean(norm(l.breeder)) &&
    norm(l.breeder)===norm(originalLot004.breeder) &&
    norm(l.breeding)===norm(originalLot004.breeding) &&
    norm(l.name)===norm(originalLot004.name);
  // A previously deleted LOT-005 can survive in an older browser's localStorage.
  // Once LOT-004 has been confirmed from Supabase, do not render a local-only
  // LOT-005 with the same seller and price. Different photo URL formats must
  // not make the stale duplicate reappear. Never alter underlying bid records.
  const confirmedLot004=originalLot004.supabaseLotId!=null && originalLot004.supabaseDisplayOnly===true;
  const localOnlyLot005=l.supabaseLotId==null;
  const staleDeletedDuplicate=confirmedLot004 && localOnlyLot005 && sameSeller && samePrice;
  // A verified cloud read confirms LOT-004 exists and LOT-005 does not.
  // Suppress only the matching local-only public duplicate; never remove drafts
  // or touch the underlying data, and never hide an actual cloud LOT-005.
  const verified=window.cliviaVerifiedDeleted005?.get(String(state.selectedAuctionId));
  const verifiedStale005=Boolean(verified && localOnlyLot005 &&
    String(l.sellerId||'')===verified.sellerId && Number(l.startBid)===verified.startBid);
  return !((sameSeller && samePrice && (samePhoto || samePlantDetails)) || staleDeletedDuplicate || verifiedStale005);
});
 


  const auctionRows={
  ROW1:auctionLots.filter(lot=>lot.startRow==="ROW1"),
  ROW2:auctionLots.filter(lot=>lot.startRow==="ROW2"),
  ROW3:auctionLots.filter(lot=>lot.startRow==="ROW3"),
  ROW4:auctionLots.filter(lot=>lot.startRow==="ROW4"),
  ROW5:auctionLots.filter(lot=>lot.startRow==="ROW5"),
  ROW6:auctionLots.filter(lot=>lot.startRow==="ROW6")
};  
const auctionRowInfo={
  ROW1:"ROW 1 — STARTING BID R200–R300",
  ROW2:"ROW 2 — STARTING BID R400",
  ROW3:"ROW 3 — STARTING BID R600",
  ROW4:"ROW 4 — STARTING BID R800",
  ROW5:"ROW 5 — STARTING BID R1,000+",
  ROW6:"ROW 6 — SETS / BULK PLANTS — STARTING BID R1,000+"
};            
const displayLots=[...auctionLots];

// ADD PUBLIC TEST LOT WITHOUT CHANGING REAL AUCTION LOTS
if(window.publicTestLot){
  const alreadyDisplayed=displayLots.some(
    lot=>lot.name==="Naudes 777"
  );

  if(!alreadyDisplayed){
    displayLots.unshift({
      ...window.publicTestLot,
      startRow:"ROW1",
      auctionId:state.selectedAuctionId,
      sellerId:null
    });
  }
}
  window.lotPhotoSelections = window.lotPhotoSelections || {};
 const renderedLots=displayLots.map((lot,i)=>{
  const prebidOpen=isCliviaPrebidOpen(lot, auction);
  const seller=(state.sellers||[]).find(s=>s.id===lot.sellerId);
    const high=currentBid(lot);
    const next=nextBid(lot);
    const highest=(lot.bids||[]).slice().sort((a,b)=>b.amount-a.amount)[0];
   
  const hotBidding=lot.extendedCloseUntil && new Date(lot.extendedCloseUntil).getTime()>Date.now();
        const lotCloseTime = lot.extendedCloseUntil
  ? new Date(lot.extendedCloseUntil)
  : (auction && auction.auctionDate && auction.auctionCloseTime
      ? new Date(auction.auctionDate+"T"+auction.auctionCloseTime+":00+02:00")
      : null);

const timeLeftMs = lotCloseTime
  ? lotCloseTime.getTime() - Date.now()
  : 0;

const timeLeftText = timeLeftMs > 0
  ? Math.floor(timeLeftMs / 3600000) + "h " +
    Math.floor((timeLeftMs % 3600000) / 60000) + "m " +
    Math.floor((timeLeftMs % 60000) / 1000) + "s"
  : "CLOSED";

return `
    <div class="lotCard" id="lot-${lot.id}">
    <img src="faded pic.png" alt="Clivia Dreamers background" style="display:none;">
    
   
      <div class="lotTop">
 <span>LOT-${String(lot.lotNumber || (i+1)).padStart(3,"0")}</span>
</div>

    <div class="flowerWrap">

  <img
    id="lotPhoto_${lot.id}"
    
src="${window.lotPhotoSelections?.[lot.id] === 2 && lot.plant ? lot.plant : lot.flower}"

    alt="${escapeHtml(lot.name)} flower"
    data-flower="${lot.flower}"
    data-plant="${lot.plant || ''}"
   
data-photo-number="${window.lotPhotoSelections?.[lot.id] === 2 && lot.plant ? '2' : '1'}"

style="cursor:default;"
    onerror="
      this.style.display='none';
      document.getElementById('photoError_${lot.id}').style.display='block';
    "
  >

  <div id="photoError_${lot.id}"
       style="display:none;text-align:center;padding:20px;color:#ffcc80;">
    PHOTO NOT AVAILABLE
  </div>

  
${lot.plant ? `
  <button
    type="button"
    class="photoSwitchBtn"
    onclick="
      event.preventDefault();
      event.stopPropagation();

      window.lotPhotoSelections =
        window.lotPhotoSelections || {};

      const photo =
        document.getElementById('lotPhoto_${lot.id}');

      if (photo) {
        const nextPhoto =
          photo.dataset.photoNumber === '1' ? 2 : 1;

        photo.src = nextPhoto === 2
          ? photo.dataset.plant
          : photo.dataset.flower;

        photo.dataset.photoNumber = String(nextPhoto);
        window.lotPhotoSelections['${lot.id}'] = nextPhoto;
        this.textContent = String(nextPhoto);
      }

      return false;
    "
    style="
      position:absolute;
      top:6px;
      left:50%;
      transform:translateX(-50%);
      width:30px;
      height:30px;
      border-radius:50%;
      background:white;
      color:black;
      border:2px solid #9acd32;
      padding:0;
      font-size:14px;
      font-weight:bold;
      cursor:pointer;
      z-index:10;
    "
  >1</button>
` : ""}


  ${hotBidding ? `
    <div style="
      position:absolute;
      top:8px;
      left:8px;
      background:linear-gradient(135deg,#ffb3
      font-weight:bold;
      box-shadow:0 0 9px rgba(255,140,0,.75);
      z-index:3;
    ">
      🔥 HOT BIDS
    </div>
  ` : ""}

  ${seller && seller.exporterApproved && lot.exportEligible ? `
  <div style="
    position:absolute;
    top:8px;
    right:8px;
    background:linear-gradient(135deg,#ffb347,#ff8c00,#e66a00);
    color:#111;
    padding:6px 9px;
    border-radius:8px;
    font-size:11px;
    font-weight:bold;
    box-shadow:0 0 9px rgba(255,140,0,.75);
    z-index:3;
  ">
    🌍 VERIFIED EXPORTER
  </div>
` : ""}

</div>
 

<div style="
  width:100%;
  margin-top:8px;
  padding:6px;
  background:linear-gradient(135deg,#baff9b,#36f532,#0bd526);
  border:2px solid #a8ff80;
  border-radius:14px;
  box-shadow:0 0 12px rgba(80,255,80,.65);
  box-sizing:border-box;
">

  <div style="
    display:flex;
    align-items:center;
    gap:5px;
  ">

    <div style="
      flex:1;
      min-width:0;
      text-align:center;
      color:#071407;
      font-weight:900;
    ">
      <div style="font-size:10px;">CURRENT BID</div>

      <div style="font-size:clamp(16px,4vw,24px);">
        ${currencySymbol}${Number(lot.currentBid || lot.startBid || 0).toLocaleString()}
      </div>

      ${prebidOpen ? `
        <div style="
          font-size:9px;
          color:#07582c;
          white-space:nowrap;
        ">
          OPEN FOR PRE-BID
        </div>
      ` : ""}
    </div>

    <button
      type="button"
      onclick="placeBid('${lot.id}')"
      style="
        flex:0 0 38%;
        min-width:0;
        padding:8px 3px;
        background:linear-gradient(135deg,#07582c,#002d19);
        color:#ffd54a;
        border:2px solid #ffd54a;
        border-radius:50px;
        font-size:15px;
        font-weight:900;
        cursor:pointer;
      ">
      ${prebidOpen ? "PRE-BID" : "🔨 BID"}
    </button>

  </div>

  <div style="
    display:flex;
    align-items:center;
    gap:4px;
    margin-top:4px;
  ">
    <span style="
      color:#07582c;
      font-size:10px;
      font-weight:900;
      white-space:nowrap;
    ">
      AUTO LIMIT
    </span>

    <input
      id="autoLimit_${lot.id}"
      type="number"
      min="0"
      step="50"
      placeholder="R MAX"
      aria-label="Private automatic bid limit"
      style="
        flex:1;
        min-width:0;
        width:100%;
        height:27px;
        box-sizing:border-box;
        background:white;
        color:black;
        border:1px solid #07582c;
        border-radius:6px;
        padding:3px;
        font-size:12px;
      "
    >

    <button
      type="button"
      onclick="setAutoBidLimit('${lot.id}')"
      style="
        flex:0 0 auto;
        height:27px;
        padding:2px 8px;
        background:#07582c;
        color:white;
        border:1px solid #ffd54a;
        border-radius:6px;
        font-size:11px;
        font-weight:900;
        cursor:pointer;
      ">
      SET
    </button>
  </div>

</div>

      <div class="lotBody">
  <div style="
    text-align:center;
    margin:8px 0 10px 0;
    padding:7px;
    border:1px solid rgba(255,140,0,.45);
    border-radius:8px;
    font-size:17px;
    font-weight:bold;
  ">
    Starting Bid:
    <span style="
      color:#ff8c00;
      font-size:22px;
      font-weight:bold;
    ">
      ${currencySymbol}${lot.startBid}
    </span>
  </div>

 <div class="small" style="margin-top:6px;font-size:16px !important;line-height:1.5;">
  <b>Breeding:</b> ${escapeHtml(lot.breeding || "Not supplied")}
</div>

<div class="small" style="margin-top:4px;">
  <b>Breeder:</b> ${escapeHtml(lot.breeder || "Not supplied")}
</div>

${lot.description ? `
  <div class="small" style="margin-top:6px;">
    <b>Description:</b> <span data-wa-public-description>${escapeHtml(lot.description)}</span>
  </div>
` : ""}

${lot.trophy ? `
  <div class="small" style="margin-top:4px;">
    <b>Award:</b> ${escapeHtml(lot.trophy)}
  </div>
` : ""}

<div class="small" style="margin-top:4px;font-weight:bold;">
  ${prebidOpen ? "Pre-bidding open" : "Time Left: " + timeLeftText}
</div>
${lot.exportEligible ? `
  <div class="notice" style="margin:8px 0;">
    🌍 INTERNATIONAL / EXPORT ELIGIBLE
  </div>
` : ''}
      
${seller ? `
<div class="auctionSellerName" style="
  margin:10px 0;
  font-size:12px;
  font-weight:800;
  line-height:1.4;
  overflow-wrap:anywhere;
">
  🌿 Seller: ${escapeHtml(seller.name)}
  ${Number(seller.completedSales||0)>=5
    ? '<div style="font-size:13px;color:#9acd32;">✅ Trusted Seller</div>'
    : ''}
</div>

<div class="auctionSellerStats" style="
  margin:8px 0 12px;
  padding:10px;
  background:#102417;
  color:#ffffff;
  border:1px solid #496b42;
  border-radius:9px;
  display:flex;
  flex-direction:column;
  gap:9px;
  font-size:14px;
  font-weight:bold;
  line-height:1.5;
">
  <div>
    🏆 Successful Deals:
    <strong style="color:#ffad32;font-size:18px;">
      ${Number(seller.completedSales||0)}
    </strong>
  </div>

  <div>
    😊 Happy Buyers:
    <strong style="color:#ffad32;font-size:18px;">
      ${Math.min(Number(seller.happyBuyers||0),Number(seller.completedSales||0))}
    </strong>
  </div>
</div>
` : ''}

        ${lot.preferredAuctionTime ? '<div class="small">Preferred auction time: '+lot.preferredAuctionTime+'</div>' : ''}

<div class="meta" style="margin-top:8px;">
  🌿 <b>Leaves:</b> ${lot.leaves || 0}
  &nbsp;&nbsp;•&nbsp;&nbsp;
  🌱 <b>Offsets:</b> ${lot.offsets || 0}
</div>

${isHotDeal(lot) ? `
  <div style="
    margin:10px auto;
    width:max-content;
    background:#b3261e;
    color:white;
    padding:7px 14px;
    border-radius:10px;
    font-size:16px;
    font-weight:bold;
    box-shadow:0 0 10px rgba(255,80,40,.45);
  ">
    🔥 HOT DEAL — ${Array.isArray(lot.bids) ? lot.bids.length : Number(lot.bidCount || 0)} BIDS
  </div>
` : ""}
        
<div style="margin:12px 8px 4px;text-align:center;">
 
<button type="button"
  onclick="openCliviaChatsFromAuction()"
  style="
    width:100%;
    max-width:100%;
    background:#C3B47B;
    color:#000;
    border:2px solid #FFA94D;
    border-radius:6px;
    padding:3px 2px;
    cursor:pointer;
    box-sizing:border-box;
    overflow:hidden;
  ">

  <span style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:100%;">

    <span style="display:flex;justify-content:center;">
      <svg width="40" height="40" viewBox="0 0 64 64">
        <g fill="#F184A8" stroke="#B73570">
          <ellipse cx="32" cy="17" rx="11" ry="16"/>
          <ellipse cx="32" cy="17" rx="11" ry="16" transform="rotate(72 32 32)"/>
          <ellipse cx="32" cy="17" rx="11" ry="16" transform="rotate(144 32 32)"/>
          <ellipse cx="32" cy="17" rx="11" ry="16" transform="rotate(216 32 32)"/>
          <ellipse cx="32" cy="17" rx="11" ry="16" transform="rotate(288 32 32)"/>
        </g>
        <circle cx="32" cy="32" r="9" fill="#FFD442" stroke="#D69A1A" stroke-width="2"/>
      </svg>
    </span>

<span style="font-size:9px;font-weight:900;white-space:nowrap;">CLIVIA CHATS</span>

    <span style="display:flex;justify-content:center;">
      <svg width="40" height="40" viewBox="0 0 32 32">
        <path d="M5 5 H27 Q29 5 29 8 V22 Q29 25 26 25 H13 L6 30 V25 H5 Q3 25 3 22 V8 Q3 5 5 5 Z" fill="#003366"/>
        <circle cx="10" cy="15" r="2" fill="#C3B47B"/>
        <circle cx="16" cy="15" r="2" fill="#C3B47B"/>
        <circle cx="22" cy="15" r="2" fill="#C3B47B"/>
      </svg>
    </span>

  </span>
</button>

</div>

<div class="plantShareRow">

  <button type="button"
    onclick="shareLotWhatsApp('${lot.id}')"
    title="Share on WhatsApp"
    aria-label="Share on WhatsApp"
    style="background:#25D366;color:white;">
    <span class="shareIcon">
      <img src="https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/whatsapp.svg"
           alt="WhatsApp"
           style="width:18px;height:18px;filter:brightness(0) invert(1);">
    </span>
  </button>

  <button type="button"
    onclick="shareLotFacebook('${lot.id}')"
    title="Share on Facebook"
    aria-label="Share on Facebook"
    style="background:#1877f2;color:white;">
    <span class="shareIcon">
      <img src="https://cdn.jsdelivr.net/npm/simple-icons@v15/icons/facebook.svg"
           alt="Facebook"
           style="width:18px;height:18px;filter:brightness(0) invert(1);">
    </span>
  </button>

  <button type="button"
    onclick="shareLot('${lot.id}')"
    title="Share using other apps"
    aria-label="Share using other apps"
    style="background:#ffcc80;color:black;">
    <span class="shareIcon">
      <svg width="18" height="18" viewBox="0 0 24 24"
           fill="none" stroke="black" stroke-width="2"
           stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M2 12h20"/>
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1-4-10z"/>
      </svg>
    </span>
  </button>

</div>
<div class="auctionLotShareCaption">INVITE FRIENDS AND PARTNERS</div>

      </div>
    </div>`;
});

const rowOrder=["ROW1","ROW2","ROW3","ROW4","ROW5","ROW6"];

const auctionRowsHtml=rowOrder.map(rowKey=>{
  const rowLots=displayLots
    .map((lot,index)=>({lot,index}))
    .filter(item=>item.lot.startRow===rowKey);

 const rowCards=rowLots
  .map(item=>renderedLots[item.index]);

const samplesNeeded=Math.max(0,4-rowLots.length);

for(let i=0;i<samplesNeeded;i++){
  rowCards.push(`
   <div class="lotCard sampleLot" style="cursor:pointer;">
     <div class="lotTop" style="
  display:flex;
  justify-content:space-between;
  align-items:center;
">
  <span>SAMPLE</span>

  <span style="
    color:#ff8c00;
    font-size:15px;
    font-weight:900;
  ">
    ${({
      ROW1:"R200–R300",
      ROW2:"R400",
      ROW3:"R600",
      ROW4:"R800",
      ROW5:"R1,000+",
      ROW6:"R1,000+"
    })[rowKey] || ""}
  </span>
</div>

      <div class="flowerWrap" style="position:relative;">
        <img src="faded pic.png"
             alt="Sample Clivia flower"
             style="width:100%;height:100%;object-fit:cover;opacity:0.35;">

       <div class="sampleLoadHere" onclick="openNormalCliviaLoading()" style="
          position:absolute;
          inset:0;
          display:flex;
          align-items:center;
          justify-content:center;
          font-size:28px;
          font-weight:900;
          color:#7ddcff;
          letter-spacing:2px;
          text-shadow:0 2px 8px #000;
          pointer-events:auto;
          cursor:pointer;
        ">
          LOAD HERE
        </div>
      </div>

      <div class="lotBody">


<div class="lotName sampleAvailableSpace"
     style="font-size:17px !important;
            text-align:center;
            font-weight:900;
            color:#d8ff9b;
            line-height:1.2;
            white-space:normal;
            padding:8px 2px;">
  Load Your Plant or Plants
</div>

      </div>
    </div>
  `);
}

const rowCardsHtml=rowCards.join("");

     return `
  <div class="auctionRowBlock" style="margin-bottom:24px;">

    <div style="display:flex;align-items:center;gap:4px;width:100%;">

<button type="button"
    class="auctionScrollArrow"
    onclick="scrollAuctionRow(this,-1)"
    style="
      width:26px;
      height:46px;
      flex:0 0 26px;
      border:1px solid #4c7654;
      border-radius:10px;
      background:#111a13;
      color:#9cff57;
      font-size:16px;
      font-weight:bold;
      cursor:pointer;
    ">
    ◀
  </button>

<div class="auctionRowScroll">
    ${rowCardsHtml}
  </div>

 <button type="button"
    class="auctionScrollArrow"
    onclick="scrollAuctionRow(this,1)"
    style="
      width:26px;
      height:46px;
      flex:0 0 26px;
      border:1px solid #4c7654;
      border-radius:10px;
      background:#111a13;
      color:#9cff57;
      font-size:16px;
      font-weight:bold;
      cursor:pointer;
    ">
    ▶
  </button>

</div>
    </div>
  `;
}).join("");
 const sellerAuction=(state.auctions||[]).find(
  a=>a.id===state.selectedAuctionId
);

box.innerHTML=`
  <div id="availableAuctionSpaces">

   <div class="notice"
     style="
       margin-bottom:14px;
       display:flex;
       justify-content:space-between;
       align-items:center;
       gap:20px;
       flex-wrap:wrap;
     ">

  <div>
    <b>AVAILABLE AUCTION SPACES</b><br>

    Date:
    ${sellerAuction?.auctionDate || "To be announced"}
    <br>

    Time:
    ${sellerAuction?.auctionTime ||
      sellerAuction?.preferredAuctionTime ||
      "To be announced"}
    <br>

    <span style="color:#d8ff9b;font-weight:bold;">
      Auction Date:
      ${sellerAuction?.auctionDate || "To be announced"}
      &nbsp; | &nbsp;

      Closes:
      ${sellerAuction?.auctionCloseTime || "--"}
      &nbsp; | &nbsp;

     Time Remaining:
${
  sellerAuction &&
  sellerAuction.auctionDate &&
  sellerAuction.auctionCloseTime
    ? (() => {
        const closeTime = new Date(
          sellerAuction.auctionDate +
          "T" +
          sellerAuction.auctionCloseTime +
          ":00+02:00"
        );

        const ms = closeTime.getTime() - Date.now();

        if(ms <= 0) return "CLOSED";

        return (
          Math.floor(ms / 3600000) + "h " +
          Math.floor((ms % 3600000) / 60000) + "m " +
          Math.floor((ms % 60000) / 1000) + "s"
        );
      })()
    : "--"
}
    </span>

    <br>

  </div>

  <!-- LOAD BUTTON ON RIGHT SIDE -->
  <button type="button"
    onclick="openNormalCliviaLoading()"
    style="
      margin-left:auto;
      background:#263b2b;
      color:white;
      border:1px solid #405c43;
      border-radius:8px;
      padding:14px 20px;
      font-size:15px;
      font-weight:bold;
      cursor:pointer;
    ">
    LOAD FOR THE NEXT AUCTION
  </button>

</div>

${auctionRowsHtml}


</div>
`;       

const sharedLotId=window.location.hash.replace("#lot=","");
const sharedLotData=state.lots.find(lot=>lot.id===sharedLotId);
// Shared links must not switch the public display away from Auction 1.
// A link to a different auction is simply not highlighted here.
if(window.location.hash.startsWith("#lot=")){
  const sharedLot=document.getElementById("lot-"+sharedLotId);
  if(sharedLot){
    sharedLot.scrollIntoView({behavior:"smooth",block:"start"});
  }
}

const activeHotBidding=auctionLots.some(lot=>
  lot.extendedCloseUntil &&
  new Date(lot.extendedCloseUntil).getTime()>Date.now()
);

if(activeHotBidding || state.settings.open){
  setTimeout(renderLots,1000);
}
  if(!activeHotBidding && state.settings.open){
  const auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);
  if(auction && auction.auctionDate && auction.auctionCloseTime){
    const normalClose=new Date(auction.auctionDate+"T"+auction.auctionCloseTime+":00+02:00").getTime();
    if(Date.now()>normalClose && !activeHotBidding){
      state.settings.open=false;
      createInvoices();
      save();
      updateHeader();
    }
  }
}
}
 


function testOwnerBid(lotId) {
  const lot = (state.lots || []).find(
    l => String(l.id) === String(lotId)
  );

  if (!lot) {
    alert("Test plant not found.");
    return;
  }

  const auction = (state.auctions || []).find(
    a => String(a.id) === String(lot.auctionId)
  );

  const currencySymbol = auction?.currency === "EUR" ? "€" : "R";
  const increment = auction?.currency === "EUR" ? 5 : 50;

  window.ownerTestBids = window.ownerTestBids || {};

  const current = window.ownerTestBids[lotId] ??
    Number(lot.currentBid || lot.startBid || 0);

  const next = current + increment;

  if (!confirm(
    "TEST BID ONLY\n\n" +
    "Plant: " + lot.name + "\n" +
    "Current test amount: " + currencySymbol + current + "\n" +
    "Next test bid: " + currencySymbol + next + "\n\n" +
    "Confirm test bid?"
  )) return;

  window.ownerTestBids[lotId] = next;

  alert(
    "TEST BID ACCEPTED\n\n" +
    lot.name + "\n" +
    "Test current bid: " + currencySymbol + next + "\n\n" +
    "Real auction price remains unchanged."
  );
}

const cliviaBidRequestsInFlight = new Set();
async function placeBid(lotId){
  if(cliviaBidRequestsInFlight.has(String(lotId))){
    alert("A bid for this plant is already being checked. Please wait.");
    return;
  }
  cliviaBidRequestsInFlight.add(String(lotId));
  try {
  const sharedDisplayLot=(state.lots||[]).find(l=>String(l.id)===String(lotId));
  // Published cloud lots retain their legacy website ID for display, but bids
  // must always use the verified numeric Supabase lots.id. Never guess an ID.
  if(sharedDisplayLot?.supabaseDisplayOnly &&
     (!Number.isSafeInteger(Number(sharedDisplayLot.supabaseLotId)) ||
      Number(sharedDisplayLot.supabaseLotId)<=0)){
    alert("This plant has no verified Supabase lot ID. No bid was placed.");
    return;
  }
  const auction=(state.auctions||[]).find(a=>String(a.id)===String(state.selectedAuctionId));
  // Fail closed if the selected auction is missing: never infer a currency,
  // opening time or bidding limit from an unrelated auction.
  if(!auction){
    alert("Auction information is unavailable. Refresh the page before bidding. No bid was placed.");
    return;
  }
  if(auction.currency!=="ZAR"){
    alert("This Clivia bidding connection currently supports ZAR auctions only. No bid was placed.");
    return;
  }
  const currencySymbol="R";
  // Do not trust the browser's cached open/closed flag for real bidding.
  // Supabase independently checks the auction's LIVE status and closing time.
  const lot=(state.lots||[]).find(l=>String(l.id)===String(lotId));
  // Never submit a lot belonging to a different auction, even when its card
  // remains visible after navigating between auctions.
  if(!lot || String(lot.auctionId)!==String(auction.id)){
    alert("This plant does not belong to the selected auction. Refresh before bidding. No bid was placed.");
    return;
  }
  // The local auction schedule may be stale or differ from the server's
  // timestamp and per-lot extension. Never decide the live closing time
  // using browser fields. The authenticated Supabase transaction verifies
  // LIVE status, lot OPEN status, and the effective close time atomically.
  // A local LOADING / unscheduled auction is not eligible for live bids.
  const auctionPhase=String(auction.status||"").toUpperCase();
  const isPrebid=["LOADING","PREBID"].includes(auctionPhase);
  const expectedStatus=isPrebid?"PREBID":"OPEN";
  if(!isPrebid && auctionPhase!=="LIVE"){
    alert("Live bidding is not open for this auction. No bid was placed.");
    return;
  }
  const bidder=(state.bidders||[]).find(b=>String(b.id)===String(state.selectedBidderId));
   if(!lot){ alert("Plant not found. No bid has been placed."); return; }
  if(!bidder){
    if(isPrebid) await showCliviaPrebidSignIn(lotId);
    else {
      alert("Please sign in or register before bidding.");
      showPage("register");
    }
    return;
  }
  // Do not decide ownership using cached seller names or email addresses.
  // The server verifies the authenticated user's ownership of the actual lot.
 // Verify the bidder's existing Supabase login
const { data, error } =
  await cliviaSupabase.auth.getUser();

const user = data?.user;

if(
  error ||
  !user ||
  !user.email_confirmed_at ||
  String(bidder.authUserId||"") !== String(user.id)
){
  if(isPrebid) await showCliviaPrebidSignIn(lotId);
  else {
    alert("Please sign in to your registered account before bidding.");
    showPage("register");
  }
  return;
}
  // International eligibility and payment are checked against current
  // database records by the secure bidding transaction. Cached browser
  // flags may be outdated after an administrator approves a bidder.

{
  // All real bidders, including owner test accounts, must pass server-backed checks.
  // Display-only precheck. The server must independently enforce
  // the final capacity, bank and identity requirements.
  const { data: bankDetails, error: bankError } =
    await cliviaSupabase
      .from("bidder_bank_details")
      .select("bank_confirmed,ownership_confirmed,account_number")
      .eq("auth_user_id", user.id)
      .maybeSingle();

  if(bankError){
    alert("Unable to check your bank account status. No bid has been placed.");
    return;
  }
  if(!bankDetails?.account_number || bankDetails.ownership_confirmed !== true){
    alert("Confirm ownership of your registered bank account in MY ACCOUNT before bidding. No bank document is required for the free R2,000 tier.");
    showPage("register");
    return;
  }
  // Higher-capacity bidding requires verified bank documentation.
  // Never treat a browser-side check as approval or a substitute for server checks.
  // Check the actual approved tier, not a browser-editable bidder value.
  // If this cannot be verified, do not let the bank-document check be bypassed.
  const {data:verifiedTier,error:verifiedTierError}=await cliviaSupabase.rpc("clivia_my_capacity_zar");
  const approvedTier=Number(verifiedTier);
  if(verifiedTierError || !Number.isSafeInteger(approvedTier) || approvedTier<2000){
    alert("Unable to verify your approved bidding tier. No bid was placed.");
    return;
  }
  if(approvedTier >= 5000 && bankDetails.bank_confirmed !== true){
    showBankVerificationPopup();
    return;
  }
}

  // The locally cached paymentHold flag may remain set after Admin clears a hold.
  // Do not reject a bid using stale browser data. The authenticated bid
  // transaction checks the authoritative payment-hold record on the server
  // and must refuse bids while the hold remains active.
  // Invoice arrays in the browser may be stale or incomplete. Use the
  // authenticated database's invoice check, which includes seller fees.
  const {data:hasUnpaidFees,error:unpaidFeesError} =
    await cliviaSupabase.rpc("clivia_my_unpaid_fees");
  if(unpaidFeesError || hasUnpaidFees !== false){
    alert(unpaidFeesError
      ? "Unable to verify outstanding fees. No bid was placed."
      : "Outstanding fees must be settled before bidding. No bid was placed.");
    return;
  }

  // Refresh the live price immediately before asking for a bid. A card may
  // have been rendered before another member placed a higher bid.
  if(lot.supabaseDisplayOnly){
    const liveLotId=Number(lot.supabaseLotId);
    if(!Number.isSafeInteger(liveLotId) || liveLotId<=0){
      alert("This plant has no valid server lot ID. No bid was placed.");
      return;
    }
    const {data:freshLot,error:freshLotError}=await cliviaSupabase
      .from("lots")
      .select("id,starting_bid,current_bid,current_bidder_id,minimum_increment,status")
      .eq("id",liveLotId).maybeSingle();
    if(freshLotError || !freshLot){
      alert("Unable to refresh this plant's live price. No bid was placed.");
      return;
    }
    if(String(freshLot.status||"").toUpperCase()!==expectedStatus){
      alert("This plant is not open for bidding. No bid was placed.");
      return;
    }
    // The live Clivia auction requires R50 steps. Never show a R50
    // confirmation while the server would validate a different increment.
    if(Number(freshLot.minimum_increment)!==50){
      alert("This plant's server bidding increment is not R50. The auction administrator must correct it before live bidding. No bid was placed.");
      return;
    }
    // Keep the browser lot in sync with the verified server row. Without
    // updating status, an old card status can reject an otherwise OPEN lot.
    lot.status=freshLot.status;
    lot.startBid=Number(freshLot.starting_bid);
    lot.currentBid=Number(freshLot.current_bid??freshLot.starting_bid);
    lot.currentBidderId=freshLot.current_bidder_id;
  }
  const required = nextBid(lot);
  if (!Number.isSafeInteger(required) || required <= 0) {
    alert("Unable to calculate the next bid.");
    return;
  }
  // Members may offer more than the minimum. The server remains authoritative.
  const increment = auction.currency === "EUR" ? 5 : 50;
  const enteredBid = prompt(
    "MINIMUM BID: R" + required.toLocaleString("en-ZA") +
    "\nEnter your bid amount (R" + increment + " steps):",
    String(required)
  );
  if (enteredBid === null) return;
  const cleanedBid = enteredBid.trim().replace(/^R\s*/i,"").replace(/\s/g,"");
  if (!/^\d+$/.test(cleanedBid)) {
    alert("Enter a whole-rand bid amount.");
    return;
  }
  const amount = Number(cleanedBid);
  if (!Number.isSafeInteger(amount) || amount < required ||
      (amount - required) % increment !== 0) {
    alert("Bid at least R" + required.toLocaleString("en-ZA") +
          " in R" + increment + " increments.");
    return;
  }

const confirmed = confirm(
  "CONFIRM YOUR BID\n\n" +
  "Plant: " + (lot.name || "Clivia") + "\n" +
  "Your bid: " + currencySymbol + amount.toLocaleString() +
  "\n\nDo you confirm this bid?"
);

if (!confirmed) {
  return;
}
  const bidStep=50;
  // Capacity and exposure must come from the authenticated database, not
  // cached lots or browser-editable bidder records. The server transaction
  // remains the final authority and may reject the bid after this preview.
  const {data:remainingCapacity,error:remainingError} =
    await cliviaSupabase.rpc("clivia_my_remaining_capacity_zar");
  const remaining=Number(remainingCapacity);
  if(remainingError || remainingCapacity == null || !Number.isFinite(remaining) || remaining < 0){
    alert("Unable to verify your remaining bidding capacity. No bid was placed.");
    return;
  }
  // Do not reject here based on remaining capacity: a bidder raising their
  // own winning bid replaces the existing commitment rather than adding it.
  // The transaction computes that replacement safely with row locks.
  if(remaining <= 200){
    console.info("Bidding capacity is nearly exhausted; the server will check this bid.");
  }

// Validate the bid increase rather than requiring the total bid to be
// divisible by R50. A valid opening price need not be a multiple of R50.
// An opening price is not an existing bid. Requiring an extra R50
// on an unbid lot incorrectly prevents the first valid opening bid.
const previousHighest=lot.supabaseDisplayOnly
  ? (lot.currentBidderId != null ? Math.max(0,Number(lot.currentBid)||0) : 0)
  : (lot.bids||[]).reduce((max,b)=>Math.max(max,Number(b.amount)||0),0);
if(!Number.isFinite(amount) || !Number.isSafeInteger(amount) ||
   (previousHighest>0 && amount-previousHighest<bidStep)){
  alert("The bid must increase by at least "+currencySymbol+bidStep+".");
  return;
}
if(amount<required){
  alert("Minimum valid bid is "+currencySymbol+required);
  return;
}
  // Real bids must be written atomically by the verified Supabase transaction.
  // The database retains its independent safety lock until security tests pass.
  if(auction?.currency !== "ZAR"){
    alert("This auction currency is not supported by the Clivia ZAR bidding transaction. No bid was placed.");
    return;
  }
  const serverLotId=Number(lot.supabaseLotId);
  // Browser-only lot IDs are not authoritative database identifiers.
  // A published lot must have a real server ID and be OPEN for live bids.
  // The database independently rechecks these values within its transaction.
  if(lot.supabaseDisplayOnly && String(lot.status||"").toUpperCase()!==expectedStatus){
    alert("This plant is not open for bidding. No bid was placed.");
    return;
  }
  if(!Number.isSafeInteger(serverLotId) || serverLotId<=0){
    alert("This plant is not linked to a valid server lot. No bid was placed.");
    return;
  }
  // A second bidder may have raised the price while this member was
  // entering and confirming a bid. Recheck the server lot immediately before
  // submitting, and never silently increase the amount the member approved.
  if(lot.supabaseDisplayOnly){
    const {data:latestLot,error:latestLotError}=await cliviaSupabase
      .from("lots")
      .select("id,starting_bid,current_bid,current_bidder_id,minimum_increment,status")
      .eq("id",serverLotId).maybeSingle();
    if(latestLotError || !latestLot){
      alert("Unable to confirm the latest plant price. No bid was placed.");
      return;
    }
    if(String(latestLot.status||"").toUpperCase()!==expectedStatus){
      alert("This plant has closed for bidding. No bid was placed.");
      return;
    }
    if(Number(latestLot.minimum_increment)!==50){
      alert("The server bidding increment changed or is not R50. No bid was submitted.");
      return;
    }
    const latestStart=Number(latestLot.starting_bid);
    const latestHighest=Number(latestLot.current_bid);
    if(!Number.isSafeInteger(latestStart) || latestStart<=0 ||
       !Number.isSafeInteger(latestHighest) || latestHighest<0){
      alert("The current bidding price is invalid. No bid was placed.");
      return;
    }
    const latestRequired=latestLot.current_bidder_id == null
      ? latestStart : Math.max(latestStart,latestHighest+50);
    if(amount<latestRequired || (amount-latestRequired)%50!==0){
      lot.startBid=latestStart;
      lot.currentBid=latestHighest;
      lot.currentBidderId=latestLot.current_bidder_id;
      alert("Another bid changed the minimum to R"+
        latestRequired.toLocaleString("en-ZA")+
        ". Your earlier amount was not submitted. Please bid again.");
      renderLots();
      return;
    }
  }
  // Recheck the authenticated session immediately before submission.
  // A user may sign out or switch accounts while the confirmation dialog is open.
  // The database must independently verify auth.uid() and every bidding rule.
  const {data:latestAuth,error:latestAuthError}=await cliviaSupabase.auth.getUser();
  if(latestAuthError || !latestAuth?.user ||
     !latestAuth.user.email_confirmed_at ||
     String(latestAuth.user.id)!==String(user.id) ||
     String(latestAuth.user.id)!==String(bidder.authUserId||"")){
    alert("Your signed-in account changed or expired. Sign in again before bidding. No bid was placed.");
    return;
  }
  // The per-lot lock was already acquired at the start of placeBid().
  // Do not check it again here: doing so rejects every valid numeric lot.
  try{
    const {data:bidId,error:bidError}=await cliviaSupabase.rpc(
      isPrebid ? "clivia_place_open_prebid" : "place_clivia_bid_transaction",
      isPrebid ? {p_lot_id:serverLotId,p_amount:amount} : {p_auth_user_id:user.id,p_lot_id:serverLotId,p_amount:amount}
    );
    if(bidError){
      const serverMessage=String(bidError.message||"Unknown error");
      const locked=/Bidding activation pending final security checks/i.test(serverMessage);
      // A competing bid can arrive between the final browser refresh and the
      // server's row lock. Refresh the authoritative price, never resubmit or
      // silently increase the amount the member confirmed.
      if(/Invalid bid (amount|increment)/i.test(serverMessage) && lot.supabaseDisplayOnly){
        try{
          const {data:changedLot,error:changedError}=await cliviaSupabase
            .from("lots")
            .select("starting_bid,current_bid,current_bidder_id,status")
            .eq("id",serverLotId).maybeSingle();
          if(!changedError && changedLot){
            lot.startBid=Number(changedLot.starting_bid);
            lot.currentBid=Number(changedLot.current_bid??changedLot.starting_bid);
            lot.currentBidderId=changedLot.current_bidder_id;
            lot.status=changedLot.status;
            renderLots();
            alert("The bid price changed before the server could accept your bid. The plant price has been refreshed. Please review the new minimum and bid again. No bid was placed.");
            return;
          }
        }catch(refreshError){console.warn("Unable to refresh rejected bid",refreshError);}
      }
      alert(locked
        ? "Real bidding is not active yet. The secure server is still locked. No bid was placed."
        : "Bid not accepted by the server: "+serverMessage+". No bid was recorded by this page.");
      return;
    }
    if(bidId==null){
      alert("The server did not confirm a bid ID. Please refresh and check before trying again.");
      return;
    }
    alert("Your bid was accepted by the server. Bid reference: "+String(bidId));
    if(typeof loadCliviaLotsFromSupabase==="function"){
      try{await loadCliviaLotsFromSupabase();}catch(refreshError){console.warn("Bid accepted but refresh failed",refreshError);}
    }
    renderLots();
  }catch(bidError){
    console.error("Secure bidding request failed",bidError);
    alert("Unable to confirm the bid. Refresh and check your bids before trying again.");
  }
  } finally {
    cliviaBidRequestsInFlight.delete(String(lotId));
  }
}
   function selectSellerAuction(auctionId){
  const auction=(state.auctions||[]).find(
    a=>a.id===auctionId
  );

 if(!auction){
  alert("That auction could not be found.");
  return;
}
}

function hidePhotoModal(){
  document.getElementById("photoModal").classList.add("hidden");
}

function closePhotoModal(e){
  if(e.target.id==="photoModal") hidePhotoModal();
}
function getNextAuction(currentAuction){

  if(!currentAuction ||
     !currentAuction.auctionDate ||
     !currentAuction.auctionTime) return null;

  const auctionStart = a =>
    new Date(
      a.auctionDate+"T"+a.auctionTime+":00+02:00"
    ).getTime();

  const currentStart=auctionStart(currentAuction);

  return (state.auctions||[])
    .filter(a=>
      a.id!==currentAuction.id &&
      a.type===currentAuction.type &&
      a.auctionDate &&
      a.auctionTime &&
      auctionStart(a)>currentStart &&
      auctionStart(a)>Date.now()
    )
    .sort((a,b)=>
      auctionStart(a)-auctionStart(b)
  )[0] || null;
}

function setAuctionOpen(open){
  if(!open){
    const confirmed=confirm(
      "CLOSE AUCTION?\n\n" +
      "This will close the auction and create invoices for winning bidders, " +
      "unless HOT BIDDING is still active.\n\n" +
      "Do you want to continue?"
    );

    if(!confirmed) return;
  }

  state.settings.open=open;

  if(!open){
    const hotLot=(state.lots||[]).some(lot=>
  lot.auctionId===state.selectedAuctionId &&
  lot.extendedCloseUntil &&
  new Date(lot.extendedCloseUntil).getTime()>Date.now()
);
    if(!hotLot){
  createInvoices();

  const currentAuction=(state.auctions||[]).find(
    a=>a.id===state.selectedAuctionId
  );
  rolloverUnsoldLots(currentAuction);        
}

if(hotLot){
  state.settings.open=true;
}
}

  save();
  updateHeader();
 alert(open
  ? "Auction opened."
  : (state.settings.open
      ? "Normal auction closed. HOT BIDDING is still continuing."
      : "Auction closed. Invoices created and unsold lots checked for rollover."
    )
);
}

function createInvoices(){
  const alreadyCreated=(state.invoices||[]).some(inv=>
  inv.auctionId===state.selectedAuctionId &&
  inv.type==="BUYER_INVOICE"
);
if(alreadyCreated) return;
  const winners={};

  state.lots.filter(lot=>lot.auctionId===state.selectedAuctionId).forEach(lot=>{
    if(!lot.bids || lot.bids.length===0) return;

    const winningBid=lot.bids.slice().sort((a,b)=>b.amount-a.amount)[0];

    if(!winners[winningBid.bidderId]){
     winners[winningBid.bidderId]={
  id:crypto.randomUUID(),
  type:"BUYER_INVOICE",
  bidderId:winningBid.bidderId,
  auctionId:state.selectedAuctionId,
auctionCountry:(state.auctions.find(a=>a.id===state.selectedAuctionId)||{}).country||"",
currency:(state.auctions.find(a=>a.id===state.selectedAuctionId)||{}).currency||"ZAR",
        bidderName:winningBid.bidderName,
        bidderFullName:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).name||winningBid.bidderName,
        bidderPhone:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).phone||"",
        bidderEmail:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).email||"",
        bidderTown:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).town||"",
        bidderProvince:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).province||"",
        bidderCountry:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).country||"",
        deliveryMethod:"",
        bidderAddress:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).address||"",
        bidderSuburb:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).suburb||"",
        bidderCountry:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).country||"",
        bidderPostalCode:(state.bidders.find(b=>b.id===winningBid.bidderId)||{}).postalCode||"",
        auctionId:state.selectedAuctionId,
        lots:[],
     total:0,
status:"UNPAID"
      };
    }

    winners[winningBid.bidderId].lots.push({
      lot:lot.name,
      sellerId:lot.sellerId,
      amount:winningBid.amount,
        paymentAccountNumber:"",
paymentStatus:"UNPAID",
      sellerPaidConfirmed:false,
    happyBuyerConfirmed:false
    });

    winners[winningBid.bidderId].total+=Number(winningBid.amount);
  });

   const newInvoices = Object.values(winners);

  if(newInvoices.length === 0){
    save();
    return;
  }

  state.invoices=[
    ...(state.invoices||[]),
    ...newInvoices
  ];

  save();
  renderInvoices();
}

  function recordBuyerPayment(invoiceId,lotIndex,paymentAccountNumber){
  const invoice=(state.invoices||[]).find(inv=>inv.id===invoiceId);
  if(!invoice || !invoice.lots || !invoice.lots[lotIndex]) return;

  const sale=invoice.lots[lotIndex];
  const bidder=(state.bidders||[]).find(b=>b.id===invoice.bidderId);
  if(!bidder) return;

  const usedAccount=String(paymentAccountNumber||"").trim();
  if(!usedAccount) return;

  sale.paymentAccountNumber=usedAccount;

  const approved=(bidder.approvedPaymentAccounts||[]).includes(usedAccount);

  if(approved){
    sale.paymentStatus="AWAITING_SELLER_CONFIRMATION";
  }else{
    sale.paymentStatus="ON_HOLD";
    sale.sellerConfirmationDeadline=new Date(Date.now()+28*60*60*1000).toISOString();
const sale=invoice.lots[lotIndex];
    bidder.paymentHold=true;
    bidder.paymentHoldReason="Payment received from unregistered bank account "+usedAccount;
  }

  save();
  renderInvoices();
}
  function confirmSellerPayment(invoiceId,lotIndex){
  const invoice=(state.invoices||[]).find(inv=>inv.id===invoiceId);
  if(!invoice || !invoice.lots || !invoice.lots[lotIndex]) return;
const activeSellerId=document.getElementById("sellerSelect")?.value || "";
if(!activeSellerId || activeSellerId!==invoice.lots[lotIndex].sellerId){
  alert("Only the seller of this item can confirm payment received.");
  return;
}
  const sale=invoice.lots[lotIndex];
  if(
  sale.paymentStatus==="ON_HOLD" &&
  sale.sellerConfirmationDeadline &&
  Date.now()>new Date(sale.sellerConfirmationDeadline).getTime()
){
  sale.paymentStatus="ADMIN_REVIEW";
  alert("The 28-hour seller confirmation period has expired. This payment now requires Admin review.");
  save();
  renderInvoices();
  return;
}  
  if(sale.sellerPaidConfirmed) return;

  const seller=(state.sellers||[]).find(s=>s.id===sale.sellerId);
  if(!seller) return;
  const bidder=(state.bidders||[]).find(b=>b.id===invoice.bidderId);

if(bidder && sale.paymentAccountNumber){
  bidder.approvedPaymentAccounts=bidder.approvedPaymentAccounts||[];

  if(!bidder.approvedPaymentAccounts.includes(sale.paymentAccountNumber)){
    bidder.approvedPaymentAccounts.push(sale.paymentAccountNumber);
  }

  bidder.paymentHold=false;
  bidder.paymentHoldReason="";
}

  sale.sellerPaidConfirmed=true;
sale.paymentStatus="PAID";
sale.sellerConfirmationDeadline=null;

// Request confirmation from the winning bidder
const confirmationTime=Date.now();

sale.bidderPaymentConfirmation={
  requestedAt:new Date(confirmationTime).toISOString(),
  status:"AWAITING_REPLY",
  reminderCount:0,
  firstWarningAt:new Date(
    confirmationTime+24*60*60*1000
  ).toISOString(),
  secondWarningAt:new Date(
    confirmationTime+3*24*60*60*1000
  ).toISOString(),
  finalWarningAt:new Date(
    confirmationTime+5*24*60*60*1000
  ).toISOString(),
  blockAt:new Date(
    confirmationTime+6*24*60*60*1000
  ).toISOString()
};
  seller.completedSales=Number(seller.completedSales||0)+1;
  seller.totalSalesValue=Number(seller.totalSalesValue||0)+Number(sale.amount||0);
 const saleAmount=Number(sale.amount||0);
const isVatRegistered=Boolean((seller.vatNumber||"").trim());

const platformFeeBase=isVatRegistered
  ? saleAmount/1.15
  : saleAmount;

const commissionAmount=invoice.currency==="ZAR" && saleAmount>2000
  ? Math.max(0,platformFeeBase*0.10-50)
  : 0;
  const existingCommission=(state.invoices||[]).find(inv=>
 inv.type==="PLATFORM_FEE" &&
  inv.sellerId===seller.id &&
  inv.auctionId===invoice.auctionId &&
  inv.saleLot===sale.lot
);
if(commissionAmount>0 && !existingCommission){
  state.invoices=state.invoices||[];
  state.invoices.push({
    id:"platform-fee-"+Date.now(),
type:"PLATFORM_FEE",
    sellerId:seller.id,
    auctionId:invoice.auctionId,
    saleLot:sale.lot,
saleAmount:Number(sale.amount||0),
    platformFeeBase:platformFeeBase,
vatExcludedFromFee:isVatRegistered,
    amount:commissionAmount,
    currency:invoice.currency||"ZAR",
    status:"UNPAID",
    createdAt:new Date().toISOString(),
nextReminderAt:new Date(Date.now()+24*60*60*1000).toISOString(),
reminderCount:0,
maxReminders:3
  });
}
  save();
  renderInvoices();
}
     function replyToSellerPayment(invoiceId,lotIndex,reply){

  const invoice=(state.invoices||[]).find(
    inv=>inv.id===invoiceId
  );

  if(!invoice || !invoice.lots?.[lotIndex]) return;

  if(!state.selectedBidderId ||
     invoice.bidderId!==state.selectedBidderId){
    alert("Only the winning bidder can respond.");
    return;
  }

  const sale=invoice.lots[lotIndex];
  const confirmation=sale.bidderPaymentConfirmation;

  if(!confirmation){
    alert("No payment confirmation request exists.");
    return;
  }

  if(!["AWAITING_REPLY","BLOCK_REVIEW"].includes(
    confirmation.status
  )){
    alert("This payment confirmation has already been answered.");
    return;
  }

  if(reply==="CONFIRMED"){
    confirmation.status="CONFIRMED";
  }
  else if(reply==="DISPUTED"){
    const reason=prompt(
      "Please explain the payment problem:"
    );

    if(!reason || !reason.trim()) return;

    confirmation.status="DISPUTED";
    confirmation.disputeReason=reason.trim();
    sale.paymentStatus="ADMIN_REVIEW";
  }
  else{
    return;
  }

  confirmation.respondedAt=new Date().toISOString();
  confirmation.reminderDue=false;

  save();
  renderInvoices();

  alert("Your response has been recorded.");
} 
  function confirmHappyBuyer(invoiceId,lotIndex){
  const invoice=(state.invoices||[]).find(inv=>inv.id===invoiceId);
  if(!invoice || !invoice.lots || !invoice.lots[lotIndex]) return;
if(!state.selectedBidderId || invoice.bidderId!==state.selectedBidderId){
  alert("Only the winning bidder can mark this sale as Happy.");
  return;
}
  const sale=invoice.lots[lotIndex];
 if(!sale.sellerPaidConfirmed || sale.happyBuyerConfirmed){
  alert("This sale must be completed first, or it has already been rated.");
  return;
}

  const seller=(state.sellers||[]).find(s=>s.id===sale.sellerId);
  if(!seller) return;

  sale.happyBuyerConfirmed=true;

  if(Number(seller.happyBuyers||0)<Number(seller.completedSales||0)){
    seller.happyBuyers=Number(seller.happyBuyers||0)+1;
  }

  save();
  renderInvoices();
}
    function checkBidderPaymentWarnings(){
  const now = Date.now();
  let changed = false;

  (state.invoices || []).forEach(inv => {
    if(inv.type === "PLATFORM_FEE") return;

    (inv.lots || []).forEach(sale => {
      const c = sale.bidderPaymentConfirmation;

      if(!c || c.status !== "AWAITING_REPLY") return;

      const dates = [
        c.firstWarningAt,
        c.secondWarningAt,
        c.finalWarningAt
      ];

      const count = dates.filter(date =>
        date && now >= new Date(date).getTime()
      ).length;

      if(count > Number(c.reminderCount || 0)){
        c.reminderCount = count;
        c.lastWarningAt = new Date().toISOString();
        changed = true;
      }

      if(c.blockAt && now >= new Date(c.blockAt).getTime()){
        c.status = "BLOCK_REVIEW";
        c.blockReviewAt = new Date().toISOString();
        changed = true;
      }
    });
  });

  if(changed) save();
}  
    function checkCommissionReminders(){
  const now=Date.now();

  (state.invoices||[]).forEach(inv=>{
    if(inv.type!=="PLATFORM_FEE" || inv.status==="PAID") return;
    if(Number(inv.reminderCount||0)>=Number(inv.maxReminders||3)) return;
    if(!inv.nextReminderAt || now<new Date(inv.nextReminderAt).getTime()) return;

    inv.reminderCount=Number(inv.reminderCount||0)+1;
    inv.lastReminderAt=new Date().toISOString();
inv.reminderDue=true;
    inv.nextReminderAt=inv.reminderCount<3
      ? new Date(now+24*60*60*1000).toISOString()
      : null;
  });

  save();
}
  function markSellerCommissionPaid(invoiceId){
    if(!document.getElementById("adminArea") || document.getElementById("adminArea").classList.contains("hidden")){
  alert("Only Admin can mark a seller platform fee invoice as paid.");
  return;
}
   
  const invoice=(state.invoices||[]).find(inv=>inv.id===invoiceId);
  if(!invoice || invoice.type!=="PLATFORM_FEE") return;

  invoice.status="PAID";
  invoice.paidAt=new Date().toISOString();
invoice.reminderDue=false;
invoice.nextReminderAt=null;
  save();
  renderInvoices();
}
function setWinningDeliveryMethod(invoiceId,method){
  const invoice=(state.invoices||[]).find(inv=>inv.id===invoiceId);

  if(!invoice) return;

  if(invoice.bidderId!==state.selectedBidderId){
    alert("Only the winning bidder can choose the delivery method.");
    return;
  }

  invoice.deliveryMethod=method;
  save();
  renderInvoices();
}
  function renderInvoices(){
  const box=document.getElementById("invoiceList");
checkCommissionReminders();
   checkBidderPaymentWarnings();     
  if(!state.invoices || state.invoices.length===0){
    box.innerHTML="No invoices created yet.";
    return;
  }

  
  const adminVisible =
    document.getElementById("adminArea") &&
    !document.getElementById("adminArea").classList.contains("hidden");

  const visibleInvoices = state.invoices.filter(inv =>
    adminVisible ||
    (
      state.selectedBidderId &&
      inv.bidderId === state.selectedBidderId
    )
  );

  if(visibleInvoices.length === 0){
    box.textContent = "No invoices available for the selected bidder.";
    return;
  }

  box.innerHTML=visibleInvoices.map(inv=>`
  <div style="text-align:center;margin:12px 0 20px;">

  <img src="WHAT-A-AUCTION-LOGO.png"
       alt="What A Auction Event"
       style="width:145px;height:115px;object-fit:contain;">

  <div style="margin-top:8px;">
    <a href="https://henniegetaway-hue.github.io/what-a-auction-event/"
       target="_blank"
       rel="noopener noreferrer"
       style="display:inline-block;color:#003399;
              border:2px solid #003399;
              border-radius:6px;
              padding:8px 14px;
              text-decoration:underline;
              font-weight:bold;
              font-size:13px;">
      VISIT WHAT A AUCTION EVENT WEBSITE
    </a>
  </div>

</div>
    <div class="panel">

    ${inv.type==="PLATFORM_FEE"
  ? '<h3>Clivia Dreamers AUCTION — PLATFORM FEE INVOICE</h3>'+
    '<div class="small"><b>NO VAT CHARGED — Clivia Dreamers Auction is not VAT registered.</b></div>'+
      '<div><b>Payment details:</b></div>'+
'<div>Bank: '+escapeHtml(state.settings.bank||"")+'</div>'+
'<div>Account name: '+escapeHtml(state.settings.accountName||"")+'</div>'+
'<div>Account number: '+escapeHtml(state.settings.accountNumber||"")+'</div>'+
    '<div>Plant: '+escapeHtml(inv.saleLot||"")+'</div>'+
    '<div>Sale amount: '+(inv.currency==="EUR" ? "€" : "R")+Number(inv.saleAmount||0).toLocaleString()+'</div>'+
    (inv.vatExcludedFromFee
  ? '<div>Amount used for platform fee (excluding VAT): R'+Number(inv.platformFeeBase||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})+'</div>'+
    '<div class="small"><b>No platform fee is charged on the seller VAT portion.</b></div>'
  : '')+
'<div class="small">Platform fee rule: 10% of applicable sale amount less R50 listing fee, only when sale is above R2,000.</div>'+
    '<div><b>Platform fee due: R'+Number(inv.amount||0).toLocaleString()+'</b></div>'+
    '<div>Status: <b>'+escapeHtml(inv.status||"UNPAID")+'</b></div>'+
    (inv.reminderDue
      ? '<div class="notice">⚠️ PAYMENT REMINDER '+Number(inv.reminderCount||0)+' OF 3 DUE</div>'
      : '')+
    (inv.status!=="PAID" &&
     document.getElementById("adminArea") &&
     !document.getElementById("adminArea").classList.contains("hidden")
      ? '<button onclick="markSellerCommissionPaid(\''+inv.id+'\')">MARK PLATFORM FEE PAID</button>'
      : (inv.status==="PAID"
          ? '<div class="small">Platform fee paid ✅</div>'
          : ''))
  : ''
}
   ${inv.type==="PLATFORM_FEE" ? "" : (inv.lots||[]).map(x=>{
  const seller=(state.sellers||[]).find(s=>s.id===x.sellerId);
   const auction=(state.auctions||[]).find(a=>a.id===inv.auctionId);
const paymentCountry=String(
  inv.auctionCountry || auction?.country || ""
).trim().toUpperCase();    

  return `
    <div>
      ${escapeHtml(x.lot)} - ${inv.currency==="EUR" ? "€" : "R"}${x.amount}
      ${x.paymentStatus==="ON_HOLD"
  ? '<div class="notice">⚠️ PAYMENT ON HOLD — unregistered bank account. Seller must confirm receipt within 28 hours.</div>'
  : ''
}
 ${x.paymentStatus==="ON_HOLD" && x.sellerConfirmationDeadline
  ? '<div class="small">Seller confirmation deadline: '+new Date(x.sellerConfirmationDeadline).toLocaleString()+'</div>'
  : ''
}
${x.paymentStatus==="ADMIN_REVIEW"
  ? '<div class="notice">⚠️ ADMIN REVIEW REQUIRED — 28-hour seller confirmation period expired.</div>'
  : ''
}

      ${x.sellerPaidConfirmed
  ? '<div class="small">✅ SALE COMPLETED — Seller confirmed payment received</div>'
 : (document.getElementById("sellerSelect")?.value===x.sellerId && x.paymentStatus!=="ADMIN_REVIEW"
    ? '<button onclick="confirmSellerPayment(\''+inv.id+'\','+inv.lots.indexOf(x)+')">SELLER CONFIRM PAYMENT RECEIVED</button>'
    : '')
}
${x.sellerPaidConfirmed &&
  inv.bidderId===state.selectedBidderId &&
  x.bidderPaymentConfirmation
  ? `
    <div class="notice" style="margin:10px 0;">
      <b>PAYMENT CONFIRMATION REQUIRED</b><br>

      ${x.bidderPaymentConfirmation.status==="AWAITING_REPLY"
        || x.bidderPaymentConfirmation.status==="BLOCK_REVIEW"
        ? `
          <p>
            The seller has confirmed receiving payment.
            Please confirm whether you made this payment
            or report a problem.
          </p>

          <button onclick="replyToSellerPayment('${inv.id}',${inv.lots.indexOf(x)},'CONFIRMED')">
            CONFIRM PAYMENT MADE
          </button>

          <button onclick="replyToSellerPayment('${inv.id}',${inv.lots.indexOf(x)},'DISPUTED')">
            REPORT PAYMENT PROBLEM
          </button>

          <p class="small">
            Warning 1: Day 1 |
            Warning 2: Day 3 |
            Final warning: Day 5 |
            Blocking review: Day 6
          </p>
        `
        : `<p>Status: ${escapeHtml(x.bidderPaymentConfirmation.status)}</p>`
      }
    </div>
  `
  : ''
}
${x.sellerPaidConfirmed
  ? (x.happyBuyerConfirmed
      ? '<div class="small">Buyer marked this sale as happy 😊</div>'
      : (inv.bidderId===state.selectedBidderId
    ? '<button onclick="confirmHappyBuyer(\''+inv.id+'\','+inv.lots.indexOf(x)+')">HAPPY WITH SALE 😊</button>'
   : ''))
  : ''
}
      ${seller ? `
        <div class="notice">
          Seller: ${escapeHtml(seller.name)}<br>
          
Seller WhatsApp: ${escapeHtml(seller.phone||"")}<br>

${seller.acceptRetailPayments &&
  seller.retailPaymentConfirmed &&
  seller.retailPaymentServices
  ? `
    <div class="small" style="
      margin:10px 0;
      padding:10px;
      border:1px solid #9acd32;
      border-radius:8px;
    ">
      <b>OPTIONAL RETAIL VOUCHER, MONEY TRANSFER PAYMENT SERVICES</b><br>
     ${paymentCountry==="GB" &&
  /\bpaypoint\b/i.test(seller.retailPaymentServices || "")
  ? '<a href="https://www.paypoint.com/" target="_blank" rel="noopener noreferrer" style="color:#9acd32;">UK — PayPoint information</a><br>'
  : ''
}
${paymentCountry==="US" &&
  /\bwalmart\b/i.test(seller.retailPaymentServices || "")
  ? '<a href="https://www.walmart.com/" target="_blank" rel="noopener noreferrer" style="color:#9acd32;">USA — Walmart payment information</a><br>'
  : ''
}
${paymentCountry==="AU" &&
  /australia post billpay/i.test(seller.retailPaymentServices || "")
  ? '<a href="https://auspost.com.au/" target="_blank" rel="noopener noreferrer" style="color:#9acd32;">Australia — Australia Post Billpay information</a><br>'
  : ''
}
      ${escapeHtml(seller.retailPaymentServices)}<br>
      <span>
        Contact the seller to confirm availability,
        the correct payment reference and instructions
        before making any payment.
      </span>
    </div>
  `
  : ""
}

The seller will send the final payment instructions directly to the winning bidder.<br>

          Winning buyer: ${escapeHtml(inv.bidderFullName||inv.bidderName||"")}<br>
Buyer WhatsApp: ${escapeHtml(inv.bidderPhone||"")}<br>
Buyer email: ${escapeHtml(inv.bidderEmail||"")}<br>
Delivery address: ${escapeHtml(inv.bidderAddress||"")}<br>
Suburb: ${escapeHtml(inv.bidderSuburb||"")}<br>
Town / City: ${escapeHtml(inv.bidderTown||"")}<br>
Postal Code: ${escapeHtml(inv.bidderPostalCode||"")}<br>
Province / Region: ${escapeHtml(inv.bidderProvince||"")}<br>
Country: ${escapeHtml(inv.bidderCountry||"")}<br>
<label style="margin-top:10px;">Choose delivery method</label>
<select onchange="setWinningDeliveryMethod('${inv.id}',this.value)">
  <option value="">— Select delivery method —</option>
  <option value="PostNet to PostNet" ${inv.deliveryMethod==="PostNet to PostNet" ? "selected" : ""}>PostNet to PostNet</option>
  <option value="The Courier Guy" ${inv.deliveryMethod==="The Courier Guy" ? "selected" : ""}>The Courier Guy</option>
  <option value="Collection" ${inv.deliveryMethod==="Collection" ? "selected" : ""}>Collection</option>
  <option value="International Courier" ${inv.deliveryMethod==="International Courier" ? "selected" : ""}>International Courier</option>
</select>
<br>
Postal Code: ${escapeHtml(inv.bidderPostalCode||"")}<br>
Please confirm that the payment details come from the correct seller.<br>
The seller may send the payment instructions through Clivia Dreamers or WhatsApp.
        </div>
      ` : ""}
    </div>
  `;
}).join("")}
${inv.type!=="PLATFORM_FEE" ? '<b>Total: '+(inv.currency==="EUR" ? "€" : "R")+Number(inv.total||0).toLocaleString()+'</b>' : ''}
    </div>
  `).join("");
}

function renderAdminLots(){
  const box=document.getElementById("adminLots");
  const auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);
const currencySymbol=auction && auction.currency==="EUR" ? "€" : "R";
  if(!box) return;

  if(state.lots.filter(lot=>lot.auctionId===state.selectedAuctionId).length===0){
    box.innerHTML="No lots yet.";
    return;
  }

  box.innerHTML=`
    <table>
      <tr>
        <th>Lot</th>
        <th>Name</th>
        <th>Start</th>
        <th>Current</th>
<th>Action</th>
      </tr>

      ${state.lots
  .filter(lot=>lot.auctionId===state.selectedAuctionId)
  .map((lot,i)=>`
        <tr>
          <td>${i+1}</td>
          <td>${escapeHtml(lot.name)}</td>
         <td>${currencySymbol}${lot.startBid}</td>
<td>${currencySymbol}${currentBid(lot)}</td>
          <td>
  <button class="redBtn" onclick="deleteLot('${lot.id}')">Delete</button>
</td>
        </tr>
      `).join("")}
    </table>
  `;
}

function renderSiteErrorLog(){
  const box=document.getElementById("siteErrorLog");
  if(!box) return;

  const errors=state.siteErrors||[];

  if(errors.length===0){
    box.innerHTML="No site errors recorded.";
    return;
  }

  box.innerHTML=errors.slice().reverse().map(err=>`
    <div class="notice" style="margin-bottom:8px">
      <b>${escapeHtml(err.id||"ERROR")}</b><br>
      Area: ${escapeHtml(err.area||"Unknown")}<br>
      Error: ${escapeHtml(err.error||"Unknown")}<br>
      Extra: ${escapeHtml(err.extra||"")}<br>
      Time: ${escapeHtml(err.createdAt||"")}<br>
      Status: ${escapeHtml(err.status||"OPEN")}
    </div>
  `).join("");
}
 function clearSiteErrorLog(){
  if(!confirm("Clear all site errors?")) return;

  state.siteErrors=[];
  save();
  renderSiteErrorLog();
}   
function deleteLot(id){
  state.lots=state.lots.filter(lot=>lot.id!==id);
  (state.auctions||[]).forEach(auction=>{
    auction.lots=(auction.lots||[]).filter(lot=>(typeof lot==="object" ? lot.id : lot)!==id);
  });
  save();
  renderAdminLots();
  renderLots();
}
  function confirmSecurityProof(){
  alert(
    "SECURITY PAYMENT PENDING\n\n"+
    "Bidding capacity cannot increase until "+
    "the payment has been securely verified."
  );
  return;
}
 async function submitSecurityProof(){
    const bidder=(state.bidders||[]).find(b=>b.id===state.selectedBidderId);
  const file=document.getElementById("securityProof").files[0];

  if(!bidder || !file){
    document.getElementById("securityProofMsg").textContent="Select a bidder and upload proof of payment.";
    return;
  }
    if(bidder.securityProofStatus==="PENDING_AI"){
  document.getElementById("securityProofMsg").textContent=
    "You already have a payment proof waiting for verification. Please wait for it to be confirmed before uploading another.";
  return;
}
    
  const proofData=await fileToDataURL(file);
bidder.securityProof=proofData;
   bidder.securityProofStatus="PENDING_AI";
    const auction=(state.auctions||[]).find(a=>a.id===state.selectedAuctionId);
bidder.securityProofCurrency=auction && auction.currency==="EUR" ? "EUR" : "ZAR";
    bidder.securityProofAmount=auction && auction.currency==="EUR" ? 15 : 150;
save();

document.getElementById("securityProofMsg").textContent=
"Proof uploaded for "+(bidder.securityProofCurrency==="EUR" ? "€" : "R")+bidder.securityProofAmount+". Waiting for AI payment verification.";
    }
  function escapeHtml(str){
  return String(str??"")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}
function logSiteError(area,errorText,extra=""){
  if(window.__loggingSiteError) return;
window.__loggingSiteError=true;
  state.siteErrors=state.siteErrors||[];

  state.siteErrors.push({
    id:"ERR-"+Date.now(),
    area:area||"Unknown",
    error:String(errorText||"Unknown error"),
    extra:String(extra||""),
    createdAt:new Date().toISOString(),
    status:"OPEN"
  });
const latestError=state.siteErrors[state.siteErrors.length-1];
// notifyAdminWhatsApp(latestError);
  save();
  window.__loggingSiteError=false;
}

 window.addEventListener("error",function(event){
  logSiteError(
    "SITE",
    event.message || "Unknown JavaScript error",
    (event.filename||"")+" line "+(event.lineno||"")
  );
});

window.addEventListener("unhandledrejection",function(event){
  logSiteError(
    "ASYNC",
    event.reason && event.reason.message
      ? event.reason.message
      : String(event.reason||"Unhandled promise rejection"),
    ""
  );
});   
function notifyAdminWhatsApp(errorRecord){
  const now=Date.now();
if(window.__lastWhatsAppErrorAlert && now-window.__lastWhatsAppErrorAlert<5*60*1000){
  return;
}
window.__lastWhatsAppErrorAlert=now;
  const adminNumber="27828699013"; // replace with your WhatsApp number

  const text=
    "🚨 CLIVIA DREAMERS SITE ERROR\n"+
    "Area: "+(errorRecord.area||"Unknown")+"\n"+
    "Error: "+(errorRecord.error||"Unknown")+"\n"+
    "Extra: "+(errorRecord.extra||"")+"\n"+
    "Time: "+(errorRecord.createdAt||new Date().toISOString());

 try{
  window.open(
    "https://wa.me/"+adminNumber+"?text="+encodeURIComponent(text),
    "_blank"
  );
}catch(e){
  // WhatsApp alert failed to open — error remains saved in Admin log
}
}    
load();
// LOAD PUBLIC TEST LOT FROM SUPABASE
async function loadPublicTestLot(){
  const {data, error} = await cliviaSupabase
    .from("lots")
    .select("*")
    .eq("lot_number", 1)
    .eq("name", "Naudes 777")
    .limit(1);

  if(error){
    console.error("Could not load test lot:", error);
    return;
  }

 console.log("Public test lot loaded:", data);

if(data && data.length > 0){
  const record = data[0];

  window.publicTestLot = {
    id: "TEST-" + record.id,
    lotNumber: record.lot_number,
    name: record.name,
    breeding: record.breeding || "",
    breeder: record.breeder || "",
    startBid: Number(record.starting_bid),
    increment: Number(record.minimum_increment),
    flower: record.flower_image_url,
    plant: record.plant_image_url,
    bids: [],
    status: "TEST ONLY",
    exportEligible: false
  };

  console.log("Naudes 777 ready for display");
      if(document.getElementById("lotsGrid")){
  renderLots();
}
}
}

loadPublicTestLot();      
updateHeader();
refreshBidderSelect();
refreshSellerSelect();
      
if(state.selectedSellerId){
  const sellerSelect = document.getElementById("sellerSelect");
  if(sellerSelect){
    sellerSelect.value = state.selectedSellerId;
  }
}      

if(state.selectedBidderId){

  const bidder = (state.bidders || []).find(
    b => b.id === state.selectedBidderId
  );

  if(bidder){

    if(bidder.isOwnerTest){
      localStorage.setItem("cliviaBidderUnlocked", bidder.id);
    }

    const passwordInput =
      document.getElementById("returningBidderPassword");

    const unlockNotice =
      document.getElementById("bidderUnlockNotice");

    if(passwordInput){
      passwordInput.value = "";
    }

    if(unlockNotice){
      unlockNotice.textContent =
        "Welcome back, " + bidder.name +
        ". Enter your password before placing a bid.";
    }
  }
}

// DIRECT PAGE URL ROUTING — preserves existing public auction URLs
const AUCTION_ROUTE_MAP = Object.freeze({
  landing: () => {
    document.querySelectorAll(".page").forEach(el=>el.classList.add("hidden"));
    document.getElementById("cliviaNavigationMenu")?.remove();
    document.title = "WhatAuction.top | Online Auctions in South Africa";
    document.getElementById("seoDescription").content = "Buy and sell on WhatAuction.top, South Africa’s online auction platform. Bid on Clivia plants, cars and household goods, or create your own auction.";
    document.getElementById("seoOgTitle").content = document.title;
    document.getElementById("seoOgDescription").content = document.getElementById("seoDescription").content;
    document.getElementById("seoOgImage").content = "https://whatauction.top/WHAT-A-AUCTION-LOGO.png";
    window.scrollTo(0,0);
  },
  clivia: () => { setCliviaSEO(); showPage("live"); },
  register: () => showPage("register"),
  account: () => showPage("register"),
  "clivia-load": () => openNormalCliviaLoading(),
  "clivia-group-register": () => openCliviaGroupRegistration(),
  "clivia-group": () => {
    const params=new URLSearchParams(location.search);
    const id=params.get("group");
    const auction=params.get("groupAuction");
    auctionOriginalShowPage("sellerLoad");
    if(id && /^[1-5]$/.test(auction||""))void openSharedCliviaGroupAuction(id,auction)
      .catch(()=>alert("Unable to open this group auction. Please try again."));
    else if(id)void openSelectedCliviaGroup(id).catch(console.error);
    else void openMyCliviaGroups();
  },
  chats: () => showPage("cliviaChat"),
  rules: () => showPage("rules"),
  admin: () => showPage("admin"),
  "create-event": () => showEventSampleLanding(),
  "event-demo": () => showEventSampleLanding(),
  "creator-load": () => openEventCreatorSetup(),
  "group-page": () => window.openWhatGroupPage(new URLSearchParams(location.search).get("group")),
  "my-auction": () => showOwnAuctionPage(),
  best10: () => showOwnBest10Page(),
  groups: () => showCliviaEvents(),
  messages: () => auctionShowStandalone("pageMessages"),
  seller: () => auctionShowStandalone("pageSeller"),
  owner: () => { showPage("admin"); },
  event: () => {
    const params = new URLSearchParams(location.search);
    showPublicEventFromLink(params.get("auction"), params.get("lot"));
  }
});
let auctionRouteRestoring = false;
function auctionRouteUpdate(slug, replace=false){
  if(auctionRouteRestoring) return;
  document.documentElement.classList.toggle("wa-home",slug==="landing");
  const url=new URL(location.href);
  if(url.searchParams.get("page")===slug) return;
  url.searchParams.set("page",slug);
  url.searchParams.delete("auction");
  url.searchParams.delete("lot");
  if(slug!=="clivia-group") url.searchParams.delete("group");
  history[replace?"replaceState":"pushState"]({page:slug},"",url.pathname+url.search+url.hash);
}
function auctionShowStandalone(id){
  document.querySelectorAll(".page").forEach(el=>el.classList.add("hidden"));
  document.getElementById(id)?.classList.remove("hidden");
}
function auctionRouteOpen(slug){
  auctionRouteRestoring=true;
  document.documentElement.classList.toggle("wa-home",slug==="landing");
  try { (AUCTION_ROUTE_MAP[slug] || AUCTION_ROUTE_MAP.clivia)(); }
  finally { auctionRouteRestoring=false; }
}
const auctionOriginalShowPage=showPage;
showPage=function(page){
  if(page==="register")waRememberRegistrationDestination();
  const result=auctionOriginalShowPage.apply(this,arguments);
  const routes={live:"clivia",register:"register",sellerLoad:"clivia-load",cliviaChat:"chats",rules:"rules",admin:"admin",ownEvent:"create-event"};
  if(routes[page]) auctionRouteUpdate(routes[page]);
  return result;
};
const auctionOriginalCreator=openEventCreatorSetup;
openEventCreatorSetup=function(){
  const result=auctionOriginalCreator.apply(this,arguments);
  auctionRouteUpdate("creator-load");
  return result;
};
const auctionOriginalOwnAuction=showOwnAuctionPage;
showOwnAuctionPage=function(){
  const result=auctionOriginalOwnAuction.apply(this,arguments);
  auctionRouteUpdate("my-auction");
  return result;
};
const auctionOriginalBest10=showOwnBest10Page;
showOwnBest10Page=function(){
  const result=auctionOriginalBest10.apply(this,arguments);
  auctionRouteUpdate("best10");
  return result;
};
const auctionOriginalGroups=showCliviaEvents;
showCliviaEvents=function(){
  const result=auctionOriginalGroups.apply(this,arguments);
  auctionRouteUpdate("groups");
  return result;
};
window.addEventListener("popstate",()=>auctionRouteOpen(waEntryRoute()));
// Restore deep links only after all inline scripts have defined their page handlers.
// In particular, openWhatGroupPage is defined later in this document.
window.addEventListener("DOMContentLoaded",()=>{
  const route=waEntryRoute();
  auctionRouteOpen(route);
});
// Landing-page repair: initial route may run before the rest of the page
// and authenticated member data have finished initialising. Reopen only
// the Clivia landing route once the document is ready. The CLIVIA AUCTIONS
// button and the landing page now use the same display-refresh path.
window.addEventListener("DOMContentLoaded", function(){
  const route=waEntryRoute();
  if(route!=="clivia") return;
  auctionRouteOpen("clivia");
});
window.addEventListener("load", function(){
  const route=waEntryRoute();
  if(route!=="clivia") return;
  const live=document.getElementById("pageLive");
  if(live?.classList.contains("hidden")) auctionRouteOpen("clivia");
  else if(typeof refreshPublicCliviaLots==="function")
    refreshPublicCliviaLots().catch(error=>console.error("Landing auction refresh:",error));
});

   setTimeout(()=>{
  const hash = window.location.hash;

  if(hash && hash.startsWith("#lot-")){
    const lotId = decodeURIComponent(hash.replace("#lot-",""));
    const lotElement = document.getElementById("lot-"+lotId);

    if(lotElement){

  lotElement.style.outline="4px solid #ff9800";
  lotElement.style.boxShadow="0 0 24px rgba(255,152,0,.75)";

  setTimeout(()=>{
    lotElement.style.outline="";
    lotElement.style.boxShadow="";
  },4000);

  lotElement.scrollIntoView({
    behavior:"smooth",
    block:"center"
  });
}
  }
},2000); 
try {
  window.createdOwnEvents =
    JSON.parse(localStorage.getItem("createdOwnEvents") || "[]");
} catch(e) {
  window.createdOwnEvents = [];
}
function markExpiredOwnEvents(){

  if(!Array.isArray(window.createdOwnEvents)) return;

  const now = new Date();
  let changed = false;

  window.createdOwnEvents.forEach(function(event){

    if(!event.deletionDate) return;

    const deletionDate = new Date(event.deletionDate);

    if(
      !isNaN(deletionDate.getTime()) &&
      now >= deletionDate &&
      event.retentionExpired !== true
    ){
      event.retentionExpired = true;
      event.retentionExpiredAt = now.toISOString();
      changed = true;
    }

  });

  if(changed){
    localStorage.setItem(
      "createdOwnEvents",
      JSON.stringify(window.createdOwnEvents)
    );
  }
}      
 markExpiredOwnEvents();   

// Reposting creates a separate draft, never updates historical auction records.
function creatorAuctionCanRepost(event,now=Date.now()){
  if(!event || event.testOnly===true || event.currency!=="ZAR")return false;
  const status=String(event.eventStatus||"DRAFT").toUpperCase();
  if(["TEST ONLY","CANCELLED","CANCELED","DELETED","WITHDRAWN"].includes(status))return false;
  const end=Date.parse(String(event.auctionDate||"")+"T"+String(event.closeTime||"")+"+02:00");
  return Number.isFinite(end)&&end<=now;
}
function creatorRepostLotEligible(lot){
  if(!lot || !String(lot.name||"").trim() || !(Number(lot.startingBid)>0))return false;
  if(lot.sold || lot.winnerId || lot.winnerName || lot.highestBidderId || lot.highestBidderName ||
    Number(lot.finalSalePrice||0)>0 || Number(lot.highestBid||0)>0 ||
    (Array.isArray(lot.bids)&&lot.bids.length))return false;
  const status=String(lot.status||"").toUpperCase();
  const payment=String(lot.paymentStatus||"").toUpperCase();
  return !["SOLD","PAID","AWARDED","DELETED","WITHDRAWN","CANCELLED","CANCELED","RESERVED"].includes(status)
    && ["","NOT_SOLD"].includes(payment);
}
function creatorRepostSchedule(date,start,close,now=Date.now()){
  const today=new Date(now+7200000).toISOString().slice(0,10);
  const max=new Date(today+"T00:00:00Z");
  max.setUTCMonth(max.getUTCMonth()+4);
  const maxDate=max.toISOString().slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<today||date>maxDate)throw new Error("Choose a date within the next four months.");
  const starts=Date.parse(date+"T"+start+"+02:00");
  const ends=Date.parse(date+"T"+close+"+02:00");
  if(!/^\d{2}:\d{2}$/.test(start)||!/^\d{2}:\d{2}$/.test(close)||!Number.isFinite(starts)||!Number.isFinite(ends)||starts<=now||ends<=starts)
    throw new Error("Choose a future starting time and a later closing time (SAST).");
  const retention=new Date(ends);
  retention.setUTCMonth(retention.getUTCMonth()+3);
  return retention.toISOString();
}
function createCreatorRepostDraft(event,sourceId,creatorId,date,start,close,now=Date.now()){
  if(!creatorAuctionCanRepost(event,now))throw new Error("Only an ended South African auction can be reposted.");
  const deletionDate=creatorRepostSchedule(date,start,close,now);
  const eligible=(Array.isArray(event.lots)?event.lots:[]).filter(creatorRepostLotEligible);
  if(!eligible.length)throw new Error("No unbid, unsold items are available to repost.");
  const lots=eligible.map(lot=>({
    lotNumber:Number(lot.lotNumber),name:lot.name,startingBid:Number(lot.startingBid),increment:Number(lot.increment||0),
    description:lot.description||"",condition:lot.condition||"",pickupTown:lot.pickupTown||lot.pickup_point||"",
    link:lot.link||"",photos:Array.isArray(lot.photos)?lot.photos.slice(0,3):[],
    photoCount:Array.isArray(lot.photos)?lot.photos.slice(0,3).filter(Boolean).length:0,
    bids:[],highestBid:0,highestBidderId:"",highestBidderName:"",winnerId:"",winnerName:"",
    finalSalePrice:0,sold:false,paymentStatus:"NOT_SOLD"
  }));
  if(lots.some(lot=>!Number.isInteger(lot.lotNumber)||lot.lotNumber<1||lot.lotNumber>40)||
      new Set(lots.map(lot=>lot.lotNumber)).size!==lots.length)throw new Error("The old lot positions are invalid; contact support before reposting.");
  return {
    id:"EVENT-"+now,creator:{userId:creatorId},repostedFromAuctionId:String(sourceId),
    auctionDate:date,startTime:start,closeTime:close,deletionDate,retentionExpired:false,
    permanentHistory:{completed:false,totalLotsSold:0,totalSalesValue:0,top10BestSellingItems:[],winners:[],paymentRecords:[],unpaidRecords:[]},
    name:event.name,tagline:event.tagline||"",description:event.description||"",type:event.type,
    access:event.access||"PUBLIC",country:event.country,currency:"ZAR",
    backgroundColor:event.backgroundColor||"#000000",textColor:event.textColor||"#ffffff",
    accentColor:event.accentColor||"#9acd32",logo:event.logo||"",rows:Math.max(Math.min(10,Math.max(1,Number(event.rows)||1)),Math.ceil(Math.max(...lots.map(l=>l.lotNumber))/4)),
    aiDescription:event.aiDescription||"",lots,eventStatus:"DRAFT",liveEnabled:false,
    activationInvoiceId:null,activationPaymentStatus:"NOT_INVOICED",activationApproved:false,activationApprovedAt:null
  };
}
function openCreatorRepostDialog(record){
  if(document.getElementById("creatorRepostDialog"))return;
  const old=record.event_data||{};
  if(!creatorAuctionCanRepost(old))return;
  const dialog=document.createElement("dialog");
  dialog.id="creatorRepostDialog";
  dialog.style.cssText="width:min(92vw,440px);max-width:440px;max-height:88vh;overflow:auto;background:#101010;color:white;border:1px solid #9acd32;border-radius:12px;padding:18px;box-sizing:border-box";
  dialog.innerHTML='<form style="display:grid;gap:12px"><h2 style="margin:0;color:#d4ff70">REPOST AUCTION</h2><p data-summary style="margin:0"></p><label>New auction date (SAST)<input name="date" type="date" required style="width:100%;box-sizing:border-box"></label><label>Start time<input name="start" type="time" required style="width:100%;box-sizing:border-box"></label><label>Close time<input name="close" type="time" required style="width:100%;box-sizing:border-box"></label><label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" name="accepted" required style="width:auto">I confirm that I may sell these items again and accept the auction rules.</label><p data-feedback role="status" style="margin:0;color:#ffd700"></p><button type="submit" style="background:#d4ff70;color:#111;font-weight:bold;min-height:44px">CREATE REPOST DRAFT</button><button type="button" data-cancel style="background:white;color:#111;min-height:44px">CANCEL</button></form>';
  const form=dialog.querySelector("form");
  const summary=dialog.querySelector("[data-summary]");
  const count=(Array.isArray(old.lots)?old.lots:[]).filter(creatorRepostLotEligible).length;
  summary.textContent=(old.name||"Auction")+" — "+count+" unbid, unsold item(s) will be copied. Sold, bid-bearing and unavailable items are excluded. The original auction remains unchanged.";
  const date=form.elements.date;
  const today=new Date(Date.now()+7200000).toISOString().slice(0,10);
  const max=new Date(today+"T00:00:00Z");max.setUTCMonth(max.getUTCMonth()+4);
  date.min=today;date.max=max.toISOString().slice(0,10);
  form.elements.start.value=String(old.startTime||"18:00").slice(0,5);
  form.elements.close.value=String(old.closeTime||"20:00").slice(0,5);
  const submit=form.querySelector('[type="submit"]');
  const cancel=form.querySelector("[data-cancel]");
  const feedback=dialog.querySelector("[data-feedback]");
  let saving=false;
  cancel.onclick=()=>dialog.close();
  dialog.addEventListener("cancel",e=>{if(saving)e.preventDefault();});
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  form.onsubmit=async e=>{
    e.preventDefault();
    if(saving)return;
    saving=true;submit.disabled=true;cancel.disabled=true;feedback.textContent="Checking auction…";
    let insertedId=null;
    try{
      const {data:auth,error:authError}=await auctionSupabase.auth.getUser();
      const creator=auth?.user;
      if(authError||!creator||creator.is_anonymous||!creator.email_confirmed_at)throw new Error("Sign in with your confirmed creator account.");
      const {data:fresh,error:readError}=await auctionSupabase.from("auction_events").select("id,event_data").eq("id",record.id).eq("creator_id",creator.id).single();
      if(readError||!fresh)throw new Error("Cannot read this auction from your account.");
      const draft=createCreatorRepostDraft(fresh.event_data,fresh.id,creator.id,date.value,form.elements.start.value,form.elements.close.value);
      const {data:existing,error:checkError}=await auctionSupabase.from("auction_events").select("id,event_data").eq("creator_id",creator.id);
      if(checkError)throw checkError;
      if((existing||[]).some(r=>String(r.event_data?.repostedFromAuctionId)===String(fresh.id)&&!creatorAuctionCanRepost(r.event_data)&&!["CANCELLED","CANCELED","DELETED"].includes(String(r.event_data?.eventStatus||"").toUpperCase())))
        throw new Error("A repost already exists. Open that auction instead.");
      feedback.textContent="Saving a new auction draft…";
      const {data:inserted,error:insertError}=await auctionSupabase.from("auction_events").insert({creator_id:creator.id,platform:"WHAT_A_AUCTION_EVENT",event_data:draft}).select("id").single();
      if(insertError||!inserted?.id)throw new Error(insertError?.message||"The database did not confirm the new draft.");
      insertedId=String(inserted.id);
      ownEventEditingId=insertedId;
      localStorage.setItem("selectedCreatorAuctionId",insertedId);
      dialog.close();
      await loadMyAuctions();
      const item=[...document.querySelectorAll("#ownEventManagementList > div")].find(x=>x.dataset.auctionId===insertedId);
      item?.querySelector("button")?.click();
      document.getElementById("ownEventSetup")?.scrollIntoView({behavior:"smooth",block:"start"});
      alert("REPOST DRAFT SAVED. Review your copied items, then click PUBLISH AUCTION. The original auction has not changed.");
    }catch(error){
      if(insertedId){alert("The repost draft was saved. Refresh My Auctions to find it.");}
      else feedback.textContent=error.message||"Unable to create the repost draft.";
    }finally{saving=false;submit.disabled=false;cancel.disabled=false;}
  };
  document.body.append(dialog);
  dialog.showModal();
}
function creatorRepostButton(record){
  const b=document.createElement("button");
  b.type="button";b.textContent="REPOST AUCTION";
  b.style.cssText="background:#d4ff70;color:#111;border:1px solid #9acd32;border-radius:5px;padding:8px 3px;width:100%;font-weight:bold;cursor:pointer;margin-top:6px;min-height:44px";
  b.onclick=()=>openCreatorRepostDialog(record);
  return b;
}

function renderCreatorAuctionManagement(events) {
  const grid = document.getElementById("creatorAuctionManagementGrid");
  if (!grid) return;

  grid.innerHTML = "";

  const all = Array.isArray(events) ? events : [];
  // Keep the four normal loading positions; list expired archives after them.
  const active=all.filter(r=>!creatorAuctionCanRepost(r.event_data));
  const archived=all.filter(r=>creatorAuctionCanRepost(r.event_data));
  const auctions=[...active,...Array(Math.max(0,4-active.length)).fill(null),...archived];

 for (let index = 0; index < auctions.length; index++) {
    const record = auctions[index] || null;
    const event = record?.event_data || {};
    const hasAuction = !!record;

    const card = document.createElement("div");
    card.style.cssText =
      "background:#101010;border:1px solid #ffd700;" +
      "border-radius:8px;padding:7px 5px;min-width:0;" +
      "box-sizing:border-box;text-align:center;";

    const heading = document.createElement("div");
    heading.style.cssText =
      "color:#fff;font-size:11px;font-weight:800;margin-bottom:5px;";
    heading.textContent = creatorAuctionCanRepost(event) ? "EXPIRED AUCTION" : "AUCTION " + (index + 1);

    const name = document.createElement("div");
    name.style.cssText =
      "color:#d4ff70;font-size:10px;font-weight:700;" +
      "overflow-wrap:anywhere;min-height:25px;";
    name.textContent = hasAuction
      ? (event.name || "Unnamed Auction") : "EMPTY SPACE";

    // Visual overview only: 10 rows x 8 positions = 80 lots.
    // Filled positions reflect saved lots; no fake lots are created.
    const savedLots = Array.isArray(event.lots) ? event.lots : [];
    const occupied = new Set(savedLots.filter(lot =>
      lot && (String(lot.name || "").trim() || Number(lot.startingBid) > 0)
    ).map(lot => Number(lot.lotNumber)).filter(n =>
      Number.isInteger(n) && n >= 1 && n <= 80
    ));
    const spaces = document.createElement("div");
    spaces.style.cssText =
      "display:grid;grid-template-columns:repeat(8,minmax(0,1fr));" +
      "gap:2px;margin:7px 0;";
    for (let lotNo = 1; lotNo <= 80; lotNo++) {
      const square = document.createElement("span");
      const used = occupied.has(lotNo);
      square.title = "LOT " + lotNo + (used ? " — LOADED" : " — AVAILABLE");
      square.setAttribute("aria-label", square.title);
      square.style.cssText =
        "display:block;aspect-ratio:1;min-width:0;border:1px solid " +
        (used ? "#d4ff70" : "#777") + ";border-radius:2px;" +
        "background:" + (used ? "#8bcf34" : "#222") + ";";
      spaces.appendChild(square);
    }

    const date = document.createElement("div");
    date.style.cssText =
      "color:#fff;font-size:9px;margin:5px 0 7px;overflow-wrap:anywhere;";
    date.textContent = "Date: " +
      (event.auctionDate || "To be set") + " • " +
      (event.eventStatus || "NOT CREATED");

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.textContent = "LOAD LOTS";
    loadButton.style.cssText =
      "background:#ffd700;color:#111;border:none;" +
      "border-radius:5px;padding:8px 3px;" +
      "width:100%;font-size:10px;font-weight:bold;" +
      "cursor:pointer;margin-bottom:5px;";

    const viewButton = document.createElement("button");
    viewButton.type = "button";
    viewButton.textContent = "VIEW AUCTION";
    viewButton.style.cssText =
      "background:#a3ff50;color:#111;border:none;" +
      "border-radius:5px;padding:8px 3px;" +
      "width:100%;font-size:10px;font-weight:bold;" +
      "cursor:pointer;";

  async function openSavedAuction(destination) {
    // The creator route and lot-scrolling helpers previously called here
    // do not exist. Use the site's real creator page and editor controls.
    if (!hasAuction || !record?.id) {
      ownEventEditingId=null;
      localStorage.removeItem("selectedCreatorAuctionId");
      openEventCreatorSetup();
      document.getElementById("ownEventName")?.scrollIntoView({
        behavior: "smooth", block: "center"
      });
      return;
    }

    localStorage.setItem("selectedCreatorAuctionId", String(record.id));
    openEventCreatorSetup();
    // Wait for the async creator page's saved-auction list to render.
    // Match by database ID via the saved list's original record order,
    // rather than by a potentially duplicated auction name.
    try {
      await loadMyAuctions();
      const list = document.getElementById("ownEventManagementList");
      const items = Array.from(list?.children || []);
      const matching = items.find(item => item.dataset.auctionId === String(record.id));
      const edit = matching?.querySelector("button");
      if (!edit) {
        alert("Auction editor is loading. Please select OPEN / EDIT AUCTION in your saved auctions list.");
        return;
      }
      edit.click();
      if(destination === "load-lots"){
        requestAnimationFrame(openNextCreatorLot);
      }else{
        document.getElementById("ownEventName")?.scrollIntoView({behavior:"smooth",block:"start"});
      }
    } catch (error) {
      console.error("Unable to open saved auction", error);
      alert("Could not open this auction. Please try OPEN / EDIT AUCTION from the saved auctions list.");
    }
  }

  viewButton.onclick = function() {
    if(hasAuction && event.eventStatus==="SCHEDULED" && event.access==="PUBLIC"){
      location.assign("?page=event&auction="+encodeURIComponent(record.id));
      return;
    }
    if(hasAuction){
      showPage("publicEvent");
      renderCreatorAuctionPreview(event,null,true);
      window.scrollTo(0,0);
      return;
    }
    void openSavedAuction("create");
  };

  loadButton.onclick = function() {
    void openSavedAuction(hasAuction ? "load-lots" : "create");
  };
    loadButton.textContent = hasAuction ? "ADD A LOT" : "CREATE AUCTION";
    const expired=creatorAuctionCanRepost(event);
    card.append(heading, name, viewButton);
    if(!expired)card.append(loadButton);
    card.append(spaces,date);
    if(expired)card.append(creatorRepostButton(record));
    if(hasAuction && !expired && String(event.eventStatus || "DRAFT").toUpperCase()==="DRAFT"){
      const publish=document.createElement("button");
      publish.type="button";
      publish.style.cssText=viewButton.style.cssText+"margin-top:5px;";
      publish.textContent="PUBLISH AUCTION";
      publish.onclick=()=>requestCreatorAuctionPublication(record.id,publish);
      card.append(publish);
    }
    if(hasAuction){
      const lots=document.createElement("div");
      lots.className="creatorSavedLots";
      lots.dataset.auctionId=String(record.id);
      lots.setAttribute("aria-label","Saved lots for "+(event.name || "this auction"));
      card.append(lots);
    }
    grid.appendChild(card);
  }
}

async function requestCreatorAuctionPublication(auctionId,button){
  if(button.disabled)return;
  button.disabled=true;
  let submitted=false;
  try{
    const {data:auth,error:authError}=await auctionSupabase.auth.getUser();
    const creator=auth?.user;
    if(authError || !creator || creator.is_anonymous || !creator.email_confirmed_at){
      throw new Error("Sign in with your confirmed creator account first.");
    }
    const {data:record,error:readError}=await auctionSupabase.from("auction_events")
      .select("id,event_data").eq("id",auctionId).eq("creator_id",creator.id).single();
    if(readError)throw readError;
    const draft=record?.event_data;
    if(!draft || String(draft.eventStatus || "DRAFT").toUpperCase()!=="DRAFT"){
      throw new Error("Only a saved draft can be submitted.");
    }
    if(!Array.isArray(draft.lots) || !draft.lots.some(lot=>String(lot?.name || "").trim() && Number(lot.startingBid)>0)){
      throw new Error("Save at least one lot with a starting bid before publishing.");
    }
    if(!draft.auctionDate || !draft.startTime || !draft.closeTime){
      throw new Error("Save the auction date, start and closing times first.");
    }
    if(draft.access!=="PUBLIC" || draft.currency!=="ZAR"){
      throw new Error("Automatic publishing is available for public South African auctions.");
    }
    if(!confirm("Publish "+(draft.name || "this auction")+" after its saved photos pass review?"))return;
    for(const lot of draft.lots){
      if(!String(lot?.name || "").trim())continue;
      for(const [index,photo] of (Array.isArray(lot.photos)?lot.photos:[]).entries()){
        if(!photo)continue;
        const label="LOT-"+String(lot.lotNumber).padStart(3,"0")+", Photo "+(index+1);
        button.textContent="CHECKING "+label;
        const {data:review,error:reviewError}=await auctionSupabase.functions.invoke("creator-photo-check",{
          body:{auctionId,lotNumber:lot.lotNumber,slot:index+1}
        });
        if(reviewError){
          const detail=await reviewError.context?.json?.().catch(()=>null);
          throw new Error(label+": "+(detail?.error || "Photo check unavailable. Please try again."));
        }
        if(review?.approved!==true)throw new Error(label+" did not pass the photo check. Replace it and save the draft before trying again.");
      }
    }
    button.textContent="PUBLISHING…";
    const {data:result,error:publishError}=await auctionSupabase.functions.invoke("creator-photo-check",{
      body:{auctionId,action:"publish"}
    });
    if(publishError){
      const detail=await publishError.context?.json?.().catch(()=>null);
      throw new Error(detail?.error || "Publication is temporarily unavailable.");
    }
    if(result?.published!==true)throw new Error("The server did not confirm publication.");
    submitted=true;
    await loadMyAuctions();
    location.assign("?page=event&auction="+encodeURIComponent(auctionId));
  }catch(error){
    alert(error.message || "Could not request publication.");
  }finally{
    button.disabled=submitted;
    button.textContent=submitted?"PUBLISHED":"PUBLISH AUCTION";
  }
}

// Read-only creator landing overview. Does not publish drafts or change auction records.
async function renderCreatorLandingOverview(){
  const target=document.getElementById("creatorLandingContent");
  if(!target) return;
  const generation=creatorAuctionListGeneration;
  target.textContent="Loading your auctions...";
  const identity=await waAuctionIdentity("event");
  if(generation!==creatorAuctionListGeneration)return;
  if(identity.status!=="ready"){target.textContent=waIdentityMessage(identity.status);return;}
  const auth={user:identity.user};
  const {data:records,error}=await auctionSupabase.from("auction_events")
    .select("id,event_data").eq("creator_id",auth.user.id);
  if(generation!==creatorAuctionListGeneration)return;
  if(error){target.textContent="Could not load your auctions: "+error.message;return;}
  const auctions=(records||[]).filter(r=>{
    const e=r.event_data||{};
    return String(e.eventStatus||'').toUpperCase()!=='TEST ONLY' && e.testOnly!==true;
  });
  const isClosed=e=>['CLOSED','COMPLETED','ENDED','CANCELLED'].includes(String(e.eventStatus||'').toUpperCase());
  const isPublic=e=>['SCHEDULED','OPEN','LIVE','ACTIVE','PUBLISHED'].includes(String(e.eventStatus||'').toUpperCase());
  const timeOf=e=>{const v=Date.parse(String(e.auctionDate||'')+'T'+String(e.startTime||e.auctionTime||'00:00'));return Number.isFinite(v)?v:Number.MAX_SAFE_INTEGER;};
  const eligible=auctions.filter(r=>isPublic(r.event_data||{})&&!isClosed(r.event_data||{})&&!creatorAuctionCanRepost(r.event_data))
    .sort((a,b)=>timeOf(a.event_data||{})-timeOf(b.event_data||{}));
  const landing=eligible[0]||null;
  const ordered=[...(landing?[landing]:[]),...auctions.filter(r=>r!==landing).sort((a,b)=>timeOf(a.event_data||{})-timeOf(b.event_data||{}))];
  target.replaceChildren();
  if(!auctions.length){target.textContent="No auctions created yet. Use Create Your Own Event to start.";return;}
  const heading=document.createElement("p");
  heading.textContent=landing?'NEXT UPCOMING AUCTION — '+(landing.event_data?.name||'Unnamed auction')+'. Draft auctions remain private.':'No scheduled public auction yet. Draft auctions remain private.';
  target.appendChild(heading);
  const grid=document.createElement("div");
  grid.className="creatorLandingCards";
  ordered.forEach((record,index)=>{
    const e=record.event_data||{};
    const card=document.createElement("article");
    card.className="creatorLandingCard";
    const title=document.createElement("h3");
    title.textContent=(record===landing?"CURRENT LANDING AUCTION — ":"")+(e.name||"Unnamed auction");
    const details=document.createElement("p");
    details.textContent=(e.auctionDate||"Date to be announced")+" • "+
      (e.startTime||"Time to be announced")+" • "+(e.eventStatus||"DRAFT");
    const btn=document.createElement("button");
    btn.type="button";btn.className="goldBtn";btn.textContent="OPEN MY AUCTION";
    btn.onclick=()=>{
      const entries=Array.from(document.querySelectorAll("#ownEventManagementList > div"));
      const matching=entries.find(item=>item.dataset.auctionId===String(record.id));
      const open=matching?.querySelector("button");
      if(open){open.click();document.getElementById("ownEventSetup")?.scrollIntoView({behavior:"smooth",block:"start"});}
      else {localStorage.setItem("selectedCreatorAuctionId",String(record.id));
        document.getElementById("ownEventSetup")?.scrollIntoView({behavior:"smooth"});}
    };
    const titleRow=document.createElement("div");
    titleRow.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap";
    title.style.cssText="margin:0;flex:1 1 auto;min-width:0";
    btn.style.cssText="width:auto!important;min-width:0!important;max-width:max-content!important;flex:0 0 auto;padding:7px 12px!important;font-size:11px!important;line-height:1.2!important;margin:0!important";
    titleRow.append(title,btn);
    card.append(titleRow,details);grid.appendChild(card);
  });
  target.appendChild(grid);
}
let creatorAuctionListGeneration=0;
async function loadMyAuctions(){
 const loadGeneration=++creatorAuctionListGeneration;

 const display =
  document.getElementById("ownEventManagementList");

const managementGrid =
  document.getElementById("creatorAuctionManagementGrid");

if(!display && !managementGrid) return;

  const identity=await waAuctionIdentity("event");
  const userData={user:identity.user};
  if(loadGeneration!==creatorAuctionListGeneration)return;

 if(identity.status!=="ready"){
  if(display){
    display.textContent = waIdentityMessage(identity.status);
  }
  if(managementGrid){
    managementGrid.textContent = waIdentityMessage(identity.status);
  }
  return;
}

if(display){
  display.textContent = "Loading your auctions...";
}
if(managementGrid){
  managementGrid.textContent = "Loading your auctions...";
}

const { data: events, error } = await auctionSupabase
  .from("auction_events")
  .select("id, event_data")
  .eq("creator_id", userData.user.id);
if(loadGeneration!==creatorAuctionListGeneration)return;

if(error){
  const message = "Unable to load auctions: " + error.message;

  if(display) display.textContent = message;
  if(managementGrid) managementGrid.textContent = message;
  return;
}

if(display){
  display.innerHTML = "";
}

// Display the creator's real saved auctions on the right
if(managementGrid){
  renderCreatorAuctionManagement(events || []);
  if(typeof renderCreatorLandingOverview==='function')void renderCreatorLandingOverview().catch(e=>console.error('Landing overview refresh failed',e));
}

if(!events?.length){
  if(display){
    display.textContent = "No auctions created yet.";
  }
  return;
}

  events.forEach(record => {

    const event = record.event_data || {};
    const item = document.createElement("div");
    item.dataset.auctionId = String(record.id);

    item.style.padding = "12px";
    item.style.marginBottom = "5px";
    item.style.border = "1px solid #9acd32";
    item.style.borderRadius = "8px";

    const name = document.createElement("strong");
    name.textContent = event.name || "Unnamed Auction";

    const details = document.createElement("div");
    details.className = "small";
    details.textContent =
      (event.auctionDate || "Date not set") +
      " | " +
      (event.eventStatus || "DRAFT") +
      " | " +
      (event.access || "PUBLIC");

    
    const openButton = document.createElement("button");
    openButton.type = "button";
    openButton.className = "creatorEditWhiteBtn";
    openButton.textContent = "OPEN / EDIT AUCTION";
       
openButton.onclick = function(){

  if(!record.id){
    alert("This auction has no database ID.");
    return;
  }

  ownEventEditingId=String(record.id);
  const editorUrl=new URL(location.href);
  if(editorUrl.searchParams.get("page")==="creator-load"){
    editorUrl.searchParams.set("auction",String(record.id));
    history.replaceState(history.state,"",editorUrl.pathname+editorUrl.search+editorUrl.hash);
  }
  localStorage.setItem(
    "selectedCreatorAuctionId",
    String(record.id)
  );

  const logoInput=document.getElementById("ownEventLogo");
  if(logoInput)logoInput.value="";
  creatorAuctionLogo=validCreatorAuctionLogo(event.logo);
  const fields = {
    ownEventName: event.name||"",
    ownEventTagline: event.tagline||"",
    ownEventDescription: event.description,
    ownEventType: event.type,
    ownEventDate: event.auctionDate,
    ownEventStartTime: event.startTime,
    ownEventCloseTime: event.closeTime,
    ownEventCountry: event.country,
    ownEventCurrency: event.currency,
    ownEventRows: event.rows,
    ownEventAccess: event.access,
    ownEventBgColor: event.backgroundColor,
    ownEventTextColor: event.textColor,
    ownEventAccentColor: event.accentColor
  };

  Object.entries(fields).forEach(([id, value]) => {
    const input = document.getElementById(id);
    if(input && value !== undefined && value !== null){
      input.value = value;
    }
  });

  updateOwnEventPreview();
  updateOwnEventRowsPreview();
  restoreCreatorAuctionLots(event.lots || []);

  // Opening an auction must not stop at a blocking browser alert.
  // The caller chooses whether to navigate to lot loading or the editor.

};
 
    const auctionHeader = document.createElement("div");
    auctionHeader.className = "creatorSavedAuctionHeader";
    auctionHeader.appendChild(name);
    auctionHeader.appendChild(openButton);
    item.appendChild(auctionHeader);
    item.appendChild(details);
    if(creatorAuctionCanRepost(event))item.appendChild(creatorRepostButton(record));
    display?.appendChild(item);

    const savedLots=[...(managementGrid?.querySelectorAll(".creatorSavedLots") || [])]
      .find(group=>group.dataset.auctionId===String(record.id));
    const lots = (Array.isArray(event.lots) ? event.lots : []).filter(lot =>
      String(lot?.name || "").trim() && Number.isInteger(Number(lot.lotNumber)) && Number(lot.lotNumber) > 0
    );
    if(savedLots && lots.length){
      lots.forEach(lot => {
        const summary = document.createElement("button");
        summary.type = "button";
        summary.addEventListener("click", () => {
          openButton.click();
          const grid = document.getElementById("previewLotsGrid");
          const index = Number(lot.lotNumber) - 1;
          if(grid?.querySelectorAll(".previewSampleLot")[index]){
            selectCreatorLotEditor(grid, index);
          }
        });
        const photo = Array.isArray(lot.photos) && lot.photos.find(photo =>
          typeof photo === "string" && /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo)
        );
        if(photo){
          const image = document.createElement("img");
          image.src = photo;
          image.alt = "";
          image.loading = "lazy";
          summary.append(image);
        }
        const label = document.createElement("span");
        label.textContent = "LOT-" + String(lot.lotNumber).padStart(3, "0") + " · " + lot.name;
        summary.append(label);
        savedLots.append(summary);
        if(event.eventStatus==="SCHEDULED"){
          const editTown=document.createElement("button");
          editTown.type="button";
          editTown.textContent="Edit pick-up town";
          editTown.setAttribute("aria-label","Edit pick-up town for "+lot.name);
          editTown.onclick=async()=>{
            const town=window.prompt("Pick-up town for "+lot.name,lot.pickupTown || lot.pickup_point || "")?.trim();
            if(!town)return;
            editTown.disabled=true;
            try{
              const {error}=await auctionSupabase.rpc("set_scheduled_creator_pickup_town",{
                p_auction:record.id,p_lot:Number(lot.lotNumber),p_town:town
              });
              if(error)throw error;
              alert("Pick-up town saved.");
              await loadMyAuctions();
            }catch(error){
              alert(error.message || "Could not save the pick-up town.");
            }finally{
              editTown.disabled=false;
            }
          };
          savedLots.append(editTown);
        }
      });
    }


  });
}
   
 async function signOutAuctionCreator(){

  const { error } = await auctionSupabase.auth.signOut();

  if(error){
    alert(
      "SIGN OUT ERROR\n\n" +
      error.message
    );
    return;
  }

  const email =
    document.getElementById("ownEventCreatorEmail");

  const password =
    document.getElementById("ownEventCreatorPassword");

  const confirmPassword =
    document.getElementById("ownEventCreatorPasswordConfirm");

  if(email){
  email.value = "";
  email.readOnly = false;
}
  if(password) password.value = "";
  if(confirmPassword) confirmPassword.value = "";

  alert("Creator account signed out successfully.");
}     
let ownEventEditingId=null;

let creatorDraftSaveInProgress=false;

async function saveOwnEventDraftFromForm(button){
  if(button.disabled || creatorDraftSaveInProgress)return;
  const lot=button.closest(".previewSampleLot");
  const name=lot?.querySelector(".ownLotName");
  if(lot && !name?.value.trim()){
    alert("Enter the item name before clicking Add Lot.");
    name?.focus();
    return;
  }
  creatorDraftSaveInProgress=true;
  const label=button.textContent.trim();
  button.disabled=true;
  button.textContent="SAVING…";
  try{
    await creatorLogoReading;
    await Promise.all(creatorLotPhotoReads);
    await startOwnEventCreation();
  }catch(error){
    console.error("Creator draft save failed:",error);
    alert("Could not save the auction draft. Please try again.");
  }finally{
    creatorDraftSaveInProgress=false;
    button.disabled=false;
    button.textContent=label;
  }
}

const creatorDescriptionUrlPattern=/([a-z][a-z0-9+.-]*:\/\/|www[.]|(^|[^a-z0-9-])([a-z0-9]([a-z0-9-]*[a-z0-9])?[.])+[a-z]{2,63}([^a-z0-9-]|$))/i;

async function startOwnEventCreation(){
  if(!document.getElementById("ownEventRulesAccepted")?.checked){
    alert("Accept the event rules and terms before saving.");
    return;
  }
  const {data,error}=await auctionSupabase.auth.getUser();
  const creator=data?.user;
  if(error||!creator||creator.is_anonymous){
    alert("Sign in to What A Auction Event, then click Save Auction Draft again.");
    document.getElementById("whatGroupSignInOpen")?.click();
    return;
  }
  if(!creator.email_confirmed_at){
    alert("Confirm your creator account email before saving the auction.");
    return;
  }
  const eventName =
    document.getElementById("ownEventName")?.value.trim();

  const tagline =
    document.getElementById("ownEventTagline")?.value.trim();

  const description =
    document.getElementById("ownEventDescription")?.value.trim();

  const eventType =
  document.getElementById("ownEventType")?.value.trim();

   const eventDate =
  document.getElementById("ownEventDate")?.value;

const eventStartTime =
  document.getElementById("ownEventStartTime")?.value;

const eventCloseTime =
  document.getElementById("ownEventCloseTime")?.value;   
      
const country =
  document.getElementById("ownEventCountry")?.value ||
  (document.getElementById("ownEventCurrency")?.value==="ZAR"?"ZA":"");

const rows =
  document.getElementById("ownEventRows")?.value;
  const aiDescription =
  document.getElementById("ownEventAIDescription");

const aiKeywords =
  document.getElementById("ownEventAIKeywords");    
 if(!eventName){
  alert("Please enter your Event / Auction Name.");
  return;
}

if(!eventType){
  alert("Please enter your Auction / Event Type.");
  return;
}
if(!eventDate){
  alert("Please select the Auction Date.");
  return;
}

if(!eventStartTime){
  alert("Please select the Auction Start Time.");
  return;
}

if(!eventCloseTime){
  alert("Please select the Auction Closing Time.");
  return;
}
if(!country){
  alert("Please select the Auction Country.");
  return;
}
const selectedEventDate = new Date(eventDate + "T00:00:00");

const todayEvent = new Date();
todayEvent.setHours(0,0,0,0);

const maxEventDate = new Date(todayEvent);
maxEventDate.setMonth(maxEventDate.getMonth() + 4);

if(selectedEventDate < todayEvent){
  alert("Auction date cannot be in the past.");
  return;
}

if(selectedEventDate > maxEventDate){
  alert("Auction date may not be more than 4 months in advance.");
  return;
}
if(!rows){
  alert("Please select the Number of Auction Rows.");
  return;
}

if(aiDescription){
  aiDescription.value =
    eventName + " — " +
    (tagline ? tagline + ". " : "") +
    (description ? description + " " : "") +
    "Online " + eventType + " auction.";
}

if(aiKeywords){
  aiKeywords.value =
    [
      eventName,
      eventType,
      eventType + " auction",
      "online " + eventType + " auction",
      "online auction",
      "live auction",
      country
    ]
    .filter(Boolean)
    .join(", ");
}
const lots = [];
const eventCurrency =
  document.getElementById("ownEventCurrency")?.value || "USD";

const minimumStartingBidByCurrency = {
  ZAR: 300,
  EUR: 17,
  USD: 20,
  GBP: 15,
  AUD: 30,
  NZD: 35,
  CAD: 25
};

const minimumStartingBid =
  minimumStartingBidByCurrency[eventCurrency] || 20;

const minimumIncrementByCurrency = {
  ZAR: 50,
  EUR: 3,
  USD: 3,
  GBP: 2,
  AUD: 5,
  NZD: 5,
  CAD: 5
};      
let invalidStartingBid = false; 
 let invalidIncrement = false;     

document.querySelectorAll("#previewLotsGrid .previewSampleLot").forEach(function(lot, index){

const lotName =
  lot.querySelector(".ownLotName")?.value.trim() || "";

const startingBid =
  Number(lot.querySelector(".ownLotStartingBid")?.value || 0);

if(lotName && startingBid < minimumStartingBid){
  invalidStartingBid = true;
}  
const minimumIncrement =
  minimumIncrementByCurrency[eventCurrency] || 3;

const enteredIncrement =
  Number(lot.querySelector(".ownLotMinimumIncrement")?.value || 0);

if(lotName && enteredIncrement < minimumIncrement){
  invalidIncrement = true;
}      
  lots.push({
    lotNumber: index + 1,
    name: lot.querySelector(".ownLotName")?.value.trim() || "",
    startingBid: startingBid,
    increment: Number(lot.querySelector(".ownLotMinimumIncrement")?.value || 0),
    description: lot.querySelector(".ownLotDescription")?.value.trim() || "",
    condition: lot.querySelector(".ownLotCondition")?.value.trim() || "",
    pickupTown: lot.querySelector(".ownLotPickupTown")?.value.trim() || "",
link: lot.querySelector(".ownLotLink")?.value.trim() || "",
photos: Array.from({length:3},(_,slot)=>window.creatorLotPhotos?.[index+1]?.[slot]||null),
photoCount: (window.creatorLotPhotos?.[index+1]||[]).filter(Boolean).length,

bids: [],
highestBid: 0,
highestBidderId: "",
highestBidderName: "",
winnerId: "",
winnerName: "",
finalSalePrice: 0,
sold: false,
paymentStatus: "NOT_SOLD"
  });

});     
  if(creatorDescriptionUrlPattern.test(description || "")){
    alert("Remove website links from the auction description before saving.");
    document.getElementById("ownEventDescription")?.focus();
    return;
  }
  const linkedLot=lots.find(lot=>[lot.description,lot.condition,lot.pickupTown].some(value=>creatorDescriptionUrlPattern.test(value)));
  if(linkedLot){
    alert("Remove website links from the details for LOT-"+String(linkedLot.lotNumber).padStart(3,"0")+" before saving.");
    return;
  }
  if(invalidStartingBid){

 const minimumTextByCurrency = {
  ZAR: "R300",
  EUR: "€17",
  USD: "$20",
  GBP: "£15",
  AUD: "A$30",
  NZD: "NZ$35",
  CAD: "C$25"
};

const minimumText =
  minimumTextByCurrency[eventCurrency] || "$20";

  alert(
    "STARTING BID TOO LOW\n\n" +
    "The minimum starting bid for this auction is " +
    minimumText + "."
  );

  return;
}    
if(invalidIncrement){

  const minimumIncrementTextByCurrency = {
    ZAR: "R50",
    EUR: "€3",
    USD: "$3",
    GBP: "£2",
    AUD: "A$5",
    NZD: "NZ$5",
    CAD: "C$5"
  };

  const minimumIncrementText =
    minimumIncrementTextByCurrency[eventCurrency] || "$3";

  alert(
    "MINIMUM INCREMENT TOO LOW\n\n" +
    "The minimum bid increment for this auction is " +
    minimumIncrementText + "."
  );

  return;
}  
const eventStartDateTime =
  new Date(eventDate + "T" + eventStartTime);

const eventCloseDateTime =
  new Date(eventDate + "T" + eventCloseTime);

if(eventCloseDateTime <= eventStartDateTime){
  alert("Auction closing time must be later than the auction start time.");
  return;
}

const eventDeletionDate =
  new Date(eventCloseDateTime);

eventDeletionDate.setMonth(
  eventDeletionDate.getMonth() + 3
);     
const newEvent = {
  id: "EVENT-" + Date.now(),

   creator: {
    userId: creator.id
  },

  auctionDate: eventDate,
startTime: eventStartTime,
closeTime: eventCloseTime,
deletionDate: eventDeletionDate.toISOString(),
retentionExpired: false, 
  permanentHistory: {
  completed: false,
  totalLotsSold: 0,
  totalSalesValue: 0,
  top10BestSellingItems: [],
  winners: [],
  paymentRecords: [],
  unpaidRecords: []
},     
  name: eventName,
  tagline: tagline,
  description: description,
  
  type: eventType,
  access: document.getElementById("ownEventAccess")?.value || "PUBLIC",
  country: country,

   currency: document.getElementById("ownEventCurrency")?.value || "USD",
   backgroundColor: document.getElementById("ownEventBgColor")?.value || "#000000",
textColor: document.getElementById("ownEventTextColor")?.value || "#ffffff",
accentColor: document.getElementById("ownEventAccentColor")?.value || "#9acd32", 
 logo: creatorAuctionLogo,      
  
  rows: Number(rows),
  lots: lots,

  // Event is free to create and test
  eventStatus: "DRAFT",
  liveEnabled: false,

  // Activation payment and approval
  activationInvoiceId: null,
  activationPaymentStatus: "NOT_INVOICED",
  activationApproved: false,
  activationApprovedAt: null,

  aiDescription: aiDescription ? aiDescription.value : "",

};


const selectedAuctionId=ownEventEditingId;

let savedAuction = null;
let eventSaveError = null;

try {
  if (selectedAuctionId) {
    const { data: record, error: lookupError } =
      await auctionSupabase
        .from("auction_events")
        .select("id, creator_id, event_data")
        .eq("id", selectedAuctionId)
        .eq("creator_id", creator.id)
        .maybeSingle();

    if (lookupError) throw lookupError;

    if (!record) {
      alert("Selected auction not found. Nothing was saved.");
      return;
    }

    const previous = record.event_data || {};

    const status = String(
      previous.eventStatus || "DRAFT"
    ).toUpperCase();

    const hasBids = (previous.lots || []).some(lot =>
      (Array.isArray(lot.bids) && lot.bids.length > 0) ||
      Number(lot.highestBid || 0) > 0 ||
      lot.sold === true
    );

    if (
      status !== "DRAFT" ||
      previous.liveEnabled === true ||
      previous.permanentHistory?.completed === true ||
      hasBids
    ) {
      alert(
        "AUCTION PROTECTED\n\n" +
        "Live, completed or bid-bearing auctions cannot be overwritten."
      );
      return;
    }

    const updatedEvent = {
      ...previous,
      ...newEvent,
      id: previous.id,
      creator: previous.creator||newEvent.creator,
      lots: Array.from({length:Math.max(previous.lots?.length||0,newEvent.lots.length)},(_,index)=>{
        const saved=previous.lots?.[index];
        const entered=newEvent.lots[index];
        if(!entered)return saved;
        if(!saved)return entered;
        return {...saved,name:entered.name,startingBid:entered.startingBid,increment:entered.increment,
          description:entered.description,condition:entered.condition,pickupTown:entered.pickupTown,photos:entered.photos,photoCount:entered.photoCount};
      }),
      permanentHistory: previous.permanentHistory,
      activationInvoiceId: previous.activationInvoiceId ?? null,
      activationPaymentStatus:
        previous.activationPaymentStatus || "NOT_INVOICED",
      activationApproved:
        previous.activationApproved === true,
      activationApprovedAt:
        previous.activationApprovedAt || null,
      eventStatus: "DRAFT",
      liveEnabled: false
    };

    const { data: updated, error: updateError } =
      await auctionSupabase
        .from("auction_events")
        .update({ event_data: updatedEvent })
        .eq("id", record.id)
        .eq("creator_id", creator.id)
        .select("id");

    if (updateError) throw updateError;

    if (!updated?.length) {
      throw new Error("Database did not confirm the update.");
    }

   localStorage.setItem(
  "selectedCreatorAuctionId",
  String(record.id)
);

savedAuction = updatedEvent;

  } else {
    const { data: inserted, error: insertError } =
      await auctionSupabase
        .from("auction_events")
        .insert({
          creator_id: creator.id,
          platform: "WHAT_A_AUCTION_EVENT",
          event_data: newEvent
        })
        .select("id");

    if (insertError) throw insertError;

    if (!inserted?.length) {
      throw new Error("Database did not confirm the new auction.");
    }

    localStorage.setItem(
      "selectedCreatorAuctionId",
      String(inserted[0].id)
    );

    ownEventEditingId=String(inserted[0].id);
    savedAuction = newEvent;
  }

} catch (error) {
  eventSaveError = error;
}

if (eventSaveError) {
  console.error("Auction saving failed:", eventSaveError);
  alert(
    "AUCTION NOT SAVED\n\n" +
    (eventSaveError.message || "Unknown database error.")
  );
  return;
}

restoreCreatorAuctionLots(savedAuction.lots || []);

alert(
  "AUCTION DRAFT SAVED\n\n" +
  "Your auction details have been saved.\n" +
  "This auction is NOT live."
);

if (typeof loadMyAuctions === "function") {
  await loadMyAuctions();
}

} // END OF CREATE YOUR OWN EVENT FUNCTION

function updateOwnEventAccentColor() {
  const color = document.getElementById("ownEventAccentColor")?.value || "#9acd32";
  const frame = document.getElementById("ownEventPreviewFrame");    
   const title = document.getElementById("previewEventName");  
   const tagline = document.getElementById("previewEventTagline");          

  if(!frame || !color) return;

  frame.style.borderColor = color;
   if(title){
  title.style.color = color;
}  
if(tagline){
  tagline.style.color = color;
} 
   document.querySelectorAll("#previewLotsGrid .previewSampleLot").forEach(function(lot){
  lot.style.borderColor = color;
});

document.querySelectorAll("#previewLotsGrid strong").forEach(function(lotTitle){
  lotTitle.style.color = color;
});

document.querySelectorAll("#previewLotsGrid input, #previewLotsGrid textarea").forEach(function(field){
  field.style.borderColor = color;
}); 
 document.querySelectorAll("#previewLotsGrid [onclick*='lotPhoto']").forEach(function(photoBox){
  photoBox.style.borderColor = color;
});        
}   
  function resetOwnEventAccentColor(){

  const picker = document.getElementById("ownEventAccentColor");
  const frame = document.getElementById("ownEventPreviewFrame");
   const title = document.getElementById("previewEventName");  
  const tagline = document.getElementById("previewEventTagline");      

  if(picker){
    picker.value = "#9acd32";
  }

  if(frame){
    frame.style.borderColor = "#9acd32";
  }
   if(title){
  title.style.color = "#9acd32";
} 
 if(tagline){
  tagline.style.color = "#9acd32";
} 
  document.querySelectorAll("#previewLotsGrid .previewSampleLot").forEach(function(lot){
  lot.style.borderColor = "#9acd32";
});

document.querySelectorAll("#previewLotsGrid strong").forEach(function(lotTitle){
  lotTitle.style.color = "#9acd32";
});

document.querySelectorAll("#previewLotsGrid input, #previewLotsGrid textarea").forEach(function(field){
  field.style.borderColor = "#9acd32";
});

document.querySelectorAll("#previewLotsGrid [onclick*='lotPhoto']").forEach(function(photoBox){
  photoBox.style.borderColor = "#9acd32";
});      

}    
  function updateOwnEventCurrency(){

  const currency =
    document.getElementById("ownEventCurrency")?.value || "ZAR";   

  const currencySymbols = {
    ZAR: "R",
    EUR: "€",
    USD: "$",
    GBP: "£",
    AUD: "A$",
    NZD: "NZ$",
    CAD: "C$"
  };

  const symbol = currencySymbols[currency] || currency;

document.querySelectorAll("#previewLotsGrid input[type='number']").forEach(function(field){

  const starting=field.classList.contains("ownLotStartingBid");
  const increment=field.classList.contains("ownLotMinimumIncrement");
  if(!starting&&!increment)return;
  field.placeholder=starting?symbol+" Starting bid":symbol+" Minimum increment";
  field.min=(starting?{ZAR:300,EUR:17,USD:20,GBP:15,AUD:30,NZD:35,CAD:25}
    :{ZAR:50,EUR:3,USD:3,GBP:2,AUD:5,NZD:5,CAD:5})[currency]||(starting?20:3);
  if(currency==="ZAR")field.setAttribute("list",starting?"creatorZarStartingBids":"creatorZarBidIncreases");
  else field.removeAttribute("list");

});

}

function updateOwnEventCountryCurrency(){
  const country = document.getElementById("ownEventCountry")?.value;
  const currencyInput = document.getElementById("ownEventCurrency");
  const display = document.getElementById("ownEventCurrencyDisplay");

  if(!currencyInput) return;

  const currencyByCountry = {
    ZA: "ZAR",
    EU: "EUR",
    US: "USD",
    GB: "GBP",
    AU: "AUD",
    NZ: "NZD",
    CA: "CAD"
  };

  const currencySymbols = {
    ZAR: "R",
    EUR: "€",
    USD: "$",
    GBP: "£",
    AUD: "A$",
    NZD: "NZ$",
    CAD: "C$"
  };
  
const retailPaymentsByCountry = {
  ZA: ["Checkers", "SPAR", "Shoprite", "Pick n Pay", "PEP", "Boxer"],
  EU: ["Participating local bill-payment providers"],
  US: ["Walmart Bill Pay"],
  GB: ["PayPoint"],
  AU: ["Australia Post Billpay"],
  NZ: ["Participating local bill-payment providers"],
  CA: ["Participating local bill-payment providers"]
};
    

  const selectedCurrency = currencyByCountry[country] || "USD";

  currencyInput.value = selectedCurrency;
const activationFeeByCurrency = {
  ZAR: { amount: 2000, text: "R2,000.00" },
  EUR: { amount: 108,  text: "€108.00" },
  USD: { amount: 125,  text: "$125.00" },
  GBP: { amount: 95,   text: "£95.00" },
  AUD: { amount: 190,  text: "A$190.00" },
  NZD: { amount: 215,  text: "NZ$215.00" },
  CAD: { amount: 170,  text: "C$170.00" }
};

const selectedActivationFee =
  activationFeeByCurrency[selectedCurrency];
  const activationFeeDisplay =
  document.getElementById("ownEventActivationFee");

if(activationFeeDisplay && selectedActivationFee){
  activationFeeDisplay.innerHTML =
    selectedCurrency === 'ZAR'
      ? 'Choose your creator subscription: <strong>R2,000 per year or R200 per month</strong>. Create and test auctions for free; payment starts when you launch your first auction. <strong>NO VAT</strong>.'
      : 'The creator activation fee is <strong>' + selectedActivationFee.text + '</strong>, payable before your first LIVE auction.';
}    
      
  if(display){
    display.innerHTML =
      "Auction Currency: <strong>" +
      selectedCurrency + " (" +
      (currencySymbols[selectedCurrency] || selectedCurrency) +
      ")</strong>";
  }

 
  updateOwnEventCurrency();

   // Show retail payment logos for the selected auction country
  const retailPaymentDisplay =
    document.getElementById("retailPaymentCountryDisplay");

  if(retailPaymentDisplay){

    const logosByCountry = {
      ZA: [
        ["checkers.jpg", "Checkers"],
        ["spar.jpg", "SPAR"],
        ["shoprite.jpg", "Shoprite"],
        ["pick and pay.jpg", "Pick n Pay"],
        ["pep.jpg", "PEP"],
        ["boxer.jpg", "Boxer"]
      ],
      US: [
        ["walmart.jpg", "Walmart Bill Pay"]
      ],
      GB: [
        ["paypoint.png", "PayPoint"]
      ],
      AU: [
        ["auspost.png", "Australia Post Billpay"]
      ]
    };

    const logos = logosByCountry[country] || [];

    if(logos.length){

      retailPaymentDisplay.innerHTML =
        '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:center;">' +
        logos.map(([file, name]) =>
          '<img src="logos/' +
          encodeURIComponent(file) +
          '" alt="' + name +
          '" class="retailLogo">'
        ).join("") +
        '</div>' +
        '<p style="color:#aaa;font-size:12px;">' +
        'These payment services are subject to provider eligibility and seller acceptance. ' +
        'Payments are made directly to sellers, not through this website.' +
        '</p>';

    } else {

      retailPaymentDisplay.textContent =
        "No specific retail payment providers are listed for this auction country.";

    }
  }
}

function updateOwnEventRowsPreview(){


  const select = document.getElementById("ownEventRows");
  const grid = document.getElementById("previewLotsGrid");
   const currency = document.getElementById("ownEventCurrency")?.value || "ZAR"; 
      
      const currencySymbols = {
  ZAR: "R",
  EUR: "€",
  USD: "$",
  GBP: "£",
  AUD: "A$",
  NZD: "NZ$",
  CAD: "C$"
};
    const accentColor =
  document.getElementById("ownEventAccentColor")?.value || "#9acd32";    

  if(!grid) return;

  // Show 4 rows before creator chooses
const rows = select && select.value
  ? parseInt(select.value, 10)
  : 4;

  // Maximum auction capacity: 4 lots per selected row
const totalLots = rows * 4;

// Keep track of completed lots separately from the loading card
const existingLots = grid.querySelectorAll(".previewSampleLot").length;
   while(grid.children.length > totalLots){
  grid.removeChild(grid.lastElementChild);
}     
  for(let i = grid.children.length + 1; i <= totalLots; i++){

    const lot = document.createElement("div");
    lot.className = "previewSampleLot";
    lot.style.display = "flex";
lot.style.flexDirection = "column";
lot.style.gap = "8px";
lot.style.minWidth = "0";
lot.style.padding = "10px";
lot.style.boxSizing = "border-box";
lot.style.background = "#092412";
lot.style.color = "#ffffff";
lot.style.border = "1px solid " + accentColor;
lot.style.borderRadius = "12px";
lot.style.overflow = "hidden";
lot.style.boxShadow = "0 4px 12px rgba(0,0,0,0.35)";   

    lot.innerHTML = `
   <div style="
  text-align:center;
  font-size:18px;
  font-weight:bold;
  color:${accentColor};
  padding:6px 0;
  letter-spacing:1px;
">
  LOT-${String(i).padStart(3,"0")}
</div> 
     <div id="creatorLotPicture${i}" onclick="document.getElementById('lotPhoto${i}_1').click()"
     style="
      min-width:0;width:100%;overflow:hidden;
      height:220px;
border-radius:10px;
       background:
         linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.55)),
         url('mix%20auction%20lot%20.png') center/cover no-repeat;
       display:flex;
       align-items:center;
       justify-content:center;
       text-align:center;
       font-weight:400;
font-size:10px;
       cursor:pointer;
       border:1px dashed ${accentColor};
       margin-bottom:5px;
     ">
  <span>+ LOAD UP TO 3 PHOTOS HERE</span>
  <img hidden alt="Lot photo" style="width:100%;height:100%;object-fit:contain;background:#071b0d;">
</div>

<input id="lotPhoto${i}_1"
       type="file"
       accept="image/*"
       style="display:none;"
       onchange="previewCreatorLotPhoto(this, ${i}, 1)">

<input id="lotPhoto${i}_2"
       type="file"
       accept="image/*"
       style="display:none;"
       onchange="previewCreatorLotPhoto(this, ${i}, 2)">

<input id="lotPhoto${i}_3"
       type="file"
       accept="image/*"
       style="display:none;"
       onchange="previewCreatorLotPhoto(this, ${i}, 3)">
       <p style="margin:4px 0;text-align:center;font-size:14px;line-height:1.4;">No added text is allowed on photos.</p>
<div class="creatorPhotoButtons" style="
  display:flex;
  justify-content:center;
  gap:3px;
  margin-top:4px;
">
  <button type="button"
          onclick="document.getElementById('lotPhoto${i}_1').click()"
          style="min-width:0;font-size:12px;padding:5px 8px;">
    UPLOAD PHOTO 1
  </button>

  <button type="button"
          onclick="document.getElementById('lotPhoto${i}_2').click()"
          style="min-width:0;font-size:12px;padding:5px 8px;">
    UPLOAD PHOTO 2
  </button>

  <button type="button"
          onclick="document.getElementById('lotPhoto${i}_3').click()"
          style="min-width:0;font-size:12px;padding:5px 8px;">
    UPLOAD PHOTO 3
  </button>
</div>
<div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;">
  ${[1,2,3].map(slot=>`<div style="display:grid;gap:3px;">
    <button type="button" id="viewCreatorPhoto${i}_${slot}" disabled style="padding:5px 8px;font-size:12px;"
      onclick="renderCreatorLotPhoto(${i}, ${slot})">VIEW PHOTO ${slot}</button>
    <button type="button" id="removeCreatorPhoto${i}_${slot}" disabled style="padding:5px 8px;font-size:12px;"
      onclick="removeCreatorLotPhoto(${i}, ${slot})">REMOVE PHOTO ${slot}</button>
  </div>`).join("")}
</div>
       <div id="lotPhotoCount${i}"
     style="font-size:10px;text-align:center;opacity:.75;margin-top:2px;">
  Up to 3 photos
</div>
<input type="text" class="ownLotName"
       placeholder="Lot / Item Name"
       style="width:100%;margin-top:5px;box-sizing:border-box;border:1px solid ${accentColor};color:#fff;background:#000;">
<label style="width:100%;margin-top:6px;">Item description
  <textarea class="ownLotDescription" rows="4" maxlength="2000"
    placeholder="Describe the item and its condition"
    style="width:100%;box-sizing:border-box;resize:vertical;border:1px solid ${accentColor};border-radius:6px;color:#fff;background:#000;"></textarea>
</label>
<label>Condition
  <input type="text" class="ownLotCondition" maxlength="80" placeholder="e.g. Almost new" style="width:100%;box-sizing:border-box;color:#fff;background:#000;">
</label>
<label>Pick-up town
  <input type="text" class="ownLotPickupTown" maxlength="100" placeholder="e.g. Langebaan" style="width:100%;box-sizing:border-box;color:#fff;background:#000;">
</label>
<label>Starting bid
<input type="number" class="ownLotStartingBid" step="0.01"
       placeholder="${currencySymbols[currency] || currency} Starting bid"
      min="${
  currency === 'ZAR' ? 300 :
  currency === 'EUR' ? 17 :
  currency === 'USD' ? 20 :
  currency === 'GBP' ? 15 :
  currency === 'AUD' ? 30 :
  currency === 'NZD' ? 35 :
  currency === 'CAD' ? 25 : 20
}"
       style="width:100%;margin-top:4px;box-sizing:border-box;border:1px solid ${accentColor};color:#fff;background:#000;">
</label>
<label>Bid increase
<input type="number" class="ownLotMinimumIncrement" step="0.01"
       placeholder="${currencySymbols[currency] || currency} Minimum increment"
       min="0"
      style="width:100%;margin-top:4px;box-sizing:border-box;border:1px solid ${accentColor};color:#fff;background:#000;">
</label>
<button type="button"
  onclick="saveOwnEventDraftFromForm(this)"
  style="
    width:100%;
    background:#9acd32;
    color:#071b0d;
    border:none;
    border-radius:8px;
    padding:12px 6px;
    font-size:15px;
    font-weight:bold;
    cursor:pointer;
    opacity:1;
  ">
   ADD LOT
</button>
    `;

   grid.appendChild(lot);
    lot.querySelectorAll("input, textarea").forEach(field=>{
  field.addEventListener("input", saveOwnEventLots);
});

  }

   updateOwnEventCurrency();

  delete grid.dataset.editorIndex;
  updateCreatorLotCardVisibility(grid);
}

function updateCreatorLotCardVisibility(grid){
  if(!grid)return;
  const cards=[...grid.querySelectorAll(".previewSampleLot")];
  const editor=cards[Number(grid.dataset.editorIndex ?? -1)];
  cards.forEach(card=>{card.style.display=card===editor?"flex":"none";});
}

function selectCreatorLotEditor(grid,index){
  grid.dataset.editorIndex=String(index);
  updateCreatorLotCardVisibility(grid);
  grid.scrollIntoView({behavior:"smooth",block:"start"});
  grid.querySelectorAll(".ownLotName")[index]?.focus({preventScroll:true});
}

function openNextCreatorLot(){
  const grid=document.getElementById("previewLotsGrid");
  if(!grid)return;
  const cards=[...grid.querySelectorAll(".previewSampleLot")];
  const index=cards.findIndex(card=>!card.dataset.savedLotName);
  if(index>=0)selectCreatorLotEditor(grid,index);
  else [...document.querySelectorAll(".creatorSavedLots")]
    .find(group=>group.dataset.auctionId===ownEventEditingId)?.scrollIntoView({behavior:"smooth",block:"start"});
}

const creatorLotPhotoReads=new Set();

function renderCreatorLotPhoto(lotNumber,slot){
  const frame=document.getElementById("creatorLotPicture"+lotNumber);
  const count=document.getElementById("lotPhotoCount"+lotNumber);
  const photos=window.creatorLotPhotos?.[lotNumber]||[];
  const photo=photos[slot-1]||photos.find(Boolean);
  if(frame){
    const image=frame.querySelector("img");
    const placeholder=frame.querySelector("span");
    if(photo)image.src=photo;
    else image.removeAttribute("src");
    image.hidden=!photo;
    placeholder.hidden=Boolean(photo);
  }
  for(const position of [1,2,3]){
    const remove=document.getElementById("removeCreatorPhoto"+lotNumber+"_"+position);
    if(remove)remove.disabled=!photos[position-1];
    const view=document.getElementById("viewCreatorPhoto"+lotNumber+"_"+position);
    if(view){
      view.disabled=!photos[position-1];
      view.setAttribute("aria-pressed",String(Boolean(photo)&&position===(photos[slot-1]?slot:photos.findIndex(Boolean)+1)));
    }
  }
  const total=photos.filter(Boolean).length;
  if(count)count.textContent=total?total+" of 3 photos selected":"Up to 3 photos";
}

function removeCreatorLotPhoto(lotNumber,slot){
  const photos=window.creatorLotPhotos?.[lotNumber];
  if(!photos?.[slot-1])return;
  const input=document.getElementById("lotPhoto"+lotNumber+"_"+slot);
  if(input)input.value="";
  photos[slot-1]=null;
  renderCreatorLotPhoto(lotNumber,slot);
}

async function readCreatorLotPhoto(file){
  const url=URL.createObjectURL(file);
  try{
    const image=new Image();
    await new Promise((resolve,reject)=>{
      image.onload=resolve;
      image.onerror=reject;
      image.src=url;
    });
    const canvas=document.createElement("canvas");
    const ctx=canvas.getContext("2d");
    for(const size of [900,600,400]){
      const scale=Math.min(1,size/Math.max(image.naturalWidth,image.naturalHeight));
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      ctx.fillStyle="#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const photo=canvas.toDataURL("image/jpeg",0.76);
      if(photo.length<=350000)return photo;
    }
    throw new Error("Photo could not be compressed");
  }finally{URL.revokeObjectURL(url);}
}

function previewCreatorLotPhoto(input,lotNumber,slot){
  const file=input.files?.[0];
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)){
    alert("Choose a JPG, PNG or WebP lot photo.");
    input.value="";
    return;
  }
  const reading=readCreatorLotPhoto(file).then(photo=>{
    if(!input.isConnected||input.files?.[0]!==file)return;
    const photos=(window.creatorLotPhotos??={})[lotNumber]??=[];
    photos[slot-1]=photo;
    renderCreatorLotPhoto(lotNumber,slot);
  }).catch(()=>{
    if(input.isConnected&&input.files?.[0]===file){
      alert("Could not read this photo. Choose it again.");
      input.value="";
    }
  }).finally(()=>creatorLotPhotoReads.delete(reading));
  creatorLotPhotoReads.add(reading);
}

function restoreCreatorAuctionLots(savedLots){

  if(!Array.isArray(savedLots)) return;

  const grid = document.getElementById("previewLotsGrid");
  if(!grid) return;

  window.creatorLotPhotos={};
  grid.querySelectorAll(".previewSampleLot").forEach((card, index) => {
    card.querySelectorAll('input[type="file"]').forEach(input=>{input.value="";});
    const saved = savedLots.find(
      item => Number(item.lotNumber) === index + 1
    ) || {};

    if(Array.isArray(saved?.photos)){
      window.creatorLotPhotos[index+1]=saved.photos.slice(0,3).map(photo=>
        typeof photo==="string"&&/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo)?photo:null);
    }
    renderCreatorLotPhoto(index+1,1);
    if(String(saved.name||"").trim()){
      card.dataset.savedLotName=saved.name;
    }else{
      delete card.dataset.savedLotName;
    }

    const fields = {
      ".ownLotName": saved.name || "",
      ".ownLotStartingBid": saved.startingBid > 0 ? saved.startingBid : "",
      ".ownLotMinimumIncrement": saved.increment > 0 ? saved.increment : "",
      ".ownLotDescription": saved.description || "",
      ".ownLotCondition": saved.condition || "",
      ".ownLotPickupTown": saved.pickupTown || saved.pickup_point || "",
      ".ownLotLink": saved.link || ""
    };

    Object.entries(fields).forEach(([selector, value]) => {

      const input = card.querySelector(selector);

      if(input){
        input.value = value;
      }

    });

    const startingBid = card.querySelector(".ownLotStartingBid");

    if(startingBid){
      startingBid.dispatchEvent(
        new Event("input", { bubbles: true })
      );
    }

  });
  delete grid.dataset.editorIndex;
  updateCreatorLotCardVisibility(grid);
}
     
  function saveOwnEventLots(){
  const selectedAuctionId = Number(
    localStorage.getItem("selectedCreatorAuctionId")
  );

  if (!Number.isSafeInteger(selectedAuctionId) || selectedAuctionId <= 0) {
    alert(
      "NO AUCTION SELECTED\n\n" +
      "Please open or save your auction before loading lots."
    );
    return false;
  }
  const grid = document.getElementById("previewLotsGrid");
  if(!grid) return false;

  const lots = [];

  const forbidden = [
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
    /(?:https?:\/\/|www\.)\S+/i,
    /\b(?:\+?\d[\d\s().-]{7,}\d)\b/,
    /\b(?:whatsapp|telegram|contact me|call me|email me|visit our website)\b/i,
    /\b(?:advertisement|sponsored|special offer|buy direct|order now)\b/i
  ];

  const cards = [...grid.querySelectorAll(".previewSampleLot")];

  for(const [index, lot] of cards.entries()){

    const name = lot.querySelector(".ownLotName")?.value.trim() || "";
    const description = lot.querySelector(".ownLotDescription")?.value.trim() || "";
    const link = lot.querySelector(".ownLotLink")?.value.trim() || "";

    const textToCheck = [name, description, link].join(" ");

    if(forbidden.some(rule => rule.test(textToCheck))){
      alert(
        "LOT REJECTED — PROHIBITED CONTENT\n\n" +
        "Lot " + (index + 1) +
        " contains contact details, a link or advertising language.\n\n" +
        "Please remove it before saving."
      );
      return false;
    }

    if(link){
      alert(
        "LOT REJECTED — LINKS NOT ALLOWED\n\n" +
        "Remove the link from Lot " + (index + 1) + "."
      );
      return false;
    }

    lots.push({
      lotNumber: index + 1,
      name,
      startingBid: lot.querySelector(".ownLotStartingBid")?.value || "",
      increment: lot.querySelector(".ownLotMinimumIncrement")?.value || "",
           description,
      link: ""
    });
  }

  localStorage.setItem("ownEventLots", JSON.stringify(lots));
  return true;
}

async function completeAuctionPasswordRecovery(){
  if(!validPasswordRecovery){
    alert(
      "ACCESS DENIED\n\n" +
      "Please use the password recovery link " +
      "sent to your registered email address."
    );
    return;
  }

  const password =
    document.getElementById("newRecoveryPassword")?.value || "";

  const confirmPassword =
    document.getElementById("confirmRecoveryPassword")?.value || "";

  const msg =
    document.getElementById("passwordRecoveryMsg");

  if(password.length < 6){
    if(msg){
      msg.textContent =
        "Password must contain at least 6 characters.";
    }
    return;
  }

  if(password !== confirmPassword){
    if(msg){
      msg.textContent =
        "Passwords do not match.";
    }
    return;
  }

  const { error } =
    await auctionSupabase.auth.updateUser({
      password: password
    });

  if(error){
    if(msg){
      msg.textContent =
        "Password could not be changed: " + error.message;
    }
    return;
  }

  document.getElementById("newRecoveryPassword").value = "";
  document.getElementById("confirmRecoveryPassword").value = "";
   
  validPasswordRecovery = false;

  const recoveryBox =
    document.getElementById("passwordRecoveryBox");

  if(recoveryBox){
    recoveryBox.classList.add("hidden");
  }
    

   if(msg){
    msg.textContent =
      "Password changed successfully.";
  }
}
   
async function checkOwnerRegistrationHelp(){
  const button = document.getElementById("ownerRegistrationHelp");
  if(!button) return;

  button.style.display = "none";

  const { data: authData, error: authError } =
    await auctionSupabase.auth.getUser();

  if(authError || !authData?.user) return;

  const user = authData.user;

  if(!user.email_confirmed_at) return;

  const { data: roleData, error: roleError } =
    await auctionSupabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

  if(roleError || roleData?.role !== "OWNER") return;

  button.style.display = "block";
}

async function resetOwnerPassword(){

  const { data } =
    await auctionSupabase.auth.getUser();

  let email = data?.user?.email;

  if(!email){
    email = prompt(
      "Enter your existing registered Owner email address:"
    );
  }

  if(!email || !email.trim()){
    return;
  }

  email = email.trim();

  const { error } =
    await auctionSupabase.auth.resetPasswordForEmail(email, {
      redirectTo:
        window.location.origin + window.location.pathname
    });

  if(error){
    console.error("Owner password reset error:", error);
    alert("Unable to send password reset request.");
    return;
  }

  alert(
    "If this account is eligible, a password reset link will be sent to its registered email address. Please check your inbox."
  );
}
async function openOwner(){
   const passwordInput =
    document.getElementById("ownerAccessPassword");

  const password =
    passwordInput?.value || "";

  if(!password){
    const msg = document.getElementById("ownerLoginMsg");
    if(msg){
      msg.textContent = "Please enter your Owner password.";
    }
    return;
  }     

  const ownerLoginMsg =
    document.getElementById("ownerLoginMsg");

  const { data: sessionData, error: sessionError } =
    await auctionSupabase.auth.getSession();

  if(sessionError || !sessionData.session){
    if(ownerLoginMsg){
      ownerLoginMsg.textContent =
        "Please sign in with your authorised Owner account first.";
    }
    return;
  }

  const user = sessionData.session.user;
    const { data: signInData, error: signInError } =
    await auctionSupabase.auth.signInWithPassword({
      email: user.email,
      password: password
    });

if(signInError || !signInData?.user || signInData.user.id !== user.id){

    if(ownerLoginMsg){
      ownerLoginMsg.textContent =
        "Incorrect Owner password.";
    }

    if(passwordInput){
      passwordInput.value = "";
    }
    return;
  }

  if(passwordInput){
    passwordInput.value = "";
  }    

  const { data: roleData, error: roleError } =
    await auctionSupabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

  if(roleError){
    if(ownerLoginMsg){
      ownerLoginMsg.textContent =
        "Owner access could not be verified.";
    }
    return;
  }

  if(!roleData || roleData.role !== "OWNER"){
    if(ownerLoginMsg){
      ownerLoginMsg.textContent =
        "ACCESS DENIED — This account is not authorised as Owner.";
    }
 return;
}
 

const ownerArea =
  document.getElementById("ownerArea");

const ownerLogin =
  document.getElementById("ownerLogin");

if(ownerLogin) ownerLogin.classList.add("hidden");
if(ownerArea) ownerArea.classList.remove("hidden");

  const { data: bankData, error: bankError } =
  await auctionSupabase
    .from("owner_bank_details")
    .select("bank_name, account_name, account_number")
    .eq("owner_id", user.id)
    .maybeSingle();

if(!bankError && bankData){

  const bank =
    document.getElementById("ownerBank");

  const accountName =
    document.getElementById("ownerAccountName");

  const accountNumber =
    document.getElementById("ownerAccountNumber");

  if(bank) bank.value = bankData.bank_name || "";
  if(accountName) accountName.value = bankData.account_name || "";
  if(accountNumber) accountNumber.value = bankData.account_number || "";
}    

  if(ownerLoginMsg){
    ownerLoginMsg.textContent = "";
  }
}    
 function closeOwner(){

  const ownerLogin =
    document.getElementById("ownerLogin");

  const ownerArea =
    document.getElementById("ownerArea");

  if(ownerArea){
    ownerArea.classList.add("hidden");
  }

  if(ownerLogin){
    ownerLogin.classList.remove("hidden");
  }
}     
 async function saveOwnerBankDetails(){

  const bankName =
    document.getElementById("ownerBank")?.value.trim();

  const accountName =
    document.getElementById("ownerAccountName")?.value.trim();

  const accountNumber =
    document.getElementById("ownerAccountNumber")?.value.trim();

  const msg =
    document.getElementById("ownerBankMsg");

  if(!bankName || !accountName || !accountNumber){
    if(msg){
      msg.textContent = "Please complete all bank details.";
    }
    return;
  }

  const { data: sessionData } =
    await auctionSupabase.auth.getSession();

  if(!sessionData.session){
    if(msg){
      msg.textContent = "Owner account is not signed in.";
    }
    return;
  }

  const ownerId = sessionData.session.user.id;

  const { data: existing, error: readError } =
    await auctionSupabase
      .from("owner_bank_details")
      .select("id")
      .eq("owner_id", ownerId)
      .maybeSingle();

  if(readError){
    if(msg){
      msg.textContent = "Could not verify existing bank details.";
    }
    return;
  }

  let saveError;

  if(existing){

    const { error } =
      await auctionSupabase
        .from("owner_bank_details")
        .update({
          bank_name: bankName,
          account_name: accountName,
          account_number: accountNumber
        })
        .eq("id", existing.id);

    saveError = error;

  } else {

    const { error } =
      await auctionSupabase
        .from("owner_bank_details")
        .insert({
          owner_id: ownerId,
          bank_name: bankName,
          account_name: accountName,
          account_number: accountNumber
        });

    saveError = error;
  }

  if(saveError){
    if(msg){
      msg.textContent = "Bank details could not be saved.";
    }
    return;
  }

  if(msg){
    msg.textContent = "Bank details saved securely.";
  }
}     
async function openAdmin(){

  const adminLogin =
    document.getElementById("adminLogin");

  const adminArea =
    document.getElementById("adminArea");

  const adminLoginMsg =
    document.getElementById("adminLoginMsg");

  const passwordInput =
    document.getElementById("adminOwnerPassword");

  const password =
    passwordInput?.value || "";

  if(!password){
    if(adminLoginMsg){
      adminLoginMsg.textContent =
        "Please enter your Admin password.";
    }
    return;
  }

  const { data: sessionData, error: sessionError } =
    await auctionSupabase.auth.getSession();

  
if(sessionError || !sessionData.session){
  if(adminLoginMsg){
    adminLoginMsg.textContent =
      "Owner account is not signed in.";
  }
  return;
}

// Verify the authenticated user.
const { data: verifiedUser, error: verifiedUserError } =
  await auctionSupabase.auth.getUser();

if (
  verifiedUserError ||
  !verifiedUser?.user ||
  verifiedUser.user.id !== sessionData.session.user.id
) {
  if(adminLoginMsg){
    adminLoginMsg.textContent =
      "Please sign in with your authorised Owner account.";
  }
  return;
}

// Check OWNER permission.
const { data: adminRole, error: adminRoleError } =
  await auctionSupabase
    .from("user_roles")
    .select("role")
    .eq("user_id", verifiedUser.user.id)
    .maybeSingle();

if(adminRoleError || adminRole?.role !== "OWNER"){
  if(adminLoginMsg){
    adminLoginMsg.textContent =
      "ACCESS DENIED — Owner permission required.";
  }
  return;
}


  let isCorrect = false;
let verifyError = null;

// First check the existing Admin passwords.
const adminResult = await auctionSupabase.rpc(
  "verify_admin_password",
  { check_password: password }
);

isCorrect = adminResult.data === true;
verifyError = adminResult.error;

// If neither Admin password matches,
// check the existing Owner account password.
if (!isCorrect) {
  const { data: ownerResult, error: ownerError } =
    await auctionSupabase.auth.signInWithPassword({
      email: sessionData.session.user.email,
      password: password
    });

  if (!ownerError && ownerResult?.user) {
    const { data: ownerRole, error: roleError } =
      await auctionSupabase
        .from("user_roles")
        .select("role")
        .eq("user_id", ownerResult.user.id)
        .maybeSingle();

    isCorrect =
      !roleError &&
      ownerResult.user.id === sessionData.session.user.id &&
      ownerRole?.role === "OWNER";

    if (isCorrect) verifyError = null;
  }
}

  if(verifyError || isCorrect !== true){

    if(adminLoginMsg){
      adminLoginMsg.textContent =
        "Incorrect Admin password.";
    }

    if(passwordInput){
      passwordInput.value = "";
    }

    return;
  }

  if(passwordInput){
    passwordInput.value = "";
  }

  if(adminLoginMsg){
    adminLoginMsg.textContent = "";
  }

  adminLogin.classList.add("hidden");
adminArea.classList.remove("hidden");

const { data: cliviaOwnerData, error: cliviaOwnerError } =
  await cliviaSupabase.auth.getUser();

if (cliviaOwnerError || !cliviaOwnerData?.user) {
  const feeMessage =
    document.getElementById("adminRegistrationFeesMessage");

  if (feeMessage) {
    feeMessage.textContent =
      "Sign in to your authorised Clivia Dreamers owner account to manage registration fees.";
  }

  const feePanel =
    document.getElementById("adminRegistrationFeesPanel");

  if (feePanel) feePanel.style.display = "none";
} else {
  loadAdminRegistrationFees();
} 

  if(typeof renderAdminLots === "function"){
    renderAdminLots();
  }

  if(typeof renderSiteErrorLog === "function"){
    renderSiteErrorLog();
  }
  if(typeof renderPaymentVerification === "function"){
  renderPaymentVerification();
}    
}
async function saveCliviaAuctionToSupabase(auction){

  if(!auction || auction.type !== "CLIVIA"){
    console.error("Only Clivia auctions may be saved here.");
    return null;
  }

  const { data: existing, error: lookupError } =
    await cliviaSupabase
      .from("auctions")
      .select("id")
      .eq("legacy_auction_id", String(auction.id))
      .maybeSingle();

  if(lookupError){
    console.error("Auction lookup failed:", lookupError);
    return null;
  }

  // Never overwrite an existing auction here.
  if(existing){
    return existing.id;
  }

  const { data, error } = await cliviaSupabase
    .from("auctions")
    .insert({
      legacy_auction_id: String(auction.id),
      auction_name: auction.name,
      auction_date: auction.auctionDate || null,
      start_time: auction.auctionTime || null,
      close_time:
        auction.closeTime ||
        auction.auctionCloseTime ||
        null,
      currency: auction.currency || "ZAR",
      status: auction.status || "LOADING"
    })
    .select("id")
    .single();

  if(error){
    console.error("Clivia auction creation failed:", error);
    return null;
  }

  return data.id;
}
function createAuction(){

  const date = document.getElementById("newAuctionDate")?.value || "";
  const startTime = document.getElementById("newAuctionTime")?.value || "";
  const closeTime = document.getElementById("newAuctionCloseTime")?.value || "";
  const name = document.getElementById("newAuctionName")?.value.trim() || "";
  const firstBid = Number(
    document.getElementById("newAuctionFirstBid")?.value || 0
  );

  if(!name){
    alert("Please enter an auction name.");
    return;
  }

 /* DATE IS SET LATER WHEN AUCTION REACHES 80% FULL */
if(date){
  const selectedDate = new Date(date + "T00:00:00");

  const today = new Date();
  today.setHours(0,0,0,0);

  const maxDate = new Date(today);
  maxDate.setDate(maxDate.getDate() + 7);

  if(selectedDate < today){
    alert("Auction date cannot be in the past.");
    return;
  }

  if(selectedDate > maxDate){
    alert("Once an auction date is set, it must be within the next 7 days.");
    return;
  }
}

/* AUTOMATIC DELETION DATE — SET ONCE AUCTION DATE IS CONFIRMED */
let deletionDate = null;

if(date && closeTime){
  const auctionCloseDateTime = new Date(date + "T" + closeTime);
  deletionDate = new Date(auctionCloseDateTime);
  deletionDate.setMonth(deletionDate.getMonth() + 3);
}
  const auction = {
    id: "AUC-" + Date.now(),
    name: name,
    testOnly: false,
    auctionDate: date,
    auctionTime: startTime,
    closeTime: closeTime,
    firstBid: firstBid,
    status: date ? "UPCOMING" : "LOADING",
    createdAt: new Date().toISOString(),
   deletionDate: deletionDate ? deletionDate.toISOString() : "",
    type: document.getElementById("newAuctionType")?.value || "CLIVIA"
  };

  state.auctions = state.auctions || [];
  state.auctions.push(auction);

  state.selectedAuctionId = auction.id;

  save();

 alert(
  date
    ? "Auction created successfully."
    : "Auction created successfully and is now OPEN FOR LOT LOADING.\n\nThe auction date will be set when the auction reaches 80% capacity."
);

  if(typeof refreshAuctionSelects === "function"){
    refreshAuctionSelects();
  }

  if(typeof updateHeader === "function"){
    updateHeader();
  }
}
/* Shared Clivia public lots. Preserve local unpublished lots and their auction selection.
   Never publish browser-only records automatically or alter bid/payment records. */
let cliviaPublicRefreshRunning = false;
function cliviaLocalAuctionWithPlants(){
  const lots = Array.isArray(state.lots) ? state.lots : [];
  const auctions = Array.isArray(state.auctions) ? state.auctions : [];
  const selected = auctions.find(a => String(a.id) === String(state.selectedAuctionId));
  if(selected && lots.some(l => String(l.auctionId) === String(selected.id))) return selected;
  return auctions.find(a => lots.some(l => String(l.auctionId) === String(a.id))) || null;
}
async function refreshPublicCliviaLots(){
  if(cliviaPublicRefreshRunning) return;
  cliviaPublicRefreshRunning=true;
  try{
    const {data:auctions,error:auctionError}=await cliviaSupabase.from("auctions")
      .select("id,legacy_auction_id,auction_name,auction_date,start_time,close_time,currency,status")
      .in("status",["LOADING","SCHEDULING","PREBID","LIVE","UPCOMING"])
      .order("id",{ascending:false}).limit(30);
    if(auctionError) throw auctionError;
    if(!auctions?.length) return;
    state.auctions=state.auctions||[];
    state.lots=state.lots||[];
    const ids=auctions.map(a=>a.id);
    // Read lots for ALL active auctions, not just whichever auction this browser selected.
    const {data:records,error:lotsError}=await cliviaSupabase.from("lots")
      .select("id,website_lot_id,live_auction_id,seller_id,lot_number,name,description,breeding,breeder,leaves,offsets,category,start_row,flower_image_url,plant_image_url,starting_bid,current_bid,current_bidder_id,minimum_increment,export_eligible,status")
      .in("live_auction_id",ids).order("lot_number",{ascending:true}).limit(1000);
    if(lotsError) throw lotsError;
    const byDbId=new Map(auctions.map(a=>[String(a.id),a]));
    // Confirm absence of LOT-005 only after a successful, complete cloud read.
    // A failed or truncated response must never be treated as proof of deletion.
    const verifiedDeleted005=new Map();
    if((records||[]).length<1000){
      for(const auction of auctions){
        if(!auction.legacy_auction_id)continue;
        const cloudLots=(records||[]).filter(r=>String(r.live_auction_id)===String(auction.id));
        const retained004=cloudLots.find(r=>Number(r.lot_number)===4 &&
          !['DELETED','WITHDRAWN','CANCELLED','TEST ONLY'].includes(String(r.status||'').toUpperCase()));
        const exists005=cloudLots.some(r=>Number(r.lot_number)===5 &&
          !['DELETED','WITHDRAWN','CANCELLED','TEST ONLY'].includes(String(r.status||'').toUpperCase()));
        if(retained004 && !exists005)verifiedDeleted005.set(String(auction.legacy_auction_id),{
          sellerId:String(retained004.seller_id||''),startBid:Number(retained004.starting_bid)
        });
      }
    }
    window.cliviaVerifiedDeleted005=verifiedDeleted005;
    const remoteCount=new Map();
    for(const a of auctions){
      if(!a.legacy_auction_id) continue;
      const legacyId=String(a.legacy_auction_id);
      const existingAuction=state.auctions.find(x=>String(x.id)===legacyId);
      if(existingAuction){
        // Refresh cached auction state from the authoritative cloud record.
        existingAuction.status=a.status;
        existingAuction.currency=a.currency||"ZAR";
        existingAuction.auctionDate=a.auction_date||"";
        existingAuction.auctionTime=a.start_time||"";
        existingAuction.auctionCloseTime=a.close_time||"";
        existingAuction.name=a.auction_name||existingAuction.name||"Clivia Dreamers Auction";
      }else{
        state.auctions.push({id:legacyId,name:a.auction_name||"Clivia Dreamers Auction",
          type:"CLIVIA",auctionDate:a.auction_date||"",auctionTime:a.start_time||"",
          auctionCloseTime:a.close_time||"",currency:a.currency||"ZAR",
          status:a.status,firstBid:200});
      }
    }
    // Supabase is the source of truth for published public lots. A recognised
    // member may have older localStorage entries with the same lot ID; replace
    // those stale entries instead of keeping their old auction, photo or row.
    const remoteLotIds=new Set();
    for(const r of records||[]){
      if(["TEST ONLY","DELETED","WITHDRAWN","CANCELLED"].includes(String(r.status||"").toUpperCase()))continue;
      const dbAuction=byDbId.get(String(r.live_auction_id));
      if(!dbAuction?.legacy_auction_id)continue;
      const legacyId=String(dbAuction.legacy_auction_id);
      remoteCount.set(legacyId,(remoteCount.get(legacyId)||0)+1);
      const id=String(r.website_lot_id||`DB-${r.id}`);
      remoteLotIds.add(String(r.id));
      const remoteLot={id,auctionId:legacyId,lotNumber:r.lot_number,name:r.name||"Clivia plant",
        description:r.description||"",breeding:r.breeding||"",breeder:r.breeder||"",
        leaves:r.leaves,offsets:r.offsets,category:r.category||"",startRow:r.start_row||"ROW1",
        flower:r.flower_image_url||"",plant:r.plant_image_url||"",
        startBid:Number(r.starting_bid||0),currentBid:Number(r.current_bid??r.starting_bid??0),
        currentBidderId:r.current_bidder_id,
        increment:Number(r.minimum_increment||50),exportEligible:r.export_eligible===true,
        sellerId:r.seller_id,bids:[],supabaseDisplayOnly:true,sharedPublished:true,
        supabaseLotId:r.id,supabaseSellerId:r.seller_id,
        sharedFlowerUrl:r.flower_image_url||"",sharedPlantUrl:r.plant_image_url||"",
        status:r.status};
      const oldIndex=state.lots.findIndex(l=>String(l.id)===id ||
        (l.supabaseLotId!=null && String(l.supabaseLotId)===String(r.id)));
      if(oldIndex>=0){
        const old=state.lots[oldIndex];
        // Preserve local bid history and any valid image fallback.
        state.lots[oldIndex]={...old,...remoteLot,
          bids:Array.isArray(old.bids)?old.bids:[],
          flower:remoteLot.flower||old.flower||"",
          plant:remoteLot.plant||old.plant||""};
      } else state.lots.push(remoteLot);
    }
    // Remove only stale duplicate PUBLIC display entries for the same cloud
    // lot. Never delete seller drafts, bids, or any database records.
    const seenCloudIds=new Set();
    state.lots=state.lots.filter(l=>{
      if(l.supabaseLotId==null || !remoteLotIds.has(String(l.supabaseLotId)))return true;
      const key=String(l.supabaseLotId);
      if(seenCloudIds.has(key))return false;
      seenCloudIds.add(key);
      return true;
    });
    // Only the first current Clivia Dreamers Auction is public at present.
    // Do not let saved login/browser state select a different current auction.
    const firstAuction=auctions.find(a=>Number(a.id)===1);
    if(firstAuction?.legacy_auction_id){
      state.selectedAuctionId=String(firstAuction.legacy_auction_id);
    } else {
      const selectedId=String(state.selectedAuctionId||"");
      const localCount=(state.lots||[]).filter(l=>String(l.auctionId)===selectedId).length;
      if(!localCount){
        const withPlants=[...auctions].filter(a=>a.legacy_auction_id && remoteCount.get(String(a.legacy_auction_id)))
          .sort((a,b)=>(remoteCount.get(String(b.legacy_auction_id))||0)-(remoteCount.get(String(a.legacy_auction_id))||0))[0];
        if(withPlants) state.selectedAuctionId=String(withPlants.legacy_auction_id);
        else if(!selectedId && auctions[0]?.legacy_auction_id)
          state.selectedAuctionId=String(auctions[0].legacy_auction_id);
      }
    }
    if(!document.getElementById("pageLive")?.classList.contains("hidden"))renderLots();
  }catch(error){
    console.error("Could not fetch shared auction lots:",error);
    const box=document.getElementById("lotsGrid");
    if(box && !(state.lots||[]).some(l=>String(l.auctionId)===String(state.selectedAuctionId))){
      box.insertAdjacentHTML("afterbegin",'<p role="status" style="padding:12px;color:#ffcc80">Auction lots could not be loaded from the shared database. Please contact the auction administrator.</p>');
    }
  }finally{cliviaPublicRefreshRunning=false;}
}
// Reconcile published lots when returning to the page after authentication.
// This is deliberately display-only; it does not write to Supabase.
window.addEventListener("pageshow",()=>{
  if(!document.getElementById("pageLive")?.classList.contains("hidden")){
    refreshPublicCliviaLots().catch(console.error);
  }
});
/* AUTOMATIC CLIVIA AUCTION CREATION */
/* FIND EXISTING CLIVIA AUCTION IN SUPABASE */
async function fetchActiveCliviaAuctionFromSupabase(){
  try {
  const { data, error } = await cliviaSupabase
    .from("auctions")
   .select("id, legacy_auction_id, auction_name, auction_date, start_time, close_time, currency, status")
    .in("status", ["LOADING", "SCHEDULING", "PREBID"])
    .order("id", { ascending: true })
    .limit(1);

  if(error){
    console.error("Clivia auction lookup failed:", error);
    return null;
  }

  return data && data.length ? data[0] : null;

  } catch(error){
    console.error("Supabase auction connection failed:", error);
    return null;
  }
}
/* CONNECT TO EXISTING CLIVIA SUPABASE AUCTION */
async function connectExistingCliviaAuction(){

  const dbAuction =
    await fetchActiveCliviaAuctionFromSupabase();

  if(!dbAuction || !dbAuction.legacy_auction_id){
    console.warn("No active Clivia auction found in Supabase.");
    return false;
  }

  const auctionId = String(dbAuction.legacy_auction_id);

  state.auctions = state.auctions || [];

  let auction = state.auctions.find(
    a => String(a.id) === auctionId
  );

  if(!auction){
    auction = {
      id: auctionId,
      name: dbAuction.auction_name || "Clivia Dreamers Auction",
      type: "CLIVIA",
      auctionDate: dbAuction.auction_date || "",
      auctionTime: dbAuction.start_time || "",
      closeTime: dbAuction.close_time || "",
      status: dbAuction.status,
      firstBid: 200,
      categories: [
        "ROW1", "ROW2", "ROW3",
        "ROW4", "ROW5", "ROW6"
      ],
      lots: []
    };

    state.auctions.push(auction);
  }

  state.selectedAuctionId = auctionId;
  save();

  return true;
}      
function ensureAutomaticCliviaAuction(){

  state.auctions = state.auctions || [];

  const existingAuction = state.auctions.find(a =>
    a.type === "CLIVIA" &&
   ["LOADING", "SCHEDULING", "PREBID"].includes(a.status)
  );

 if(existingAuction){
  state.selectedAuctionId = existingAuction.id;
  save();
  return;
}

  const auction = {
    id: "AUC-" + Date.now(),
    name: "Clivia Dreamers Auction",
    type: "CLIVIA",
    auctionDate: "",
    auctionTime: "",
    auctionCloseTime: "",
    closeTime: "",
    firstBid: 200,
    status: "LOADING",
    categories: [
      "ROW1", "ROW2", "ROW3",
      "ROW4", "ROW5", "ROW6"
    ],
    createdAt: new Date().toISOString(),
    deletionDate: ""
  };

  state.auctions.push(auction);
  state.selectedAuctionId = auction.id;

  save();
}      
/* MAXIMUM AUCTION DATE — 4 MONTHS */
function setAuctionDateLimit(){

  const today = new Date();
  today.setHours(0,0,0,0);

  const maxDate = new Date(today);
  maxDate.setMonth(maxDate.getMonth() + 4);

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const minValue = formatDate(today);
  const maxValue = formatDate(maxDate);

  const cliviaDate =
    document.getElementById("newAuctionDate");

  const ownEventDate =
    document.getElementById("ownEventDate");

  if(cliviaDate){
    cliviaDate.min = minValue;
    cliviaDate.max = maxValue;
  }

  if(ownEventDate){
    ownEventDate.min = minValue;
    ownEventDate.max = maxValue;
  }
}

document.addEventListener("DOMContentLoaded", setAuctionDateLimit);

/* DOWNLOAD AUCTION AND BID ITEMS */
function downloadAuctionBidItems(){

  try{

    const allLots = Array.isArray(state?.lots)
      ? state.lots
      : [];

    const allBids = [];

    allLots.forEach(function(lot){

      if(Array.isArray(lot.bids)){

        lot.bids.forEach(function(bid){

          allBids.push({
            auctionId: lot.auctionId || "",
            lotId: lot.id || "",
            lotNumber: lot.lotNumber || "",
            lotName: lot.name || "",
            ...bid
          });

        });

      }

    });

    const auctionData = {
      exportedAt: new Date().toISOString(),
      auctions: state?.auctions || [],
      lots: allLots,
      bids: allBids
    };

    const json = JSON.stringify(
      auctionData,
      null,
      2
    );

    const blob = new Blob(
      [json],
      {
        type: "application/json"
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    const today =
      new Date().toISOString().slice(0,10);

    link.href = url;

    link.download =
      "auction-bid-items-" +
      today +
      ".json";

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);

  } catch(error){

    console.error(error);

    alert(
      "The auction records could not be downloaded."
    );

  }
}
    /* DOWNLOAD COMPLETE EVENT DATABASE */
function downloadEventDatabase(){

  try{

    const databaseBackup = {
  exportedAt: new Date().toISOString(),
  version: "1.1",

  cliviaDreamersDatabase: state || {},

  createYourOwnEvents:
    Array.isArray(window.createdOwnEvents)
      ? window.createdOwnEvents
      : []
};

    const json = JSON.stringify(databaseBackup, null, 2);

    const blob = new Blob([json], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    const today = new Date().toISOString().slice(0,10);

    link.href = url;
    link.download = "event-database-backup-" + today + ".json";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

  } catch(error){

    console.error(error);
    alert("The event database could not be downloaded.");

  }
}  
 
async function loadCentralInvoices(){
  const box = document.getElementById("centralInvoiceResults");
  if(!box) return;

  box.textContent = "Loading central invoices...";

  const { data: userData, error: userError } =
    await auctionSupabase.auth.getUser();

  if(userError || !userData.user){
    box.textContent = "Please sign in as the authorised Owner.";
    return;
  }

  const { data, error } = await auctionSupabase
    .from("invoices")
    .select("invoice_number, platform, invoice_type, total_amount, currency, payment_status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if(error){
    box.textContent = "Unable to load invoices: " + error.message;
    return;
  }

  box.replaceChildren();

  if(!data || data.length === 0){
    box.textContent = "No central invoices recorded yet.";
    return;
  }

  data.forEach(inv => {
    const panel = document.createElement("div");
    panel.className = "panel";

    const fields = [
      ["Invoice", inv.invoice_number],
      ["Platform", inv.platform],
      ["Type", inv.invoice_type],
      ["Amount", (inv.currency || "") + " " + Number(inv.total_amount || 0).toFixed(2)],
      ["Status", inv.payment_status]
    ];

    fields.forEach(([label, value]) => {
      const line = document.createElement("div");
      line.textContent = label + ": " + (value ?? "");
      panel.appendChild(line);
    });

    box.appendChild(panel);
  });
}
function printAuctionInvoice() {
  const admin = document.getElementById("adminArea");
  const box = document.getElementById("invoiceList");

  if (!admin || admin.classList.contains("hidden") || !box) {
    alert("Open Admin to print invoices.");
    return;
  }

  window.print();
}

function showSellerPayments() {
  const admin = document.getElementById("adminArea");
  const box = document.getElementById("invoiceList");

  if (!admin || admin.classList.contains("hidden") || !box) {
    return;
  }

  box.innerHTML = `
    <h3>Seller Payments</h3>
    <p>No seller payment records displayed yet.</p>
  `;
}
function showAuctionInvoices() {
  const box = document.getElementById("invoiceList");
  if (!box) return;

  box.innerHTML = `
    <h3>Buyer Invoices</h3>
    <p>Winning bidder invoices will appear here after the auction closes.</p>

    <button class="goldBtn" onclick="showTestBidderInvoice()">
      VIEW TEST INVOICE
    </button>
  `;
}


function showTestBidderInvoice() {
  const box = document.getElementById("invoiceList");
  if (!box) return;

  // Isolated TEST ONLY data. No real auction records are changed.
  const test = {
    bidderPaid: false,
    sellerReceived: false,
    delivery: "",
    dispatched: false,
    history: ["TEST invoice and seller statement opened"]
  };

  const logo = "WHAT-A-AUCTION-LOGO.png";

  const paperStyle = `
    background:#fff !important;
    color:#000 !important;
    padding:24px;
    max-width:750px;
    margin:20px auto;
    border:2px solid #000;
    border-radius:8px;
    font-family:Arial,sans-serif;
    line-height:1.6;
  `;

  const heading = title => `
    <div style="text-align:center;">
     <div style="margin:8px 0 12px;">
  <a href="https://henniegetaway-hue.github.io/what-a-auction-event/"
     target="_blank"
     rel="noopener noreferrer"
     style="display:inline-block;color:#003399;border:2px solid #003399;border-radius:6px;padding:7px 12px;text-decoration:underline;font-weight:bold;font-size:13px;">
    VISIT WHAT A AUCTION EVENT WEBSITE
  </a>
</div>
      <h2>WHAT A AUCTION EVENT</h2>
      <h3>${title}</h3>
      <p><strong>TEST ONLY — NOT FOR PAYMENT</strong></p>
    </div>
    <hr>
  `;

  box.innerHTML = `
    <div id="testBuyerInvoice" style="${paperStyle}">
      ${heading("WINNING BIDDER INVOICE")}

      <h3>INVOICE DETAILS</h3>
      <p><strong>Invoice:</strong> TEST-BUYER-001</p>
      <p><strong>Auction:</strong> Clivia Dreamers Auction</p>
      <p><strong>Winning Bidder:</strong> Example Bidder</p>
      <p><strong>Bidder Email:</strong> bidder@example.com</p>
      <p><strong>Seller:</strong> Example Seller</p>
      <p><strong>Lot:</strong> 001</p>
      <p><strong>Description:</strong> Clivia Plant</p>
      <p><strong>Winning Bid:</strong> R500.00</p>
      <h2>TOTAL PAYABLE: R500.00</h2>

      <hr>

      <h3>SELLER PAYMENT DETAILS</h3>
      <p>Pay the seller directly.</p>
      <p><strong>Bank:</strong> TEST BANK</p>
      <p><strong>Account Holder:</strong> TEST SELLER</p>
      <p><strong>Account Number:</strong> TEST ONLY</p>
      <p><strong>Reference:</strong> TEST-BUYER-001</p>

      <hr>

      <h3>BIDDER PAYMENT COMMUNICATION</h3>
      <p id="testBuyerPaymentStatus">Awaiting payment</p>
      <button type="button" id="testBidderPaidBtn">
        TEST — BIDDER CONFIRM PAYMENT MADE
      </button>

      <p id="testBuyerSellerStatus">
        Seller has not confirmed receipt.
      </p>

      <hr>

      <h3>DELIVERY SELECTION</h3>
      <p>Winning bidder chooses the delivery method.</p>

      <select id="testDeliveryChoice">
        <option value="">SELECT DELIVERY METHOD</option>
        <option value="Collection">Collection</option>
        <option value="Courier Guy">Courier Guy</option>
        <option value="PostNet">PostNet</option>
        <option value="Other courier">Other courier</option>
      </select>

      <p id="testBuyerDeliveryStatus">
        Delivery method not selected.
      </p>

      <p id="testBuyerDispatchStatus">
        Seller has not confirmed dispatch.
      </p>

      <hr>
      <h3>TRANSACTION HISTORY</h3>
      <div id="testBuyerHistory"></div>

      <hr>
      <p><strong>TEST ONLY — NO REAL PAYMENT.</strong></p>
    </div>

    <div id="testSellerInvoice" style="${paperStyle}">
      ${heading("SELLER TRANSACTION STATEMENT")}

      <h3>TRANSACTION DETAILS</h3>
      <p><strong>Statement:</strong> TEST-SELLER-001</p>
      <p><strong>Auction:</strong> Clivia Dreamers Auction</p>
      <p><strong>Seller:</strong> Example Seller</p>
      <p><strong>Winning Bidder:</strong> Example Bidder</p>
      <p><strong>Bidder Email:</strong> bidder@example.com</p>
      <p><strong>Lot:</strong> 001</p>
      <p><strong>Description:</strong> Clivia Plant</p>
      <h2>SALE AMOUNT: R500.00</h2>

      <hr>

      <h3>SELLER PAYMENT COMMUNICATION</h3>
      <p id="testSellerBidderStatus">
        Bidder has not confirmed payment.
      </p>

      <p id="testSellerPaymentStatus">
        Payment receipt not confirmed.
      </p>

      <button type="button" id="testSellerReceivedBtn">
        TEST — SELLER CONFIRM PAYMENT RECEIVED
      </button>

      <hr>

      <h3>DELIVERY COMMUNICATION</h3>
      <p id="testSellerDeliveryChoice">
        Bidder has not selected delivery.
      </p>

      <p id="testSellerDispatchStatus">
        Dispatch not confirmed.
      </p>

      <button type="button" id="testSellerDispatchBtn">
        TEST — SELLER CONFIRM DISPATCH
      </button>

      <hr>

      <h3>TRANSACTION HISTORY</h3>
      <div id="testSellerHistory"></div>

      <hr>
      <p><strong>TEST ONLY — NO REAL TRANSACTION.</strong></p>
    </div>

    <div style="text-align:center;margin:20px;">
      <button type="button" id="testInvoiceBackBtn">
        BACK TO INVOICES
      </button>
    </div>
  `;

  const get = id => box.querySelector("#" + id);

  function updateTestInvoices() {
    get("testBuyerPaymentStatus").textContent =
      test.bidderPaid
        ? "Bidder reports payment made — awaiting seller verification"
        : "Awaiting payment";

    get("testSellerBidderStatus").textContent =
      test.bidderPaid
        ? "Bidder reports payment made"
        : "Bidder has not confirmed payment";

    get("testSellerPaymentStatus").textContent =
      test.sellerReceived
        ? "Seller confirmed funds received"
        : "Payment receipt not confirmed";

    get("testBuyerSellerStatus").textContent =
      test.sellerReceived
        ? "Seller confirmed payment received"
        : "Seller has not confirmed receipt";

    get("testBuyerDeliveryStatus").textContent =
      test.delivery
        ? "Selected delivery: " + test.delivery
        : "Delivery method not selected";

    get("testSellerDeliveryChoice").textContent =
      test.delivery
        ? "Bidder selected: " + test.delivery
        : "Bidder has not selected delivery";

    const dispatchText = test.dispatched
      ? "Seller confirmed dispatch / handover"
      : "Dispatch not confirmed";

    get("testBuyerDispatchStatus").textContent = dispatchText;
    get("testSellerDispatchStatus").textContent = dispatchText;

    // Confirmation order: bidder first, seller second.
    get("testSellerReceivedBtn").disabled = !test.bidderPaid;
    get("testSellerDispatchBtn").disabled =
      !test.sellerReceived || !test.delivery;

    get("testBidderPaidBtn").disabled = test.bidderPaid;

    get("testSellerReceivedBtn").disabled =
      !test.bidderPaid || test.sellerReceived;

    get("testSellerDispatchBtn").disabled =
      !test.sellerReceived || !test.delivery || test.dispatched;

    const history = document.createElement("div");

    test.history.forEach(entry => {
      const p = document.createElement("p");
      p.textContent = entry;
      history.appendChild(p);
    });

    get("testBuyerHistory").replaceChildren(history.cloneNode(true));
    get("testSellerHistory").replaceChildren(history);

    // Force invoice writing to black; do not recolour the logo.
    box.querySelectorAll(
      "#testBuyerInvoice *, #testSellerInvoice *"
    ).forEach(el => {
      if (el.tagName !== "IMG") {
        el.style.setProperty("color", "#000", "important");
      }
    });
  }

  get("testBidderPaidBtn").addEventListener("click", () => {
    test.bidderPaid = true;
    test.history.push(
      "TEST: Bidder reported payment made. Seller notified on preview."
    );
    updateTestInvoices();
  });

  get("testSellerReceivedBtn").addEventListener("click", () => {
    if (!test.bidderPaid) return;
    test.sellerReceived = true;
    test.history.push(
      "TEST: Seller confirmed payment received. Bidder status updated."
    );
    updateTestInvoices();
  });

  get("testDeliveryChoice").addEventListener("change", event => {
    test.delivery = event.target.value;
    test.dispatched = false;

    if (test.delivery) {
      test.history.push(
        "TEST: Bidder selected " + test.delivery +
        ". Seller delivery status updated."
      );
    }

    updateTestInvoices();
  });

  get("testSellerDispatchBtn").addEventListener("click", () => {
    if (!test.sellerReceived || !test.delivery) return;

    test.dispatched = true;
    test.history.push(
      "TEST: Seller confirmed dispatch / handover. Bidder status updated."
    );
    updateTestInvoices();
  });

  get("testInvoiceBackBtn").addEventListener("click", () => {
    showAuctionInvoices();
  });

  updateTestInvoices();
}
      
function showWebsiteInvoices() {
  const box = document.getElementById("invoiceList");
  if (!box) return;

  const websiteInvoices = (state.invoices || [])
    .filter(inv => inv.type === "PLATFORM_FEE");

  box.innerHTML = "<h3>Website Invoices</h3>";

  if (websiteInvoices.length === 0) {
    box.innerHTML +=
      "<p>No website fee invoices recorded yet.</p>";
    return;
  }

  websiteInvoices.forEach(inv => {
    const panel = document.createElement("div");
    panel.className = "panel";

    const heading = document.createElement("h4");
    heading.textContent = "Platform Fee Invoice";
    panel.appendChild(heading);

    const details = [
      ["Invoice Number", inv.id || ""],
      ["Seller", inv.sellerName || ""],
      ["Amount", (inv.currency === "EUR" ? "€" : "R") +
        Number(inv.amount || 0).toFixed(2)],
      ["Payment Status", inv.status || "UNPAID"]
    ];

    details.forEach(([label, value]) => {
      const line = document.createElement("div");
      line.textContent = label + ": " + value;
      panel.appendChild(line);
    });

    box.appendChild(panel);
  });
}


function showBankReconciliation() {
  const box = document.getElementById("invoiceList");
  if (!box) return;

  box.innerHTML =
    "<h3>Bank Reconciliation</h3>" +
    "<p>Monthly website payment reconciliation will appear here.</p>";
}

function shareSellerPreviewWhatsApp() {

  const plantName =
    document.getElementById("sellerPreviewName")
      ?.textContent.trim() || "Clivia Plant";

  const startingBid =
    document.getElementById("sellerPreviewBid")
      ?.textContent.trim() || "";

  const lotNumber =
    document.getElementById("sellerPreviewLotNumber")
      ?.textContent.trim() || "To be allocated";

  const seller = (state.sellers || []).find(
    s => String(s.id) === String(state.selectedSellerId)
  );

  const successfulDeals = Number(seller?.completedSales || 0);
  const happyBuyers = Math.min(
    Number(seller?.happyBuyers || 0),
    successfulDeals
  );

  const auctionId =
    document.getElementById("sellerLotAuction")?.value;

  const auction = (state.auctions || []).find(
    a => String(a.id) === String(auctionId)
  );

  const auctionDate =
    auction?.auctionDate || "To be announced";

  const auctionTime =
    auction?.auctionTime ||
    auction?.preferredAuctionTime ||
    "To be announced";

  const message = [
    "🌸 CLIVIA DREAMERS AUCTION 🌸",
    "",
    "🌼 Plant: " + plantName,
    "🔢 Lot Number: " + lotNumber,
    "💰 " + startingBid,
    "",
    "🏆 Successful Deals by Seller: " + successfulDeals,
    "😊 Happy Buyers: " + happyBuyers,
    "",
    "📅 Auction Date: " + auctionDate,
    "🕒 Auction Time: " + auctionTime,
    "",
    "🔨 View the auction and place your bid:",
    window.location.href
  ].join("\n");

  window.open(
    "https://wa.me/?text=" + encodeURIComponent(message),
    "_blank",
    "noopener,noreferrer"
  );
}
  function openCreatorPreview(){
  if(window.innerWidth > 600) return;

  if(typeof updateOwnEventPreview === "function"){
    updateOwnEventPreview();
  }

  const panel = document.getElementById("ownEventPreviewPanel");

  if(!panel){
    alert("Auction preview panel not found.");
    return;
  }

  panel.classList.add("creatorPreviewOpen");
}

function closeCreatorPreview(){
  document.getElementById("ownEventPreviewPanel")
    ?.classList.remove("creatorPreviewOpen");
}  
 /* MOVE LOAD YOUR CARDS ON PHONE ONLY */
function positionPhoneLoadCards(){

  const button = document.getElementById("openCreatorPreviewBtn");
  const phonePosition = document.getElementById("phoneLoadCardsPosition");

  const auctionsPanel = document.getElementById("ownEventManagement");
  const auctionsPosition = document.getElementById("phoneAuctionsListPosition");

  if(!button || !phonePosition || !auctionsPanel || !auctionsPosition) return;

  if(!button.dataset.originalPosition){
    const marker = document.createElement("span");
    marker.id = "creatorButtonOriginalPosition";
    marker.style.display = "none";
    button.parentNode.insertBefore(marker, button);
    button.dataset.originalPosition = "saved";
  }

  if(!auctionsPanel.dataset.originalPosition){
    const marker = document.createElement("span");
    marker.id = "creatorAuctionsOriginalPosition";
    marker.style.display = "none";
    auctionsPanel.parentNode.insertBefore(marker, auctionsPanel);
    auctionsPanel.dataset.originalPosition = "saved";
  }

  if(window.innerWidth <= 600){

    phonePosition.appendChild(button);
    /* Keep MY AUCTIONS LIST beside LATEST AUCTION on all screen sizes. */

  }else{

    const buttonMarker =
      document.getElementById("creatorButtonOriginalPosition");

    const auctionsMarker =
      document.getElementById("creatorAuctionsOriginalPosition");

    if(buttonMarker){
      buttonMarker.after(button);
    }

    if(auctionsMarker){
      /* Keep MY AUCTIONS LIST in the new landing right column. */
    }
  }
}

window.addEventListener("DOMContentLoaded", positionPhoneLoadCards);
window.addEventListener("resize", positionPhoneLoadCards);     
