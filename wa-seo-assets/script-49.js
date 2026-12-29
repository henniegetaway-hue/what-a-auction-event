
async function loadAdminRegistrationFees() {
  const panel = document.getElementById(
    "adminRegistrationFeesPanel"
  );

  const message = document.getElementById(
    "adminRegistrationFeesMessage"
  );

  // Hide until Supabase confirms owner permission.
  if (panel) panel.style.display = "none";

  const { data: userData, error: userError } =
    await cliviaSupabase.auth.getUser();

  if (userError || !userData?.user) {
    return;
  }

  const { data, error } = await cliviaSupabase.rpc(
    "clivia_get_registration_fee_settings"
  );

  if (error) {
    console.error(
      "Registration fee access denied or unavailable:",
      error.message
    );
    return;
  }

  const settings = Array.isArray(data) ? data[0] : data;

  if (!settings) return;

  const zarInput = document.getElementById(
    "adminRegistrationFeeZar"
  );

  const eurInput = document.getElementById(
    "adminRegistrationFeeEur"
  );

  if (!panel || !zarInput || !eurInput) return;

  zarInput.value = settings.registration_fee_zar;
  eurInput.value = settings.registration_fee_eur;

  if (message) {
    message.textContent = "Registration fees loaded.";
  }

  // Show only after successful owner-authorised response.
  panel.style.display = "block";
}
