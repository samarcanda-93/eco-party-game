import fs from 'node:fs';
const html=fs.readFileSync('web/index.html','utf8'),js=fs.readFileSync('web/words.js','utf8'),owner=fs.readFileSync('worker/owner.sha256','utf8').trim();
const scope={};new Function('window',js)(scope);
if(!/^[a-f0-9]{64}$/.test(owner))throw Error('Missing owner authorization');
fs.rmSync('dist',{recursive:true,force:true});fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js','const PAGE_HTML='+JSON.stringify(html)+';\nconst WORD_JS='+JSON.stringify(js)+';\nconst WORD_GROUPS='+JSON.stringify(scope.WORD_GROUPS)+';\nconst OWNER_HASH='+JSON.stringify(owner)+';\n'+fs.readFileSync('worker/server.js','utf8'));
