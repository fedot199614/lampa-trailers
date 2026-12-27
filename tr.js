/* Lampa Trailer Clean 2.8.8 | ES5, UTF-8 */
(function(W,D){
'use strict';
if(W.__ksTrailerCleanV1)return;
var initialEvents=window.Lampa && window.Lampa.Listener;
var L=window.Lampa, measured=false, active, manual, cache=Object.create(null), libs={}, slots=[];
var bad=/\b(teaser|featurette|interview|behind.the.scenes|bloopers|deleted.scene|sneak.peek|clip|promo|tv.spot|reaction|first.look|shorts)\b|тизер|интервью|отрывок|закулис|за кадром|фрагмент|промо|короткий ролик|fan.?made|фанатск|обзор|разбор|реакция|трейлер игры/i;
var trailer=/\btrailer\b|трейлер/i;
function note(s){if(L.Noty)L.Noty.show(s,{time:3000});}
function rank(v){
 var name=v.name||v.title||'', lang=String(v.iso_639_1||v.code||v.lang||v.language||'').toLowerCase().split(/[-_]/)[0];
 if(/субтитр|с сабами|с субт|subbed|subtitles/i.test(name))return 0;
 if(/дубляж|дублирован|русск(?:ий|ая) (?:трейлер|озвучка|версия|перевод)|на русском|russian/i.test(name))return 4;
 return lang==='ru'?3:lang==='en'?2:1;
}
function parse(v){
 var name=v.name||v.title||'',url=v.url||v.src||v.videoUrl||v.link||'',key=String(v.key||v.id||''),type;
 if(bad.test(name)||(v.type?!/^trailer$/i.test(v.type):!trailer.test(name)))return;
 var hls=/\.m3u8([?#]|$)/i.test(url)||/mpegurl/i.test(v.mimeType);
 var yt=/^https?:\/\/(?:www\.|m\.)?(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/))([\w-]{11})(?:[?&#/]|$)/i.exec(url);
 var vm=/^https?:\/\/(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,12})/i.exec(url);
 if(/^https:\/\/\S+$/i.test(url)&&(hls||/\.(mp4|m4v|webm)([?#]|$)/i.test(url)||/^video\/(mp4|webm)$/i.test(v.mimeType))){type='file';key=url;}
 else if(yt||((/^youtube$/i.test(v.site)||v.youtube)&&/^[\w-]{11}$/.test(key))){type='yt';if(yt)key=yt[1];}
 else if(vm||(/^vimeo$/i.test(v.site)&&/^\d{5,12}$/.test(key))){type='vm';if(vm)key=vm[1];}
 else return;
 var q=String(v.videoDefinition||v.quality||v.size||url).match(/(?:^|\D)(1080|720|480|360)(?:p|\D|$)/i);
 var score=rank(v)*100+(type==='file'?35:0)+(hls?21:q?Number(q[1])/50:0)+(v.official?2:0);
 return {type:type,key:key,hls:hls,score:score,date:Date.parse(v.published_at)||0};
}
function collect(d,m){
 var out=[];
 function add(g,t){
  if(!g)return;
  if(Array.isArray(g))return g.forEach(function(x){add(x,t);});
  if(typeof g==='string')g={url:g};
  if(typeof g!=='object')return;
  if(g.results)add(g.results,t);
  if(g.trailers)add(g.trailers,true);
  out.push(t&&!g.type?Object.assign({},g,{type:'Trailer'}):g);
 }
 add(d.videos);add(m.videos);add(d.trailers,true);add(m.trailers,true);add(m.trailer,true);add(m.trailer_url,true);
 return out;
}
function imdb(j){
 var t=j&&j.data&&j.data.title,out=[];
 ((t&&t.primaryVideos&&t.primaryVideos.edges)||[]).forEach(function(e){
  var n=e.node||{},name=n.name&&n.name.value,c=n.contentType&&n.contentType.displayName;
  if(!name||bad.test(name)||bad.test(c&&c.value)||!(trailer.test(name)||trailer.test(c&&c.value)))return;
  (n.playbackURLs||[]).forEach(function(x){if(x&&/mp4|mpegurl/i.test(x.mimeType))out.push(Object.assign({},x,{type:'Trailer',name:name,code:/\b(english|official trailer)\b/i.test(name)?'en':''}));});
 });
 return out;
}
function library(kind,cb){
 function get(){return kind==='yt'?W.YT&&W.YT.Player:W.Vimeo&&W.Vimeo.Player;}
 if(get())return cb(get());
 if(libs[kind]){libs[kind].push(cb);return;}
 libs[kind]=[cb];
 var s=D.createElement('script'),attempt=0;
 s.src=kind==='yt'?'https://www.youtube.com/iframe_api':'https://player.vimeo.com/api/player.js';
 var tick=setInterval(function(){
  if(!get()&&++attempt<80)return;
  clearInterval(tick);var all=libs[kind];delete libs[kind];
  all.forEach(function(fn){fn(get());});
 },100);
 D.head.appendChild(s);
}
function media(box,v,full,ready,fail,end,waiting){
 var duration=0,dead=false,hold=false,p,h,video,clock=0,last=-1,advanced=0,shown=false,fade,vol=0,stuck=Date.now(),playing=false;
 var layer=D.createElement('div');layer.className='ks-film';box.appendChild(layer);
 function sizeBackdropOnce(){
  if(full)return;
  var w=W.innerWidth,hg=W.innerHeight;
  var width=Math.ceil(Math.max(w,hg*16/9));
  var height=Math.ceil(width*9/16);
  box.style.width=w+'px';box.style.height=hg+'px';
  box.style.left='0px';box.style.top='0px';
  var origin=box.getBoundingClientRect();
  box.style.left=-origin.left+'px';box.style.top=-(origin.top||0)+'px';
  layer.style.width=width+'px';layer.style.height=height+'px';
  layer.style.left=Math.floor((w-width)/2)+'px';
  layer.style.top=Math.floor((hg-height)/2-hg/8)+'px';
 }
 function measure(){
  if(dead||hold||full||measured||!shown)return;
  var node=video||layer.querySelector('iframe');
  if(!node)return;
  var r=node.getBoundingClientRect();
  if(!(r.width>0&&r.height>0))return;
  measured=true;
  var src=video?(v.hls?'HLS':'HTML5'):v.type==='yt'?'YouTube':'Vimeo';
  var zoom=Math.round(100*Math.min(r.width/W.innerWidth,r.height/W.innerHeight));
  if(W.console&&W.console.log)W.console.log('Trailer Clean 2.8.8',src,zoom+'%',Math.round(r.top)+'px');
 }
 function volume(x){
  try{if(video)video.volume=x;else if(v.type==='yt')p.setVolume(Math.round(x*100));else p.setVolume(x).catch(function(){});}catch(ignore){}
 }
 function show(){
  if(dead||hold||shown)return;
  shown=true;ready();
  if(!full&&!measured)measure();
  if(!full){clearInterval(fade);var step=0;fade=setInterval(function(){vol=Math.min(1,++step/10);volume(vol);if(vol>=1)clearInterval(fade);},90);}
 }
 function error(){if(!dead&&!hold)fail();}
 function finish(){if(!dead)end();}
 function wait(){if(dead||hold)return;playing=false;advanced=0;if(full&&!dead){shown=false;waiting();}}
 function play(){
  if(dead||hold)return;
  try{
   if(video){var a=video.play();if(a)a.catch(function(e){
    if(dead||hold||e.name==='AbortError')return;
    if(e.name==='NotAllowedError'&&!video.muted){video.muted=true;play();}else error();
   });}
   else if(p&&v.type==='vm')p.play().catch(error);
   else if(p&&p.playVideo)p.playVideo();
  }catch(ignore){error();}
 }
 function resume(pause){
  if(dead||hold===pause)return;
  hold=pause;stuck=Date.now();advanced=0;last=-1;shown=false;playing=false;
  if(!full){clearInterval(fade);vol=0;volume(0);}
  if(!hold)return play();
  try{if(video)video.pause();else if(p&&v.type==='vm')p.pause().catch(function(){});else if(p&&p.pauseVideo)p.pauseVideo();}catch(ignore){}
 }
 function progress(){
  if(dead||hold)return;
  var now=Date.now();
  try{
   if(video)clock=video.currentTime;
   else if(v.type==='yt'&&p&&p.getCurrentTime)clock=p.getCurrentTime();
  }catch(ignore){}
  if(video&&shown&&isFinite(video.duration)&&video.duration>2&&video.duration-clock<.75&&!full){waiting();}
  if(playing&&clock>last&&isFinite(clock)){
   if(last>=0&&clock-last<1)advanced+=clock-last;else advanced=0;
   last=clock;stuck=now;
   if(full||v.type!=='yt'||advanced>=2)show();
  }else if(now-stuck>650)advanced=0;
  if(now-stuck>(shown?7500:10000))error();
 }
 var poll=setInterval(progress,250);
 sizeBackdropOnce();
 function destroy(){
  dead=true;clearInterval(poll);clearInterval(fade);
  if(h)h.destroy();
  if(video){video.onplaying=video.onerror=video.onwaiting=video.onended=video.onloadedmetadata=null;video.pause();video.removeAttribute('src');video.load();}
  if(p&&p.destroy)try{p.destroy();}catch(ignore){}
  if(layer.parentNode)layer.parentNode.removeChild(layer);
 }
 function load(){
  if(dead)return;
  if(v.type==='file'){
   video=D.createElement('video');layer.appendChild(video);video.controls=false;video.volume=full?1:0;
   video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.disablePictureInPicture=true;
   video.onloadedmetadata=function(){for(var i=0;video.textTracks&&i<video.textTracks.length;i++)video.textTracks[i].mode='disabled';};
   video.onplaying=function(){playing=true;progress();};video.onwaiting=wait;video.onerror=error;video.onended=finish;
   if(v.hls&&!video.canPlayType('application/vnd.apple.mpegurl')&&!video.canPlayType('application/x-mpegURL')){
    var H=W.Hls;if(!H||!H.isSupported())return error();
    h=new H({maxBufferLength:14,maxMaxBufferLength:22,backBufferLength:0,capLevelToPlayerSize:true});
    h.on(H.Events.ERROR,function(_,e){if(e.fatal)error();});
    h.on(H.Events.MANIFEST_PARSED,function(){if(dead)return;
     var best=-1;h.levels.forEach(function(l,i){if(l.height&&l.height<=720&&(best<0||l.height>h.levels[best].height))best=i;});
     if(best>=0)h.nextAutoLevel=best;play();
    });h.loadSource(v.key);h.attachMedia(video);
   }else{video.src=v.key;play();}
  }else library(v.type,function(Player){
   if(dead)return;if(!Player)return error();
   var target=D.createElement('div');layer.appendChild(target);
   try{
    if(v.type==='yt'){
     p=new Player(target,{width:'100%',height:'100%',videoId:v.key,playerVars:{autoplay:0,controls:0,playsinline:1,rel:0,disablekb:1,fs:0},events:{
      onReady:function(e){if(dead)return;p=e.target;if(!full)volume(0);play();},
      onError:error,onAutoplayBlocked:error,onStateChange:function(e){
       if(dead)return;if(e.data===0)finish();else if(e.data===1){playing=true;progress();}else if(e.data===2||e.data===3)wait();
      }
     }});
    }else{
     p=new Player(target,{id:Number(v.key),controls:false,autoplay:false,playsinline:true,dnt:true});
     p.on('timeupdate',function(e){clock=e.seconds;duration=e.duration||duration;});p.on('playing',function(){playing=true;});
     p.on('bufferstart',wait);p.on('bufferend',function(){playing=true;});p.on('ended',finish);p.on('error',error);
     p.ready().then(function(){if(!dead){if(!full)volume(0);play();}}).catch(error);
    }
   }catch(ignore){error();}
  });
 }
 setTimeout(function(){if(!dead)try{load();}catch(ex){error();}},0);
 function state(){
  try{
   if(video){clock=video.currentTime;duration=video.duration;}
   else if(v.type==='yt'&&p&&p.getDuration){duration=p.getDuration();clock=p.getCurrentTime();}
  }catch(ignore){}
  return {time:clock||0,length:isFinite(duration)?duration:0,paused:hold};
 }
 function seek(seconds){
  var len=state().length;
  if(dead||!full||!len)return;
  var t=Math.max(0,Math.min(len-.1,seconds));
  try{
   if(video)video.currentTime=t;
   else if(v.type==='yt')p.seekTo(t,true);
   else p.setCurrentTime(t).catch(function(){});
   clock=t;last=-1;stuck=Date.now();
  }catch(ignore){}
 }
 return {destroy:destroy,pause:resume,state:state,seek:seek};
}
function stop(){if(active)active.stop();}
function full(e){
 if(e.type==='start')return stop();
 if(e.type!=='complite')return;
 stop();
 var root=e.body&&(e.body[0]||e.body),d=e.data||{},m=d.movie,o=e.object||{},settings=W.lampa_settings||{};
 if(!root||!root.querySelector||!m||m.adult||W.innerWidth<791||manual||settings.disable_features&&settings.disable_features.trailers)return;
 var hero=root.querySelector('.full-start-new,.full-start'),bg=root.querySelector('.full-start__background');
 if(!hero||root.querySelector('.cardify-trailer'))return;
 var body=hero.querySelector('.full-start-new__body'),info=body&&body.querySelector('.full-start-new__right'),left=body&&body.querySelector('.full-start-new__left');
 var box=D.createElement('div');box.className='ks-backdrop';box.setAttribute('aria-hidden','true');D.body.appendChild(box);
 var dead=false,paused=false,visible=false,player,delay,watch,requests=[],pending=0,attempts=0,queue=[],used=Object.create(null),opened=Date.now();
 var method=o.method||(m.first_air_date||m.name&&!m.title?'tv':'movie'),id=m.tmdb_id||o.tmdb_id||(!o.source||/^(tmdb|cub)$/i.test(o.source)?m.id:null),base=method+'/'+id;
 var searchable=L.TMDB&&L.Reguest&&/^\d+$/.test(id)&&/^(movie|tv)$/.test(method),asked=false,extra=false;
 active={stop:close,object:o};
 function layout(show){
  if(!info||!left)return;
  clearTimeout(hero.__ksReset);
  if(!hero.classList.contains('ks-transition')){
   body.style.setProperty('--ks-height',body.offsetHeight+'px');
   body.style.setProperty('--ks-shift',Math.min(0,body.getBoundingClientRect().left-info.getBoundingClientRect().left)+'px');
   hero.classList.add('ks-transition');
   void body.offsetWidth;
  }
  // Change geometry once and let the existing controls move without a blank frame.
  hero.classList.toggle('ks-cinematic',show);
  if(!show)hero.__ksReset=setTimeout(function(){
   hero.classList.remove('ks-transition');body.style.removeProperty('--ks-height');body.style.removeProperty('--ks-shift');
  },620);
 }
 function reveal(show){
  if(show===visible)return;
  visible=show;D.body.classList.toggle('ks-live',show);
  if(bg)bg.classList.toggle('ks-still-hidden',show);
  box.style.opacity=show?'1':'0';layout(show);
 }
 function close(){
  if(dead)return;dead=true;active=null;clearTimeout(delay);clearInterval(watch);
  D.removeEventListener('visibilitychange',check);
  requests.forEach(function(r){clearTimeout(r.timer);if(r.net.clear)r.net.clear();});
  reveal(false);if(player)player.destroy();if(box.parentNode)box.parentNode.removeChild(box);
 }
 function check(){
  if(dead)return;
  if(!D.body.contains(root)||!root.contains(hero)||!root.getClientRects().length)return close();
  var hide=!!(D.hidden||bg&&bg.classList.contains('dim')||hero.getBoundingClientRect().bottom<W.innerHeight*.28||
   D.querySelector('body.selectbox--open,.player--active,body.menu--open,body.settings--open')||
   Array.prototype.some.call(D.querySelectorAll('.modal'),function(n){return n.getClientRects().length&&W.getComputedStyle(n).visibility!=='hidden';}));
  if(hide===paused)return;paused=hide;
  if(hide)reveal(false);
  if(player)player.pause(hide);else if(!hide)schedule();
 }
 function add(rows){
  rows.forEach(function(row){var v=row&&parse(row);if(v&&!used[v.type+v.key])queue.push(v);});
  queue.sort(function(a,b){return b.score-a.score||b.date-a.date;});
  var seen=Object.create(null);
  queue=queue.filter(function(v){var k=v.type+v.key;if(seen[k])return false;seen[k]=1;return true;});
 }
 function schedule(){
  if(dead||paused||player)return;
  clearTimeout(delay);
  if(!queue.length&&pending)return;
  var due=opened+(queue.length&&queue[0].score<300&&pending?950:240);
  delay=setTimeout(next,Math.max(0,due-Date.now()));
 }
 function next(){
  if(dead||paused||player)return;
  check();if(dead||paused)return;
  if(!queue.length||attempts>=6){
   if(attempts<6&&more())return;
   if(attempts<6&&pending)return;
   return close();
  }
  if(attempts===3&&queue[0].score>=300){
   for(var k=1;k<queue.length;k++)if(queue[k].score<300){queue.unshift(queue.splice(k,1)[0]);break;}
  }
  var v=queue.shift();used[v.type+v.key]=true;attempts++;
  function retry(){
   if(dead||player!==handle)return;
   reveal(false);player.destroy();player=null;
   if(!queue.length||attempts>=2)more();schedule();
  }
  var handle=player=media(box,v,false,function(){if(!dead&&!paused&&player===handle)reveal(true);},retry, function(){
   if(player!==handle||dead)return;
   reveal(false);delay=setTimeout(close,650);
  },function(){if(!dead&&player===handle)reveal(false);});
 }
 function request(send,done){
  if(dead)return;
  var r={net:new L.Reguest()},finished=false;pending++;requests.push(r);
  function finish(json){
   if(finished||dead)return;finished=true;clearTimeout(r.timer);pending--;
   if(typeof json==='string')try{json=JSON.parse(json);}catch(ignore){json=null;}
   try{done(json);}catch(ignore){}
   schedule();
  }
  r.timer=setTimeout(function(){finish(null);},3000);
  try{send(r.net,finish,function(){finish(null);});}catch(ignore){finish(null);}
 }
 function direct(imdbId){
  if(asked||!L.Reguest||!/^tt\d{5,12}$/.test(imdbId)||queue.some(function(v){return v.type==='file'&&v.score>=300;}))return;
  asked=true;
  request(function(n,ok,fail){
   var query='query Trailers($id:ID!){title(id:$id){primaryVideos(first:3){edges{node{name{value} contentType{displayName{value}} playbackURLs{mimeType videoDefinition url}}}}}}';
   n.native('https://caching.graphql.imdb.com/',ok,fail,JSON.stringify({query:query,variables:{id:imdbId}}),{type:'POST',contentType:'application/json',timeout:2700,dataType:'json'});
  },function(j){add(imdb(j));});
 }
 function tmdb(path){
  var hit=cache[path];
  function receive(j){
   if(!j)return;
   var rows=(j.videos||j).results;if(Array.isArray(rows))add(rows);
   direct(j.imdb_id||j.external_ids&&j.external_ids.imdb_id);
  }
  if(hit&&Date.now()-hit.time<900000){receive(hit.data);return;}
  request(function(n,ok,fail){n.timeout(2700);n.silent(L.TMDB.api(path+'&api_key='+L.TMDB.key()),ok,fail);},function(j){
   var rows=j&&(j.videos||j).results;
   if(Array.isArray(rows)&&rows.length){
    if(!cache[path])slots.push(path);
    if(slots.length>50)delete cache[slots.shift()];
    cache[path]={time:Date.now(),data:{results:rows.filter(function(x){return x&&/^(youtube|vimeo)$/i.test(x.site);}).slice(0,40),imdb_id:j.imdb_id||j.external_ids&&j.external_ids.imdb_id}};
   }
   receive(j);
  });
 }
 function more(){
  if(extra||!searchable)return false;
  extra=true;
  tmdb(base+'/videos?language=en-US');
  var orig=m.original_language;
  if(/^[a-z]{2}$/.test(orig)&&orig!=='en'&&orig!=='ru')tmdb(base+'/videos?language='+orig);
  schedule();return true;
 }
 add(collect(d,m));
 direct(m.imdb_id||m.external_ids&&m.external_ids.imdb_id||o.imdb_id);
 if(searchable){
  tmdb(base+'?language=ru-RU&append_to_response=videos,external_ids&include_video_language=ru,en,null');
  if(!queue.length)tmdb(base+'/videos?include_video_language=ru,en,de,es,fr,it,pt,uk,pl,ja,zh,ko,hi,tr,ar,th,nl,ro,cs,sv,fi,da,no,hu,el,he,id,vi,fa,ta,te,bn,ml,ur,kn,tl,sk,bg,hr,sr,ka,et,lv,lt,kk,null');
 }
 watch=setInterval(check,550);D.addEventListener('visibilitychange',check);schedule();
}
function cinema(item,native){
 var $=W.jQuery,v=parse(Object.assign({},item,{type:'Trailer',site:/vimeo\.com/.test(item.url)?'Vimeo':'YouTube'}));
 if(!v||!$||!L.Modal||!L.Controller)return native(item);
 stop();if(manual)manual();
 var b=$('<div class="ks-manual ks-wait"></div>'),p,closed=false,hide,ticker,started=false;
 var bar=$('<div class="ks-remote"><button type="button">−10</button><button type="button">Ⅱ</button><button type="button">+10</button><span></span><input type="range" min="0" max="1000" value="0" aria-label="Перемотка"><button type="button" aria-label="Закрыть">×</button></div>');
 var buttons=bar.find('button'),track=bar.find('input'),drag=false;
 b.append(bar);
 function time(n){n=Math.floor(n||0);return Math.floor(n/60)+':'+(n%60<10?'0':'')+n%60;}
 function draw(){
  if(!p||closed)return;
  var s=p.state();
  buttons.eq(1).text(s.paused?'▶':'Ⅱ');
  bar.find('span').text(time(s.time)+' / '+time(s.length));
  if(!drag)track.val(s.length?Math.round(s.time*1000/s.length):0);
 }
 function showBar(){
  if(closed||!p)return;
  clearTimeout(hide);bar.addClass('ks-visible');draw();
  if(!p.state().paused)hide=setTimeout(function(){if(!drag)bar.removeClass('ks-visible');},3000);
 }
 function action(a){
  if(!p||closed||!started)return;
  var s=p.state();
  if(a===10||a===-10)p.seek(s.time+a);
  else{
   var pause=a==='pause'||(a==='toggle'&&!s.paused);
   if(pause!==s.paused)p.pause(pause);
   if(pause)b.removeClass('ks-wait');
  }
  showBar();
 }
 function key(e){
  var code=e.keyCode||e.which;
  var a=({13:'toggle',23:'toggle',32:'toggle',37:-10,39:10,179:'toggle',412:-10,417:10,415:'play',19:'pause',10252:'toggle',413:'stop'})[code];
  a=({Enter:'toggle',ArrowLeft:-10,ArrowRight:10,MediaPlayPause:'toggle',MediaPlay:'play',MediaPause:'pause',MediaRewind:-10,MediaFastForward:10,MediaStop:'stop',' ':'toggle'})[e.key]||a;
  if(!a||closed)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.type!=='keydown'||(e.repeat&&typeof a!=='number'))return;
  if(a==='stop')close();else action(a);
 }
 function close(){
  if(closed)return;closed=true;manual=null;clearInterval(ticker);clearTimeout(hide);
  W.removeEventListener('keydown',key,true);W.removeEventListener('keyup',key,true);if(p)p.destroy();L.Modal.close();L.Controller.toggle('content');
 }
 manual=close;
 L.Modal.open({title:'',html:b,size:'full',onBack:close});L.Modal.render().addClass('ks-cinema');
 bar.on('click',function(e){e.stopPropagation();showBar();});
 buttons.eq(0).on('click',function(){action(-10);});
 buttons.eq(1).on('click',function(){action('toggle');});
 buttons.eq(2).on('click',function(){action(10);});
 buttons.eq(3).on('click',close);
 track.on('input',function(){drag=true;showBar();}).on('change',function(){drag=false;p.seek(p.state().length*Number(track.val())/1000);showBar();});
 b.on('click',function(){action('toggle');}).on('mousemove',showBar);
 W.addEventListener('keydown',key,true);W.addEventListener('keyup',key,true);
 ticker=setInterval(function(){if(bar.hasClass('ks-visible'))draw();},500);
 p=media(b[0],v,true,function(){started=true;b.removeClass('ks-wait');showBar();},function(){close();note('Трейлер недоступен. Попробуйте другой ролик.');},close,function(){b.addClass('ks-wait');});
}
function install(){
 L=W.Lampa;if(!L||!L.Select||!L.Select.show||!L.Listener||W.__ksTrailerCleanV1)return;
 W.__ksTrailerCleanV1=true;
 // Use the public Lampa API directly for the extension checker.
 var events=window.Lampa.Listener;
 var original=L.Select.show;
 L.Select.show=function(options){
  if(options&&/^YouTube\s*[-–—]\s*Трейлеры$/i.test(String(options.title).trim())&&Array.isArray(options.items)){
   stop();var native=options.onSelect,seen=Object.create(null);
   var items=options.items.filter(function(x){return x&&x.id&&x.url&&!x.separator&&trailer.test(x.title)&&!bad.test(x.title);})
    .sort(function(a,b){return rank(b)-rank(a)||(b.time||0)-(a.time||0);})
    .filter(function(x){if(seen[x.id])return false;seen[x.id]=1;return true;});
   if(!items.length)items=[{title:'Полноценный трейлер не найден',noenter:true}];
   options=Object.assign({},options,{items:items,onSelect:typeof native==='function'?function(x){if(!x.noenter)return cinema(x,native);}:native});
   return original.apply(this,[options].concat(Array.prototype.slice.call(arguments,1)));
  }
  return original.apply(this,arguments);
 };
 var style=D.createElement('style');
 var mask='linear-gradient(to right,rgba(0,0,0,.17),rgba(0,0,0,.33) 23%,rgba(0,0,0,.68) 39%,#000 54%,#000 100%),'+
  'linear-gradient(to bottom,rgba(0,0,0,.74),#000 14%,#000 49%,rgba(0,0,0,.93) 54%,rgba(0,0,0,.55) 62%,rgba(0,0,0,.12) 70%,transparent 74%)';
 style.textContent=[
 'body.ks-live .head:before,body.ks-live .head:after,body.ks-live .head__body:before,body.ks-live .head__body:after{background:transparent!important;box-shadow:none!important}',
 'body.ks-live .head{filter:drop-shadow(0 1px 3px rgba(0,0,0,.8))}',
 'body.ks-live .head,body.ks-live .head__body{background:transparent!important;box-shadow:none!important;backdrop-filter:none!important}',
 'body.ks-live .background{opacity:0!important;transition:opacity .8s ease-in-out!important}',
 '.ks-transition .full-start-new__body{min-height:var(--ks-height)}',
 '.ks-transition .full-start-new__left{transition:opacity .52s ease-in-out}',
 '.ks-transition .full-start-new__right{min-width:0;transform:translate3d(0,0,0);transition:transform .52s cubic-bezier(.22,.61,.36,1)!important}',
 '.ks-transition .full-start-new__title,.ks-transition .full-start-new__tagline{transition:none!important}',
 '.ks-cinematic .full-start-new__body{align-items:center}',
 '.ks-cinematic .full-start-new__left{opacity:0;pointer-events:none}',
 '.ks-cinematic .full-start-new__right{transform:translate3d(var(--ks-shift),0,0)}',
 '.ks-cinematic .full-start-new__title{font-size:2.95em!important;max-width:42vw;white-space:normal;overflow-wrap:break-word;line-height:1.09;-webkit-line-clamp:3;line-clamp:3;margin:.16em 0 .35em}',
 '.ks-cinematic .full-start-new__tagline{opacity:0;max-height:0;margin:0;overflow:hidden}',
 '.ks-cinematic .full-start-new__head{font-size:1.06em;max-width:42vw}',
 '.ks-cinematic .full-start-new__rate-line{flex-wrap:wrap;margin-bottom:.7em;max-width:46vw;font-size:.92em}',
 '.ks-cinematic .full-start-new__details{max-width:43vw;margin-bottom:.45em;font-size:1em}',
 '.ks-cinematic .full-start-new__reactions{max-width:46vw;font-size:.93em;margin-bottom:.65em;min-height:2em}',
 '.ks-cinematic .full-start-new__buttons{flex-wrap:wrap;max-width:60vw;overflow:visible}',
 '.ks-cinematic .full-start-new__buttons .full-start__button{margin:.24em .48em .24em 0;font-size:1.17em}',
 '.full-start__background.ks-still-hidden{opacity:0!important;animation:none!important;transition:opacity .8s ease-in-out!important}',
 '.ks-remote{position:absolute;bottom:0;left:0;right:0;z-index:5;display:flex;align-items:center;padding:3em 4vw 4vh;background:linear-gradient(transparent,rgba(0,0,0,.86));color:white;opacity:0;transition:opacity .2s;pointer-events:none}.ks-remote.ks-visible{opacity:1;pointer-events:auto}',
 '.ks-remote button{font:inherit;color:white;background:rgba(255,255,255,.16);border:0;border-radius:50%;min-width:2.8em;height:2.8em;margin:0 .2em;cursor:pointer}.ks-remote span{white-space:nowrap;margin:0 .7em}.ks-remote input{flex:1;min-width:0;width:0;margin-right:1em;cursor:pointer;accent-color:white}',
 '.ks-manual{position:fixed;left:0;top:0;width:100vw;height:100vh;overflow:hidden;background:#000}',
 '.ks-backdrop{position:fixed;overflow:hidden;max-width:none!important;max-height:none!important;border:0;display:block;pointer-events:none;z-index:2;opacity:0;transition:opacity .8s ease-in-out;',
 '-webkit-mask-image:'+mask+';-webkit-mask-composite:source-in;',
 'mask-image:'+mask+';mask-composite:intersect;',
 '-webkit-mask-size:100vw 100vh;-webkit-mask-position:center;-webkit-mask-repeat:no-repeat;',
 'mask-size:100vw 100vh;mask-position:center;mask-repeat:no-repeat}',
 '.ks-film{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}',
 '.ks-backdrop .ks-film,.ks-backdrop .ks-film iframe,.ks-backdrop .ks-film video{max-width:none!important;max-height:none!important}',
 '.ks-film video,.ks-film iframe,.ks-film>div{display:block;width:100%!important;height:100%!important;border:0}',
 '.ks-backdrop .ks-film iframe,.ks-backdrop .ks-film video{position:absolute!important;top:0!important;left:0!important;margin:0!important;padding:0!important;object-position:center!important}',
 '.ks-backdrop video{object-fit:contain}.ks-manual video{object-fit:contain}',
 '.modal.ks-cinema{padding:0!important;background:#000!important;z-index:9999!important}',
 '.ks-cinema .modal__content,.ks-cinema .modal__body,.ks-cinema .scroll,.ks-cinema .scroll__content,.ks-cinema .scroll__body{width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;padding:0!important;margin:0!important;overflow:hidden!important}',
 '.ks-cinema .modal__head,.ks-cinema .modal__footer,.ks-cinema .head-backward{display:none!important}',
 '.ks-wait .ks-film{opacity:0}.ks-wait:after{content:"";position:absolute;top:50%;left:50%;width:2em;height:2em;margin:-1em;border:.18em solid #ffffff38;border-top-color:white;border-radius:50%;animation:ks-spin .8s linear infinite}@keyframes ks-spin{to{transform:rotate(360deg)}}'
 ].join('');D.head.appendChild(style);
 events.follow('full',full);
 L.Listener.follow('activity',function(e){
  if(!active||!e)return;
  var o=active.object;
  if(e.type==='destroy'&&e.object===o||e.type==='start'&&e.object!==o&&(!o||!e.object||!o.activity||o.activity!==e.object.activity))stop();
 });
 if(L.Player&&L.Player.listener&&L.Player.listener.follow)['start','create','external'].forEach(function(k){L.Player.listener.follow(k,stop);});
 W.addEventListener('pagehide',function(){stop();if(manual)manual();});
 function announce(){
  note('Trailer Clean 2.8.8 · RU → любой язык');
  // Repeat the extension check once on this device. Only inspect text, never execute.
  var url='https://is.gd/PgAK8L',flag='ksChecked283';
  try{
   if(!L.Plugins||!L.Plugins.loaded||L.Plugins.loaded().indexOf(url)<0||!L.Reguest||W.sessionStorage.getItem(flag))return;
   W.sessionStorage.setItem(flag,'1');
   setTimeout(function(){
    if(active||manual)return;
    try{
     var req=new L.Reguest();req.timeout(5000);
     req.native(url,function(str){
      if(typeof str!=='string'||active||manual)return;
      var version=/Lampa Trailer Clean (\d+\.\d+\.\d+)/.exec(str);
      if(version&&version[1]!=='2.8.8')note('Проверка ссылки · получена версия '+version[1]);
      else if(!/Lampa\./.test(str))note(/<html|<!doctype/i.test(str)?'Проверка ссылки · пришла HTML-страница':'Проверка ссылки · нет кода Lampa');
     },function(){},false,{dataType:'text'});
    }catch(ignore){}
   },4000);
  }catch(ignore){}
 }
 if(W.appready)announce();else L.Listener.follow('app',function(e){if(e.type==='ready')announce();});
}
install();
if(!W.__ksTrailerCleanV1&&initialEvents)initialEvents.follow('app',function(e){if(e.type==='ready')install();});
})(window,document);
