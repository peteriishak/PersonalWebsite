// Asks for the student's name. The right one sets a cookie, and the same address then shows the lessons.
const form = document.getElementById("login");
const error = document.getElementById("login-error");
const button = form.querySelector("button");

form.elements.name.focus();
form.elements.name.addEventListener("input", () => { error.textContent = ""; });
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  button.disabled = true;
  try {
    const res = await fetch("/api/student/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.elements.name.value }) });
    if (res.ok) return location.reload();
    error.textContent = (await res.json()).error;
  } catch (_) {
    error.textContent = "لا يوجد اتصال بالإنترنت. جرّب مرة أخرى.";
  }
  button.disabled = false;
  form.elements.name.select();
  return undefined;
});
