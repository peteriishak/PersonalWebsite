// The playbook's holiday price. Pages carry both versions of the text:
//
//   <!--sale-->$4.99 until January 7<!--/sale--><!--regular-->$15<!--/regular-->
//
// and the server sends only the one that is true right now, so the price changes on time without
// a new deploy. The price that is really charged lives in Whop and changes at the same moment.

export const SALE_ENDS = Date.parse(process.env.SALE_ENDS || "2027-01-08T00:00:00Z");
export const onSale = () => Date.now() < SALE_ENDS;

const block = (name) => new RegExp(`<!--${name}-->([\\s\\S]*?)<!--/${name}-->`, "g");
const SALE = block("sale");
const REGULAR = block("regular");

export const pricing = (html, sale) => html.replace(sale ? REGULAR : SALE, "").replace(sale ? SALE : REGULAR, "$1");
