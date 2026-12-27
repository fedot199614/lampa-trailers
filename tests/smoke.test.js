const assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs');
let now=0, jobs=new Map(),seq=0, events={},videos=[],players=[],calls=0;
function job(fn,t=0,repeat=0){jobs.set(++seq,{fn,at:now+t,repeat});return seq}
function tick(t){let end=now+t;for(;;){let first=[...jobs.entries()].sort((a,b)=>a[1].at-b[1].at)[0];if(!first||first[1].at>end)break;let [id,x]=first;now=x.at;if(x.repeat)x.at+=x.repeat;else jobs.delete(id);x.fn()}now=end}
function node(tag){
 let s=new Set(),n={style:{setProperty(){},removeProperty(){}},classList:{toggle(k,v){v?s.add(k):s.delete(k)},contains:k=>s.has(k),add:k=>s.add(k),remove:k=>s.delete(k)},children:[],getClientRects:()=>[1],contains:()=>true,getBoundingClientRect:()=>({bottom:950,left:10}),querySelector:()=>null,setAttribute(){},removeAttribute(){},appendChild(c){c.parentNode=this;this.children.push(c)},removeChild(c){this.children.splice(this.children.indexOf(c),1)},currentTime:0,play(){},load(){},pause(){}};
 if(tag==='video'){videos.push(n);n.getBoundingClientRect=()=>{let l=n.parentNode.style,z=1,width=parseFloat(l.width)*z,height=parseFloat(l.height)*z;return {width,height,top:(window.innerHeight-height)/2}};}return n;
}
let body=node(),hero=node(),root=node(),group=node();
root.querySelector=q=>q.includes('.full-start-new')?hero:null;
hero.querySelector=()=>group; group.querySelector=()=>node();
let document={createElement:node,head:node(),body,querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},removeEventListener(){}};
let notices=[];let window={innerWidth:1920,innerHeight:1080,addEventListener(){},removeEventListener(){},Lampa:{Noty:{show:s=>notices.push(s)},Select:{show(x){return x}},Listener:{follow(k,f){events[k]=f}}},YT:{Player:function(t,o){this.ev=o.events;this.time=0;this.getCurrentTime=()=>this.time;this.setVolume=()=>{};this.destroy=()=>{};players.push(this)}}};
vm.runInNewContext(fs.readFileSync('tr.js','utf8'),{window,document,Date:{now:()=>now,parse:Date.parse},setTimeout:job,clearTimeout:i=>jobs.delete(i),setInterval:(f,t)=>job(f,t,t),clearInterval:i=>jobs.delete(i)});
function start(rows,id){events.full({type:'complite',body:root,data:{movie:{id},trailers:rows}})}
function stop(){events.full({type:'start'});tick(1000);assert.equal(body.children.length,0);assert.equal(jobs.size,0)}
const live=()=>body.classList.contains('ks-live');
let film=(lang,q)=>({code:lang,url:'https://test.example/'+lang+q+'.mp4',quality:q});
start([film('en',1080),film('ru',720),film('ru',1080)]);tick(245);let v=videos.at(-1);
assert(v.src.endsWith('ru1080.mp4'));assert.equal(v.parentNode.style.width,'1920px');
v.onplaying();assert(live());v.onwaiting();tick(8000);assert(videos.at(-1).src.endsWith('ru720.mp4'));videos.at(-1).onerror();tick(5);assert(videos.at(-1).src.endsWith('en1080.mp4'));stop();
start([film('fr',720)]);tick(250);v=videos.at(-1);v.videoWidth=2400;v.videoHeight=1000;v.onloadedmetadata();assert.equal(v.parentNode.style.width,'1920px');v.onplaying();v.onended();tick(700);stop();
start([{site:'YouTube',key:'abcdefghijk',name:'Русский трейлер'}]);tick(250);let p=players.at(-1);p.ev.onStateChange({data:1});function run(n){while(n--){p.time+=.25;tick(250)}}
run(6);assert(!live());p.ev.onStateChange({data:3});tick(1500);p.ev.onStateChange({data:1});run(6);assert(!live());run(3);assert(live());stop();
window.Lampa.TMDB={api:x=>x,key:()=>''};window.Lampa.Reguest=function(){this.timeout=()=>{};this.silent=(path,ok)=>{calls++;job(()=>ok({results:[{type:'Trailer',site:'YouTube',key:'abcdefghijk',name:'Русский трейлер'}]}),100)}};
start([],1);tick(500);assert.equal(calls,2);stop();start([],1);tick(500);assert.equal(calls,2);stop();
start([film('ru',720)]);tick(30);stop();
console.log('PASS rank, 1080p, crop, stalled playback, language fallback, end, YouTube wait, cache, rapid close');
const source=fs.readFileSync('tr.js','utf8');
assert(/Lampa\./.test(source));assert(source.includes('mask-composite:intersect'));assert(!source.includes('.ks-backdrop:after'));
for(let [width,height] of [[1280,720],[1920,1080],[3840,2160],[2560,1080],[1366,768]]){
 window.innerWidth=width;window.innerHeight=height;start([film('ru',1080)]);tick(250);
 let f=videos.at(-1);f.videoWidth=2400;f.videoHeight=1000;f.onloadedmetadata();
 let b=f.parentNode.parentNode;
 assert.equal(b.style.width,width+'px');assert.equal(b.style.height,height+'px');
 let plane=f.parentNode.style;
 assert.equal(plane.transform,undefined);
 let expected=Math.ceil(Math.max(width,height*16/9));
 assert.equal(plane.width,expected+'px');assert.equal(plane.height,Math.ceil(expected*9/16)+'px');
 assert.equal(plane.left,Math.floor((width-expected)/2)+'px');
 assert.equal(plane.top,Math.floor((height-Math.ceil(expected*9/16))/2-height/8)+'px');
 let fixed=JSON.stringify(plane);window.innerHeight+=100;f.onloadedmetadata();f.onplaying();tick(550);assert.equal(JSON.stringify(plane),fixed);window.innerHeight-=100;

 assert(f.getBoundingClientRect().width>=width-1e-8);assert(f.getBoundingClientRect().height>=height-1e-8);
 f.onplaying();tick(321);assert(hero.classList.contains('ks-cinematic'));stop();assert(!hero.classList.contains('ks-cinematic'));
}
console.log('PASS 100% geometry with 12.5% offset, transitions, mask declarations, Lampa checker');

assert.equal(notices.length,0);
assert(!source.includes('ks-switch'));assert(!source.includes('__ksSwap'));
start([film('ru',1080)]);tick(250);let filmNode=videos.at(-1);filmNode.onplaying();
for(let i=0;i<12;i++){
 tick(50);if(i===5){filmNode.onwaiting();filmNode.onplaying();}
 assert(live());assert(hero.classList.contains('ks-cinematic'));assert.equal(notices.length,0);
}
stop();console.log('PASS no blank state through first 600 ms and rebuffer');
for(let [str,want] of [['<html>','HTML'],['/* Lampa Trailer Clean 2.8.0 */','2.8.0'],[source,'']]){
 window.sessionStorage={getItem(){},setItem(){}};
 window.Lampa.Plugins={loaded:()=>['https://is.gd/PgAK8L']};
 window.Lampa.Reguest=function(){this.timeout=()=>{};this.native=(url,fn)=>fn(str)};
 notices=[];events.app({type:'ready'});tick(4100);assert.equal(notices.length,want?2:1);if(want)assert(notices[1].includes(want));
}
console.log('PASS check: html, stale script, current script')

assert(source.includes('transparent 74%)'));
assert(source.includes('.ks-backdrop video{object-fit:contain}.ks-manual video{object-fit:contain}'));
assert(!source.includes('1.35'));
console.log('PASS lower fade, contain, no added zoom');
start([film('ru',1080)]);tick(250);let audioVideo=videos.at(-1);audioVideo.onplaying();assert.equal(audioVideo.volume,0);tick(450);assert.equal(audioVideo.volume,.5);tick(450);assert.equal(audioVideo.volume,1);tick(300);assert.equal(audioVideo.volume,1);stop();console.log("PASS 0 -> 50 -> 100% in 900ms")

{
 const listeners={};let modal,closed=0;
 window.addEventListener=(k,f)=>listeners[k]=f;
 window.removeEventListener=(k,f)=>{if(listeners[k]===f)delete listeners[k]};
 window.Lampa.Modal={open(o){modal=o},render(){return {addClass(){}}},close(){closed++}};
 window.Lampa.Controller={toggle(){}};
 window.jQuery=()=>{let n=node();return {0:n,on(){return this},find(){return this},eq(){return this},append(){},text(){},val(){},addClass(k){n.classList.add(k)},removeClass(k){n.classList.remove(k)},hasClass(k){return n.classList.contains(k)}}};
 function press(code){listeners.keydown({type:'keydown',keyCode:code,preventDefault(){},stopImmediatePropagation(){}})}
 function open(url){
  let item={title:'Трейлер',id:'abc12345678',url};
  window.Lampa.Select.show({title:'YouTube - Трейлеры',items:[item],onSelect(){assert.fail()}}).onSelect(item);tick(1);
 }
 open('https://youtu.be/abc12345678');
 let y=players.at(-1),paused=false;y.getDuration=()=>60;y.seekTo=t=>y.time=t;
 y.pauseVideo=()=>{paused=true;y.ev.onStateChange({data:2})};
 y.playVideo=()=>{paused=false;y.ev.onStateChange({data:1})};
 y.ev.onReady({target:y});press(39);assert.equal(y.time,10);press(13);assert(paused);tick(16000);
 assert.equal(closed,0);press(37);assert.equal(y.time,0);press(415);assert(!paused);modal.onBack();
 assert.equal(closed,1);assert(!listeners.keydown&&!listeners.keyup);
 open('https://example.org/demo.mp4');let file=videos.at(-1);file.duration=45;file.currentTime=20;file.onplaying();
 press(412);assert.equal(file.currentTime,10);press(417);assert.equal(file.currentTime,20);
 press(19);tick(15000);assert.equal(closed,1);press(413);assert.equal(closed,2);
 console.log('PASS manual YouTube and MP4 seeking, extended pause, resume, close and listener cleanup');
}
