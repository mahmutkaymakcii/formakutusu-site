const test=require("node:test"),assert=require("node:assert/strict");
const {parsePriceSelection,createPriceDesignUrl,quoteCounts}=require("../assets/js/site.js");
const parse=url=>parsePriceSelection(new URL(url,"https://example.test").searchParams);
test("valid price calculator selection matches wizard total",()=>{
 const d=parse(createPriceDesignUrl("futbol","komple",10,1));
 assert.deepEqual(d,{sport:"futbol",scope:"takim",qty:10,keepers:1,socks:true});
 assert.equal(quoteCounts({qty:d.qty,kit:d.qty,socks:d.qty,keepers:d.keepers,sport:d.sport}).total,5050);
 assert.equal(parse(createPriceDesignUrl("basketbol","ust",5,0)).scope,"ust");
});
test("invalid values cannot prefill wizard",()=>{
 for (const input of [["futbol","takim",4,0],["futbol","takim",61,0],["futbol","takim",5.5,0],["voleybol","takim",10,1],["futbol","takim",10,11],["bad","takim",10,0],["futbol","bad",10,0]]) assert.equal(createPriceDesignUrl(...input),null);
 assert.equal(parsePriceSelection(new URLSearchParams("from=price&sport=futbol&package=ust&qty=5")),null);
 assert.equal(parsePriceSelection(new URLSearchParams("sport=futbol&package=ust&qty=5&keepers=0")),null);
});
