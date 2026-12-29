
(function(){
 document.addEventListener('click',function(e){
  const b=e.target.closest('#whatGroupBuildWorkspace [data-group-action]');
  if(!b)return;
  const action=b.dataset.groupAction;
  if(action==='groups'||action==='new'||action==='edit'){
   document.querySelector('#whatGroupBuildWorkspace .whatGroupFourAuctions')?.scrollIntoView({behavior:'smooth',block:'start'});
  }else if(action==='payments'){
   document.getElementById('whatGroupFeeDetails')?.scrollIntoView({behavior:'smooth'});
  }else if(action==='lots'){
   const load=document.getElementById('whatGroupLoadItems');
   if(load){load.scrollIntoView({behavior:'smooth',block:'center'});if(load.getAttribute('aria-expanded')!=='true')load.click();}
  }
 });
})();
