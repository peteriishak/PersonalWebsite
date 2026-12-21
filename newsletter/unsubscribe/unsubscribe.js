(() => {
  const token = new URLSearchParams(location.search).get("t") || "";
  const button = document.getElementById("un-go");
  const text = document.getElementById("un-text");
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const res = await fetch(`/api/unsubscribe?t=${encodeURIComponent(token)}`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "That didn't work. Try again in a minute.");
      document.getElementById("un-title").textContent = "You're off the list.";
      text.textContent = "You won't get another issue. Thanks for reading while you did.";
      button.hidden = true;
      document.querySelector(".msg .btn-second").textContent = "Back to the site";
    } catch (err) {
      text.textContent = err instanceof TypeError ? "No connection. Check your internet and try again." : err.message;
      button.disabled = false;
    }
  });
})();
