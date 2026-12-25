const vm = require("node:vm"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const elements = {};
function el(s) {
  return (elements[s] ??= {
    value: s === "#filter" ? "all" : "",
    classList: { toggle() {} },
    elements: { ticket: {} },
    style: {},
  });
}
let exported;
const ctx = {
  URLSearchParams,
  location: {
    href: "https://example.com/index.html",
    search: "",
    replace() {},
  },
  document: {
    querySelector: el,
    querySelectorAll: () => [],
    documentElement: { style: { setProperty() {} } },
    createElement: () => ({ click() {} }),
  },
  localStorage: { getItem: () => null, setItem() {} },
  crypto: require("node:crypto").webcrypto,
  TextEncoder,
  Blob,
  URL: class extends URL {
    static createObjectURL(b) {
      exported = b;
      return "blob:test";
    }
    static revokeObjectURL() {}
  },
  setTimeout: () => {},
  alert: () => {},
  confirm: () => true,
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync("app.js", "utf8"), ctx);
assert.equal(vm.runInContext("key", ctx), "club-fan-calendar-events-v3-kalev");
(async () => {
  vm.runInContext(
    "period='all';download([{id:'test',seriesId:'estlat',opponent:'Tartu',date:'2026-12-01',time:'18:00',location:'Tallinn',kind:'home',reminder:'10:00',price:'12 €',info:'Fännibuss kell 15.00',ticket:''}])",
    ctx,
  );
  let s = (await exported.text()).replace(/\r\n /g, "");
  assert(s.includes("Võistlussari: Eesti-Läti liiga"));
  assert(s.includes("TRIGGER:-PT480M"));
  assert(s.includes("Pilet: 12 €"));
  assert(s.includes("Fännibuss kell 15.00"));
  assert(s.includes("Bigbank/Kalev vs. Tartu"));
  vm.runInContext(
    "download([{id:'test',opponent:'Tartu',date:'2026-12-01',time:'09:00',location:'Tallinn',kind:'home',reminder:'10:30'}])",
    ctx,
  );
  s = await exported.text();
  assert(s.includes("TRIGGER:PT90M"));
  vm.runInContext(
    "events=[{id:'old',date:'2000-01-01',time:'18:00',kind:'home'},{id:'future',date:'2099-01-01',time:'18:00',kind:'home'}];period='upcoming'",
    ctx,
  );
  assert.equal(vm.runInContext("selected()[0].id", ctx), "future");
  vm.runInContext("period='past'", ctx);
  assert.equal(vm.runInContext("selected()[0].id", ctx), "old");
  console.log(
    "PASS: custom alarms, event details, team name, upcoming and past filtering",
  );
})();
