const $=id=>document.getElementById(id),au=$('audio');
let db,songs=[],artists=[],lists=[],queue=[],qi=0,shuffle=false,repeat=0,editing=null,user=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const urls=new Map(),url=b=>b?(urls.has(b)||urls.set(b,URL.createObjectURL(b)),urls.get(b)):'';
const fmt=s=>isFinite(s)?`${s/60|0}:${String(s%60|0).padStart(2,'0')}`:'0:00';
const req=r=>new Promise((y,n)=>{r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)});
const os=(n,m)=>db.transaction(n,m).objectStore(n);
const put=async(n,o)=>(o.id=await req(os(n,'readwrite').put(o)),o);
const del=(n,id)=>req(os(n,'readwrite').delete(id));
const song=id=>songs.find(s=>s.id===id),artist=id=>artists.find(a=>a.id===id);
const who=s=>artist(s.artistId)?.name||s.artist||'Unknown Artist';
const ids=p=>(p.songs||[]).map(x=>x?.id??x).filter(song);
function albums(){const m=new Map;for(const s of songs){if(!s.albumName)continue;const k=(s.artistId||0)+'~'+s.albumName;
 if(!m.has(k)){const x=artist(s.artistId)?.albums?.find(a=>a.name===s.albumName);m.set(k,{k,name:s.albumName,artistId:s.artistId,by:who(s),cover:x?.coverBlob,year:x?.year,songs:[]})}m.get(k).songs.push(s)}return[...m.values()]}
const cover=s=>s&&(albums().find(a=>a.songs.includes(s))?.cover||artist(s.artistId)?.coverBlob);
const art=(b,n,c='')=>b?`<img class="art ${c}" src="${url(b)}" alt="">`:`<div class="art ${c}">${esc((n||'♪')[0])}</div>`;
const card=(href,b,n,sub,c)=>`<a class="card" href="${href}">${art(b,n,c)}<div>${esc(n)}</div><p>${esc(sub)}</p></a>`;
const row=(title,cards,empty)=>`<h2>${title}</h2>${cards.length?`<div class="row">${cards.join('')}</div>`:`<p>${empty}</p>`}`;
const aCard=a=>card('#/artist/'+a.id,a.coverBlob,a.name,'Artist','round');
const alCard=a=>card('#/album/'+encodeURIComponent(a.k),a.cover,a.name,a.by);
const pCard=p=>card('#/playlist/'+p.id,null,p.name,ids(p).length+' songs');
function tracks(l,pl){if(!l.length)return'<p>No songs yet. Add music from Your Library or the + button.</p>';
 return`<div data-list="${l.map(s=>s.id)}">${l.map(s=>`<div class="song" data-id="${s.id}">${art(cover(s),s.title)}<div class="t" data-do="play"><div>${esc(s.title)}</div><div><a href="#/artist/${s.artistId}">${esc(who(s))}</a></div></div><span>${s.duration?fmt(s.duration):''}</span>
 <button data-do="like" class="${s.liked?'on':''}" title="Like">${s.liked?'♥':'♡'}</button><button data-do="queue" title="Add to queue">≡+</button><button data-do="addpl" title="Add to playlist">＋</button><button data-do="lrc" title="Add .lrc lyrics">📝</button>
 <button data-do="${pl?'unpl':'remove'}" title="${pl?'Remove from playlist':'Delete from library'}">✕</button></div>`).join('')}</div>`}
const playBtns=l=>`<div class="act" data-list="${l.map(s=>s.id)}"><button class="pri" data-do="playall">Play</button><button data-do="shuffleall">Shuffle</button></div>`;
const by=(k,n=10)=>songs.filter(s=>s[k]).sort((a,b)=>b[k]-a[k]).slice(0,n);
const sCards=l=>l.map(s=>`<a class="card" data-do="one" data-id="${s.id}">${art(cover(s),s.title)}<div>${esc(s.title)}</div><p>${esc(who(s))}</p></a>`);
function results(q){q=q.toLowerCase();const h=x=>x.toLowerCase().includes(q);
 return row('Artists',artists.filter(a=>h(a.name)).map(aCard),'No matching artists')+'<h2>Songs</h2>'+tracks(songs.filter(s=>h(s.title+' '+who(s))))+row('Albums',albums().filter(a=>h(a.name+' '+a.by)).map(alCard),'No matching albums')+row('Playlists',lists.filter(p=>h(p.name)).map(pCard),'No matching playlists')}
function render(){const [,v='home',p='']=location.hash.split('/'),id=+p,al=albums();let h;
 const liked=songs.filter(s=>s.liked);
 if(v==='search')h='<h1>Search</h1><input id="q" placeholder="Artists, songs, albums, playlists"><div id="res">'+results('')+'</div>';
 else if(v==='library')h=`<h1>Your Library</h1><div class="act"><label class="btn pri">Add music<input type="file" id="imp" accept="audio/*,.m4a,.flac" multiple hidden></label><button data-do="auth">${user?'Sign out '+esc(user.email):'Sign in'}</button></div>${tracks(songs)}`;
 else if(v==='artists')h='<h1>Artists</h1>'+row('',artists.map(aCard),'No artists');
 else if(v==='albums')h='<h1>Albums</h1>'+row('',al.map(alCard),'Albums appear when you add one with the + button.');
 else if(v==='playlists')h='<h1>Playlists</h1><div class="act"><button class="pri" data-do="newpl">New playlist</button></div>'+row('',lists.map(pCard),'No playlists yet');
 else if(v==='liked')h='<h1>Liked Songs</h1>'+playBtns(liked)+tracks(liked);
 else if(v==='playlist'&&lists.some(x=>x.id===id)){const l=lists.find(x=>x.id===id),s=ids(l).map(song);h=`<h1>${esc(l.name)}</h1>${playBtns(s)}<div class="act" data-id="${id}"><button data-do="rename">Rename</button><button data-do="delpl">Delete playlist</button></div>${tracks(s,true)}`}
 else if(v==='album'&&al.some(a=>a.k===decodeURIComponent(p))){const a=al.find(a=>a.k===decodeURIComponent(p));h=`<div class="hero">${art(a.cover,a.name)}<div><h1>${esc(a.name)}</h1><p><a href="#/artist/${a.artistId}">${esc(a.by)}</a> ${a.year||''}</p></div></div>${playBtns(a.songs)}${tracks(a.songs)}`}
 else if(v==='artist'&&artist(id)){const a=artist(id),s=songs.filter(x=>x.artistId===id),singles=s.filter(x=>!x.albumName);
  h=`<div class="hero" ${a.coverBlob?`style="background-image:linear-gradient(#0003,var(--c)),url('${url(a.coverBlob)}')"`:''}>${art(a.coverBlob,a.name,'round')}<div><h1>${esc(a.name)}</h1><p>${(a.monthlyListeners||0).toLocaleString()} monthly listeners</p></div></div>${playBtns(s)}<div class="act" data-id="${id}"><button data-do="edit">Edit or add songs</button></div><p>${esc(a.bio)}</p><h2>Popular</h2>${tracks([...s].sort((x,y)=>(y.plays||0)-(x.plays||0)).slice(0,5))}${row('Albums',al.filter(x=>x.artistId===id).map(alCard),'No albums yet')}<h2>Singles</h2>${tracks(singles)}<h2>All tracks</h2>${tracks(s)}`}
 else if(v==='queue')h='<h1>Queue</h1>'+tracks(queue.slice(qi).map(song).filter(Boolean));
 else if(v==='lyrics'){const s=song(queue[qi]);h=`<h1>${esc(s?.title||'Lyrics')}</h1><div id="lyrics">${s?.lyrics?.length?s.lyrics.map(l=>`<p>${esc(l.text||'♪')}</p>`).join(''):'<p>No lyrics. Use 📝 on a song to add an .lrc file.</p>'}</div>`}
 else h=`<h1>Good ${['night','morning','afternoon','evening'][new Date().getHours()/6|0]}${user?', '+esc(user.email.split('@')[0]):''}</h1>`+row('Featured artists',artists.map(aCard),'')+row('Your playlists',lists.map(pCard),'No playlists yet')+row('Recently played',sCards(by('lastPlayed')),'Nothing played yet')+row('Popular songs',sCards(by('plays')),'Your most played songs show here')+row('Recommended albums',al.map(alCard),'No albums yet')+row('Recently added',sCards(by('addedAt')),'Add music to get started');
 $('view').innerHTML=h;
 $('nav').innerHTML='<b>LLPS Music</b>'+[['home','Home'],['search','Search'],['library','Your Library'],['artists','Artists'],['albums','Albums'],['playlists','Playlists'],['liked','Liked Songs']].map(([k,n])=>`<a class="${v===k?'on':''}" href="#/${k}">${n}</a>`).join('');now();tick()}
function now(){const s=song(queue[qi]);$('now').innerHTML=s?`<a href="#/album/${encodeURIComponent(albums().find(a=>a.songs.includes(s))?.k||'')}">${art(cover(s),s.title)}</a><div class="t"><div>${esc(s.title)}</div><a href="#/artist/${s.artistId}">${esc(who(s))}</a></div>`:'<p>Nothing playing</p>'}
function load(){const s=song(queue[qi]);if(!s)return;au.src=url(s.audioBlob);au.play().catch(()=>alert('This browser could not play that file.'));s.plays=(s.plays||0)+1;s.lastPlayed=Date.now();put('songs',s);now();
 if(navigator.mediaSession)navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:who(s)});if(/lyrics|queue/.test(location.hash))render()}
function play(l,start,sh=shuffle){queue=[...l];if(sh){queue.sort(()=>Math.random()-.5);if(start)queue=[start,...queue.filter(x=>x!==start)]}qi=Math.max(0,queue.indexOf(start));load()}
function step(d,auto){if(auto&&repeat===2)return load();if(d<0&&au.currentTime>3)return au.currentTime=0;let n=qi+d;if(n>=queue.length){if(auto&&!repeat)return;n=0}qi=Math.max(0,n);load()}
function tick(){$('cur').textContent=fmt(au.currentTime);$('dur').textContent=fmt(au.duration);$('bar').value=au.currentTime/au.duration*100||0;
 const s=song(queue[qi]),ps=document.querySelectorAll('#lyrics p');if(s?.lyrics?.length){let i=-1;s.lyrics.forEach((l,n)=>{if(l.time<=au.currentTime)i=n});ps.forEach((p,n)=>{if(n===i&&!p.className)p.scrollIntoView({block:'center'});p.className=n===i?'on':''})}}
const pick=(accept,fn)=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>fn(i.files[0]);i.click()};
const length=f=>new Promise(y=>{const a=new Audio,u=URL.createObjectURL(f),done=d=>{URL.revokeObjectURL(u);y(d)};a.onloadedmetadata=()=>done(a.duration);a.onerror=()=>done(0);a.src=u});
async function addSongs(files,a,album=''){for(const f of files)songs.push(await put('songs',{title:f.name.replace(/\.[^.]+$/,''),artist:a?.name||'Unknown Artist',artistId:a?.id??null,albumName:album,audioBlob:f,type:f.type,duration:await length(f),addedAt:Date.now()}))}
function openArtist(a){editing=a;const f=$('artistForm');f.reset();if(a){f.elements.name.value=a.name;f.listeners.value=a.monthlyListeners;f.bio.value=a.bio}$('artistDlg').showModal()}
const actions={
 play:(s,l)=>play(l,s.id),one:s=>play([s.id],s.id),playall:(s,l)=>play(l,null,false),shuffleall:(s,l)=>play(l,null,true),
 like:s=>{s.liked=!s.liked;return put('songs',s)},
 queue:s=>{queue.push(s.id);if(queue.length===1){qi=0;load()}},
 addpl:async s=>{const n=prompt('Add to which playlist? Type a name.\n'+lists.map(p=>p.name).join(', '))?.trim();if(!n)return;let p=lists.find(p=>p.name.toLowerCase()===n.toLowerCase());if(!p)lists.push(p={name:n,songs:[],createdAt:Date.now()});if(!ids(p).includes(s.id))p.songs=[...ids(p),s.id];await put('playlists',p)},
 unpl:(s,l,id)=>{const p=lists.find(p=>p.id===+location.hash.split('/')[2]);p.songs=ids(p).filter(x=>x!==s.id);return put('playlists',p)},
 remove:async s=>{if(!confirm(`Delete "${s.title}" from your library?`))return;if(queue[qi]===s.id){au.pause();au.removeAttribute('src')}const c=queue[qi];queue=queue.filter(x=>x!==s.id);qi=Math.max(0,queue.indexOf(c));songs=songs.filter(x=>x!==s);await del('songs',s.id)},
 lrc:s=>pick('.lrc',async f=>{s.lyrics=(await f.text()).split(/\r?\n/).flatMap(line=>{const text=line.replace(/\[[^\]]*\]/g,'').trim();return[...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)].map(m=>({time:+m[1]*60+ +m[2],text}))}).sort((a,b)=>a.time-b.time);if(!s.lyrics.length)return alert('No timed lines found in that file.');await put('songs',s);alert('Lyrics added.')}),
 newpl:async()=>{const n=prompt('Playlist name')?.trim();if(n)lists.push(await put('playlists',{name:n,songs:[],createdAt:Date.now()}))},
 rename:(s,l,id)=>{const p=lists.find(p=>p.id===id),n=prompt('New name',p.name)?.trim();if(n){p.name=n;return put('playlists',p)}},
 delpl:async(s,l,id)=>{if(!confirm('Delete this playlist?'))return;await del('playlists',id);lists=lists.filter(p=>p.id!==id);location.hash='#/playlists'},
 edit:(s,l,id)=>openArtist(artist(id)),
 auth:async()=>{if(!user)return $('authDlg').showModal();await sb.auth.signOut()}
};
document.addEventListener('click',async e=>{if(e.target.closest('[data-close]'))return e.target.closest('dialog').close();
 if(e.target.closest('#now')&&!e.target.closest('a'))return $('player').classList.toggle('full');
 if(e.target.closest('a[href]'))return $('player').classList.remove('full');
 const el=e.target.closest('[data-do]');if(!el)return;const owner=el.closest('[data-id]'),id=+owner?.dataset.id,list=el.closest('[data-list]')?.dataset.list;
 await actions[el.dataset.do](song(id),list?list.split(',').map(Number):[],id);if(!['play','one','playall','shuffleall','lrc'].includes(el.dataset.do))render()});
document.addEventListener('input',e=>{if(e.target.id==='q')$('res').innerHTML=results(e.target.value)});
document.addEventListener('change',async e=>{if(e.target.id==='imp'){await addSongs(e.target.files);render()}});
$('fab').onclick=()=>openArtist(null);
$('artistForm').onsubmit=async e=>{e.preventDefault();const f=e.target,a=editing||{albums:[],createdAt:Date.now()},album=f.album.value.trim();
 Object.assign(a,{name:f.elements.name.value.trim(),monthlyListeners:+f.listeners.value,bio:f.bio.value});if(f.cover.files[0])a.coverBlob=f.cover.files[0];
 if(album){a.albums=a.albums||[];let x=a.albums.find(x=>x.name===album);if(!x)a.albums.push(x={name:album});if(f.year.value)x.year=f.year.value;if(f.albumCover.files[0])x.coverBlob=f.albumCover.files[0]}
 try{await put('artists',a);if(!editing)artists.push(a);await addSongs(f.audio.files,a,album);$('artistDlg').close();location.hash='#/artist/'+a.id;render()}catch(err){alert('Could not save: '+err.message)}};
$('pp').onclick=()=>!au.src?songs.length&&play(songs.map(s=>s.id)):au.paused?au.play():au.pause();
au.onplay=au.onpause=()=>$('pp').textContent=au.paused?'▶':'⏸';
au.ontimeupdate=au.onloadedmetadata=tick;au.onended=()=>step(1,true);
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
$('shuf').onclick=e=>{shuffle=!shuffle;e.target.className=shuffle?'on':'';const rest=queue.slice(qi+1);if(shuffle)queue.splice(qi+1,rest.length,...rest.sort(()=>Math.random()-.5))};
$('rep').onclick=e=>{repeat=(repeat+1)%3;e.target.className=repeat?'on':'';e.target.textContent=repeat===2?'↻1':'↻'};
$('bar').oninput=e=>{if(au.duration)au.currentTime=e.target.value/100*au.duration};
au.volume=$('vol').value=+(localStorage.getItem('llpsVolume')??.8);$('vol').oninput=e=>{au.volume=e.target.value;localStorage.setItem('llpsVolume',au.volume)};
// Supabase (publishable key, same project as before)
const sb=window.supabase?.createClient('https://obrywfeikgnetzycenvn.supabase.co','sb_publishable_sCfE7J6Wxes9YEhouwo1Hg_fH759ITH');
$('authForm').onsubmit=async e=>{e.preventDefault();const f=e.target,c={email:f.email.value,password:f.pass.value};if(!sb)return $('authMsg').textContent='Sign-in needs an internet connection.';
 const up=e.submitter?.value==='up';const{error}=up?await sb.auth.signUp({...c,options:{emailRedirectTo:'https://meriq61.github.io/LLPS-APP/'}}):await sb.auth.signInWithPassword(c);
 $('authMsg').textContent=error?error.message:up?'Check your email to confirm your account.':'';if(!error&&!up)$('authDlg').close()};
(async()=>{const o=indexedDB.open('LLPSMusicDB',2);o.onupgradeneeded=()=>['songs','playlists','artists'].forEach(n=>o.result.objectStoreNames.contains(n)||o.result.createObjectStore(n,{keyPath:'id',autoIncrement:true}));
 db=await req(o);[songs,artists,lists]=await Promise.all(['songs','artists','playlists'].map(n=>req(os(n).getAll())));
 for(const name of['Travis Scott','Pop Smoke'])if(!artists.some(a=>a.name.toLowerCase()===name.toLowerCase()))artists.push(await put('artists',{name,monthlyListeners:0,bio:'',albums:[],createdAt:Date.now()}));
 addEventListener('hashchange',()=>{render();$('view').scrollTop=0});render();
 if(sb){sb.auth.onAuthStateChange((_,s)=>{user=s?.user||null;render()});const{data}=await sb.auth.getSession();if(!data.session&&navigator.onLine)$('authDlg').showModal()}
 navigator.serviceWorker?.register('sw.js');navigator.storage?.persist?.()})().catch(e=>$('view').textContent='Could not open your library: '+e.message);
