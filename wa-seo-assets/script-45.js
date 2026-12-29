
function openMaintenanceAdmin() {
  const sign = document.getElementById("auctionMaintenance");
  const adminPage = document.getElementById("pageAdmin");

  if (!adminPage) {
    alert("Admin page could not be found.");
    return;
  }

  // Hide all other pages
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  // Show Admin login
  adminPage.classList.remove("hidden");

  // Keep Admin dashboard locked until login succeeds
  document.getElementById("adminArea")?.classList.add("hidden");
  document.getElementById("adminLogin")?.classList.remove("hidden");

  // Hide maintenance overlay for this visit
  if (sign) sign.style.display = "none";
}
