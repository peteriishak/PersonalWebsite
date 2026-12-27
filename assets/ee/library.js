// Search and course filter for the library.

const tools = document.querySelector(".lib-tools");
const input = tools.querySelector("input");
const buttons = [...tools.querySelectorAll("[data-course]")];
const books = [...document.querySelectorAll(".book")];
const none = document.querySelector(".lib-none");
let course = "";
tools.hidden = false;
const apply = () => {
  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
  books.forEach((b) => { b.hidden = (course && !b.dataset.courses.split(" ").includes(course)) || !words.every((w) => b.dataset.find.includes(w)); });
  document.querySelectorAll("[data-group]").forEach((g) => { g.hidden = ![...g.querySelectorAll(".book")].some((b) => !b.hidden); });
  none.hidden = books.some((b) => !b.hidden);
};
input.addEventListener("input", apply);
buttons.forEach((b) => b.addEventListener("click", () => {
  course = b.dataset.course;
  buttons.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
  apply();
}));
