const fs=require('fs'),a=require('assert');const g=fs.readFileSync('js/story/gmenu.js','utf8'),u=fs.readFileSync('js/story/ui.js','utf8'),e=fs.readFileSync('js/engine.js','utf8'),b=fs.readFileSync('js/boot.js','utf8');
a(/VERSION = '0\.9\.\d+'/.test(b));
a(g.includes('S.faces = {')&&g.includes('FACES.watch')&&g.includes("faces:update")&&g.includes('const LIVE')&&g.includes('function characterTab'));
a(u.includes('S.faces.watch')&&u.includes('S.faces.ph'));
a(!e.includes("rd('assets/tex/'+nm)"),'ground overrides must stay removed');
a(e.includes('ph_detail'));
console.log('faces_056 ok');
