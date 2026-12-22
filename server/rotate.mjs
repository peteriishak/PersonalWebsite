// Parts of a page that take turns. The page carries every set:
//
//   <!--rotate-->first<!--next-->second<!--next-->third<!--/rotate-->
//
// and the server sends one of them, moving on every two days at midnight UTC without a new deploy.

const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
export const turn = (now = Date.now()) => Math.floor(now / TWO_DAYS);

export const rotate = (html, n) => html.replace(/<!--rotate-->([\s\S]*?)<!--\/rotate-->/g, (_, sets) => {
  const all = sets.split("<!--next-->");
  return all[n % all.length];
});
