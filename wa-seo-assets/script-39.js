
(function(){
  const container = document.getElementById("cliviaGroupAuctionBlocks");
  if(!container) return;

  const prices = ["R200","R400","R600","R800","R1000","R1000+"];

  for(let auction = 1; auction <= 5; auction++){
    const block = document.createElement("div");
    block.dataset.cliviaAuction=String(auction);

    block.style.cssText =
      "background:#111;border:1px solid #ffd700;" +
      "border-radius:8px;padding:6px;color:white;box-sizing:border-box;";

    const heading = document.createElement("div");
    heading.textContent = "🌸 AUCTION " + auction;
    heading.style.cssText =
      "font-size:11px;text-align:center;font-weight:bold;margin-bottom:6px;";
    block.appendChild(heading);

    prices.forEach((price,rowIndex) => {
      const row = document.createElement("div");
      row.style.cssText =
        "display:flex;align-items:center;gap:3px;margin-bottom:3px;";

      const label = document.createElement("span");
      label.textContent = price;
      label.style.cssText =
        "width:45px;flex-shrink:0;font-size:9px;";
      row.appendChild(label);

      for(let lot = 0; lot < 4; lot++){
        const square = document.createElement("span");
        square.dataset.lotPosition=String(rowIndex*4+lot+1);
        square.style.cssText =
          "width:17px;height:17px;border:1px solid #aaa;" +
          "border-radius:2px;background:#222;box-sizing:border-box;";
        row.appendChild(square);
      }

      block.appendChild(row);
    });

    const date = document.createElement("div");
    date.className="cliviaGroupAuctionDate";
    date.textContent = "Date: To be set";
    date.style.cssText =
      "font-size:9px;text-align:center;margin:7px 0;";
    block.appendChild(date);
    const schedule=document.createElement("form");
    schedule.className="cliviaGroupScheduleForm";
    schedule.hidden=true;
    const starts=document.createElement("input");
    starts.type="datetime-local";
    starts.required=true;
    starts.setAttribute("aria-label","Auction "+auction+" date and time (SAST)");
    starts.style.cssText="width:100%;min-width:0;font-size:10px;";
    const save=document.createElement("button");
    save.type="submit";
    save.textContent="SAVE DATE";
    save.style.cssText="width:100%;font-size:9px !important;margin:4px 0;";
    schedule.append(starts,save);
    schedule.addEventListener("submit",async event=>{
      event.preventDefault();
      if(save.disabled || !starts.value)return;
      const group=Number(window.selectedCliviaGroupId);
      save.disabled=true;
      try{
        const {error}=await cliviaSupabase.rpc("clivia_set_group_auction_schedule",{
          p_group:group,p_auction:auction,p_starts:starts.value+"+02:00"
        });
        if(error)throw error;
        if(Number(window.selectedCliviaGroupId)===group)await refreshCliviaGroupAuctionOverview();
      }catch(error){alert(error.message || "Could not save auction date.");}
      finally{save.disabled=false;}
    });
    block.appendChild(schedule);

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.textContent = "LOAD LOTS";
    loadButton.style.cssText =
      "width:100%;padding:5px;background:#ffd700;color:#000;" +
      "border:0;border-radius:5px;font-size:9px !important;font-weight:bold;cursor:pointer;";

   // Use the real responsive auction renderer. Do not show temporary fake
   // LOAD HERE cards: they can mislead members and overflow narrow phones.
   loadButton.onclick = function(){
     openGroupAuctionDisplay(auction);
   };

loadButton.textContent = "ADD A LOT";
block.insertBefore(loadButton, heading.nextSibling);

const viewButton = document.createElement("button");

viewButton.type = "button";
viewButton.textContent = "VIEW AUCTION";

viewButton.style.cssText =
  "display:block !important;" +
  "width:100% !important;" +
  "height:26px !important;" +
  "padding:3px 2px !important;" +
  "margin-top:5px !important;" +
  "background:#9cff57 !important;" +
  "color:#000000 !important;" +
  "border:1px solid #9cff57 !important;" +
  "border-radius:5px !important;" +
  "font-size:8px !important;" +
  "font-weight:800 !important;" +
  "white-space:nowrap !important;" +
  "cursor:pointer !important;";

viewButton.onclick = function() {
  openGroupAuctionDisplay(auction,true);
};

block.insertBefore(viewButton, loadButton);
container.appendChild(block);

  }
})();
