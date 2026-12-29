
function showEventSampleLanding(){
  window.__creatorNavigationToken = (window.__creatorNavigationToken || 0) + 1;
  document.querySelectorAll(".page").forEach(page=>page.classList.add("hidden"));
  document.querySelectorAll("nav button").forEach(btn=>btn.classList.remove("active"));
  document.body.classList.add("ownEventMode");
  if(typeof setOwnEventHeader==="function") setOwnEventHeader();
  if(typeof setOwnEventSEO==="function") setOwnEventSEO();
  document.getElementById("pageEventSampleLanding")?.classList.remove("hidden");
  document.getElementById("navOwnEvent")?.classList.add("active");
  if (typeof auctionRouteUpdate === "function") auctionRouteUpdate("create-event");
  window.scrollTo(0,0);
}
