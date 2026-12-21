const test = require("node:test"), assert = require("node:assert/strict");
const { COMMERCE, quoteCounts } = require("../assets/js/site.js");
const quote = (qty, kit, socks, keepers, sport="futbol") => quoteCounts({qty,kit,socks,keepers,sport});
test("published price examples match calculator",()=>{
  assert.equal(quote(5,0,0,0).total,1500);
  assert.equal(quote(10,10,0,0).total,4500);
  assert.equal(quote(10,10,10,0).total,5000);
  assert.equal(quote(10,10,0,1).total,4550);
  assert.equal(quote(10,10,10,1).total,5050);
});
test("mixed player packages and football-only long-sleeve surcharge",()=>{
  assert.equal(quote(10,7,4,2).total,4350);
  assert.equal(quote(10,10,0,3,"voleybol").total,4500);
  assert.equal(quote(10,10,0,3,"basketbol").total,4500);
});
test("invalid or fractional amounts cannot produce misleading quotes",()=>{
  for(const args of [[10,11,0,0],[10,0,0,-1],[5.5,0,0,0],[10,0,0,1.5],[0,0,0,1]]) assert.throws(()=>quote(...args));
  assert.equal(quote(0,0,0,0).total,0);
  assert.equal(COMMERCE.minQty,5);assert.equal(COMMERCE.maxQty,60);
});
