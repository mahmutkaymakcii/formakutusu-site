const test = require("node:test"), assert = require("node:assert/strict");
const { COMMERCE, quoteOrder, orderIssue } = require("../assets/js/site.js");
const total = (order) => quoteOrder({ sport: "futbol", ...order }).total;
const ok = (sport, order) => assert.equal(orderIssue({ sport, ...order }), "", `${sport} ${JSON.stringify(order)} kabul edilmeli`);
const no = (sport, order, pattern) => assert.match(orderIssue({ sport, ...order }), pattern, `${sport} ${JSON.stringify(order)} reddedilmeli`);

test("yayındaki fiyat örnekleri hesaplayıcıyla aynı", () => {
  assert.equal(total({ single: 7 }), 2100);
  assert.equal(total({ kit: 10 }), 4500);
  assert.equal(total({ full: 10 }), 5000);
  assert.equal(total({ kit: 10, keepers: 1 }), 4550);
  assert.equal(total({ shorts: 7 }), 1050);
  assert.equal(total({ kit: 4, single: 3 }), 2700);
  assert.equal(total({ kit: 10, socks: 14 }), 5200);
});

test("ürün grupları tek üst, forma + şort, çoraplı set, tek şort, çorap sırasıyla yazılır", () => {
  const { parts } = quoteOrder({ sport: "futbol", socks: 1, shorts: 1, full: 1, kit: 1, single: 1 });
  assert.deepEqual(parts.map((part) => part.replace(/^1 × | \(.*$/g, "")), ["tek üst forma", "forma + şort", "forma + şort + çorap", "tek şort", "çorap"]);
});

test("futbol ve basketbol: set 5, tek üst veya tek şort 7", () => {
  for (const sport of ["futbol", "basketbol"]) {
    ok(sport, { kit: 5 }); ok(sport, { full: 5 }); ok(sport, { kit: 2, full: 3 });
    no(sport, { kit: 4 }, /1 set daha/); no(sport, { full: 4 }, /en az 5/);
    ok(sport, { single: 7 }); no(sport, { single: 6 }, /en az 7.*1 adet daha/);
    no(sport, { single: 5 }, /setini seçersen 5 adetle/); assert.doesNotMatch(orderIssue({ sport, single: 4 }), /setini seçersen/);
    ok(sport, { shorts: 7 }); no(sport, { shorts: 6 }, /Tek şortta en az 7/);
  }
});

test("voleybolda en az 5 adet", () => {
  ok("voleybol", { single: 5 }); ok("voleybol", { single: 3, kit: 2 });
  no("voleybol", { single: 4 }, /en az 5/);
});

test("karışık sipariş kabul edilir", () => {
  ok("futbol", { kit: 4, single: 3 }); ok("futbol", { kit: 5, single: 1 });
  no("futbol", { kit: 4, single: 2 }, /Karışık/);
});

test("çorap yalnızca forma siparişine eklenir, adedi serbesttir", () => {
  no("futbol", { socks: 10 }, /Tek başına çorap/);
  no("futbol", { shorts: 7, socks: 7 }, /yalnızca forma/);
  for (const socks of [1, 10, 14]) ok("futbol", { kit: 10, socks });
  no("futbol", { kit: 4, socks: 20 }, /1 set daha/);
});

test("sınır dışı ve hatalı adetler fiyat üretmez", () => {
  no("futbol", { kit: 61 }, /60/); no("futbol", { kit: 10, socks: 121 }, /120/); no("futbol", {}, /adet gir/);
  for (const order of [{ kit: -1 }, { kit: 5.5 }, { kit: NaN }, { kit: 5, keepers: 6 }]) assert.throws(() => total(order), RangeError);
  assert.equal(quoteOrder({ sport: "voleybol", single: 5, keepers: 3 }).total, 1500);
  assert.equal(COMMERCE.maxQty, 60);
});
