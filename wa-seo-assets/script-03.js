
      /* START AT TOP AFTER PAGE REFRESH */
if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

window.addEventListener("load", function(){
  window.scrollTo(0, 0);
}); 
  const SUPABASE_URL = "https://ruxczyuohyegyubvtttr.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6WtMWHpd2GqH5whoWSglYg_o_ClPErw";

  // The JWT is decoded solely to choose which Auth client should receive the
  // callback. The chosen Supabase server still verifies the real JWT.
  const waAuthCallbackParams=new URLSearchParams(location.hash.slice(1));
  const waAuthCallbackType=waAuthCallbackParams.get("type")||new URLSearchParams(location.search).get("type")||"";
  let waAuthCallbackProject="";
  try{
    const payload=waAuthCallbackParams.get("access_token")?.split(".")[1];
    if(payload){
      const issuer=JSON.parse(atob(payload.replace(/-/g,"+").replace(/_/g,"/"))).iss;
      if(issuer==="https://mynwscjggvhjrtprogmq.supabase.co/auth/v1")waAuthCallbackProject="clivia";
      if(issuer==="https://ruxczyuohyegyubvtttr.supabase.co/auth/v1")waAuthCallbackProject="event";
    }
  }catch{}
  // No callback changes a stored session in the other project.
  const auctionSupabase = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {auth:{detectSessionInUrl:waAuthCallbackProject!=="clivia"}}
  );
// DREAM CLIVIAS AUCTION DATABASE
const CLIVIA_SUPABASE_URL =
  "https://mynwscjggvhjrtprogmq.supabase.co";

// Public legacy anon JWT for the existing JWT-verified registration gateway only.
const CLIVIA_REGISTRATION_ANON_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im15bndzY2pnZ3ZoanJ0cHJvZ21xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc5OTUwMTksImV4cCI6MjEwMzU3MTAxOX0.CDESl6b23PyS7ny8Kg6-bvpblrjIOx89h10y6s70gU4";
const CLIVIA_SUPABASE_KEY =
  "sb_publishable_pzyp2Dj74bYhZYVTpTYKDw_-j-UCcWj";

const cliviaSupabase = supabase.createClient(
  CLIVIA_SUPABASE_URL,
  CLIVIA_SUPABASE_KEY,
  {
    auth: {
      storageKey: "dream-clivias-auth",
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: waAuthCallbackProject!=="event"
    }
  }
);       
  cliviaSupabase.auth.onAuthStateChange((event, session) => {
  if(event === "PASSWORD_RECOVERY"){
    console.log("Clivia bidder password recovery confirmed.");

    setTimeout(() => {
      const box = document.getElementById("cliviaPasswordRecoveryBox");

      if(box){
        box.classList.remove("hidden");
        box.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      }
    }, 100);
  }
});
 
// Verify only when both independent sessions exist. Failed attempts are throttled,
// not permanently cached: a later confirmed sign-in can succeed without a reload.
let sharedAccountLinkInFlight = false;
let sharedAccountRecheckPending = false;
let sharedAccountLastSuccess = "";
let sharedAccountLastFailedPair = "";
let sharedAccountLastFailureAt = 0;
let sharedAccountLinkTimer = null;
let sharedAccountRetryTimer = null;
const SHARED_LINK_FAILURE_COOLDOWN_MS = 60000;

function queueSharedAccountRetry() {
  if (sharedAccountRetryTimer !== null) clearTimeout(sharedAccountRetryTimer);
  sharedAccountRetryTimer = setTimeout(() => {
    sharedAccountRetryTimer = null;
    scheduleSharedAuctionAccountVerification();
  }, SHARED_LINK_FAILURE_COOLDOWN_MS + 500);
}

function cancelSharedAccountRetry() {
  if (sharedAccountRetryTimer !== null) clearTimeout(sharedAccountRetryTimer);
  sharedAccountRetryTimer = null;
}

function scheduleSharedAuctionAccountVerification() {
  if (sharedAccountLinkTimer !== null) clearTimeout(sharedAccountLinkTimer);
  sharedAccountLinkTimer = setTimeout(async () => {
    sharedAccountLinkTimer = null;
    if (sharedAccountLinkInFlight) {
      sharedAccountRecheckPending = true;
      return;
    }
    sharedAccountLinkInFlight = true;
    try {
      const [cliviaResult, eventResult] = await Promise.all([
        cliviaSupabase.auth.getSession(),
        auctionSupabase.auth.getSession()
      ]);
      const cliviaSession = cliviaResult.data?.session;
      const eventSession = eventResult.data?.session;
      if (cliviaResult.error || eventResult.error || !cliviaSession || !eventSession) {
        sharedAccountLastSuccess = "";
        sharedAccountLastFailedPair = "";
        cancelSharedAccountRetry();
        return;
      }
      // Do not repeatedly contact the linking endpoint for mismatched or
      // unconfirmed accounts. Auth USER_UPDATED/SIGNED_IN will re-check.
      const cliviaEmail = (cliviaSession.user.email || "").trim().toLowerCase();
      const eventEmail = (eventSession.user.email || "").trim().toLowerCase();
      if (!cliviaEmail || !eventEmail || cliviaEmail !== eventEmail ||
          !cliviaSession.user.email_confirmed_at ||
          !eventSession.user.email_confirmed_at) {
        sharedAccountLastSuccess = "";
        sharedAccountLastFailedPair = "";
        cancelSharedAccountRetry();
        return;
      }
      const pair = cliviaSession.user.id + ":" + eventSession.user.id;
      if (pair === sharedAccountLastSuccess) return;
      if (pair === sharedAccountLastFailedPair &&
          Date.now() - sharedAccountLastFailureAt < SHARED_LINK_FAILURE_COOLDOWN_MS) return;
      const verified = await verifySharedAuctionAccount();
      if (verified) {
        sharedAccountLastSuccess = pair;
        sharedAccountLastFailedPair = "";
        cancelSharedAccountRetry();
      } else {
        sharedAccountLastFailedPair = pair;
        sharedAccountLastFailureAt = Date.now();
        queueSharedAccountRetry();
      }
    } catch (error) {
      console.error("Shared account verification could not complete.");
      sharedAccountLastFailureAt = Date.now();
      queueSharedAccountRetry();
    } finally {
      sharedAccountLinkInFlight = false;
      if (sharedAccountRecheckPending) {
        sharedAccountRecheckPending = false;
        scheduleSharedAuctionAccountVerification();
      }
    }
  }, 350);
}

cliviaSupabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
    scheduleSharedAuctionAccountVerification();
  }
});
auctionSupabase.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
    scheduleSharedAuctionAccountVerification();
  }
});
scheduleSharedAuctionAccountVerification();

async function verifySharedAuctionAccount() {
  const { data: cliviaData, error: cliviaError } =
    await cliviaSupabase.auth.getSession();

  const { data: eventData, error: eventError } =
    await auctionSupabase.auth.getSession();

  if (
    cliviaError ||
    eventError ||
    !cliviaData.session ||
    !eventData.session
  ) {
    return false;
  }

  const { data, error } =
    await auctionSupabase.functions.invoke(
      "verify-shared-account",
      {
        body: {
          cliviaAccessToken:
            cliviaData.session.access_token
        }
      }
    );

  if (error) {
    console.error("Shared account verification failed.");
    return false;
  }

  return data?.verified === true;
}
      
let validPasswordRecovery = false;

auctionSupabase.auth.onAuthStateChange((event, session) => {

  if(event === "PASSWORD_RECOVERY" && session){

    validPasswordRecovery = true;

    setTimeout(() => {
      const box =
        document.getElementById("passwordRecoveryBox");

      if(box){
        box.classList.remove("hidden");
        box.scrollIntoView({
          behavior: "smooth",
          block: "center"
        });
      }
    }, 100);
  }

});    
