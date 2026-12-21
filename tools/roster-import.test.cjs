const test=require("node:test"), assert=require("node:assert/strict");
const {parseRoster}=require("../assets/js/site.js");
const sizes=["116","128","140","152","164","XS","S","M","L","XL","2XL","3XL","4XL"];
test("TR names, no leading-zero loss, role and size order",()=>{const r=parseRoster("ipek; 07; m\nÖmer L 09\nDeniz 01 XS Kaleci",sizes,60,20);assert.deepEqual(r.errors,[]);assert.equal(r.rows[0].name,"İPEK");assert.equal(r.rows[0].number,"07");assert.equal(r.rows[2].keeper,true);});
test("ambiguous numeric fields need explicit separators",()=>{assert.equal(parseRoster("Ali 116 128",sizes).errors.length,1);assert.equal(parseRoster("Ali; 116; 128",sizes).errors.length,0);});
test("invalid, duplicate, limits",()=>{assert.equal(parseRoster("Ali 9 5XL",sizes).errors.length,1);assert.equal(parseRoster("Ali 07 M\nDeniz 7 L",sizes).warnings.length,1);assert.equal(parseRoster("Ali 7 176",sizes).errors.length,1);assert.equal(parseRoster(Array(61).fill("Ali 1 M").join("\n"),sizes).errors.length,1);});
