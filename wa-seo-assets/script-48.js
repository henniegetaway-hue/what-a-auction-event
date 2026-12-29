
async function saveAdminRegistrationFees() {
  const message = document.getElementById(
    "adminRegistrationFeesMessage"
  );

  const zar = Number(
    document.getElementById("adminRegistrationFeeZar").value
  );

  const eur = Number(
    document.getElementById("adminRegistrationFeeEur").value
  );

  if (
    !Number.isFinite(zar) ||
    !Number.isFinite(eur) ||
    zar < 0 ||
    eur < 0
  ) {
    message.textContent = "Please enter valid registration fees.";
    return;
  }

  message.textContent = "Saving registration fees...";

  const { data: sessionData, error: sessionError } =
    await cliviaSupabase.auth.getUser();

  if (sessionError || !sessionData?.user) {
    message.textContent =
      "Please sign in to your authorised Clivia owner account.";
    return;
  }

  const { error } = await cliviaSupabase.rpc(
    "clivia_update_registration_fees",
    {
      p_fee_zar: zar,
      p_fee_eur: eur
    }
  );

  if (error) {
    message.textContent = "Unable to save: " + error.message;
    return;
  }

  message.textContent = "Registration fees saved successfully.";
}
