
/* OFFICIAL CLIVIA SHOWS — SUPABASE CONNECTION */

async function loadOfficialCliviaShows() {
  const upcomingBox =
    document.getElementById("officialCliviaShowsList");

  const previousBox =
    document.getElementById("officialPreviousCliviaShowsList");

  const winnersBox =
    document.getElementById("officialCliviaWinnersList");

  const loading =
    document.getElementById("cliviaShowsLoading");

  if (!upcomingBox || !previousBox) return;

  function showCard(show) {
    const card = document.createElement("div");

    card.style.cssText =
      "background:#111;border:1px solid #9acd32;" +
      "border-radius:8px;padding:12px;margin-bottom:10px;";

    const title = document.createElement("strong");
    title.style.color = "#b6ff80";
    title.textContent = show.club || "Clivia Show";

    const details = document.createElement("p");
    details.style.whiteSpace = "pre-line";
    details.textContent =
      "📅 " + (show.date || "") + "\n" +
      "📍 " + (show.venue || "") + "\n" +
      "🌍 " + (show.country || "");

    card.appendChild(title);
    card.appendChild(details);

    return card;
  }

  try {
    const { data, error } =
      await cliviaSupabase.functions.invoke(
        "clivia-shows-updates",
        { body: {} }
      );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "Unable to load shows");
    }

    upcomingBox.replaceChildren();
    previousBox.replaceChildren();

    const upcoming = data.upcoming_shows || [];
    const previous = data.previous_shows || [];

    if (upcoming.length) {
      upcoming.forEach(show =>
        upcomingBox.appendChild(showCard(show))
      );
    } else {
      upcomingBox.textContent =
        "No upcoming official Clivia shows announced yet.";
    }

    if (previous.length) {
      previous.forEach(show =>
        previousBox.appendChild(showCard(show))
      );
    } else {
      previousBox.textContent =
        "No previous Clivia shows available.";
    }

    if (winnersBox) {
  winnersBox.replaceChildren();

  const winners = Array.isArray(data.winners)
    ? data.winners
    : [];

  const confirmed = winners.filter(w =>
    w &&
    (w.verified === true ||
     w.status === "verified" ||
     w.status === "published") &&
    (w.winner_name || w.name)
  );

  if (!confirmed.length) {
    winnersBox.textContent =
      "🏆 Confirmed trophy winners and photographs will appear here when published.";
  } else {
    const gallery = document.createElement("div");
    gallery.className = "cliviaTrophyWinnersGrid";

    confirmed.forEach(w => {
      const card = document.createElement("article");
      card.className = "cliviaTrophyWinnerCard";

      const photo = w.photo_url || w.image_url;

      if (photo) {
        try {
          const url = new URL(photo, window.location.href);

          if (url.protocol === "https:") {
            const img = document.createElement("img");
            img.src = url.href;
            img.alt = "Trophy winner: " + (w.winner_name || w.name);
            img.loading = "lazy";
            card.appendChild(img);
          }
        } catch (error) {
          console.warn("Invalid winner photo URL", error);
        }
      }

      const title = document.createElement("strong");
      title.textContent = w.winner_name || w.name;
      card.appendChild(title);

      [
        w.award || w.trophy,
        w.club,
        w.show_date || w.date,
        w.venue,
        w.plant_name
      ].filter(Boolean).forEach(value => {
        const detail = document.createElement("p");
        detail.textContent = value;
        card.appendChild(detail);
      });

      if (w.source_url) {
        try {
          const source = new URL(w.source_url);

          if (source.protocol === "https:") {
            const link = document.createElement("a");
            link.href = source.href;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View published result";
            card.appendChild(link);
          }
        } catch (error) {
          console.warn("Invalid winner source URL", error);
        }
      }

      gallery.appendChild(card);
    });

    winnersBox.appendChild(gallery);
  }
}

    if (loading) loading.style.display = "none";

  } catch (error) {
    console.error("Clivia Shows error:", error);

    upcomingBox.textContent =
      "Clivia show information is temporarily unavailable.";

    previousBox.textContent =
      "Previous show information is temporarily unavailable.";

    if (loading) loading.style.display = "none";
  }
}

document.addEventListener("DOMContentLoaded", function() {
  loadOfficialCliviaShows();
});
