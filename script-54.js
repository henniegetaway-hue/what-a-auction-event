
(function(){
 const $=id=>document.getElementById(id), client=()=>auctionSupabase;
 const modal=$('whatGroupAuthPopup'),emailField=$('whatGroupAuthEmail'),passwordField=$('whatGroupAuthPassword'),msg=$('whatGroupAuthMessage');
 if(!modal)return;
 let previousFocus=null;
 const rememberedKey='whatAuctionRecognisedEmail';
 const remembered=()=>{try{return localStorage.getItem(rememberedKey)||'';}catch{return '';}};
 const remember=email=>{try{localStorage.setItem(rememberedKey,email);}catch{}};
 function close(){modal.hidden=true;passwordField.value='';previousFocus?.focus?.();}
 async function refresh(){if(typeof window.whatEventRefreshGroups==='function')await window.whatEventRefreshGroups();}
 async function open(){
   previousFocus=document.activeElement;
   msg.textContent='';
   try{
     const identity=await waAuctionIdentity("event");
     if(identity.status==="ready"){await refresh();$('whatGroupPresident').value='Verified account signed in';return;}
     if(!waIdentityCanSignIn(identity.status)){
       const status=$("whatGroupStatus");
       if(status)status.textContent=waIdentityMessage(identity.status);
       return;
     }
     if(identity.status==="connect")msg.textContent=waIdentityMessage(identity.status);
   }catch(e){msg.textContent='Could not check your sign-in. Please try again.';}
   const saved=remembered();
   emailField.value=saved;
   emailField.closest('label').hidden=Boolean(saved);
   modal.hidden=false;
   (saved?passwordField:emailField).focus();
 }
 $('whatGroupSignInOpen')?.addEventListener('click',open);
 $('whatGroupAuthClose').addEventListener('click',close);
 modal.addEventListener('click',e=>{if(e.target===modal)close();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.hidden)close();});
 $('whatGroupAuthSubmit').addEventListener('click',async()=>{
   const email=emailField.value.trim(),password=passwordField.value;
   if(!email||!password){msg.textContent='Enter your registered email and password.';emailField.closest('label').hidden=false;return;}
   msg.textContent='Signing in…';
   try{
     const {data,error}=await client().auth.signInWithPassword({email,password});
     if(error){msg.textContent=error.message;return;}
     if(!data?.user?.email_confirmed_at){msg.textContent='Confirm your email address before registering a group.';await client().auth.signOut();return;}
     remember(data.user.email||email);
     close();await refresh();
   }catch(e){msg.textContent='Sign-in failed. Please try again.';}
 });
 $('waGeneralRegistration')?.addEventListener('click',async()=>{waRememberRegistrationDestination();close();await openPublicCliviaRegistration();});
 $('whatGroupAuthReset').addEventListener('click',async()=>{
   emailField.closest('label').hidden=false;
   const email=emailField.value.trim();
   if(!email){msg.textContent='Enter your registered email address to reset your password.';emailField.focus();return;}
   try{
     const {error}=await client().auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?page=register'});
     msg.textContent=error?error.message:'If this email is registered, a password reset message will be sent.';
   }catch(e){msg.textContent='Unable to request password reset. Please try again.';}
 });
})();
