
/* WHAT A AUCTION EVENT group registration and President dashboard. No item-loading UI. */
(function(){
 const $=id=>document.getElementById(id), db=()=>auctionSupabase;
 const say=t=>{$('whatGroupStatus').textContent=t;};
 let user=null,activeGroup=null,groupViewToken=0;
 let groupAuctionDrafts=[];
 let auctionEditorGroupId=null;
 let openAuctionItems=null;
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.className='whatGroupSmallButton';b.textContent=label;b.addEventListener('click',fn);return b;};
 let groupIdentityStatus='guest';
 async function signedIn(){const identity=await waAuctionIdentity('event');groupIdentityStatus=identity.status;user=identity.status==='ready'?identity.user:null;if(!user){say(waIdentityMessage(groupIdentityStatus));return null;}$('whatGroupPresident').value='Verified account signed in';return user;}
 async function loadGroups(groupId=null){const viewToken=++groupViewToken;clearGroupDraftSidebar();activeGroup=null;$('whatGroupBuildWorkspace').hidden=true;const list=$('whatGroupList');list.textContent='Loading groups…';$('whatGroupDetails').hidden=true;if(!await signedIn()){
   if(viewToken!==groupViewToken)return;
   const requestedAuction=groupAuctionFromUrl(groupId);
   if(groupUuid(groupId)&&await showPublicGroupAuction(groupId,requestedAuction,viewToken))return;
   if(viewToken===groupViewToken)list.textContent=waIdentityMessage(groupIdentityStatus);
   return;
  }
  const {data:owned,error:e}=await db().from('event_groups').select('id,name,president_id,invite_code,created_at').eq('president_id',user.id).order('created_at',{ascending:false});
  if(e){list.textContent='Unable to load groups: '+e.message;return;}
  const {data:joined,error:je}=await db().from('event_group_members').select('group_id,status,event_groups(id,name,president_id)').eq('user_id',user.id);
  if(je){list.textContent='Unable to load memberships: '+je.message;return;}
  if(viewToken!==groupViewToken)return;
  list.replaceChildren();
  const rows=new Map();
  function addGroupRow(group,label,actionLabel,canView){
   const row=document.createElement('div');
   row.className='whatGroupEntry';
   const actions=document.createElement('div');
   actions.className='whatGroupEntryActions';
   actions.append(button(actionLabel,()=>showGroup(group.id)));
   row.append(document.createTextNode(group.name+' — '+label),actions);
   list.append(row);
   rows.set(group.id,{actions,canView});
  }
  for(const g of owned||[]){
   const date=new Date(g.created_at).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'});
   addGroupRow(g,'PRESIDENT · '+date,'OPEN PRESIDENT DASHBOARD',true);
  }
  for(const m of joined||[]){
   const g=m.event_groups;
   if(g&&!rows.has(g.id))addGroupRow(g,m.status,'OPEN GROUP',m.status==='APPROVED');
  }
  if(!rows.size)list.textContent='No registered groups yet.';
  const groupIds=[...rows].filter(([,row])=>row.canView).map(([id])=>id);
  if(groupIds.length){
   void addRegisteredGroupAuctionLinks(rows,groupIds);
  }
  if(groupId && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(groupId)){
   await showGroup(groupId);
  }
 }
 async function addRegisteredGroupAuctionLinks(rows,groupIds){
  const {data,error}=await db().from('event_group_auctions').select('id,group_id,status')
   .in('group_id',groupIds).in('status',['OPEN','SCHEDULED','DRAFT','CLOSED'])
   .order('auction_date',{nullsFirst:false}).order('auction_number');
  if(error)return;
  const rank=['OPEN','SCHEDULED','DRAFT','CLOSED'];
  const selected=new Map();
  for(const auction of data||[]){
   const current=selected.get(auction.group_id);
   if(!current||rank.indexOf(auction.status)<rank.indexOf(current.status))selected.set(auction.group_id,auction);
  }
  for(const [groupId,auction] of selected){
   const actions=rows.get(groupId)?.actions;
   if(actions?.isConnected)actions.append(groupAuctionViewLink(groupId,auction.id));
  }
 }
 function groupAuctionViewLink(groupId,auctionId){
  const link=document.createElement('a');
  const url=whatGroupPageUrl(groupId);
  url.searchParams.set('groupAuction',auctionId);
  link.href=url.href;
  link.className='whatGroupSmallButton whatGroupViewAuctionLink';
  link.textContent='VIEW AUCTION';
  return link;
 }
 function panel(host,title,description){const x=document.createElement('section');x.className='whatGroupDashboardTile';const h=document.createElement('strong');h.textContent=title;x.append(h);if(description){const p=document.createElement('p');p.textContent=description;x.append(p);}host.append(x);return x;}
 function setWhatGroupHeading(group,next){
  document.title=group.name+' | What A Auction Event';
  $('siteBrandName').textContent=group.name;
  $('siteBrandTagline').replaceChildren('Group Auctions',document.createElement('br'),'Where members can add their items');
  $('siteLogo').src=group.logo_path
    ? db().storage.from('event-group-logos').getPublicUrl(group.logo_path).data.publicUrl
    : 'Colorful%20Auction%20Event%20Emblem.png';
  $('siteLogo').alt=group.logo_path?group.name+' logo':'What A Auction Event logo';
  $('auctionStatus').textContent=next?.status||'GROUP';
  $('auctionTitleTop').textContent=next?.title||'';
  $('nextAuctionTop').textContent=next?.auction_date
    ? new Date(next.auction_date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'})
    : 'Auction date to be announced';
 }
 function clearGroupDraftSidebar(){
  const sidebar=$('whatGroupDraftSidebar');
  openAuctionItems=null;
  $('whatEventGroupsArea').classList.remove('is-viewing-auction');
  const gallery=$('whatGroupAuctionGallery');
  gallery.hidden=true;
  gallery.replaceChildren();
  sidebar.hidden=true;
  sidebar.replaceChildren();
 }
 function groupUuid(value){
  return /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value||'');
 }
 function groupAuctionFromUrl(groupId){
  const params=new URLSearchParams(location.search);
  const value=params.get('group')===String(groupId)?params.get('groupAuction'):null;
  return groupUuid(value)?value:null;
 }
 async function showGroup(id){const viewToken=++groupViewToken;clearGroupDraftSidebar();if(!await signedIn()||viewToken!==groupViewToken)return;
  const params=new URLSearchParams(location.search);
  const auctionToView=groupAuctionFromUrl(id);
  const {data:g,error:e}=await db().from('event_groups').select('*').eq('id',id).maybeSingle();
  if(viewToken!==groupViewToken||new URLSearchParams(location.search).get('page')!=='group-page')return;
  if(e||!g){
   if(await showPublicGroupAuction(id,auctionToView,viewToken))return;
   if(viewToken===groupViewToken)say('Unable to open group. Sign in with a group account or request membership using your invitation code.');
   return;
  }
  const pageUrl=whatGroupPageUrl(g.id);
  const requestedLoad=params.get('group')===String(g.id)?params.get('loadGroupAuction'):null;
  const auctionToLoad=!auctionToView&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(requestedLoad||'')?requestedLoad:null;
  if(auctionToLoad)pageUrl.searchParams.set('loadGroupAuction',auctionToLoad);
  if(auctionToView){
   pageUrl.searchParams.set('groupAuction',auctionToView);
   const lot=params.get('groupLot');
   if(/^[a-f0-9-]{36}$/i.test(lot||''))pageUrl.searchParams.set('groupLot',lot);
  }
  if(location.pathname+location.search!==pageUrl.pathname+pageUrl.search){
    history.pushState({page:'group-page'},'',pageUrl.pathname+pageUrl.search);
  }
  setWhatGroupHeading(g,null);
  const headerShare=document.querySelector('#whatEventGroupsArea .whatGroupTitleWithSharing .whatEventShareCluster');
  configureWhatGroupShare(headerShare,g);
  const president=g.president_id===user.id;
  if(auctionToView){
   let canLoadItems=president;
   if(!president){
    const {data:membership,error}=await db().from('event_group_members').select('status,can_load_lots')
     .eq('group_id',id).eq('user_id',user.id).maybeSingle();
    if(viewToken!==groupViewToken)return;
    if(error||membership?.status!=='APPROVED'){
     if(await showPublicGroupAuction(id,auctionToView,viewToken))return;
     if(viewToken===groupViewToken)say('An approved group membership is required to open this auction.');
     return;
    }
    canLoadItems=membership.can_load_lots;
   }
   await showGroupAuctionView(g,auctionToView,canLoadItems);
   return;
  }
  activeGroup=president?g:null;$('whatGroupBuildWorkspace').hidden=true;$('whatGroupOpenBuilder').hidden=!president;const area=$('whatGroupDetails'),dash=$('whatGroupDashboard'),content=$('whatGroupDetailsContent');area.hidden=false;$('whatGroupDetailsTitle').textContent=g.name;dash.replaceChildren();content.replaceChildren();
  const landingPanel=document.createElement('section');landingPanel.className='whatGroupDashboardTile';
  const landingHeading=document.createElement('h4');landingHeading.textContent='GROUP LANDING PAGE — NEXT UPCOMING AUCTION';landingPanel.append(landingHeading);
  const landingInfo=document.createElement('p');landingInfo.id='whatGroupCurrentLanding';landingInfo.setAttribute('aria-live','polite');landingInfo.textContent='Checking upcoming auctions…';landingPanel.append(landingInfo);
  if(g.logo_path){
    const logo=document.createElement('img');
    logo.src=db().storage.from('event-group-logos').getPublicUrl(g.logo_path).data.publicUrl;
    logo.alt=g.name+' logo';
    logo.style.cssText='display:block;max-width:min(160px,100%);max-height:160px;object-fit:contain;margin-bottom:10px;';
    landingPanel.prepend(logo);
  }
  const landingShare=headerShare.cloneNode(true);
  landingShare.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  configureWhatGroupShare(landingShare,g);
  landingPanel.append(landingShare);
  content.append(landingPanel);
  const {data:nextAuction,error:nextError}=await db().rpc('event_group_next_auction',{p_group_id:id});
  if(viewToken!==groupViewToken)return;
  if(new URLSearchParams(location.search).get('group')!==String(g.id)) return;
  if(!nextError){
   setWhatGroupHeading(g,nextAuction?.[0]);
   const next=nextAuction?.[0];
   if(next?.auction_date&&['SCHEDULED','OPEN'].includes(next.status)){
    configureWhatGroupShare(headerShare,g,null,next.id);
    configureWhatGroupShare(landingShare,g,null,next.id);
   }
  }
  if(nextError)landingInfo.textContent='Unable to load upcoming auction: '+nextError.message;
  else if(nextAuction?.length){const next=nextAuction[0];landingInfo.textContent=next.title+' — '+(next.auction_date?new Date(next.auction_date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'}):'Date to be announced')+' — '+next.status;}
  else landingInfo.textContent='No upcoming scheduled group auction yet. Register a group auction and schedule it to display here.';
  let chat;
  if(president){
   const icons=document.createElement('div');
   icons.className='whatGroupDashboardIcons';
   dash.append(icons);
   let expanded=null;
   function dashboardControl(icon,label,description,activate){
    const detail=document.createElement('section');
    detail.className='whatGroupDashboardDetail';
    detail.hidden=true;
    detail.id='whatGroupDashboardControl'+icons.children.length;
    const trigger=button('',()=>{
      const opening=detail.hidden;
      if(expanded){
        expanded.detail.hidden=true;
        expanded.trigger.setAttribute('aria-expanded','false');
        expanded=null;
      }
      if(opening){
        detail.hidden=false;
        trigger.setAttribute('aria-expanded','true');
        expanded={detail,trigger};
        if(activate) void activate();
      }
    });
    trigger.className='whatGroupDashboardIcon';
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-controls',detail.id);
    const symbol=document.createElement('span');
    symbol.textContent=icon;
    symbol.setAttribute('aria-hidden','true');
    const caption=document.createElement('span');
    caption.textContent=label;
    trigger.append(symbol,caption);
    icons.append(trigger);
    if(description){
      const copy=document.createElement('p');
      copy.textContent=description;
      detail.append(copy);
    }
    dash.append(detail);
    return detail;
   }
   if(!g.logo_path){
    const logoPanel=dashboardControl('🖼️','Group logo','Choose a JPG, PNG or WebP up to 2 MB.');
    const logoInput=document.createElement('input');
    logoInput.type='file';
    logoInput.accept='image/jpeg,image/png,image/webp';
    logoInput.setAttribute('aria-label','Group logo');
    const logoStatus=document.createElement('p');
    logoStatus.setAttribute('role','status');
    const saveLogo=button('UPLOAD GROUP LOGO',async()=>{
      const file=logoInput.files?.[0];
      if(!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size>2*1024*1024){
        logoStatus.textContent='Choose a JPG, PNG or WebP image up to 2 MB.';
        return;
      }
      saveLogo.disabled=true;
      logoStatus.textContent='Uploading group logo…';
      try {
        const member=await signedIn();
        if(member?.id!==g.president_id || viewToken!==groupViewToken) return;
        const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type];
        const path=member.id+'/'+g.id+'/logo-'+crypto.randomUUID()+'.'+ext;
        const {error:uploadError}=await db().storage.from('event-group-logos').upload(path,file,{upsert:false,contentType:file.type});
        if(uploadError) throw uploadError;
        const {data:saved,error:saveError}=await db().from('event_groups').update({logo_path:path})
          .eq('id',g.id).eq('president_id',member.id).is('logo_path',null).select('id').maybeSingle();
        if(saveError) throw saveError;
        if(!saved) throw new Error('The group changed while the logo was uploading. Reopen your dashboard.');
        if(viewToken===groupViewToken){await showGroup(g.id);say('Group logo saved.');}
      } catch(error) {
        logoStatus.textContent='Could not save the group logo: '+error.message;
      } finally {
        saveLogo.disabled=false;
      }
    });
    logoPanel.append(logoInput,saveLogo,logoStatus);
   }
   const invitations=dashboardControl('👥','Members & invites','Share your invite code by WhatsApp. Approve membership requests here.');
   const invitationCode=document.createElement('p');
   invitationCode.textContent='Invite code: '+g.invite_code;
   invitations.append(invitationCode);
   const {data:members,error:me}=await db().from('event_group_members').select('user_id,status,can_load_lots').eq('group_id',id);
   if(viewToken!==groupViewToken)return;
   if(me)say('Member list: '+me.message);
   for(const m of members||[]){const line=document.createElement('div');line.className='whatGroupEntry';line.append(document.createTextNode('Member '+m.user_id.slice(0,8)+' — '+m.status+' '));if(m.status==='PENDING')line.append(button('APPROVE',async()=>{const {error:err}=await db().from('event_group_members').update({status:'APPROVED',can_load_lots:true}).eq('group_id',id).eq('user_id',m.user_id);if(err)say(err.message);else await showGroup(id);}));invitations.append(line);}
   dashboardControl('🌍','International bidding',g.international_bidding?'Enabled':'Disabled');
   const dates=dashboardControl('📅','Auction dates','Set a date when you create or edit an auction draft.');
   dates.append(button('CONTINUE TO BUILD GROUP AUCTIONS',openBuilder));
   dashboardControl('🔒','Auction access',g.auction_access==='PUBLIC'?'Public — registered bidders':'Private — approved members only');
   const share=dashboardControl('📤','Share auction');share.append(button('COPY INVITATION LINK',()=>{const link=whatGroupShareUrl(g).href;navigator.clipboard?.writeText(link).then(()=>say('Link copied.')).catch(()=>window.prompt('Copy link:',link));}));
   dashboardControl('💳','Auction fees','R200 per 30 days from launch. Payment collection is not yet connected.');
   let requestedAuction;
   const itemPanel=dashboardControl('📦','Load items',null,()=>openItems(requestedAuction));
   const itemTrigger=icons.lastElementChild;
   itemTrigger.id='whatGroupLoadItems';
   const openItems=addGroupItemLoader(dash,g,itemPanel);
   openAuctionItems=auctionId=>{
    requestedAuction=auctionId;
    if(itemPanel.hidden) itemTrigger.click();
    else void openItems(auctionId);
    requestedAuction=undefined;
    itemTrigger.scrollIntoView({block:'center',behavior:'smooth'});
   };
   chat=dashboardControl('💬','Group messages','Private messages between the President and approved members.');
  }else{
   const {data:m,error:memberError}=await db().from('event_group_members').select('status,can_load_lots').eq('group_id',id).eq('user_id',user.id).maybeSingle();
   if(viewToken!==groupViewToken)return;
   if(memberError){say('Unable to verify membership: '+memberError.message);return;}
   if(m?.status!=='APPROVED'){panel(dash,'MEMBERSHIP PENDING','The President must approve your request.');return;}
   panel(dash,'GROUP MEMBER','You are an approved member.');
   if(m.can_load_lots) openAuctionItems=addGroupItemLoader(dash,g);
  }
  chat ??= panel(dash,'💬 GROUP COMMUNICATION','Private messages between the President and approved members.');
  const thread=document.createElement('div');thread.className='whatGroupMessages';chat.append(thread);
  const input=document.createElement('textarea');input.rows=3;input.maxLength=2000;input.placeholder='Write a group message';chat.append(input);
  async function refresh(){const {data,error}=await db().from('event_group_messages').select('sender_id,body,is_announcement,created_at').eq('group_id',id).order('created_at',{ascending:true}).limit(100);thread.replaceChildren();if(error){thread.textContent=error.message;return;}for(const m of data||[]){const line=document.createElement('div');line.className='whatGroupMessage';const head=document.createElement('strong');head.textContent=(m.is_announcement?'PRESIDENT ANNOUNCEMENT — ':'')+(m.sender_id===user.id?'YOU':'MEMBER')+' · '+new Date(m.created_at).toLocaleString();const body=document.createElement('p');body.textContent=m.body;line.append(head,body);thread.append(line);}if(!data?.length)thread.textContent='No messages yet.';}
  async function send(announcement){const body=input.value.trim();if(!body)return say('Write a message first.');const {error}=await db().from('event_group_messages').insert({group_id:id,sender_id:user.id,body,is_announcement:announcement});if(error)say(error.message);else{input.value='';await refresh();}}
  chat.append(button('SEND MESSAGE',()=>send(false)));if(president)chat.append(button('POST PRESIDENT ANNOUNCEMENT',()=>send(true)));chat.append(button('REFRESH MESSAGES',refresh));
  if(auctionToLoad&&openAuctionItems)void openAuctionItems(auctionToLoad);
  else{
   if(auctionToLoad)say('Ask the Group President for permission to load items.');
   area.scrollIntoView({block:'start',behavior:'smooth'});
  }
  await refresh();
 }
 async function showPublicGroupAuction(groupId,auctionId,viewToken){
  const {data,error}=await db().rpc('event_public_auction_gallery',{group_uuid:groupId,auction_uuid:auctionId});
  if(viewToken!==groupViewToken||error||!data?.group||!data?.auction)return false;
  activeGroup=null;
  say('');
  setWhatGroupHeading(data.group,null);
  await showGroupAuctionView(data.group,data.auction.id,false,data);
  return true;
 }
 async function showGroupAuctionView(group,auctionId,canLoadItems,publicGallery=null){
  const groupId=group.id;
  const viewToken=groupViewToken;
  const gallery=$('whatGroupAuctionGallery');
  const view=document.createElement('div');
  view.tabIndex=-1;
  const header=document.createElement('header');
  header.className='whatGroupGalleryHeader';
  const summary=document.createElement('div');
  const heading=document.createElement('h2');
  heading.textContent=group.name;
  const details=document.createElement('p');
  details.textContent='Loading auction…';
  summary.append(heading,details);
  const back=document.createElement('a');
  back.className='whatGroupSmallButton whatGroupViewAuctionLink';
  back.href=whatGroupPageUrl(publicGallery?null:groupId).href;
  back.textContent=publicGallery?'BACK TO GROUP AUCTIONS':'BACK TO GROUP';
  if(publicGallery){
   const requirements=document.createElement('p');
   requirements.textContent='Register to bid. Bidding up to R2,000 in total is free.';
   summary.append(requirements);
  }
  const actions=document.createElement('div');
  actions.className='whatGroupGalleryActions';
  actions.append(back);
  header.append(summary,actions);
  view.append(header);
  gallery.replaceChildren(view);
  gallery.hidden=false;
  $('whatEventGroupsArea').classList.add('is-viewing-auction');
  const {data:auction,error}=publicGallery?{data:publicGallery.auction}:await db().from('event_group_auctions')
   .select('title,auction_number,auction_date,scheduled_close_at,status').eq('group_id',groupId).eq('id',auctionId).maybeSingle();
  if(viewToken!==groupViewToken||!view.isConnected)return;
  if(error||!auction)details.textContent='This auction could not be opened.';
  else{
   heading.textContent=auction.title;
   const acceptingItems=['DRAFT','SCHEDULED'].includes(auction.status);
   const canAdd=canLoadItems&&acceptingItems;
   const joinRequest=group.auction_access==='PUBLIC'&&['SCHEDULED','OPEN'].includes(auction.status)
    ?addAuctionJoinRequest(actions,groupId,auctionId):null;
   const mobileAdd=acceptingItems?addGroupMobileItemAction(actions,groupId,auctionId,canAdd,publicGallery?joinRequest:null):null;
   setWhatGroupHeading(group,auction);
   if(group.auction_access==='PUBLIC'&&auction.auction_date&&['SCHEDULED','OPEN'].includes(auction.status)){
    const share=document.querySelector('#whatEventGroupsArea .whatGroupTitleWithSharing .whatEventShareCluster');
    configureWhatGroupShare(share,group,null,auctionId);
    if(share){
     const galleryShare=share.cloneNode(true);
     galleryShare.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
     configureWhatGroupShare(galleryShare,group,null,auctionId);
     actions.append(galleryShare);
    }
   }
   const date=auction.auction_date
    ? new Date(auction.auction_date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'})
    : 'Date to be announced';
   const close=groupAuctionCloseLabel(auction);
   details.textContent=[date,close,auction.status].filter(Boolean).join(' · ');
   const items=document.createElement('div');
   items.className='whatGroupDraftPreview';
   view.append(items);
   void showGroupItemCards(items,groupId,auctionId,null,group,canAdd,null,publicGallery?.items,mobileAdd);
  }
  view.focus({preventScroll:true});
  view.scrollIntoView({block:'start'});
 }
 function addAuctionJoinRequest(actions,groupId,auctionId){
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  feedback.hidden=true;
  function report(message){
   feedback.textContent=message;
   feedback.hidden=!message;
  }
  let finished=false;
  const request=button('REQUEST TO JOIN GROUP',async()=>{
   request.disabled=true;
   report('');
   try{
    const {data:auth}=await db().auth.getUser();
    if(!auth?.user||auth.user.is_anonymous){
     report('Sign in, then click Request to Join Group again.');
     $('whatGroupSignInOpen').click();
     return;
    }
    if(!auth.user.email_confirmed_at){report('Confirm your email address before requesting membership.');return;}
    const {data,error}=await db().rpc('event_group_request_join_from_auction',{group_uuid:groupId,auction_uuid:auctionId});
    if(!actions.isConnected)return;
    if(error){report('Could not send the request. Try again.');return;}
    const messages={
     PENDING:'Group membership request sent. Approval is pending.',
     APPROVED:'You are already an approved group member.',
     PRESIDENT:'You already have access to this auction group.',
     REJECTED:'Your request to join this auction group was declined.',
     CONFIRM_EMAIL:'Confirm your email address before requesting membership.',
     NOT_AVAILABLE:'This auction no longer accepts requests from this page.'
    };
    report(messages[data]||'Could not send the request. Try again.');
    if(['PENDING','APPROVED','PRESIDENT','REJECTED'].includes(data))finished=true;
    if(data==='PENDING')request.textContent='REQUEST PENDING';
   }catch{
    report('Could not send the request. Try again.');
   }finally{
    request.disabled=finished;
   }
  });
  actions.append(request,feedback);
  return request;
 }
 function groupAddItemUrl(groupId,auctionId){
  const url=whatGroupPageUrl(groupId);
  url.searchParams.set('loadGroupAuction',auctionId);
  return url;
 }
 function addGroupMobileItemAction(actions,groupId,auctionId,canAdd,joinRequest){
  const row=document.createElement('div');
  row.className='whatGroupMobileAdd';
  let mobileAdd=null;
  if(canAdd){
   const link=document.createElement('a');
   link.className='whatGroupSmallButton';
   link.href=groupAddItemUrl(groupId,auctionId).href;
   link.textContent='ADD YOUR ITEM';
   row.append(link);
  }else{
   const notice=document.createElement('p');
   notice.hidden=true;
   notice.setAttribute('role','status');
   const add=button('ADD YOUR ITEM',()=>{
    notice.textContent=joinRequest
     ?'To sell, request to join the group and wait for approval before loading an item.'
     :'Ask the Group President for permission to load items.';
    notice.hidden=false;
    if(joinRequest&&!joinRequest.disabled)joinRequest.focus();
   });
   row.append(add,notice);
   mobileAdd=()=>{
    add.click();
    row.scrollIntoView({block:'center'});
   };
  }
  actions.append(row);
  return mobileAdd;
 }
 async function loadGroupAuctionItems(groupId,auctionId){
  const {data,error}=await db().from('event_group_lots')
   .select('id,title,starting_bid,photo_path,photo_2_path,description,item_condition,pickup_point,status')
   .eq('group_id',groupId).eq('auction_id',auctionId).order('created_at').order('id');
  if(error)throw error;
  return data||[];
 }
 function addGroupBidAccessPrompt(strip,controls,enterBid=null,maxControl=null){
  const feedback=document.createElement('div');
  feedback.className='whatGroupBidAccessMessage';
  feedback.hidden=true;
  const message=document.createElement('span');
  message.setAttribute('role','status');
  const register=document.createElement('a');
  register.href=new URL('/?page=register',location.origin).href;
  register.textContent='Register or sign in';
  register.hidden=true;
  feedback.append(message,document.createTextNode(' '),register);
  strip.append(feedback);
  let checking=false;
  async function explain(event){
   const control=event.currentTarget;
   if(checking)return;
   checking=true;
   feedback.hidden=false;
   register.hidden=true;
   message.textContent='Checking bidder registration…';
   try{
    const status=await groupBidderRegistrationStatus();
    if(!strip.isConnected)return;
    const maxViewOnly=status==='CAPACITY_REACHED'&&control===maxControl;
    if(enterBid&&(status==='ELIGIBLE_FOR_REVIEW'||maxViewOnly)){
     feedback.hidden=true;
     enterBid(control,maxViewOnly);
     return;
    }
    const notices={
     ELIGIBLE_FOR_REVIEW:'Your bidder checks passed. This auction isn’t accepting bids yet.',
     CONFIRM_EMAIL:'Confirm your registered email address before bidding.',
     REGISTER:'Register before placing a pre-bid or setting a max bid. Bidding up to R2,000 in total is free.',
     AUCTION_SIGN_IN:'Sign in to What A Auction Event with your registered bidder email.',
     ACCOUNT_MISMATCH:'Use the same confirmed email for your auction and bidder accounts.',
     PAYMENT_HOLD:'Your bidder account has a payment hold or outstanding fees.',
     BANK_OWNERSHIP_REQUIRED:'Confirm ownership of your registered bank account in My Account.',
     CAPACITY_REACHED:'You have reached your current bidding limit.',
     INTERNATIONAL_REVIEW:'Your account needs an international bidding check.'
    };
    message.textContent=notices[status]||'Could not check your bidder account. Try again.';
    register.textContent=status==='AUCTION_SIGN_IN'?'Sign in to What A Auction Event':'Register or sign in';
    register.hidden=!['REGISTER','AUCTION_SIGN_IN'].includes(status);
    register.onclick=status==='AUCTION_SIGN_IN'?event=>{
     event.preventDefault();
     $('whatGroupSignInOpen').click();
    }:null;
   }catch{
    message.textContent='Could not check your bidder account. Try again.';
   }finally{
    checking=false;
   }
  }
  controls.forEach(control=>control.addEventListener('click',explain));
 }
 async function refreshGroupPrebidMarket(auctionId){
  try {
   const {data,error}=await db().rpc('event_group_prebid_prices',{auction_uuid:auctionId});
   if(!error&&data)return data;
  }catch{}
  return {accepting:false,phase:'CLOSED',prices:{}};
 }
 function openGroupBidForm(lot,mode,minimum,suggested,onSaved,viewOnly=false){
  const isMax=mode==='MAX';
  const isLive=mode==='LIVE';
  const modal=document.createElement('dialog');
  modal.className='whatGroupItemPopup';
  const action=isMax?(viewOnly?'Your max bid':'Set max bid'):isLive?'Place live bid':'Place pre-bid';
  modal.setAttribute('aria-label',action);
  const heading=document.createElement('h3');
  heading.textContent=action+' — '+lot.title;
  const form=document.createElement('form');
  const label=document.createElement('label');
  label.textContent=isMax?'Private maximum in rand':'Bid amount in rand';
  const input=document.createElement('input');
  input.type='number';
  input.min=String(minimum);
  input.step='0.01';
  input.required=true;
  input.value=suggested||String(minimum);
  label.append(input);
  const explanation=document.createElement('p');
  explanation.textContent=isMax?'Your maximum is private. Automatic bids increase by R50 up to that amount.':'Bids increase by R50 from the starting bid or current bid.';
  const savedLimit=document.createElement('p');
  savedLimit.setAttribute('role','status');
  const currency=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  const send=document.createElement('button');
  send.type='submit';
  send.className='whatGroupSmallButton';
  send.textContent=isMax?'SAVE MAX BID':isLive?'CONFIRM LIVE BID':'CONFIRM PRE-BID';
  const close=button('CLOSE',()=>modal.close());
  if(!viewOnly)form.append(label);
  form.append(explanation);
  if(isMax)form.append(savedLimit);
  form.append(feedback);
  if(!viewOnly)form.append(send);
  form.append(close);
  modal.append(heading,form);
  $('whatEventGroupsArea').append(modal);
  modal.addEventListener('close',()=>modal.remove(),{once:true});
  modal.addEventListener('cancel',event=>{if(send.disabled&&close.disabled)event.preventDefault();});
  let request=null;
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(send.disabled||viewOnly)return;
   const amount=request?.amount||input.value.trim();
   if(!/^\d{1,12}(?:\.\d{1,2})?$/.test(amount)||Number(amount)<minimum){
    feedback.textContent='Enter an amount of at least '+minimum+' rand.';
    return;
   }
   request??={id:crypto.randomUUID(),amount};
   input.readOnly=send.disabled=close.disabled=true;
   feedback.textContent='Submitting…';
   let saved=false;
   try{
    const {bidderToken,auctionToken}=await groupBidderSessions();
    if(!bidderToken||!auctionToken){
     feedback.textContent='Sign in again before submitting.';
     return;
    }
    const response=await fetch(SUPABASE_URL+'/functions/v1/group-submit-prebid',{
     method:'POST',
     headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:'Bearer '+auctionToken,
       'x-clivia-session':bidderToken,'Content-Type':'application/json'},
     body:JSON.stringify({lotId:lot.id,requestId:request.id,mode,amount:request.amount})
    });
    const {status,capacity_refresh_pending:capacityRefreshPending}=await response.json();
    const notices={
     BID_STEP:'The next valid bid is at least R50 above the current bid. Check the price and try again.',
     OWN_ITEM:'You cannot bid on your own item.',
     PREBID_CLOSED:'This item is no longer accepting pre-bids.',
     BID_PHASE_CLOSED:'This auction has changed phase. Close this form and reopen the item before bidding again.',
     CAPACITY_REACHED:'This bid exceeds your remaining bidding limit.',
     PAYMENT_HOLD:'Your bidder account has a payment hold or outstanding fees.',
     BANK_OWNERSHIP_REQUIRED:'Confirm ownership of your registered bank account in My Account.',
     ACCOUNT_MISMATCH:'Use the same confirmed email for both auction and bidder sign-ins.',
     MAXIMUM_MUST_INCREASE:'Your new maximum must be higher than your saved maximum.',
     SCHEDULE_CHANGED:'The auction time changed. Reopen the auction before you try again.'
    };
    if(status==='ACCEPTED'){
     saved=true;
     const confirmation=isMax?'Max bid saved.':isLive?'Live bid saved.':'Pre-bid saved.';
     feedback.textContent=capacityRefreshPending?confirmation+' Available bidding limits are still updating.':confirmation;
     if(isMax)savedLimit.textContent='Your saved max bid: '+currency.format(request.amount);
     void onSaved();
    }else if(status==='RETRY_SAME_REQUEST'||!status||response.status>=500){
     feedback.textContent='The server hasn’t confirmed the result. Retry this same amount.';
    }else{
     request=null;
     feedback.textContent=notices[status]||'The bid was not accepted. Check your account or try again.';
    }
   }catch{
    feedback.textContent='The server hasn’t confirmed the result. Retry this same amount.';
   }finally{
    send.disabled=saved;
    close.disabled=false;
    input.readOnly=Boolean(request);
   }
  });
  modal.showModal();
  if(!isMax){input.focus();return;}
  savedLimit.textContent='Checking your saved max bid…';
  input.readOnly=send.disabled=true;
  close.focus();
  void (async()=>{
   try{
    const {data,error}=await db().rpc('event_group_my_saved_max',{lot_uuid:lot.id});
    if(!modal.open)return;
    if(error)throw error;
    const saved=data===null?null:Number(data);
    if(saved!==null&&(!Number.isFinite(saved)||saved<=0))throw new Error('Invalid saved max bid');
    savedLimit.textContent=saved===null?'You haven’t set a max bid for this item.':'Your saved max bid: '+currency.format(saved);
    if(viewOnly){feedback.textContent='Your available bidding limit is fully committed.';return;}
    if(saved!==null)minimum=Math.max(minimum,Number((saved+50).toFixed(2)));
    input.min=String(minimum);
    if(Number(input.value)<minimum)input.value=String(minimum);
    send.disabled=input.readOnly=false;
    input.focus();
   }catch{
    if(modal.open)savedLimit.textContent='Could not load your saved max bid. Close this form and try again.';
   }
  })();
 }
 async function showGroupItemCards(preview,groupId,auctionId,auctionLabel,galleryGroup=null,canAdd=false,refreshItems=null,publicItems,mobileAdd=null){
  const heading=document.createElement('h4');
  heading.textContent=auctionLabel?'Items · '+auctionLabel:'Auction items';
  const feedback=document.createElement('p');
  feedback.textContent='Loading items…';
  preview.append(heading,feedback);
  let lots;
  try {
   lots=publicItems??await loadGroupAuctionItems(groupId,auctionId);
  } catch {
   feedback.textContent='Could not load items. Reopen the auction to try again.';
   return;
  }
  if(!preview.isConnected)return;
  if(!lots.length&&!canAdd&&!mobileAdd){feedback.textContent='No items yet.';return;}
  feedback.remove();
  const market=galleryGroup?await refreshGroupPrebidMarket(auctionId):{accepting:false,phase:'CLOSED',prices:{}};
  if(!preview.isConnected)return;
  if(galleryGroup&&market.accepting){
   const serverTime=Date.parse(market.server_time);
   const reference=Number.isFinite(serverTime)?serverTime:Date.now();
   const deadlines=market.phase==='PREBID'?[market.starts_at]:[market.closes_at,...Object.values(market.hot_closes||{})];
   const remaining=Math.min(...deadlines.map(value=>Date.parse(value)-reference).filter(value=>value>=0));
   if(Number.isFinite(remaining)&&remaining>=0){
    setTimeout(()=>{
     if(!preview.isConnected)return;
     preview.replaceChildren();
     void showGroupItemCards(preview,groupId,auctionId,auctionLabel,galleryGroup,canAdd,refreshItems,publicItems,mobileAdd);
    },Math.min(2147483000,remaining+500));
   }
  }
  const cards=document.createElement('div');
  cards.className='whatGroupDraftCards';
  const photos=new Map();
  const currency=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
  for(const [index,lot] of lots.entries()){
   const card=document.createElement(galleryGroup?'article':'div');
   card.className='whatGroupDraftCard';
   const name=document.createElement('b');
   name.textContent=lot.title;
   const price=document.createElement('span');
   price.textContent='Starting bid: '+currency.format(lot.starting_bid);
   const thumbnail=lot.photo_path||lot.photo_2_path;
   let photoTarget=card;
   if(galleryGroup){
    const number=document.createElement('span');
    number.className='whatGroupGalleryNumber';
    number.textContent='LOT-'+String(index+1).padStart(3,'0')+(lot.status==='DRAFT'?' · DRAFT':'');
    const frame=button('',()=>openGroupItemPopup(lot));
    frame.className='whatGroupGalleryPhoto';
    frame.setAttribute('aria-label','View photos and details for '+lot.title);
    const fallback=document.createElement('span');
    fallback.textContent=thumbnail?'Photo unavailable':'No photo';
    frame.append(fallback);
    photoTarget=frame;

    const bidStrip=document.createElement('div');
    bidStrip.className='whatGroupGalleryBidStrip';
    const bid=document.createElement('button');
    bid.type='button';
    const acceptingPrebids=lot.status==='PUBLISHED'&&market.accepting===true&&market.phase==='PREBID';
    const marketTime=Date.parse(market.server_time);
    const lotClose=Date.parse(market.hot_closes?.[lot.id]||market.closes_at);
    const acceptingLive=lot.status==='PUBLISHED'&&market.accepting===true&&market.phase==='LIVE'
     &&lotClose>(Number.isFinite(marketTime)?marketTime:Date.now());
    const acceptingMax=acceptingPrebids||acceptingLive;
    bid.disabled=!acceptingLive;
    bid.className='whatGroupGalleryBidButton';
    bid.textContent='BID';
    const preBid=document.createElement('button');
    preBid.type='button';
    preBid.disabled=lot.status!=='PUBLISHED'||acceptingLive;
    preBid.className='whatGroupGalleryPreBidButton';
    if(acceptingPrebids)preBid.dataset.acceptsBids='true';
    preBid.textContent='PRE-BID';
    const maxBid=document.createElement('div');
    maxBid.className='whatGroupGalleryMax';
    const maxLabel=document.createElement('span');
    maxLabel.textContent='MAX BID';
    const amount=document.createElement('input');
    amount.type='number';
    amount.disabled=lot.status!=='PUBLISHED';
    amount.readOnly=!acceptingMax;
    amount.placeholder='R MAX';
    amount.setAttribute('aria-label','Maximum bid in rand');
    if(lot.status==='PUBLISHED')amount.addEventListener('keydown',event=>{if(event.key==='Enter')setMax.click();});
    const setMax=document.createElement('button');
    setMax.type='button';
    setMax.disabled=lot.status!=='PUBLISHED';
    setMax.textContent='SET';
    maxBid.append(maxLabel,amount,setMax);
    bidStrip.append(bid,preBid,maxBid);
    let current=market.prices?.[lot.id]??null;
    const currentPrice=document.createElement('p');
    function showCurrentBid(){
     currentPrice.hidden=current===null;
     currentPrice.textContent=current===null?'':'Current bid: '+currency.format(current);
    }
    showCurrentBid();
    if(lot.status==='PUBLISHED'){
     const controls=acceptingLive?[bid,setMax]:acceptingPrebids?[preBid,setMax]:[preBid,amount,setMax];
     const enter=acceptingMax?(control,viewOnly)=>{
      const mode=control===setMax?'MAX':control===bid?'LIVE':'PREBID';
      const minimum=Number(current===null?lot.starting_bid:(Number(current)+50).toFixed(2));
      openGroupBidForm(lot,mode,minimum,mode==='MAX'?amount.value.trim():'',async()=>{
       const updated=await refreshGroupPrebidMarket(auctionId);
       current=updated.prices?.[lot.id]??null;
       showCurrentBid();
       showHotBid(updated);
      },viewOnly);
     }:null;
     addGroupBidAccessPrompt(bidStrip,controls,enter,setMax);
    }

    const details=document.createElement('div');
    details.className='whatGroupGalleryDetails';
    price.className='whatGroupGalleryPrice';
    const hotBid=document.createElement('p');
    hotBid.className='whatGroupHotBid';
    function showHotBid(state){
     const extended=Date.parse(state.hot_closes?.[lot.id]);
     const now=Date.parse(state.server_time);
     const active=state.phase==='LIVE'&&extended>(Number.isFinite(now)?now:Date.now());
     hotBid.hidden=!active;
     hotBid.textContent=active?'HOT BIDDING · Closes '+new Date(extended).toLocaleTimeString('en-ZA',{
      hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'Africa/Johannesburg'
     })+' SAST':'';
    }
    showHotBid(market);
    details.append(hotBid,price,currentPrice,name);
    for(const value of [lot.description,lot.item_condition&&'Condition: '+lot.item_condition]){
     if(!value)continue;
     const line=document.createElement('p');
     line.textContent=value;
     if(value===lot.description&&lot.status==='PUBLISHED')line.setAttribute('data-wa-public-description','');
     details.append(line);
    }

    const pickup=document.createElement('p');
    pickup.textContent='Pick-up town: '+(lot.pickup_point||'To be arranged');
    const contactNote=document.createElement('p');
    contactNote.textContent='The seller will contact the highest bidder after the auction.';
    details.append(pickup,contactNote);

    const sellerStats=document.createElement('dl');
    sellerStats.className='whatGroupSellerStats';
    for(const [icon,label] of [['🏆','Successful Deals'],['😊','Happy Buyers']]){
     const stat=document.createElement('div');
     const term=document.createElement('dt');
     const symbol=document.createElement('span');
     symbol.textContent=icon+' ';
     symbol.setAttribute('aria-hidden','true');
     term.append(symbol,label+':');
     const value=document.createElement('dd');
     value.textContent='—';
     value.setAttribute('aria-label','Statistics unavailable');
     value.title='Statistics unavailable';
     stat.append(term,value);
     sellerStats.append(stat);
    }
    details.append(sellerStats);

    const share=$('whatEventGroupsArea').querySelector('.whatGroupTitleWithSharing .whatEventShareCluster').cloneNode(true);
    share.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    const url=whatGroupPageUrl(groupId);
    url.searchParams.set('groupAuction',auctionId);
    url.searchParams.set('groupLot',lot.id);
    const title=lot.title+' — '+galleryGroup.name;
    const text=title+'\nStarting bid: '+currency.format(lot.starting_bid)
     +(lot.pickup_point?'\nCollection: '+lot.pickup_point:'');
    const loadPhoto=thumbnail?async()=>{
      const {data}=await db().storage.from('event-group-lot-photos').createSignedUrl(thumbnail,300);
      if(!data?.signedUrl)return null;
      const response=await fetch(data.signedUrl);
      return response.ok?response.blob():null;
    }:null;
    const facebookUrl=galleryGroup.auction_access==='PUBLIC'&&lot.status==='PUBLISHED'&&lotFacebookPreviewPages.has(lot.id)
     ? new URL('/lot-share-'+lot.id+'.html',location.origin).href
     : url.href;
    configureWhatGroupShare(share,galleryGroup,{name:title,text,url:url.href,loadPhoto,facebookUrl});
    share.hidden=lot.status!=='PUBLISHED';
    share.querySelector('.whatEventShareCaption').textContent='INVITE FRIENDS AND PARTNERS';
    const brandPaths={
     WhatsApp:'M12 2a10 10 0 0 0-8.8 14.7L2 22l5.4-1.2A10 10 0 1 0 12 2Zm0 2a8 8 0 1 1-4 14.9l-.4-.2-2.9.6.7-2.8-.2-.4A8 8 0 0 1 12 4Zm-3.1 3.3c-.5 0-1 .3-1.4.8-1.6 2 1 5.8 3.5 7.2 2.4 1.3 4.7 1.2 5.3-.4l.2-.8c.1-.3-.1-.5-.4-.6l-2-1c-.3-.1-.5 0-.7.2l-.8 1c-.2.2-.4.2-.6.1-1.2-.5-2.2-1.4-2.9-2.6-.2-.3-.1-.4.1-.6l.5-.6c.2-.2.2-.4.1-.6l-.8-1.9c-.1-.2-.3-.3-.6-.3Z',
     Facebook:'M14 22v-9h3l.5-4H14V6.6c0-1.1.3-1.8 1.8-1.8H18V1.3C17.6 1.2 16.5 1 15 1c-3 0-5 1.8-5 5.2V9H7v4h3v9Z'
    };
    for(const [platform,pathData] of Object.entries(brandPaths)){
     const anchor=share.querySelector('.whatShare'+platform);
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox','0 0 24 24');
     svg.setAttribute('aria-hidden','true');
     const path=document.createElementNS(svg.namespaceURI,'path');
     path.setAttribute('d',pathData);
     path.setAttribute('fill','white');
     svg.append(path);
     anchor.replaceChildren(svg);
    }
    share.setAttribute('aria-label','Share '+lot.title);
    card.append(number,frame,bidStrip,details,share);
   }else{
    card.append(name,price);
    const state=document.createElement('span');
    state.textContent=lot.status==='PUBLISHED'?'Published':'Draft';
    card.append(state);
    if(lot.status==='DRAFT'){
     addDraftTownEditor(card,lot,groupId,auctionId);
     if(activeGroup?.id===groupId&&refreshItems)addGroupItemPublishButton(card,lot,refreshItems);
    }else {
     const town=document.createElement('span');
     town.textContent='Pick-up town: '+lot.pickup_point;
     card.append(town);
    }
   }
   if(thumbnail)photos.set(thumbnail,photoTarget);
   cards.append(card);
  }
  if(canAdd||mobileAdd)appendGroupAddItemCards(cards,galleryGroup,auctionId,lots.length,mobileAdd);
  preview.append(cards);
  if(galleryGroup){
   const lotId=new URLSearchParams(location.search).get('groupLot');
   const linkedLot=lots.find(lot=>lot.id===lotId);
   if(linkedLot&&!preview.dataset.linkedItemOpened){
    preview.dataset.linkedItemOpened='true';
    void openGroupItemPopup(linkedLot);
   }
  }
  if(!photos.size)return;
  try {
   const {data}=await db().storage.from('event-group-lot-photos').createSignedUrls([...photos.keys()],300);
   if(!preview.isConnected)return;
   for(const photo of data||[]){
    const card=photos.get(photo.path);
    if(!card||!photo.signedUrl)continue;
    const img=document.createElement('img');
    img.alt='';
    img.addEventListener('error',()=>img.remove(),{once:true});
    if(galleryGroup){
     img.loading='lazy';
     img.addEventListener('load',()=>{card.querySelector('span').hidden=true;},{once:true});
    }
    img.src=photo.signedUrl;
    card.prepend(img);
   }
  } catch {
   // Item names and prices remain visible if photos cannot be loaded.
  }
 }
 function addGroupItemPublishButton(card,lot,refreshItems){
  const feedback=document.createElement('p');
  feedback.className='whatGroupTownResult';
  feedback.setAttribute('role','status');
  const publish=button('PUBLISH ITEM',async()=>{
   if(!lot.pickup_point){
    feedback.textContent='Save the pick-up town before publishing.';
    return;
   }
   const audience=activeGroup?.auction_access==='PUBLIC'?'anyone viewing this public auction':'approved group members';
   if(!window.confirm('Publish this item for '+audience+' to view?'))return;
   publish.disabled=true;
   feedback.textContent='Publishing…';
   try{
    const {data,error}=await db().rpc('event_group_publish_item',{lot_uuid:lot.id});
    if(!card.isConnected)return;
    if(error||data!==true){
     feedback.textContent='Could not publish. Check that the auction is scheduled and the town is saved.';
     return;
    }
    say('Item published.');
    refreshItems();
   }catch{
    feedback.textContent='Could not publish. Try again.';
   }finally{
    publish.disabled=false;
   }
  });
  card.append(publish,feedback);
 }
 function addDraftTownEditor(card,lot,groupId,auctionId){
  const town=document.createElement('span');
  function showTown(){town.textContent='Pick-up town: '+(lot.pickup_point||'To be arranged');}
  showTown();
  const form=document.createElement('form');
  form.className='whatGroupTownEditor';
  form.hidden=true;
  const input=document.createElement('input');
  input.type='text';
  input.maxLength=120;
  input.required=true;
  input.setAttribute('aria-label','Pick-up town for '+lot.title);
  const feedback=document.createElement('p');
  feedback.className='whatGroupTownResult';
  feedback.setAttribute('role','status');
  const edit=button('EDIT TOWN',()=>{
   input.value=lot.pickup_point||'';
   feedback.textContent='';
   edit.hidden=true;
   form.hidden=false;
   input.focus();
  });
  function close(){
   form.hidden=true;
   edit.hidden=false;
   edit.focus();
  }
  const save=document.createElement('button');
  save.type='submit';
  save.className='whatGroupSmallButton';
  save.textContent='SAVE TOWN';
  const cancel=button('CANCEL',close);
  form.append(input,save,cancel);
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(save.disabled)return;
   const pickupPoint=input.value.trim();
   if(!pickupPoint){feedback.textContent='Enter the collection town.';input.focus();return;}
   save.disabled=cancel.disabled=input.disabled=true;
   feedback.textContent='Saving…';
   try{
    const {data,error}=await db().from('event_group_lots').update({pickup_point:pickupPoint})
     .eq('id',lot.id).eq('group_id',groupId).eq('auction_id',auctionId).select('pickup_point').maybeSingle();
    if(!card.isConnected)return;
    if(error||!data){feedback.textContent='Could not save. Check that the auction still accepts edits.';return;}
    lot.pickup_point=data.pickup_point;
    showTown();
    close();
    feedback.textContent='Town saved.';
    if(activeGroup?.id===groupId&&!$('whatGroupBuildWorkspace').hidden)void renderAuctionSlots();
   }catch{
    feedback.textContent='Could not save the town. Try again.';
   }finally{
    save.disabled=cancel.disabled=input.disabled=false;
   }
  });
  card.append(town,edit,form,feedback);
 }
 function appendGroupAddItemCards(cards,group,auctionId,itemCount,mobileAdd=null){
  const url=groupAddItemUrl(group.id,auctionId);
  const image="/mix%20auction%20lot%20.png";
  for(let index=0;index<4-itemCount%4;index++){
   const link=document.createElement(mobileAdd?'button':'a');
   link.className='whatGroupAddItem';
   if(mobileAdd){
    link.type='button';
    link.classList.add('is-mobile-only');
    link.addEventListener('click',mobileAdd);
   }else link.href=url.href;
   if(index>=2-itemCount%2)link.classList.add('is-extra-medium');
   if(index>0)link.classList.add('is-extra-narrow');
   const background=document.createElement('img');
   background.src=image;
   background.alt='';
   background.loading='lazy';
   background.addEventListener('error',()=>background.remove(),{once:true});
   const caption=document.createElement('span');
   caption.textContent='ADD YOUR ITEM';
   link.append(background,caption);
   cards.append(link);
  }
 }
 function addGroupItemLoader(host,group,detail=null){
  const tile=detail||panel(host,'LOAD ITEMS');
  const form=document.createElement('form');
  form.hidden=true;
  form.className='whatGroupFormGrid';
  form.innerHTML=`
    <label>Auction<select name="auction" required></select></label>
    <label>Item name<input name="title" required maxlength="140"></label>
    <label>Item description<textarea name="description" maxlength="2000" rows="3"></textarea></label>
    <label>Item condition<input name="condition" maxlength="100"></label>
    <label>Pick-up town<input name="pickupPoint" maxlength="120" placeholder="Enter town" required></label>
    <label>Starting bid (R)<input name="price" type="number" min="300" step="0.01" required></label>
    <label>Photo 1 (optional, up to 2 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <label>Photo 2 (optional, up to 2 MB)<input name="photo2" type="file" accept="image/jpeg,image/png,image/webp"></label>
    <button type="submit" class="whatGroupSmallButton">SAVE ITEM AS DRAFT</button>
  `;
  const status=document.createElement('p');
  status.setAttribute('role','status');
  const option=form.elements.namedItem('auction');
  const submit=form.querySelector('button[type="submit"]');
  const draftArea=$('whatGroupDraftSidebar');
  const loaderViewToken=groupViewToken;
  function refreshDraftItems(){
   if(loaderViewToken!==groupViewToken||!tile.isConnected||!option.value)return;
   const preview=document.createElement('div');
   preview.className='whatGroupDraftPreview';
   draftArea.replaceChildren(preview,groupAuctionViewLink(group.id,option.value));
   draftArea.hidden=false;
   void showGroupItemCards(preview,group.id,option.value,option.selectedOptions[0]?.textContent,null,false,refreshDraftItems);
  }
  option.addEventListener('change',refreshDraftItems);
  let attempt=null;
  async function openItems(auctionId){
    if(!form.hidden&&(!auctionId||Array.from(option.options).some(entry=>entry.value===auctionId))){
      if(auctionId&&!submit.disabled){
        option.value=auctionId;
        refreshDraftItems();
      }
      option.focus();
      return;
    }
    const {data,error}=await db().from('event_group_auctions').select('id,title,auction_number')
      .eq('group_id',group.id).in('status',['DRAFT','SCHEDULED']).order('auction_number');
    if(!tile.isConnected)return;
    if(error){status.textContent='Could not load auctions: '+error.message;return;}
    if(!data?.length){status.textContent='No auction is ready for items yet. The President must create an auction first.';return;}
    if(auctionId&&!data.some(a=>a.id===auctionId)){
      status.textContent='This auction is no longer accepting items.';
      return;
    }
    const selected=auctionId||option.value;
    option.replaceChildren(...data.map(a=>new Option('Auction '+a.auction_number+' — '+a.title,a.id)));
    if(data.some(a=>a.id===selected)) option.value=selected;
    form.hidden=false;
    status.textContent='Saved items are drafts.';
    refreshDraftItems();
    option.focus();
  }
  if(!detail){
    const open=button('LOAD ITEMS',()=>openItems());
    open.id='whatGroupLoadItems';
    tile.append(open);
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(submit.disabled)return;
    const fields=form.elements;
    const auctionId=option.value;
    const title=fields.namedItem('title').value.trim();
    const description=fields.namedItem('description').value.trim();
    const condition=fields.namedItem('condition').value.trim()||'Not specified';
    const pickupPoint=fields.namedItem('pickupPoint').value.trim();
    if(!pickupPoint){status.textContent='Enter the pick-up town.';return;}
    const price=Number(fields.namedItem('price').value);
    const files=['photo','photo2'].map(field=>fields.namedItem(field).files[0]);
    const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    if(!auctionId||!title||!Number.isFinite(price)||price<300){status.textContent='Choose an auction, enter an item name and enter a starting bid of at least R300.';return;}
    if(files.some(file=>file&&(!extensions[file.type]||file.size>2*1024*1024))){status.textContent='Each photo must be a JPG, PNG or WebP up to 2 MB.';return;}
    submit.disabled=true;
    option.disabled=true;
    status.textContent='Saving your item…';
    try {
      const member=await signedIn();
      if(!member||!tile.isConnected)return;
      const key=JSON.stringify([member.id,auctionId,title,description,condition,pickupPoint,price]);
      if(attempt?.key!==key||files.some((file,index)=>attempt.files[index]!==file)){
        attempt={key,files,id:crypto.randomUUID(),paths:[null,null]};
      }
      const pending=attempt;
      for(const [index,file] of files.entries()){
        if(!file||pending.paths[index])continue;
        const filename=pending.id+(index===1?'-2':'')+'.'+extensions[file.type];
        const path=[group.id,auctionId,member.id,filename].join('/');
        const {error}=await db().storage.from('event-group-lot-photos').upload(path,file,{upsert:false,contentType:file.type});
        if(error) throw error;
        pending.paths[index]=path;
      }
      const payload={id:pending.id,group_id:group.id,auction_id:auctionId,seller_id:member.id,title,
        description,item_condition:condition,pickup_point:pickupPoint,starting_bid:price,photo_path:pending.paths[0],
        photo_2_path:pending.paths[1],status:'DRAFT'};
      const result=await db().from('event_group_lots').insert(payload);
      if(result.error){
        const {data:existing}=await db().from('event_group_lots').select('id').eq('id',pending.id)
          .eq('seller_id',member.id).eq('group_id',group.id).maybeSingle();
        if(!existing) throw result.error;
      }
      attempt=null;
      form.reset();
      option.value=auctionId;
      status.textContent='Draft saved. You can add another item.';
      refreshDraftItems();
      if(activeGroup?.id===group.id&&!$('whatGroupBuildWorkspace').hidden) void renderAuctionSlots();
    }catch(error){
      status.textContent='Could not save your item: '+error.message;
    }finally{
      submit.disabled=false;
      option.disabled=false;
    }
  });
  tile.append(form,status);
  return openItems;
 }
 async function create(){if(!await signedIn())return;const name=$('whatGroupName').value.trim(),file=$('whatGroupLogo').files?.[0];if(name.length<3)return say('Enter the registered group name.');if(!file)return say('Upload your own group logo before registration.');if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>2*1024*1024)return say('Logo must be JPG, PNG or WebP, up to 2 MB.');if($('whatGroupInternational').value==='true'&&!$('whatGroupInternationalAccept').checked)return say('Accept international bidding responsibility first.');
  $('whatGroupRegistrationComplete').hidden=true;
  say('Checking group registration…');
  const {data:g,error}=await db().from('event_groups').insert({name,president_id:user.id,auction_access:$('whatGroupAccess').value,international_bidding:$('whatGroupInternational').value==='true'}).select('id').single();
  if(error)return say('Could not register group: '+error.message);
  const path=user.id+'/'+g.id+'/logo.'+(file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg');
  const {error:uploadError}=await db().storage.from('event-group-logos').upload(path,file,{upsert:false,contentType:file.type});
  if(uploadError){say('Group created but logo upload failed: '+uploadError.message+' — contact admin before launching.');await loadGroups();return;}
  const {error:logoError}=await db().from('event_groups').update({logo_path:path}).eq('id',g.id);
  if(logoError){say('Group created but logo confirmation failed: '+logoError.message);await loadGroups();return;}await loadGroups();say('');$('whatGroupRegistrationComplete').hidden=false;
 }
 async function join(){if(!await signedIn())return;const code=$('whatGroupJoinCode').value.trim();if(!/^[a-f0-9-]{36}$/i.test(code))return say('Enter the invitation code from the President.');const {error}=await db().rpc('event_group_request_join',{code});if(error)say(error.message);else{say('Membership request sent.');await loadGroups();}}
 async function openBuilder(){
  if(!activeGroup || !await signedIn() || activeGroup.president_id!==user.id){say('Open your registered group as President first.');return;}
  $('whatGroupBuildWorkspace').hidden=false;
  $('whatGroupAuctionEditor').hidden=true;
  groupAuctionDrafts=[];
  await renderAuctionSlots();
  $('whatGroupBuildWorkspace').scrollIntoView({behavior:'smooth',block:'start'});
 }
 async function openGroupItemPopup(lot){
  const popup=document.createElement('dialog');
  popup.className='whatGroupItemPopup';
  popup.setAttribute('aria-label',lot.title);
  const heading=document.createElement('h3');
  heading.textContent=lot.title;
  const info=document.createElement('p');
  const currency=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'});
  info.textContent=['Starting bid '+currency.format(lot.starting_bid),lot.item_condition,lot.description]
   .filter(Boolean).join('\n');
  const close=button('CLOSE',()=>popup.close());
  popup.append(heading,info,close);
  popup.addEventListener('close',()=>popup.remove(),{once:true});
  $('whatEventGroupsArea').append(popup);
  popup.showModal();
  const photos=[lot.photo_path,lot.photo_2_path]
   .map((path,index)=>({path,label:'Photo '+(index+1)})).filter(photo=>photo.path);
  if(!photos.length)return;
  const gallery=document.createElement('div');
  const frame=document.createElement('div');
  const choices=document.createElement('div');
  choices.className='whatGroupPhotoChoices';
  choices.setAttribute('role','group');
  choices.setAttribute('aria-label','Item photos');
  const feedback=document.createElement('p');
  feedback.setAttribute('role','status');
  feedback.textContent='Loading photos…';
  frame.append(feedback);
  gallery.append(frame);
  info.before(gallery);
  const urls=new Map();
  try {
   const {data}=await db().storage.from('event-group-lot-photos').createSignedUrls(photos.map(photo=>photo.path),300);
   for(const photo of data||[]) if(photo.signedUrl) urls.set(photo.path,photo.signedUrl);
  } catch {
   // The popup still displays the item details when signing fails.
  }
  if(!popup.open)return;
  function showPhoto(index){
   const photo=photos[index];
   const url=urls.get(photo.path);
   Array.from(choices.children).forEach((choice,position)=>choice.setAttribute('aria-pressed',String(index===position)));
   if(!url){
    frame.textContent=photo.label+' is unavailable.';
    return;
   }
   const img=document.createElement('img');
   img.alt=lot.title+' — '+photo.label;
   img.addEventListener('error',()=>{
    if(img.parentNode===frame) frame.textContent=photo.label+' is unavailable.';
   },{once:true});
   img.src=url;
   frame.replaceChildren(img);
  }
  if(photos.length>1){
   photos.forEach((photo,index)=>choices.append(button(photo.label,()=>showPhoto(index))));
   gallery.prepend(choices);
  }
  showPhoto(0);
 }
 async function renderGroupItemBlocks(grid,groupId,auction,number){
  let lots=[];
  if(auction){
   grid.textContent='Loading items…';
   try {
    lots=await loadGroupAuctionItems(groupId,auction.id);
   } catch {
    grid.textContent='Could not load items. Reopen the auction dashboard to try again.';
    return;
   }
  }
  if(!grid.isConnected)return;
  const blocks=document.createDocumentFragment();
  const canLoad=!auction||['DRAFT','SCHEDULED'].includes(auction.status);
  const count=Math.max(24,lots.length+(canLoad?1:0));
  for(let index=0;index<count;index++){
   const lot=lots[index];
   const block=button('',()=>{
    if(lot) void openGroupItemPopup(lot);
    else if(auction) openAuctionItems?.(auction.id);
    else openGroupAuctionEditor(number);
   });
   block.className=lot?'whatGroupItemBlock is-occupied':'whatGroupItemBlock';
   block.disabled=!lot&&!canLoad;
   const label=lot?'View '+lot.title:!canLoad?'Empty item block':auction?'Load item':'Create auction first';
   block.setAttribute('aria-label',label+' — block '+(index+1));
   block.title=label;
   blocks.append(block);
  }
  grid.replaceChildren(blocks);
 }
 function groupAuctionCloseLabel(auction){
  if(!auction?.scheduled_close_at)return '';
  const options={timeZone:'Africa/Johannesburg',hour:'2-digit',minute:'2-digit',hour12:false};
  const close=new Date(auction.scheduled_close_at);
  const start=new Date(auction.auction_date);
  const dateOptions={timeZone:options.timeZone,year:'numeric',month:'short',day:'numeric'};
  const sameDate=close.toLocaleDateString('en-ZA',dateOptions)===start.toLocaleDateString('en-ZA',dateOptions);
  return 'Closes '+(sameDate?close.toLocaleTimeString('en-ZA',options):close.toLocaleString('en-ZA',{...options,...dateOptions}))+' SAST';
 }
 async function renderAuctionSlots(){
  const groupId=activeGroup?.id;
  if(!groupId)return;
  const {data,error}=await db().from('event_group_auctions').select('id,auction_number,title,auction_date,scheduled_close_at,status').eq('group_id',groupId).order('auction_number');
  if(activeGroup?.id!==groupId)return;
  if(error){say('Cannot load group auctions: '+error.message);return;}
  groupAuctionDrafts=data||[];
  const slots=document.querySelectorAll('#whatGroupBuildWorkspace .whatGroupAuctionSlot');
  for(let i=0;i<slots.length;i++){
   const slot=slots[i],item=(data||[]).find(x=>x.auction_number===i+1);
   const title=slot.querySelector('strong'),subtitle=slot.querySelector('small'),btn=slot.querySelector(':scope > button');
   title.textContent='AUCTION '+(i+1);
   subtitle.textContent=item?item.title:'EMPTY SPACE';
   const dateText=slot.querySelectorAll('small')[1];
   if(dateText){
    const starts=item?.auction_date?'Date: '+new Date(item.auction_date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'}):'Date: To be set';
    dateText.textContent=[starts,groupAuctionCloseLabel(item)].filter(Boolean).join(' · ');
   }
   btn.disabled=item?.status==='CLOSED'||item?.status==='OPEN';btn.textContent=item?.status==='CLOSED'?'AUCTION CLOSED':item?.status==='OPEN'?'AUCTION OPEN':item?'EDIT AUCTION DRAFT':'CREATE AUCTION DRAFT';
   btn.onclick=()=>openGroupAuctionEditor(i+1);
   slot.querySelectorAll('.whatGroupStatusAction').forEach(el=>el.remove());
   const grid=document.createElement('div');
   grid.className='whatGroupItemGrid';
   grid.setAttribute('role','group');
   grid.setAttribute('aria-label','Auction '+(i+1)+' item blocks');
   slot.querySelector('.whatGroupSlotGrid,.whatGroupItemGrid').replaceWith(grid);
   void renderGroupItemBlocks(grid,groupId,item,i+1);
   if(item){
    const state=document.createElement('small');state.className='whatGroupStatusAction';state.textContent='Status: '+item.status;slot.append(state);
    if(item.status==='DRAFT'&&item.auction_date){const schedule=button('SCHEDULE AUCTION',()=>changeAuctionStatus(item,'SCHEDULED'));schedule.classList.add('whatGroupStatusAction');slot.append(schedule);}
    if(['SCHEDULED','OPEN'].includes(item.status)){const close=button('MARK AUCTION CLOSED',()=>changeAuctionStatus(item,'CLOSED'));close.classList.add('whatGroupStatusAction');slot.append(close);}
   }
  }
 }
 async function changeAuctionStatus(item,status){
  if(!activeGroup||activeGroup.president_id!==user?.id)return;
  if(status==='SCHEDULED'&&(!item.auction_date||item.status!=='DRAFT'))return say('Only dated draft auctions may be scheduled.');
  if(status==='SCHEDULED'&&new Date(item.auction_date).getTime()<=Date.now())return say('Choose a future auction date before scheduling.');
  if(status==='CLOSED'&&!['SCHEDULED','OPEN'].includes(item.status))return say('Only scheduled or open auctions may be closed.');
  if(!window.confirm(status==='CLOSED'?'Confirm this group auction has finished? Closing it will move the group landing page to the next scheduled auction.':'Schedule this auction? It will become eligible for the group landing page. This does NOT start bidding or collect payment.'))return;
  const {data:changed,error}=await db().from('event_group_auctions').update({status}).eq('id',item.id).eq('group_id',activeGroup.id).eq('status',item.status).select('id');
  if(!error&&!changed?.length)return say('Auction status changed elsewhere. Refresh and try again.');
  if(error)return say('Could not change auction status: '+error.message);
  say('Auction '+item.auction_number+' marked '+status+'.');await renderAuctionSlots();await refreshGroupLanding();
 }
 async function refreshGroupLanding(){
  if(!activeGroup)return;
  const groupId=activeGroup.id;const {data,error}=await db().rpc('event_group_next_auction',{p_group_id:groupId});
  if(activeGroup?.id!==groupId)return;const next=data?.[0];const box=$('whatGroupCurrentLanding');
  if(error){say('Unable to refresh group landing: '+error.message);return;}
  if(new URLSearchParams(location.search).get('group')===String(groupId)) setWhatGroupHeading(activeGroup,next);
  if(box)box.textContent=next?next.title+' — '+(next.auction_date?new Date(next.auction_date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg'}):'Date to be announced')+' — '+next.status:'No upcoming scheduled group auction yet.';
 }
 function groupAuctionDateForInput(value){
  if(!value)return '';
  const date=new Date(new Date(value).getTime()+2*60*60*1000);
  return Number.isFinite(date.getTime())?date.toISOString().slice(0,16):'';
 }
 function fillGroupAuctionEditor(){
  const number=Number($('whatGroupEditorSlot').value);
  const item=groupAuctionDrafts.find(a=>a.auction_number===number);
  $('whatGroupEditorTitle').value=item?.title||'';
  $('whatGroupEditorDate').value=groupAuctionDateForInput(item?.auction_date);
  $('whatGroupEditorStatus').textContent='';
 }
 function openGroupAuctionEditor(number){
  if(!activeGroup||activeGroup.president_id!==user?.id)return;
  const form=$('whatGroupAuctionEditor');
  const slot=$('whatGroupEditorSlot');
  const selectable=[];
  for(let i=1;i<=4;i++){
   const item=groupAuctionDrafts.find(a=>a.auction_number===i);
   if(!item||!['OPEN','CLOSED'].includes(item.status)){
    selectable.push(new Option('Auction '+i+' — '+(item?.title||'New draft'),String(i)));
   }
  }
  if(!selectable.length){say('All auction slots are open or closed and cannot be edited.');return;}
  slot.replaceChildren(...selectable);
  const preferred=number??groupAuctionDrafts.find(a=>a.status==='DRAFT'||a.status==='SCHEDULED')?.auction_number;
  if(selectable.some(option=>option.value===String(preferred)))slot.value=String(preferred);
  auctionEditorGroupId=activeGroup.id;
  fillGroupAuctionEditor();
  form.hidden=false;
  form.scrollIntoView({behavior:'smooth',block:'start'});
  (number?$('whatGroupEditorTitle'):slot).focus({preventScroll:true});
 }
 async function saveGroupAuctionEditor(event){
  event.preventDefault();
  const form=event.currentTarget;
  const group=activeGroup;
  const status=$('whatGroupEditorStatus');
  const submit=form.querySelector('button[type="submit"]');
  if(submit.disabled||!group||group.id!==auctionEditorGroupId||group.president_id!==user?.id)return;
  const number=Number($('whatGroupEditorSlot').value);
  const existing=groupAuctionDrafts.find(a=>a.auction_number===number);
  const title=$('whatGroupEditorTitle').value.trim();
  const date=$('whatGroupEditorDate').value;
  const parsed=date?new Date(date+'+02:00'):null;
  if(title.length<3||title.length>120){status.textContent='Enter an auction name of 3 to 120 characters.';return;}
  if(!Number.isInteger(number)||number<1||number>4||['OPEN','CLOSED'].includes(existing?.status))return;
  if(parsed&&(!Number.isFinite(parsed.getTime())||groupAuctionDateForInput(parsed)!==date)){
    status.textContent='Enter a valid auction date and time.';
    return;
  }
  submit.disabled=true;
  status.textContent='Saving auction…';
  try {
    const payload={title,auction_date:parsed?.toISOString()??null};
    let write;
    if(existing){
      write=db().from('event_group_auctions').update(payload).eq('id',existing.id).eq('group_id',group.id)
        .eq('status',existing.status).eq('title',existing.title);
      write=existing.auction_date?write.eq('auction_date',existing.auction_date):write.is('auction_date',null);
    }else{
      write=db().from('event_group_auctions').insert({...payload,group_id:group.id,auction_number:number,status:'DRAFT'});
    }
    const {data,error}=await write.select('id').maybeSingle();
    if(activeGroup?.id!==group.id||auctionEditorGroupId!==group.id)return;
    if(error)throw error;
    if(!data)throw new Error('This auction changed elsewhere. Reopen the date controls and try again.');
    status.textContent='Auction '+number+' saved.';
    await renderAuctionSlots();
    await refreshGroupLanding();
  }catch(error){
    status.textContent='Could not save group auction: '+error.message;
  }finally{
    submit.disabled=false;
  }
 }
 function wire(){
  $('whatGroupAuctionEditor').addEventListener('submit',saveGroupAuctionEditor);
  $('whatGroupEditorSlot').addEventListener('change',fillGroupAuctionEditor);
  $('whatGroupEditorCancel').addEventListener('click',()=>{$('whatGroupAuctionEditor').hidden=true;});
  document.querySelector('#whatGroupBuildWorkspace [data-group-action="dates"]')?.addEventListener('click',()=>openGroupAuctionEditor());
  $('whatGroupOpenBuilder')?.addEventListener('click',openBuilder);$('whatGroupCreate')?.addEventListener('click',create);$('whatGroupJoin')?.addEventListener('click',join);$('whatGroupBack')?.addEventListener('click',()=>openEventCreatorSetup());}
 window.whatEventRefreshGroups=(groupId=new URLSearchParams(location.search).get('group'))=>loadGroups(groupId);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',wire);else wire();
})();
