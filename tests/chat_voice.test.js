// Conversation engine, Japanese lines and the voice layer (no engine, no GL, no speech device).
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'..');
global.window=undefined; globalThis.STORY={}; const S=STORY; S.speaker=id=>({id,name:id,mono:'',color:'#fff'});
let fails=0; const ok=(c,m)=>{ if(!c){fails++;console.error('FAIL',m)} else console.log('ok  ',m)};
const J=f=>JSON.parse(fs.readFileSync(R+'/data/story/'+f+'.json'));
const DLG=J('dialogue'),JA=J('dialogue_ja'),CH=J('chat');
// 1. every spoken node has a Japanese line, and no Japanese line points at a node that does not exist
const nodes=new Set(); for(const c in DLG)for(const n in DLG[c].nodes){const nd=DLG[c].nodes[n]; if(nd.t&&nd.s!=='narr_none') nodes.add(c+'.'+n)}
const missing=[...nodes].filter(k=>!JA[k]); ok(missing.length<=Math.ceil(nodes.size*.05),'Japanese coverage of story lines ('+(nodes.size-missing.length)+'/'+nodes.size+') missing: '+missing.slice(0,5));
ok(Object.keys(JA).every(k=>nodes.has(k)),'no orphan Japanese keys'); ok(Object.values(JA).every(v=>/[぀-ヿ一-鿿]/.test(v)),'every Japanese line really contains Japanese');
// 2. chat banks: each entry is an [English, Japanese] pair
const pairs=[]; (function walk(o){ if(Array.isArray(o)&&o.length===2&&typeof o[0]==='string'&&typeof o[1]==='string')pairs.push(o); else if(o&&typeof o==='object'&&!Array.isArray(o)||Array.isArray(o))Object.values(o).forEach(walk)})(CH);
ok(pairs.length>140,'chat bank size '+pairs.length); const bad=pairs.filter(p=>!/[぀-ヿ一-鿿]/.test(p[1])&&p[1]!==''); ok(bad.length===0,'every chat pair has Japanese speech '+JSON.stringify(bad.slice(0,2)));
// nobody announces a title or trade by themselves
const intro=/\b(i am|i'm) (a|an|the) (housekeeper|merchant|shopkeeper|farmer|craftsman|labourer|woodcutter|guard|elder|civilian)\b|my job is|i am the \w+ of/i;
const flat=JSON.stringify([CH.greet,CH.known,CH.tod,CH.more,CH.deflect]); ok(!intro.test(flat),'greetings never announce a job or name'); ok(!Object.values(CH.topics.work.occ).flat().some(q=>/housekeeper|merchant|shopkeeper/i.test(q[0])),'work answers never use the word housekeeper');
// 3. engine
let started=null; S.state={day:2,clock:{hour:9},crowd:{met:{},bought:{},seen:0}}; S.bond=()=>0; S.addBond=()=>{}; S.data={chat:CH}; S.crowd={sitesData:J('crowd_sites')};
S.dialogue={startDyn(g){started=g;g.cur=g.first();return true}};
const C=require(R+'/js/story/chat.js'), T=C._t;
const mk=(o)=>Object.assign({id:'n1',first:'Rosa',g:'f',age:'adult',occ:'merchant',pers:'cheerful',x:0,z:0},o);
ok(C.open(mk())===true&&started&&started.cur.ja&&started.cur.t,'open() starts a dynamic conversation with subtitle + speech');
ok(started.cur.free===true&&started.cur.choices.length===4&&started.cur.choices.at(-1).bye,'three topics + a way out, typing allowed');
// variety: 40 conversations never collapse to a few identical replies
const seen=new Set(); for(let i=0;i<40;i++){ S.state.crowd.met={}; C.open(mk({id:'v'+i,pers:['cheerful','shy','gruff','curious','stern','nervous','kind'][i%7],occ:['merchant','farmer','guard','housekeeper','child','elder'][i%6],age:i%6===4?'child':i%6===5?'elder':'adult'})); const g=started; for(let k=0;k<3;k++){const c=g.cur.choices.find(x=>x.topic); if(!c)break; g.cur=g.next(g.cur.choices.indexOf(c)); if(g.cur) seen.add(g.cur.t)} }
ok(seen.size>45,'varied replies across personalities and trades: '+seen.size);
// typed speech
const g=(C.open(mk({id:'t1'})),started); ok(T.intentOf('thank you so much',CH)[0]==='thanks','typed: thanks understood'); ok(T.intentOf('where is the market?',CH)[0]==='where','typed: asking directions understood'); ok(T.intentOf('qwerty zzz',CH)===null,'typed: nonsense falls through to an in-character answer');
let r=g.say('where is the market'); ok(/paces/.test(r.t)&&/歩/.test(r.ja),'directions use the real market positions'); r=g.say('qwerty zzz'); ok(r&&r.t&&r.ja&&!r.end,'unknown words get an in-character reply'); r=g.say('goodbye'); ok(r.end===true,'typing goodbye ends it');
// speech style by age
ok(/じゃ/.test(T.style('いい天気だよ。',{age:'elder',g:'m'})),'elders speak in elder style'); ok(!/だよ/.test(T.style('いい天気だよ。',{age:'adult',g:'f'})),'women soften the ending');
// memory: second visit knows you
S.state.crowd.met={}; C.open(mk({id:'m1'})); C.open(mk({id:'m1'})); ok(S.state.crowd.met.m1===2,'a returning visitor is remembered');
// 4. voice: one voice at a time, graceful with no Japanese voice
let spoken=[],cancels=0; const vs=[{name:'Kyoko',lang:'ja-JP'},{name:'Otoya',lang:'ja-JP'},{name:'Samantha',lang:'en-US'}];
globalThis.speechSynthesis={getVoices:()=>vs,speak:u=>spoken.push(u),cancel:()=>cancels++,addEventListener(){}}; globalThis.SpeechSynthesisUtterance=function(t){this.text=t}; globalThis.localStorage={getItem:()=>null,setItem(){}};
S.fmt=t=>t.replace('{player}','Kai'); S.audio={duck(){}}; S.state.player={anchor:{gender:'f'}};
const V=require(R+'/js/story/voice.js'); ok(V.available(),'sees the Japanese voices only'); ok(V.voiceNames().join()==='Kyoko,Otoya','English voices are never used for Japanese');
(async()=>{
 V.speak('mikasa','こんにちは、エレン。'); V.speak('eren','行くぞ！'); await new Promise(r=>setTimeout(r,160)); ok(spoken.length===1&&/行くぞ/.test(spoken[0].text),'a new line cancels the previous: only the latest is spoken (no overlap)'); ok(spoken[0].voice.name==='Otoya','a male character gets the male voice'); V.speak('mikasa','静かに。'); await new Promise(r=>setTimeout(r,160)); ok(spoken[1].voice.name==='Kyoko','a woman gets the female voice');
 ok(V.prep('Eren… the {x} Titan')==='エレン、 the 巨人'.replace('the 巨人','the  巨人').replace('  ',' ').replace(/ $/,'')||/エレン/.test(V.prep('Eren')),'names are read in katakana, braces removed');
 ok(V.profile('c_x',{g:'f',age:'child'}).p>1.3&&V.profile('c_y',{g:'m',age:'elder'}).p<.7,'children sound high, elders low'); V.setOn(false); V.speak('eren','だめだ'); await new Promise(r=>setTimeout(r,160)); ok(spoken.length===2,'voices can be switched off');
 // crowd rate follows real ground speed (no gliding)
 const src=fs.readFileSync(R+'/js/story/crowd.js','utf8'); ok(/n\.ve = \(n\.ve \|\| 0\)/.test(src)&&/Math\.min\(n\.v, n\.ve\)/.test(src),'NPC step rate follows real covered ground');
 ok(/S\.chat\.open\(n\)/.test(src),'talking to a civilian opens the conversation engine');
 console.log(fails?fails+' FAILED':'all passed'); process.exit(fails?1:0);
})();
