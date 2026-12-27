const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "..");
const fingerprint = relative => createHash("sha256").update(fs.readFileSync(path.join(root, relative))).digest("hex").slice(0,12);
const assets = Object.freeze({"assets/js/site.js":fingerprint("assets/js/site.js"),"assets/css/site.css":fingerprint("assets/css/site.css"),...Object.fromEntries(["assets/css/forma-tasarim.css","assets/js/forma-modeller.js","assets/js/logo-zemin.js","assets/js/logo-harfler.js","assets/js/logo-olustur.js","assets/js/forma-tasarim.js","assets/js/forma-onizleme.js"].map(file=>[file,fingerprint(file)]))});
const assetUrl = relative => `/${relative}?v=${assets[relative]}`;
const versionAssets = html => html.replace(/(\/assets\/(?:js\/site\.js|css\/site\.css))(?:\?v=[^"'\s<>]*)?(?=["'])/g, (_,url)=>assetUrl(url.slice(1)));
module.exports = { assetUrl, versionAssets };
