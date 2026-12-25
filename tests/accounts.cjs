const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function load(search = "") {
  const storage = new Map([
    [
      "club-fan-calendar-team-v3-kalev",
      JSON.stringify({ name: "Bigbank Kalev" }),
    ],
  ]);
  const nodes = {};
  const ctx = vm.createContext({
    URL,
    URLSearchParams,
    crypto: require("node:crypto").webcrypto,
    location: { href: "https://example.com/index.html", search },
    localStorage: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
    document: {
      querySelector: (s) =>
        (nodes[s] ??= {
          value: s === "#filter" ? "all" : "",
          classList: { toggle() {} },
          elements: { ticket: {}, id: {}, date: {} },
          setCustomValidity(message) {
            this.message = message;
          },
          reportValidity() {},
          reset() {},
          showModal() {
            this.open = true;
          },
        }),
      querySelectorAll: () => [],
      documentElement: { style: { setProperty() {} } },
    },
  });
  const run = (code) => vm.runInContext(code, ctx);
  run(fs.readFileSync("app.js", "utf8"));
  return { nodes, run };
}

const { nodes, run } = load();
assert.equal(run("team.name"), "Bigbank/Kalev");
assert.equal(nodes["#admin"].hidden, false);
assert.equal(nodes["#manageSeries"].hidden, false);
for (const search of ["?club=kalev", "?club=bigbank-kalev"]) {
  const fan = load(search);
  assert.equal(fan.nodes["#admin"].hidden, true);
  assert.equal(fan.nodes["#manageSeries"].hidden, true);
}
run("period='all'");
nodes["#seriesFilter"].value = "estlat";
nodes["#filter"].value = "away";
nodes["#seriesFilter"].onchange();
assert.equal(run("selected().map(e => e.id).join()"), "2");
nodes["#seriesFilter"].value = "cup";
assert.equal(run("selected().length"), 0);
nodes["#filter"].value = "all";
assert.equal(run("selected()[0].id"), "3");
function submit(name) {
  nodes["#seriesName"].value = name;
  nodes["#seriesForm"].onsubmit({ preventDefault() {} });
}
submit("Testliiga");
submit(" testliiga ");
assert(nodes["#seriesName"].message);
assert.equal(run("loadSeries().length"), 5);
run("events[0].seriesId=series.at(-1).id;setSeriesEditor(series.at(-1))");
submit("Uus sari");
assert.equal(run("seriesName(events[0])"), "Uus sari");
assert.match(nodes["#seriesFilter"].innerHTML, /Uus sari/);
assert.equal(nodes["#seriesFilter"].value, "cup");
nodes["#seriesList"].onclick({
  target: { dataset: { toggle: run("series.at(-1).id") } },
});
assert(run("loadSeries().at(-1).hidden"));
run("edit('1')");
assert.match(nodes["#series"].innerHTML, /Uus sari/);
run("edit()");
assert.equal(nodes["#form"].elements.id.value, "");
assert.doesNotMatch(nodes["#series"].innerHTML, /Uus sari/);
console.log(
  "PASS: single club, fan view, saved series, duplicate prevention, rename, hide and new game",
);
