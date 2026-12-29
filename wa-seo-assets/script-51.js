
/* Safe bridge for desktop-only Clivia plants. Never deletes local copies. */
async function syncOneCliviaLocalLot(lot){
  if(!lot || lot.supabaseDisplayOnly) return;
  const {data:{user},error:authError}=await cliviaSupabase.auth.getUser();
  if(authError || !user?.email_confirmed_at) throw new Error("Confirmed Clivia sign-in required");
  const {data:sellers,error:sellerError}=await cliviaSupabase.from("sellers")
    .select("id,auth_user_id").eq("auth_user_id",user.id).limit(2);
  if(sellerError || !sellers?.length) throw new Error("No verified seller account found");
  const verifiedSeller=sellers.find(s=>String(s.id)===String(lot.supabaseSellerId||lot.sellerId))||
    (sellers.length===1 ? sellers[0] : null);
  if(!verifiedSeller) throw new Error("Cannot identify this plant's seller safely");
  const verifyExisting=async()=>{
    const {data:record,error}=await cliviaSupabase.from("lots")
      .select("id,seller_id,flower_image_url,plant_image_url,live_auction_id")
      .eq("website_lot_id",String(lot.id)).maybeSingle();
    if(error) throw new Error("Database lookup: "+error.message);
    if(!record) return false;
    if(String(record.seller_id)!==String(verifiedSeller.id))
      throw new Error("Plant ID belongs to another seller; no changes made");
    const {data:auction,error:auctionError}=await cliviaSupabase.from("auctions")
      .select("legacy_auction_id").eq("id",record.live_auction_id).maybeSingle();
    if(auctionError || !auction || String(auction.legacy_auction_id)!==String(lot.auctionId))
      throw new Error("Existing plant is in a different auction; no changes made");
    if(!/^https:\/\//i.test(record.flower_image_url||""))
      throw new Error("Existing plant has no shared flower photograph; administrator repair required");
    if(lot.plant && !/^https:\/\//i.test(record.plant_image_url||""))
      throw new Error("Existing plant has no shared plant photograph; administrator repair required");
    lot.supabaseSellerId=verifiedSeller.id;
    lot.supabaseLotId=record.id;
    lot.sharedFlowerUrl=record.flower_image_url;
    lot.sharedPlantUrl=record.plant_image_url||"";
    lot.sharedPublished=true;
    save();
    return true;
  };
  if(await verifyExisting()) return;
  const uploadPhoto=async(source,kind)=>{
    if(!source) return "";
    if(/^https:\/\//i.test(source)) return source;
    if(!/^data:image\/(jpeg|png|webp);base64,/i.test(source))
      throw new Error("Unsupported "+kind+" photograph format");
    const blob=await (await fetch(source)).blob();
    if(blob.size>5*1024*1024) throw new Error(kind+" photograph exceeds 5 MB");
    const ext=blob.type==="image/png"?"png":blob.type==="image/webp"?"webp":"jpg";
    const path=user.id+"/lots/"+String(lot.id).replace(/[^a-zA-Z0-9_-]/g,"_")+"-"+kind+"."+ext;
    const {error}=await cliviaSupabase.storage.from("lot-photos")
      .upload(path,blob,{contentType:blob.type,upsert:false});
    if(error && !/already exists|duplicate/i.test(error.message)) throw new Error(kind+" upload: "+error.message);
    return cliviaSupabase.storage.from("lot-photos").getPublicUrl(path).data.publicUrl;
  };
  const flower=await uploadPhoto(lot.flower,"flower");
  const plant=await uploadPhoto(lot.plant,"plant");
  if(!flower) throw new Error("Flower photo required");
  const serverPlant={...lot,sellerId:verifiedSeller.id,flower,plant};
  try { await saveCliviaPlantToSupabase(serverPlant); }
  catch(error){
    // A concurrent publish may have inserted this plant after the first lookup.
    // Only accept it after checking owner, auction and both shared photos.
    if(/already registered|duplicate|unique/i.test(error.message||"")){
      if(await verifyExisting()) return;
    }
    throw error;
  }
  // Preserve the original browser seller ID and photographs for local pages.
  lot.supabaseSellerId=verifiedSeller.id;
  lot.sharedPublished=true;
  lot.sharedFlowerUrl=flower;
  lot.sharedPlantUrl=plant;
  save();
}
// Keep the registered email on this device; never remember a password.
function cliviaPrefillRegisteredEmail(){
  const field=document.getElementById("bidderLoginEmail");
  if(!field || field.value.trim()) return;
  try { field.value=localStorage.getItem("cliviaRememberedEmail")||""; }
  catch(e) { /* Private browsing may disable storage. */ }
}
window.addEventListener("DOMContentLoaded",()=>{
  cliviaPrefillRegisteredEmail();
  const field=document.getElementById("bidderLoginEmail");
  field?.addEventListener("change",()=>{
    const email=field.value.trim().toLowerCase();
    if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      try {localStorage.setItem("cliviaRememberedEmail",email);}catch(e){}
    }
  });
});
async function cliviaShowSellerSignIn(){
  showPage("register");
  if(typeof showRegisteredBidder === "function") await showRegisteredBidder();
  else document.getElementById("bidderLoginBox")?.scrollIntoView({block:"center"});
  cliviaPrefillRegisteredEmail();
}
// Removed the obsolete manual saved-plant sync panel. Normal plant saving remains unchanged.
