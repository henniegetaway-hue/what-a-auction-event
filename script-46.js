
let cliviaReplyParent = null;
function clearCliviaReply(){
  cliviaReplyParent = null;
  document.getElementById("cliviaReplyContext").hidden = true;
  document.getElementById("cliviaSendMessageBtn").textContent = "SEND MESSAGE";
}
async function loadApprovedCliviaChatPhotoLinks(messages){
  const paths = [...new Set(messages.flatMap(message =>
    Array.isArray(message.photo_urls) ? message.photo_urls.filter(path =>
      typeof path === "string" && /^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:jpe?g|png|webp)$/i.test(path)
    ) : []
  ))];
  if(!paths.length) return new Map();
  try {
    const {data, error} = await cliviaSupabase.storage.from("clivia-chat-photos")
      .createSignedUrls(paths, 300);
    if(error) throw error;
    return new Map((data || []).filter(photo => !photo.error && photo.signedUrl)
      .map(photo => [photo.path, photo.signedUrl]));
  } catch(error) {
    console.warn("Could not load approved Clivia chat photos:", error);
    return new Map();
  }
}

async function loadCliviaChatMessages() {
  const posts = document.getElementById("cliviaChatPosts");
  if (!posts) return;

  if (typeof cliviaSupabase === "undefined") {
    posts.textContent = "Clivia Chats are not available yet.";
    return;
  }

  const { data, error } = await cliviaSupabase
    .from("clivia_chat_messages")
    .select("id,chat_name,message_text,created_at,parent_message_id,photo_urls")
    .eq("moderation_status", "APPROVED")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);

  if (error) {
    posts.textContent = "Unable to load Clivia messages.";
    return;
  }

  posts.replaceChildren();

  if (!data || data.length === 0) {
    posts.textContent = "No Clivia messages yet. 🌸";
    return;
  }

  data.reverse();
  const cardsWithPhotos = [];
  const children = new Map();
  const ids = new Set(data.map(m => m.id));
  for (const m of data) {
    const parent = ids.has(m.parent_message_id) ? m.parent_message_id : null;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(m);
  }
  const visited = new Set();
  const ordered = [];
  function visit(m) {
    if (visited.has(m.id)) return;
    visited.add(m.id); ordered.push(m);
    for (const child of children.get(m.id) || []) visit(child);
  }
  for (const m of children.get(null) || []) visit(m);
  for (const m of data) visit(m);
  for (const message of ordered) {
    const card = document.createElement("div");
    card.style.cssText =
      "padding:12px;margin-bottom:10px;background:#fff;border:1px solid #D99A50;border-radius:8px;";

    if (message.parent_message_id != null) {
      card.style.marginLeft = "20px";
    }

    const name = document.createElement("strong");
    name.textContent = message.chat_name || "Clivia Member";

    const body = document.createElement("p");
    body.style.cssText =
  "white-space:pre-wrap;font-size:18px;line-height:1.6;color:#000;overflow-wrap:anywhere;";
    body.textContent = message.message_text || "";

    const date = document.createElement("small");
    date.textContent = message.created_at
      ? new Date(message.created_at).toLocaleString()
      : "";

   card.append(name, body, date);
   if(Array.isArray(message.photo_urls) && message.photo_urls.length){
     const photos = document.createElement("div");
     photos.style.cssText = "display:grid;gap:8px;margin-top:8px;";
     card.append(photos);
     cardsWithPhotos.push({photos, paths:message.photo_urls});
   }

const replyButton = document.createElement("button");
replyButton.type = "button";
replyButton.textContent = "💬 REPLY";
replyButton.className = "goldBtn";
replyButton.style.cssText =
  "margin-top:10px;padding:6px 12px;font-size:12px;";

replyButton.addEventListener("click", () => {
  const id = Number(message.id);
  if (!Number.isSafeInteger(id) || id <= 0) return;
  cliviaReplyParent = id;
  document.getElementById("cliviaReplyLabel").textContent = "Replying to " + (message.chat_name || "Clivia Member");
  document.getElementById("cliviaReplyContext").hidden = false;
  document.getElementById("cliviaSendMessageBtn").textContent = "SEND REPLY";
  document.getElementById("cliviaChatText").focus();
});

const messageActions = document.createElement("div");

messageActions.style.cssText =
  "display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%;margin-top:10px;";

replyButton.style.marginTop = "0";

messageActions.appendChild(date);
messageActions.appendChild(replyButton);

const deleteButton = document.createElement("button");

deleteButton.type = "button";
deleteButton.textContent = "DELETE MESSAGE";

deleteButton.style.cssText =
  "display:none;margin-left:auto;background:#c62828;color:#fff;border:0;border-radius:6px;padding:6px 10px;font-size:11px;font-weight:bold;cursor:pointer;";

messageActions.appendChild(deleteButton);

cliviaSupabase.auth.getUser().then(async ({ data, error }) => {

  if (error || !data?.user) return;

  const { data: ownMessage, error: checkError } =
    await cliviaSupabase
      .from("clivia_chat_messages")
      .select("id")
      .eq("id", message.id)
      .eq("auth_user_id", data.user.id)
      .maybeSingle();

  if (!checkError && ownMessage) {
    deleteButton.style.display = "inline-block";
  }
}).catch(console.error);

deleteButton.addEventListener("click", async () => {

  if (!confirm("Are you sure you want to delete this message?")) {
    return;
  }

  deleteButton.disabled = true;

  try {
    const { data, error } =
      await cliviaSupabase
        .from("clivia_chat_messages")
        .delete()
        .eq("id", message.id)
        .select("id");

    if (error || !data?.length) {
      throw new Error("Message could not be deleted.");
    }

    if (String(cliviaReplyParent) === String(message.id)) {
      clearCliviaReply();
    }

    await loadCliviaChatMessages();

  } catch (error) {
    alert("Unable to delete this message.");
    console.error(error);
  } finally {
    deleteButton.disabled = false;
  }
});

card.appendChild(messageActions);
posts.appendChild(card);
  }
  if(!cardsWithPhotos.length) return;
  const links = await loadApprovedCliviaChatPhotoLinks(data);
  for(const {photos, paths} of cardsWithPhotos){
    if(!posts.contains(photos)) continue;
    for(const path of paths){
      const url = links.get(path);
      if(!url) continue;
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.style.cssText = "justify-self:start;max-width:100%;cursor:zoom-in;";
      const image = document.createElement("img");
      image.src = url;
      image.alt = "Clivia photograph";
      image.style.cssText = "display:block;width:auto;height:auto;max-width:min(200px,100%);max-height:150px;border-radius:8px;";
      link.setAttribute("aria-label", "Enlarge Clivia photograph");
      link.addEventListener("click", event => {
        if(typeof window.openCliviaPhotoViewer !== "function") return;
        event.preventDefault();
        window.openCliviaPhotoViewer(image.src, image.alt);
      });
      link.append(image);
      photos.append(link);
    }
  }
}
   async function registerCliviaChatName() {
  const input = document.getElementById("cliviaChatName");
  const status = document.getElementById("cliviaChatRegistrationStatus");
  const button = document.getElementById("cliviaRegisterChatNameBtn");

  const chatName = input?.value.trim() || "";

  if (status) status.textContent = "";

  if (
    chatName.length < 3 ||
    chatName.length > 30 ||
    /@|https?:\/\/|www\.|[0-9]{7,}/i.test(chatName)
  ) {
    if (status) status.textContent =
      "Choose a Chat Name of 3–30 characters. No email, links or phone numbers.";
    return;
  }

  if (typeof cliviaSupabase === "undefined") {
    if (status) status.textContent = "Clivia registration is unavailable.";
    return;
  }

  if (button) button.disabled = true;

  try {
    const { data, error } = await cliviaSupabase.auth.getUser();
    const user = data?.user;

    if (error || !user || !user.email_confirmed_at) {
      if (status) status.textContent =
        "Please sign in to your verified Clivia account first.";
      return;
    }

    const { data: existing, error: lookupError } = await cliviaSupabase
      .from("clivia_chat_profiles")
      .select("chat_name")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (existing) {
      input.value = existing.chat_name;
      input.readOnly = true;
      if (button) button.style.display = "none";
      if (status) status.textContent =
        "Your registered Chat Name is: " + existing.chat_name;
      return;
    }

    const { error: saveError } = await cliviaSupabase
      .from("clivia_chat_profiles")
      .insert({
        auth_user_id: user.id,
        chat_name: chatName
      });

    if (saveError) {
      if (status) status.textContent =
        saveError.code === "23505"
          ? "This Chat Name is already registered. Please choose another."
          : "Unable to register Chat Name. Please try again.";
      return;
    }

    input.value = chatName;
    input.readOnly = true;
    if (button) button.style.display = "none";

    if (status) status.textContent =
      "Chat Name registered successfully: " + chatName;

    const display = document.getElementById("cliviaRegisteredChatName");
    if (display) display.textContent = "Chat Name: " + chatName;

  } catch (err) {
    console.error("Chat Name registration failed:", err);
    if (status) status.textContent =
      "Unable to register Chat Name. Please try again.";
  } finally {
    if (button) button.disabled = false;
  }
}   
  async function showCliviaChatRegistration() {
  showPage("cliviaChat");
}
let cliviaChatProfileRequest = 0;
async function refreshCliviaChatProfile() {
  const request = ++cliviaChatProfileRequest;
  const input = document.getElementById("cliviaChatName");
  const status = document.getElementById("cliviaChatRegistrationStatus");
  const display = document.getElementById("cliviaRegisteredChatName");
  const button = document.getElementById("cliviaRegisterChatNameBtn");

  if (!input || typeof cliviaSupabase === "undefined") return;

  input.readOnly = true;
  input.value = "";
  if (button) button.style.display = "none";
  if (display) display.textContent = "";
  if (status) status.textContent = "Checking your registered Chat Name...";

  try {
    const { data, error } = await cliviaSupabase.auth.getUser();
    if (request !== cliviaChatProfileRequest) return;
    const user = data?.user;

    if (error || !user || !user.email_confirmed_at) {
      if (status) status.textContent =
        "Please sign in or register a verified Clivia account first.";
      return;
    }

    const { data: profile, error: profileError } =
      await cliviaSupabase
        .from("clivia_chat_profiles")
        .select("chat_name")
        .eq("auth_user_id", user.id)
        .maybeSingle();

    if (request !== cliviaChatProfileRequest) return;
    if (profileError) throw profileError;

    if (profile) {
      input.value = profile.chat_name;
      input.readOnly = true;

      if (button) button.style.display = "none";
      if (display) display.textContent =
        "Chat Name: " + profile.chat_name;
      if (status) status.textContent =
        "Your registered Chat Name: " + profile.chat_name;
    } else {
      input.readOnly = false;
      if (button) button.style.display = "";
      if (display) display.textContent = "Chat Name: Not registered";
      if (status) status.textContent =
        "Choose your unique Chat Name and click REGISTER MY CHAT NAME.";
      input.focus();
    }
  } catch (error) {
    if (request !== cliviaChatProfileRequest) return;
    console.error("Unable to load Chat Name:", error);
    if (status) status.textContent =
      "Unable to load your Chat Name. Please try again.";
  }
}
function openCliviaChatsFromAuction() {
  showPage("cliviaChat");

  window.scrollTo({
    top: 0,
    left: 0,
    behavior: "instant"
  });
}


function switchCliviaPhoneView(view) {
  if (view === "chats") {
    showPage("cliviaChat");
  } else {
    showPage("admin");
  }
}

async function publishCliviaChatPhoto(){
  const input = document.getElementById("cliviaChatPhotos");
  const button = document.getElementById("cliviaSendPhotoBtn");
  const status = document.getElementById("cliviaChatPhotoStatus");
  if(button.disabled) return;
  const file = input.files[0];
  if(!file){
    status.textContent = "Choose a photo first.";
    return;
  }

  button.disabled = true;
  status.textContent = "Checking your Clivia photo…";
  try {
    const {data, error: authError} = await cliviaSupabase.auth.getUser();
    if(authError && authError.name !== "AuthSessionMissingError") throw authError;
    if(!data?.user){
      showCliviaChatSignIn(status, "Sign in to your Clivia account to post a photo. ");
      return;
    }
    if(!data.user.email_confirmed_at){
      status.textContent = "Confirm your email address before posting a photo.";
      return;
    }
    const photo = await (await fetch(await fileToDataURL(file))).blob();
    if(photo.size > 307200){
      status.textContent = "This photo is larger than 300 KB after compression. Choose a smaller photo.";
      return;
    }
    const {data: result, error} = await cliviaSupabase.functions.invoke("clivia-chat-photo-publish", {
      body:photo, headers:{"Content-Type":"image/jpeg"}
    });
    if(error){
      let reason;
      try { reason = (await error.context?.clone().json())?.error; } catch {}
      status.textContent = reason || "Could not post the photo. Please try again.";
      return;
    }
    if(!result?.accepted || result.status !== "APPROVED"){
      status.textContent = "The photo was not published.";
      return;
    }
    status.textContent = "Your Clivia photo was approved and published.";
    if(input.files[0] === file) input.value = "";
    void loadCliviaChatMessages().catch(console.error);
  } catch(error) {
    console.error("Clivia photo submission failed:", error);
    status.textContent = error.message || "Could not post the photo. Please try again.";
  } finally {
    button.disabled = false;
  }
}

function showCliviaChatSignIn(status, message = "Sign in to your Clivia account to send your message. "){
  if(!status) return;
  status.textContent = message;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "goldBtn";
  button.textContent = "SIGN IN";
  button.addEventListener("click", async () => {
    cliviaPrebidLotAfterSignIn = null;
    window.cliviaResumeSellerLoadAfterSignIn = false;
    window.cliviaResumeGroupAfterSignIn = null;
    cliviaReturnToChatAfterSignIn = true;
    auctionOriginalShowPage("register");
    await showRegisteredBidder();
  });
  status.append(button);
}

async function submitCliviaChatMessage() {
  const status = document.getElementById("cliviaChatStatus");
  const button = document.getElementById("cliviaSendMessageBtn");
  if (button?.disabled) return;
  
  const composer = document.getElementById("cliviaChatText");
  const draft = composer?.value || "";
  const message = draft.trim();
  const replyParent = cliviaReplyParent;

  if (status) status.textContent = "";
  if (!message) {
    if (status) status.textContent =
      "Please enter your message.";
    return;
  }

  if (typeof cliviaSupabase === "undefined") {
    if (status) status.textContent =
      "Clivia Chats are not available.";
    return;
  }

  if (button) button.disabled = true;
  if (status) status.textContent = "Checking registration and sending message...";
  try {
    const { data, error } =
      await cliviaSupabase.auth.getUser();

    if (error && error.name !== "AuthSessionMissingError") throw error;
    if (!data?.user) {
      showCliviaChatSignIn(status);
      return;
    }
    if (!data.user.email_confirmed_at) {
      if (status) status.textContent = "Confirm your email address before sending a message.";
      return;
    }

    const { data: sessionData, error: sessionError } =
      await cliviaSupabase.auth.getSession();

    if (sessionError || !sessionData?.session) {
      if (status) status.textContent =
        "Please sign in again.";
      return;
    }
const { data: chatProfile, error: profileError } =
  await cliviaSupabase
    .from("clivia_chat_profiles")
    .select("chat_name")
    .eq("auth_user_id", data.user.id)
    .maybeSingle();

if (profileError) throw profileError;
if (!chatProfile) {
  if (status) status.textContent =
    "Please register your Clivia Chat Name before sending messages.";
  return;
}

const registeredName = chatProfile.chat_name;
const nameInput = document.getElementById("cliviaChatName");
if (nameInput) { nameInput.value = registeredName; nameInput.readOnly = true; }
    const { data: result, error: sendError } =
      await cliviaSupabase.functions.invoke(
        "clivia-chat-moderation",
        {
          headers: { Authorization: "Bearer " + sessionData.session.access_token },
          body: {
            chat_name: registeredName,
            message_text: message,
            parent_message_id: replyParent === null ? null : Number(replyParent),
            photo_urls: []
          }
        }
      );

    if (sendError) {
      let detail = "";
      try { const response = await sendError.context?.clone().json(); detail = response?.error || response?.message || ""; } catch (_) {}
      if (status) status.textContent =
        "Message could not be submitted. Server response: " + (sendError.context?.status || sendError.name || "unavailable") + ". " + (detail || sendError.message || "");
      return;
    }

    if (status) status.textContent =
      result?.message || result?.error ||
      "Message could not be submitted.";

    if (result?.accepted && ["PENDING", "APPROVED"].includes(result?.status)) {
      if(composer.value === draft && cliviaReplyParent === replyParent){
        composer.value = "";
        clearCliviaReply();
      }
      try { await loadCliviaChatMessages(); } catch (refreshError) { console.error("Chat refresh failed:", refreshError); }
    }
  } catch (error) {
    console.error("Clivia chat submission failed:", error);
    if (status) status.textContent =
      "Message could not be submitted: " + (error?.message || "Unknown error");
  } finally {
    if (button) button.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadCliviaChatMessages();
  const page = document.getElementById("pageCliviaChat");
  if (page && !page.classList.contains("hidden")) refreshCliviaChatProfile();
  cliviaSupabase.auth.onAuthStateChange((event) => {
    if (["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) {
      setTimeout(() => {
        const page = document.getElementById("pageCliviaChat");
        if (page && !page.classList.contains("hidden")) refreshCliviaChatProfile();
      }, 0);
    }
  });
});
 
// My Auctions shortcuts: only verified creator-owned records, never names or remembered emails.
let creatorShortcutEpoch=0;
let creatorShortcutUserId;
function creatorShortcutSignIn(){
  document.getElementById("cliviaNavigationMenu")?.remove();
  document.getElementById("whatGroupSignInOpen")?.click();
}
function creatorShortcutMessage(panel,text,signIn=false,actionLabel="SIGN IN"){
  panel.replaceChildren();
  const heading=document.createElement("strong");
  heading.textContent="PERSONAL AUCTIONS";
  const message=document.createElement("div");
  message.textContent=text;
  panel.append(heading,message);
  if(signIn){
    const button=document.createElement("button");
    button.type="button";
    button.textContent=actionLabel;
    button.style.marginTop="6px";
    button.addEventListener("click",creatorShortcutSignIn);
    panel.append(button);
  }
}
async function refreshCreatorShortcutMenu(panel){
  const token=++creatorShortcutEpoch;
  const active=()=>panel.isConnected&&token===creatorShortcutEpoch;
  creatorShortcutMessage(panel,"Checking your account…");
  try{
    const identity=await waAuctionIdentity("event");
    if(!active())return;
    const user=identity.user;
    if(identity.status!=="ready"){
      creatorShortcutMessage(panel,waIdentityMessage(identity.status),waIdentityCanSignIn(identity.status),identity.status==="connect"?"CONNECT ACCOUNT":"SIGN IN");
      return;
    }
    creatorShortcutUserId=user.id;
    creatorShortcutMessage(panel,"Loading your auctions…");
    // Project only the small menu fields to avoid downloading lot photographs.
    const {data:rows,error}=await auctionSupabase.from("auction_events")
      .select("id,name:event_data->>name,event_status:event_data->>eventStatus,auction_date:event_data->>auctionDate,access:event_data->>access,test_only:event_data->>testOnly")
      .eq("creator_id",user.id)
      .order("id",{ascending:false});
    if(!active())return;
    if(error)throw error;
    const auctions=(rows||[]).filter(r=>/^[1-9]\d*$/.test(String(r.id))&&String(r.test_only).toLowerCase()!=="true"&&String(r.event_status||"").toUpperCase()!=="TEST ONLY");
    if(!auctions.length){
      creatorShortcutMessage(panel,"No saved auctions yet.");
      return;
    }
    panel.replaceChildren();
    const heading=document.createElement("strong");
    heading.textContent="PERSONAL AUCTIONS";
    panel.append(heading);
    for(const row of auctions){
      const id=String(row.id),status=String(row.event_status||"DRAFT").toUpperCase();
      const line=document.createElement("div");
      line.className="creatorShortcutRow";
      const manage=document.createElement("a");
      manage.href="?page=creator-load&auction="+encodeURIComponent(id);
      manage.textContent=row.name||"Unnamed auction";
      const state=document.createElement("span");
      state.className="creatorShortcutState";
      state.textContent=status+(row.auction_date?" · "+row.auction_date:"");
      manage.append(state);
      line.append(manage);
      // Public viewing uses the existing server-authorized public auction route.
      if(String(row.access||"").toUpperCase()==="PUBLIC"&&["SCHEDULED","OPEN","LIVE","ACTIVE","PUBLISHED"].includes(status)){
        const view=document.createElement("a");
        view.className="creatorShortcutView";
        view.href="?page=event&auction="+encodeURIComponent(id);
        view.textContent="VIEW";
        view.setAttribute("aria-label","View "+(row.name||"auction"));
        line.append(view);
      }
      panel.append(line);
    }
  }catch(error){
    if(!active())return;
    creatorShortcutMessage(panel,"Unable to load your auctions. Reopen the menu to try again.");
  }
}
const groupShortcutSections={
  general:{id:"generalGroupShortcutChildren",title:"GENERAL GROUP AUCTIONS",epoch:0,userId:undefined},
  clivia:{id:"cliviaGroupShortcutChildren",title:"CLIVIA GROUP AUCTIONS",epoch:0,userId:undefined}
};
function groupShortcutHeading(panel,kind,message,signIn=false,actionLabel="SIGN IN"){
  panel.replaceChildren();
  const heading=document.createElement("strong");
  heading.textContent=groupShortcutSections[kind].title;
  panel.append(heading);
  if(message){const msg=document.createElement("div");msg.textContent=message;panel.append(msg);}
  if(signIn){
    const b=document.createElement("button");b.type="button";b.textContent=actionLabel;
    b.addEventListener("click",()=>{
      document.getElementById("cliviaNavigationMenu")?.remove();
      if(kind==="general")creatorShortcutSignIn();else void cliviaGroupSignIn();
    });panel.append(b);
  }
}
function groupShortcutLink(panel,label,href,detail){
  const row=document.createElement("div");row.className="creatorShortcutRow";
  const a=document.createElement("a");a.textContent=label;a.href=href;
  if(detail){const state=document.createElement("span");state.className="creatorShortcutState";state.textContent=detail;a.append(state);}
  row.append(a);panel.append(row);
}
function groupShortcutDate(value){
  if(!value)return "";
  const date=new Date(value);
  return Number.isFinite(date.getTime())?date.toLocaleDateString("en-ZA",{timeZone:"Africa/Johannesburg",year:"numeric",month:"short",day:"numeric"}):"";
}
async function refreshGroupShortcutMenu(panel,kind){
  const context=groupShortcutSections[kind],token=++context.epoch;
  const active=()=>panel.isConnected&&token===context.epoch;
  const general=kind==="general",db=general?auctionSupabase:cliviaSupabase;
  const uuid=v=>/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(v));
  const numeric=v=>/^[1-9]\d*$/.test(String(v))&&Number.isSafeInteger(Number(v));
  const valid=general?uuid:numeric;
  const checked=result=>{if(result.error)throw result.error;return result.data||[];};
  groupShortcutHeading(panel,kind,"Checking your account…");
  try{
    const identity=await waAuctionIdentity(general?"event":"clivia");
    if(!active())return;
    const user=identity.user;
    if(identity.status!=="ready"){groupShortcutHeading(panel,kind,waIdentityMessage(identity.status),waIdentityCanSignIn(identity.status),identity.status==="connect"?"CONNECT ACCOUNT":"SIGN IN");return;}
    context.userId=user.id;
    groupShortcutHeading(panel,kind,"Loading your group auctions…");
    const [ownedResult,joinedResult]=await Promise.all(general?[
      db.from("event_groups").select("id,name").eq("president_id",user.id),
      db.from("event_group_members").select("group_id,status,event_groups(id,name)").eq("user_id",user.id).eq("status","APPROVED")
    ]:[
      db.from("clivia_groups").select("id,group_name").eq("president_user_id",user.id),
      db.from("clivia_group_members").select("group_id,status").eq("member_user_id",user.id).eq("status","APPROVED")
    ]);
    if(!active())return;
    const groups=new Map();
    for(const g of checked(ownedResult))if(valid(g.id))groups.set(String(g.id),{name:g.name||g.group_name,owner:true});
    for(const m of checked(joinedResult)){
      if(m.status!=="APPROVED"||!valid(m.group_id)||groups.has(String(m.group_id)))continue;
      const g=Array.isArray(m.event_groups)?m.event_groups[0]:m.event_groups;
      groups.set(String(m.group_id),{name:g?.name,owner:false});
    }
    if(!groups.size){groupShortcutHeading(panel,kind,"No registered groups yet.");return;}
    const ids=[...groups.keys()];
    const auctions=new Map(ids.map(id=>[id,[]]));
    if(general){
      const rows=checked(await db.from("event_group_auctions").select("id,group_id,title,auction_number,auction_date,status")
        .in("group_id",ids).order("auction_number",{ascending:false}));
      for(const row of rows)if(uuid(row.id)&&groups.has(String(row.group_id)))auctions.get(String(row.group_id)).push(row);
    }else{
      const [names,schedules,lots]=await Promise.all([
        db.from("clivia_groups").select("id,group_name").in("id",ids),
        db.from("clivia_group_auction_schedule").select("group_id,auction_number,starts_at").in("group_id",ids),
        db.from("clivia_group_lots").select("group_id,auction_number").in("group_id",ids)
      ]);
      if(!names.error)for(const g of names.data||[])if(groups.has(String(g.id)))groups.get(String(g.id)).name=g.group_name;
      for(const row of [...checked(schedules),...checked(lots)]){
        const entries=auctions.get(String(row.group_id)),number=Number(row.auction_number);
        if(!entries||!Number.isInteger(number)||number<1||number>5)continue;
        if(!entries.some(a=>a.auction_number===number))entries.push({auction_number:number,auction_date:row.starts_at});
      }
      // A president can open any of the five fixed Clivia auction slots, including an empty slot.
      for(const [id,g] of groups)if(g.owner)for(let number=1;number<=5;number++){
        const entries=auctions.get(id);
        if(!entries.some(a=>a.auction_number===number))entries.push({auction_number:number});
      }
    }
    if(!active())return;
    groupShortcutHeading(panel,kind);
    for(const [id,g] of groups){
      const name=g.name||(general?"General Group":"Clivia Group")+" "+id;
      const groupLabel=document.createElement("div");groupLabel.className="groupShortcutLabel";groupLabel.textContent=name+(g.owner?" · PRESIDENT":" · MEMBER");panel.append(groupLabel);
      const base="?page="+(general?"group-page":"clivia-group")+"&group="+encodeURIComponent(id);
      if(general||g.owner)groupShortcutLink(panel,"OPEN GROUP",base);
      const entries=auctions.get(id);
      if(!entries.length){const msg=document.createElement("div");msg.textContent="No saved auctions yet.";panel.append(msg);}
      for(const row of entries){
        const label=row.title||"Auction "+row.auction_number;
        const detail=[row.status,groupShortcutDate(row.auction_date)].filter(Boolean).join(" · ");
        groupShortcutLink(panel,label,base+"&groupAuction="+encodeURIComponent(general?row.id:row.auction_number),detail);
      }
    }
  }catch(error){if(active())groupShortcutHeading(panel,kind,"Unable to load group auctions. Reopen the menu to try again.");}
}
function groupShortcutAuthChanged(kind,event,session){
  const context=groupShortcutSections[kind],id=session?.user?.id||null;
  if(event!=="SIGNED_OUT"&&id===context.userId)return;
  context.userId=id;++context.epoch;
  const panel=document.getElementById(context.id);
  if(!panel)return;
  groupShortcutHeading(panel,kind,"Checking your account…");
  setTimeout(()=>{if(panel.isConnected)void refreshGroupShortcutMenu(panel,kind);},0);
}
cliviaSupabase.auth.onAuthStateChange((event,session)=>{
  const changed=event==="SIGNED_OUT"||groupShortcutSections.clivia.userId!==(session?.user?.id||null);
  groupShortcutAuthChanged("clivia",event,session);
  if(changed){
    setTimeout(()=>{
      const personal=document.getElementById("creatorShortcutChildren");
      const general=document.getElementById("generalGroupShortcutChildren");
      if(personal)void refreshCreatorShortcutMenu(personal);
      if(general)void refreshGroupShortcutMenu(general,"general");
    },0);
  }
});

// A sign-out or account switch invalidates in-flight requests and clears visible links immediately.
auctionSupabase.auth.onAuthStateChange((event,session)=>{
  const id=session?.user?.id||null;
  const changed=event==="SIGNED_OUT"||groupShortcutSections.general.userId!==id;
  groupShortcutAuthChanged("general",event,session);
  if(changed)setTimeout(()=>{
    const clivia=document.getElementById("cliviaGroupShortcutChildren");
    if(clivia)void refreshGroupShortcutMenu(clivia,"clivia");
  },0);
  const pendingCreatorRoute=!!document.getElementById("creatorShortcutRouteSignIn");
  if(event==="SIGNED_OUT"||id!==creatorShortcutUserId){
    if(event==="SIGNED_OUT"||(creatorShortcutUserId!==undefined&&id!==creatorShortcutUserId)){
      ++creatorAuctionListGeneration;
      for(const listId of ["ownEventManagementList","creatorAuctionManagementGrid","creatorLandingContent"]){
        const list=document.getElementById(listId);
        if(list)list.textContent=id?"Open My Auctions to load your account.":"Sign in to view your auctions.";
      }
      ownEventEditingId=null;
    }
    creatorShortcutUserId=id;
    ++creatorShortcutEpoch;
    const panel=document.getElementById("creatorShortcutChildren");
    if(panel){creatorShortcutMessage(panel,"Checking your account…");setTimeout(()=>{if(panel.isConnected)void refreshCreatorShortcutMenu(panel);},0);}
  }
  if(event==="SIGNED_IN"&&id&&pendingCreatorRoute&&new URLSearchParams(location.search).get("page")==="creator-load"){
    setTimeout(()=>{if(new URLSearchParams(location.search).get("page")==="creator-load")void showOwnEventPage();},0);
  }
});

function toggleCliviaNavigation() {
  let menu = document.getElementById("cliviaNavigationMenu");

  if (menu) {
    menu.remove();
    return;
  }

  menu = document.createElement("div");
  menu.id = "cliviaNavigationMenu";

  Object.assign(menu.style, {
    position: "fixed",
    top: "125px",
    left: "8px",
    width: "260px",
    maxWidth: "calc(100vw - 24px)",
    background: "transparent",
color: "#ffffff",
border: "none",
borderRadius: "0",
    padding: "10px",
    zIndex: "99999",
    boxShadow: "none"
  });

const options = [
  ["HOME — CHOOSE YOUR AUCTION", null],
  ["REGISTER - MY ACCOUNT", "navRegister"],
  ["CLIVIA AUCTIONS", "navLive"],
  ["GROUP AUCTIONS", null, "🌺 🌸 🌺"],
  ["CLIVIA CHATS", "navCliviaChats", "🌺 🌸 🌺"],
  ["RULES & TERMS", "navRules"],
  ["CREATE YOUR OWN EVENT", "navOwnEvent"],
  ["BEST 10", "navOwnBest10", "🚗 🐂 🐎"],
  ["ADMIN", "navAdmin"]
];

options.forEach(([label, targetId, flowers]) => {
  const button = document.createElement("button");
  button.type = "button";

if (label === "CLIVIA AUCTIONS") {
  button.innerHTML = `
    <span style="display:flex;align-items:center;justify-content:space-between;gap:5px;white-space:nowrap;width:100%;">
      <span style="font-size:12px;">CLIVIA AUCTIONS</span>
      <span style="font-size:17px;">🌺🌼🌸</span>
    </span>
  `;
} else {
  button.textContent = flowers ? `${label} ${flowers}` : label;
 if (label === "GROUP AUCTIONS") {
  button.style.fontSize = "12px";
  button.style.whiteSpace = "nowrap";
  button.style.padding = "8px 3px";
    button.style.letterSpacing = "-0.3px";
}
} // CLOSE THE FLOWERS ELSE SECTION

if(label === "REGISTER - MY ACCOUNT"){
  button.style.setProperty("white-space", "nowrap");
  button.style.setProperty("font-size", "12px");
  button.style.setProperty("letter-spacing", "-0.3px");
} 
  
if (label === "CREATE YOUR OWN EVENT") {
  button.style.setProperty("font-size", "12px", "important");
   button.textContent = "CREATE YOUR OWN EVENT  🚗 🐂 🐎";    
  button.style.setProperty("white-space", "nowrap", "important");
  button.style.setProperty("letter-spacing", "-0.4px", "important");
}
    
    const isRegister = label === "REGISTER - MY ACCOUNT";  

  Object.assign(button.style, {
    display: "block",
    width: "100%",
    padding: "12px",
    marginBottom: "5px",
   background: isRegister ? "#FFD19A" : "#ffffff",
color: "#111111",
border: isRegister ? "2px solid #E5A45A" : "1px solid #dddddd",
    borderRadius: "6px",
    textAlign: "left",
    cursor: "pointer"
  });

 button.onclick = () => {
  menu.remove();
  if(label === "HOME — CHOOSE YOUR AUCTION"){ location.assign(location.pathname); return; }
if (label === "CLIVIA CHATS") {
  openCliviaMembersChat();
  return;
}
    if (label === "BEST 10") {
      showOwnBest10Page();
      return;
    }

   
if (label === "REGISTER - MY ACCOUNT") {
  menu.remove();
  window.openCliviaAccountPopup = () => {};
  const loginBox = document.getElementById("bidderLoginBox");

  if (!loginBox) {
    alert("Account login is unavailable.");
    return;
  }

  // Keep the original location for restoration.
  if (!loginBox.dataset.originalParent) {
    loginBox.dataset.originalParent = "registration";
  }

  // Create a separate popup, outside the registration page.
  let overlay = document.getElementById("cliviaAccountOverlay");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "cliviaAccountOverlay";

    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      background: "rgba(0,0,0,0.65)",
      zIndex: "2147483647",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "12px"
    });

    const popup = document.createElement("div");
    popup.id = "cliviaAccountPopup";

    Object.assign(popup.style, {
      background: "#ffffff",
      color: "#111111",
      width: "100%",
      maxWidth: "400px",
      maxHeight: "85vh",
      overflowY: "auto",
      padding: "20px",
      borderRadius: "12px",
      boxSizing: "border-box"
    });

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "✕ CLOSE";
    closeButton.style.cssText =
      "display:block;margin:0 0 12px auto;padding:8px 14px;cursor:pointer;";

    closeButton.onclick = () => {
  lockBidderAccount();
  closeCliviaLoginPopup();
  restoreCliviaAccountOverlay();
  void updateRegistrationAccountButtons();
};

    popup.appendChild(closeButton);
    overlay.appendChild(popup);
    document.body.appendChild(overlay);
  }

  const popup = document.getElementById("cliviaAccountPopup");
  rememberCliviaAccountHome(loginBox,"waLoginHomeMarker");
  loginBox.classList.remove("cliviaAccountPopupOpen");
  popup.appendChild(loginBox);
// Keep both login and account details inside the popup
const accountSection =
  document.getElementById("registeredBidderSection");

if(accountSection){
  rememberCliviaAccountHome(accountSection,"waAccountHomeMarker");
  popup.appendChild(accountSection);
  // Owner-only registration helper
if (!document.getElementById("ownerRegistrationHelper")) {
  const helper = document.createElement("button");
  helper.id = "ownerRegistrationHelper";
  helper.type = "button";
  helper.textContent = "👤 HELP SOMEONE REGISTER — OPEN REGISTRATION FORM";

  helper.style.cssText = `
    display:none;
    width:100%;
    margin-top:20px;
    padding:12px;
    background:#e8f5e9;
    color:#12351b;
    border:1px solid #9acd32;
    border-radius:8px;
    font-weight:bold;
    cursor:pointer;
  `;

  accountSection.appendChild(helper);
     (async () => {
  try {
    const { data: sessionData } =
      await auctionSupabase.auth.getSession();

    const user = sessionData?.session?.user;

    if (!user || !bidderAccountUnlocked) return;

    const { data: roleData, error } =
      await auctionSupabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (!error && roleData?.role === "OWNER" && bidderAccountUnlocked) {
      helper.style.display = "block";
    }
  } catch (error) {
    console.error("Registration helper check:", error);
  }
})(); 
   helper.onclick = () => {
  alert(
    "To protect your owner account, open a new InPrivate window (Ctrl + Shift + N), then open the Clivia Dreamers website and select NEW ACCOUNT. Do not register another person while signed in as the owner."
  );
};   
}    
accountSection.style.setProperty(
  "background", "#ffffff", "important"
);

accountSection.style.setProperty(
  "color", "#111111", "important"
);

accountSection.style.setProperty(
  "width", "100%", "important"
);

accountSection.style.setProperty(
  "box-sizing", "border-box", "important"
);
// Make text inside account boxes readable
accountSection.querySelectorAll(
  ".notice, .panel"
).forEach(box => {
  box.style.setProperty(
    "color", "#ffffff", "important"
  );
});      
  // Never expose account details before password verification
  if(!bidderAccountUnlocked){
    accountSection.style.display = "none";
    accountSection.classList.add("hidden");
  }
}
  loginBox.style.setProperty("display", "block", "important");
  loginBox.style.maxWidth = "100%";
  loginBox.style.margin = "0";

  overlay.style.display = "flex";
  void updateRegistrationAccountButtons();
window.openCliviaAccountPopup = () => {
  const accountButton = [...document.querySelectorAll("button")]
    .find(b => b.textContent.trim() === "REGISTER - MY ACCOUNT");

  if(accountButton){
    accountButton.click();
  }
};
  return;
}

if (label === "GROUP AUCTIONS") {
  showPage("sellerLoad");

  const groupButton =
    document.getElementById("groupCliviaLoadBtn");

  if (groupButton) {
    groupButton.click();
  } else {
    alert("Group Auctions section could not be found.");
  }

  return;
}

    const target = document.getElementById(targetId);

    if (target) {
      target.click();
    } else {
      alert("This page is currently unavailable.");
    }
  };

  if(label==="CREATE YOUR OWN EVENT"){
    const branch=document.createElement("div");
    branch.className="creatorShortcutBranch";
    const children=document.createElement("div");
    children.className="creatorShortcutChildren";
    children.setAttribute("aria-label","My saved auctions");
    children.setAttribute("aria-live","polite");
    const personal=document.createElement("section");personal.id="creatorShortcutChildren";
    const general=document.createElement("section");general.id="generalGroupShortcutChildren";
    const clivia=document.createElement("section");clivia.id="cliviaGroupShortcutChildren";
    const page=new URLSearchParams(location.search).get("page");
    children.append(...(page==="group-page"?[general,personal,clivia]:page==="clivia-group"?[clivia,personal,general]:[personal,general,clivia]));
    branch.append(button,children);
    menu.appendChild(branch);
  }else menu.appendChild(button);
});

  document.body.appendChild(menu);
  const creatorChildren=menu.querySelector("#creatorShortcutChildren");
  if(creatorChildren)void refreshCreatorShortcutMenu(creatorChildren);
  for(const kind of Object.keys(groupShortcutSections)){
    const groupPanel=menu.querySelector("#"+groupShortcutSections[kind].id);
    if(groupPanel)void refreshGroupShortcutMenu(groupPanel,kind);
  }
  const auctionChildren=menu.querySelector(".creatorShortcutChildren");
  if(auctionChildren&&matchMedia("(min-width:620px)").matches)auctionChildren.style.maxHeight=Math.max(100,Math.min(440,window.innerHeight-auctionChildren.getBoundingClientRect().top-12))+"px";
  menu.style.setProperty("z-index", "2147483647", "important");    
}
     
