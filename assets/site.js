/* The scroll story. The words, tools, jobs and education come from the content folder (edited in Pages CMS). */
const { site: SITE, tools: SKILLS, work: JOBS, education: EDU } = window.CONTENT;
/* PHOTO POSES — drop transparent PNGs of you into assets/poses/ and the
   illustrated character is swapped for them automatically (see the README there).
   hand: where the hands are in the pull image, as [x, y] fractions (0–1) — the rope ties there.
   h: height compared with the standing image (sitting is shorter). */
const POSE_IMAGES = {
  // h: image height compared to him standing (1).  frames/cols: moving pose, a sheet of frames (made by tools/make_moving_poses.py)
  stand : { src:'assets/poses/stand.webp' },
  walk  : { src:'assets/poses/walk-move.webp', h:1.055, frames:12, cols:6, stride:.72 },     // stride: distance of one full step cycle
  pull  : { src:'assets/poses/pull-move.webp', h:.95,   frames:12, cols:6, stride:.9, hand:[.115, .457],
            dy:[0,.002,-.009,-.019,-.028,-.029,-.016,.017,.002,-.013,-.025,-.024] },         // dy: how far the hands bob in each frame
  hi    : { src:'assets/poses/hi-move.webp',   h:1.025, frames:8,  cols:4, ms:95 },          // ms: waves by itself, time per frame
  tada  : { src:'assets/poses/tada.webp',   h:1.12 },
  lean  : { src:'assets/poses/lean.webp',   edge:.2, rest:.183 },    // edge/rest: where the top corner of the N sits under his hand
  sit   : { src:'assets/poses/sit-namaste.webp', h:.64 },
  point : { src:'assets/poses/point.webp',  edge:.2, rest:.185 },
  scroll: { src:'assets/poses/scroll.webp', h:1.12, tip:.17 },   // tip: where the fingertip is, left to right
                // phone opening
  arms  : { src:'assets/poses/arms-crossed.webp', optional:true },   // phone: confident close-up under the name (uses 'stand' until this photo exists)
  jump  : { src:'assets/poses/jump.webp',   h:1, grip:[.5, .03] },   // phone opening
};

/* =========================================================
   BUILD PAGE CONTENT
   ========================================================= */
const $ = id => document.getElementById(id);
$('yr').textContent = new Date().getFullYear();
$('word').innerHTML = [...'JASON'].map(c=>`<span>${c}</span>`).join('');
const letters = [...$('word').children];
$('roles').innerHTML = (SITE.roles || []).map(r => `<span>${esc(r)}</span>`).join('');
$('facts').innerHTML = (SITE.facts || []).map(f => `<div class="fact reveal"><small>${esc(f.label)}</small><div><b>${esc(f.big)}</b><p>${esc(f.text)}</p></div></div>`).join('');
$('eduList').innerHTML = EDU.map((e, n) => `<div class="card${n % 2 ? ' alt' : ''}"><span class="yr">${esc(e.years)}</span><h3>${esc(e.course)}</h3><p>${esc(e.place)}</p></div>`).join('');
$('eduList').classList.toggle('many', EDU.length > 2);
$('email').textContent = SITE.email || ''; $('email').href = 'mailto:' + (SITE.email || '');
if (SITE.resume) { $('resume').href = filePath(SITE.resume); $('resume').download = 'Jason-Samuel-Resume.pdf'; $('resume').hidden = false; }
const social = (SITE.social || []).filter(s => /^https?:\/\//.test(s.link || ''));
$('social').innerHTML = social.map(s => `<li><a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.name)} <span aria-hidden="true">↗</span></a></li>`).join('');
$('social').hidden = !social.length;
const desc = $('desc');
desc.innerHTML = esc(SITE.intro).trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ');
const words = [...desc.querySelectorAll('.w')], roles = [...$('roles').children];

const hex = (c, d) => /^#[0-9a-f]{3,8}$/i.test(c || '') ? c : d;
const tileHTML = s => { const box = hex(s.boxColor, '#0a0a0a');
  return `<span class="tile" style="color:${hex(s.letterColor, '#ffffff')};background:${box};border-color:${box}">${esc(s.letters || (s.name || '').slice(0,2))}</span>`; };
const toolCard = s => {
  const el = document.createElement('div'); el.className = 'tool';
  el.innerHTML = `<span class="ic">${s.logo || s.icon ? `<img src="${s.logo ? esc(filePath(s.logo)) : `https://cdn.simpleicons.org/${encodeURIComponent(s.icon.trim().toLowerCase())}/0a0a0a`}" alt="">` : tileHTML(s)}</span><span>${esc(s.name)}</span>`;
  const img = el.querySelector('img');
  if (img) img.onerror = () => { img.parentElement.innerHTML = tileHTML(s); };
  return el;
};
/* three endless rows.  dir: 1 = left to right, -1 = right to left.  speed: pixels per second.  drag: how much scrolling pushes it */
const ROWS = [{dir:1, speed:34, drag:4.5}, {dir:-1, speed:26, drag:3.2}, {dir:1, speed:42, drag:5.5}];
ROWS.forEach((r, n) => {
  const row = document.createElement('div'), part = SKILLS.filter((_, i) => i % 3 === n), list = part.length ? part : SKILLS;
  r.copies = Math.max(5, Math.ceil(25 / (list.length || 1)));      // always enough cards to fill the row
  row.className = 'trow';
  r.track = document.createElement('div'); r.track.className = 'track'; r.pos = 0;
  for (let c = 0; c < r.copies; c++) list.forEach(s => { const el = toolCard(s); if (c) el.setAttribute('aria-hidden', 'true'); r.track.appendChild(el); });
  row.appendChild(r.track); $('tools').appendChild(row); r.row = row;
});
function moveTools(u, dt){
  ROWS.forEach(r => {
    const set = r.track.scrollWidth / r.copies; if (!set) return;
    if (!reduce) r.pos += r.speed * dt / 1000;
    const off = (((r.pos + u*r.drag) % set) + set) % set;
    r.track.style.transform = `translate3d(${r.dir > 0 ? off - set : -off}px,0,0)`;
  });
}
const cards = [...document.querySelectorAll('.card')];

JOBS.forEach(j=>{
  const el = document.createElement('div'); el.className = 'job reveal';
  el.innerHTML = `<span class="yr">${esc(j.years)}</span><span class="dot"></span><div class="body"><h3>${esc(j.role)}</h3><p class="where">${esc(j.place)}</p><ul>${(j.points || []).map(p=>`<li>${esc(p)}</li>`).join('')}</ul></div>`;
  $('journeyList').appendChild(el);
});
const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }), {threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>io.observe(el));

/* =========================================================
   THE CHARACTER — an illustrated Jason built from joints
   Angles in degrees: 0 = straight down, 90 = right, -90 = left, 180 = up
   ========================================================= */
const POSES = {
  stand : {lean:0,  tilt:0,  ls:-10, le:-4,  rs:10,  re:4,   lh:-5,  lk:0,   rh:5,  rk:0,    sit:0,  face:0},
  pull  : {lean:20, tilt:-6, ls:-62, le:-12, rs:-52, re:-18, lh:-5,  lk:0,   rh:5,  rk:0,    sit:0,  face:4},
  tada  : {lean:0,  tilt:5,  ls:-140,le:-15, rs:140, re:15,  lh:-12, lk:0,   rh:12, rk:0,    sit:0,  face:0},
  sit   : {lean:0,  tilt:6,  ls:-20, le:-22, rs:20,  re:22,  lh:-80, lk:150, rh:80, rk:-150, sit:57, face:-2},
  point : {lean:-3, tilt:-6, ls:-96, le:-4,  rs:34,  re:-66, lh:-8,  lk:0,   rh:6,  rk:0,    sit:0,  face:-4},
};
POSES.arms = POSES.stand;
Object.assign(POSES, {
  lean  : POSES.point,
                                // drawn versions of the phone-opening poses
  walk  : POSES.stand,
  hi    : {...POSES.stand, rs:150, re:20, tilt:5},
  scroll: {...POSES.stand, rs:172, re:4},
  jump  : {...POSES.tada, ls:-165, rs:165, le:0, re:0, lk:-25, rk:25},
});
const FALLBACK = { arms:'stand', lean:'point', hi:'tada', scroll:'stand', jump:'tada', walk:'stand' };
const KEYS = Object.keys(POSES.stand);

/* Timeline, in "scroll units" (0–600). x: fraction of width, or 'ps'/'pe' = start/end of the rope pull */
const OPEN = 120;                                  // the story after the opening runs on its own clock: u = t - OPEN
const LEAN = [                                     // every screen: hand resting on the big N, then sit
  {at:300, pose:'lean', x:'n', f:1, d:'n'},
  {at:380, pose:'lean', x:'n', f:1, d:'n'},
  {at:425, pose:'sit',  x:'st', f:1, d:'sit'},
];
/* How much scrolling each scene takes: [scroll distance in % of a screen, timeline position reached].
   Make a number smaller = that scene needs less scrolling. The totals must match .stage height minus 100vh. */
const SCROLL_DESKTOP = [[0,0], [90,170], [22,230], [33,290], [45,380], [80,540], [45,640], [45,720]];     // = 360
const SCROLL_PHONE   = [[0,180], [50,262], [50,380], [80,540], [50,640], [50,720]];                       // = 280
function scrollToTimeline(p, map){
  let left = p * map.reduce((n, m) => n + m[0], 0);
  for (let i = 1; i < map.length; i++) {
    if (left <= map[i][0]) return map[i-1][1] + (map[i][1] - map[i-1][1]) * left / map[i][0];
    left -= map[i][0];
  }
  return map[map.length-1][1];
}
const TL_DESKTOP = [
  {at:0,   pose:'pull',  x:'ps', f:1, d:'n'},
  {at:170, pose:'pull',  x:'px', f:1, d:'n', walk:true, linear:true},   // panels 1–4: drag the name in
  {at:215, pose:'tada',  x:'n', f:1, d:'n'},                           // panel 5: ta-da!
  {at:225, pose:'tada',  x:'n', f:1, d:'n'},
  {at:236, pose:'hi',    x:'n', f:1, d:'n'},                     // waves
  {at:278, pose:'hi',    x:'n', f:1, d:'n'},
  ...LEAN,
  {at:540, pose:'sit',   x:'st', f:1, d:'sit'},
  {at:580, pose:'point', x:'tr', f:1, d:'big'},                           // panel 7: point at tools
  {at:635, pose:'point', x:'tr', f:1, d:'big'},
  {at:648, pose:'stand', x:'tr', f:-1, d:'big'},                          // turn around
  {at:698, pose:'stand', x:'ed', f:-1, walk:true, d:'big'},               // walk across
  {at:720, pose:'point', x:'ed', f:-1, d:'big'},                          // panel 8: point at education
];
/* Phones get their own opening. After it, the story is the same as desktop.
   y: feet height as a fraction of the screen above the floor.  d: size (0.4 = far away, 'n' = the size that fits beside the name) */
const TL_PHONE = [
  {at:0,   pose:'walk',   x:-.15, f:1, d:.42, y:.24},               // 1. far away
  {at:90,  pose:'walk',   x:.5,  f:1, walk:true, linear:true, d:1.45},     //    walks up to you
  {at:104, pose:'hi',     x:.5,  f:1, d:1.45},                             // 2. "Hi!"
  {at:146, pose:'hi',     x:.5,  f:1, d:1.45},
  {at:160, pose:'scroll', x:.5,  f:1, d:1.45},                             // 3. "Scroll"
  {at:200, pose:'scroll', x:.5,  f:1, d:1.45},
  {at:222, pose:'jump',   x:.5,  f:1, y:.1, d:1.3},                      // 4. jumps, grabs the rope…
  {at:246, pose:'jump',   x:.5,  f:1, d:1.3},                             //    …and pulls JASON down
  {at:260, pose:'stand',  x:.5,  f:1, d:1.3},
  {at:290, pose:'arms',   x:.5,  f:1, d:'hero'},                           // 5. steps up close under the big name and fills the screen
  {at:380, pose:'arms',   x:.5,  f:1, d:'hero'},
  {at:425, pose:'sit',    x:.5,  f:1, d:'sit'},                            // 6. sits in the centre under the text
  {at:538, pose:'sit',    x:.5,  f:1, d:'sit'},
  {at:556, pose:'sit',    x:.5,  f:1, d:'sit', y:-.5},                     //    ducks down…
  {at:557, pose:'scroll', x:.5,  f:1, d:'tools', y:-.6},
  {at:584, pose:'scroll', x:.5,  f:1, d:'tools'},                          // 7. …pops up close, pointing up at the tools
  {at:636, pose:'scroll', x:.5,  f:1, d:'tools'},
  {at:660, pose:'scroll', x:.5,  f:1, d:'tools', y:-.6},
  {at:661, pose:'scroll', x:.5,  f:-1, d:'edu', y:-.6},
  {at:698, pose:'scroll', x:.5,  f:-1, d:'edu'},                           // 8. pops up again, pointing at education with the other hand
  {at:720, pose:'scroll', x:.5,  f:-1, d:'edu'},
];

const NS = 'http://www.w3.org/2000/svg', rig = $('rig');
const mk = (tag, attrs, parent=rig) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };
const C = { cream:'#f4f4f2', cloth:'#1d1d1d', skin:'#9a6444', beard:'#141414', ink:'#0a0a0a', rope:'#ff4d00' };

const ground = mk('line', {stroke:'rgba(10,10,10,.14)', 'stroke-width':1});
const rope   = mk('path', {fill:'none', stroke:C.rope, 'stroke-width':3.2, 'stroke-linecap':'round'});
const body   = mk('g', {});
const limb = (w) => ({ o: mk('path',{fill:'none',stroke:C.ink,'stroke-width':w+5,'stroke-linecap':'round','stroke-linejoin':'round'},body),
                       i: mk('path',{fill:'none',stroke:C.cloth,'stroke-width':w,'stroke-linecap':'round','stroke-linejoin':'round'},body) });
const legL = limb(15), shoeL = mk('ellipse',{rx:12,ry:6.5,fill:'#ffffff',stroke:C.ink,'stroke-width':2},body);
const legR = limb(15), shoeR = mk('ellipse',{rx:12,ry:6.5,fill:'#ffffff',stroke:C.ink,'stroke-width':2},body);
const torso = mk('path',{fill:C.cloth,stroke:C.ink,'stroke-width':2.5,'stroke-linejoin':'round'},body);
const placket = mk('path',{fill:'none',stroke:'rgba(255,255,255,.3)','stroke-width':1.5},body);
const armL = limb(12), handL = mk('circle',{r:6.5,fill:C.skin,stroke:C.ink,'stroke-width':2},body);
const watch = mk('circle',{r:3.2,fill:'#ff4d00'},body);
const armR = limb(12), handR = mk('circle',{r:6.5,fill:C.skin,stroke:C.ink,'stroke-width':2},body);
const head = mk('g',{},body);
mk('circle',{cx:-20,cy:2,r:5,fill:C.skin,stroke:C.ink,'stroke-width':2},head);
mk('circle',{cx:20,cy:2,r:5,fill:C.skin,stroke:C.ink,'stroke-width':2},head);
mk('circle',{r:21,fill:C.skin,stroke:C.ink,'stroke-width':2.5},head);
mk('ellipse',{cx:-7,cy:-13,rx:6,ry:3,fill:'rgba(255,255,255,.18)'},head);
const face = mk('g',{},head);
mk('path',{d:'M-19.5 1 Q-19 25 0 27.5 Q19 25 19.5 1 Q14 9 6 8.5 Q0 7 -6 8.5 Q-14 9 -19.5 1Z',fill:C.beard},face);
mk('path',{d:'M-5 15 Q0 19 5 15',fill:'none',stroke:'#f4f4f2','stroke-width':1.6,'stroke-linecap':'round'},face);
mk('rect',{x:-15,y:-7,width:12.5,height:9.5,rx:3,fill:'rgba(255,255,255,.1)',stroke:C.ink,'stroke-width':2.3},face);
mk('rect',{x:2.5,y:-7,width:12.5,height:9.5,rx:3,fill:'rgba(255,255,255,.1)',stroke:C.ink,'stroke-width':2.3},face);
mk('path',{d:'M-2.5 -3 L2.5 -3',stroke:C.ink,'stroke-width':2},face);
mk('circle',{cx:-8.5,cy:-2,r:1.7,fill:C.ink},face); mk('circle',{cx:8.5,cy:-2,r:1.7,fill:C.ink},face);
const bang = mk('text',{'font-family':'Anton, Impact, sans-serif','font-size':40,fill:'#ff4d00','text-anchor':'middle',opacity:0},body);
bang.textContent = '!';

const rad = d => d*Math.PI/180, dir = (a,l) => [Math.sin(rad(a))*l, Math.cos(rad(a))*l];
const add = (p,q) => [p[0]+q[0], p[1]+q[1]];
const pts = a => 'M' + a.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');

/* draws the character; returns hand position in rig units */
function drawRig(P){
  const L = rad(P.lean), up = [Math.sin(L), -Math.cos(L)], pr = [Math.cos(L), Math.sin(L)];
  const at = (u, s) => [up[0]*u + pr[0]*s, up[1]*u + pr[1]*s];
  const leg = (hx, a, k) => { const h=[hx,0], kn=add(h,dir(a,40)), ft=add(kn,dir(a+k,40)); return [h,kn,ft]; };
  const arm = (side, a, e) => { const s=at(60, side*19), el=add(s,dir(a,32)), hd=add(el,dir(a+e,30)); return [s,el,hd]; };
  const lL = leg(-8,P.lh,P.lk), lR = leg(8,P.rh,P.rk);
  [[legL,lL,shoeL,-1],[legR,lR,shoeR,1]].forEach(([g,p,sh,sd])=>{ const d=pts(p); g.o.setAttribute('d',d); g.i.setAttribute('d',d);
    sh.setAttribute('cx',p[2][0]+sd*3+P.face*.6); sh.setAttribute('cy',p[2][1]+4); });
  const bl=[-16,6], br=[16,6], tl=at(63,-21), tr=at(63,21), tc=at(72,0);
  torso.setAttribute('d',`M${bl} L${tl} Q${tc} ${tr} L${br} Q0 10 ${bl}Z`.replace(/,/g,' '));
  placket.setAttribute('d', pts([at(60,1.5), [1.5,7]]));
  const aL = arm(-1,P.ls,P.le), aR = arm(1,P.rs,P.re);
  [[armL,aL,handL],[armR,aR,handR]].forEach(([g,p,h])=>{ const d=pts(p); g.o.setAttribute('d',d); g.i.setAttribute('d',d);
    h.setAttribute('cx',p[2][0]); h.setAttribute('cy',p[2][1]); });
  const w = add(aL[1], dir(P.ls+P.le, 23)); watch.setAttribute('cx',w[0]); watch.setAttribute('cy',w[1]);
  const hc = at(91,0);
  head.setAttribute('transform',`translate(${hc[0]} ${hc[1]}) rotate(${P.tilt + P.lean*.4})`);
  face.setAttribute('transform',`translate(${P.face} 0)`);
  bang.setAttribute('x', hc[0]+2); bang.setAttribute('y', hc[1]-58);
  return { hand: [(aL[2][0]+aR[2][0])/2, (aL[2][1]+aR[2][1])/2], head: hc };
}

/* =========================================================
   SCROLL ENGINE
   ========================================================= */
const clamp = (v,a=0,b=1) => Math.min(b, Math.max(a, v));
const seg = (t,a,b) => clamp((t-a)/(b-a));
const ease = k => k<.5 ? 4*k*k*k : 1 - Math.pow(-2*k+2,3)/2;
const lerp = (a,b,k) => a + (b-a)*k;
const stage = document.querySelector('.stage'), nameGroup = $('nameGroup'), hiText = $('hiText'), tag = $('scrollTag');
const says = [...$('say').children];
const pDesc = $('pDesc'), pTools = $('pTools'), pEdu = $('pEdu');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let TL = TL_DESKTOP, shift = OPEN, TOTAL = 600 + OPEN;
let wide = false;                                  // landscape screens: he and the content are bigger
const BIG = () => wide ? 1.25 : mobile ? 1 : .36,      // upright tablet: he stands below the cards
      SIT = () => wide ? 1.45 : !mobile ? 1 : clamp((groundY - descEnd - H*.025) / (charHeight()*POSE_IMAGES.sit.h), .7, W*.92/(charHeight()*POSE_IMAGES.sit.h*.67));      // phone: fills the space under the text
let W, H, mobile, S, groundY, ROPE, wordW, wordH, target = 0, t = 0, descEnd = 0, toolsEnd = 0, eduEnd = 0;

function layout(){
  W = $('pin').clientWidth; H = $('pin').clientHeight; mobile = matchMedia('(max-width:760px)').matches;      // same rules as the CSS
  wide = matchMedia('(min-width:761px) and (min-aspect-ratio:5/4)').matches;
  rig.setAttribute('viewBox', `0 0 ${W} ${H}`);
  S = (mobile ? H*.19 : H*.42) / 200;               // character scale
  groundY = H * (mobile ? .96 : .86);
  ROPE = mobile ? W*.1 : W*.15;
  TL = mobile ? TL_PHONE : TL_DESKTOP;
  nameGroup.style.transform = 'none';
  wordW = $('word').offsetWidth; wordH = $('word').offsetHeight;
  const end = el => el.offsetTop + el.offsetHeight;            // where each panel's content ends
  descEnd = end(pDesc); toolsEnd = end(pTools); eduEnd = end(pEdu);
  ground.setAttribute('x1',0); ground.setAttribute('x2',W); ground.setAttribute('y1',groundY); ground.setAttribute('y2',groundY);
}
const handOff = () => {                          // distance from the character's centre to the rope hand
  if (!photoMode || !imgs.pull) return 20*S;
  const h = charHeight() * (POSE_IMAGES.pull.h || 1), wd = h * imgs.pull.naturalWidth / imgs.pull.naturalHeight;
  return (.5 - POSE_IMAGES.pull.hand[0]) * wd;
};
const halfW = () => {
  if (!photoMode || !imgs.pull) return 40*S;
  const h = charHeight() * (POSE_IMAGES.pull.h || 1); return h * imgs.pull.naturalWidth / imgs.pull.naturalHeight / 2;
};
// shorten the rope if the character would otherwise run off the right edge
const ropeLen = () => Math.max(W*.04, Math.min(ROPE, W*.98 - halfW() - (W*(mobile?.04:.06) + wordW) - handOff()));
/* Big name + him beside it: the N's top-right corner sits right under his hand. */
function leanBox(){
  const n = photoFor('lean'), c = POSE_IMAGES[n] || {}, im = photoMode && imgs[n];
  const edge = c.edge ?? .2, rest = 1 - (c.rest ?? .185), base = charHeight() * (c.h || 1);
  const wd = base * (im ? im.naturalWidth/im.naturalHeight : .66), left = W*(mobile?.04:.06);
  const room = W*(mobile?.99:.97) - left;
  const d = Math.min(1, room / ((1-edge)*wd + 1.3*rest*base));       // narrow screens: shrink so the letters stay readable
  const h = rest*base*d, w = Math.min(room - (1-edge)*wd*d, h*wordW/wordH*1.08);
  return { left, w, h, d, cx: left + w - edge*wd*d + wd*d/2 };
}
/* Phone: big close-up of him that starts under the content and runs off the bottom of the screen. show: how much of him is visible */
const heroTop = () => Math.max(H*.145, 104);                              // where JASON sits on the phone's first screen
const heroName = () => { const sx = W*.92/wordW; return { sx, sy: sx*1.12, h: wordH*sx*1.12 }; };
function closeUp(d){
  const n = photoFor(d === 'hero' ? 'arms' : 'scroll'), c = POSE_IMAGES[n] || {}, im = photoMode && imgs[n];
  const ratio = im ? im.naturalWidth/im.naturalHeight : .42, show = d === 'hero' ? (c.show || .62) : .56;
  const top = d === 'hero' ? heroTop() + heroName().h + H*.018 : d === 'tools' ? toolsEnd + H*.012 : eduEnd + H*.012;
  const h = Math.max(H - top + 4, Math.min((H - top)/show, W*.97/ratio));
  return { d: h / (charHeight()*(c.h || 1)), foot: top + h };
}
const CLOSE = ['hero','tools','edu'];
const pullRope = () => W*.08;                      // rope between his hands and the big name
const X = v => v==='n' ? leanBox().cx
             : v==='ps' ? W*.05 + pullRope() + handOff()*leanBox().d
             : v==='px' ? W*.98 - halfW()*leanBox().d              // pulls until he reaches the right edge
             : v==='pe' ? W*(mobile?.04:.06) + wordW + ropeLen() + handOff()
             : v==='st' ? (wide ? W*.8 : X('pe'))
             : v==='tr' ? (photoMode && imgs.point ? Math.max(wide ? 0 : X('pe'), W*.985 - BIG()*charHeight()*imgs.point.naturalWidth/imgs.point.naturalHeight/2) : X('pe'))
             : v==='ed' ? (photoMode && imgs.point ? Math.max(wide ? 0 : W*(mobile?.16:.2), W*.015 + BIG()*charHeight()*imgs.point.naturalWidth/imgs.point.naturalHeight/2) : W*(mobile?.16:.2)) : W*v;

/* ---------- photo mode ---------- */
let photoMode = false, imgs = {};
body.style.display = 'none';                         // the drawn stand-in only appears if the photos cannot be loaded
$('pin').classList.add('waiting');
function loadPose(n, c){
  return new Promise(res => {
    const im = new Image(); im.className = 'pose'; im.alt = '';
    im.onload = () => {
      let el = im;
      if (c.frames) {                                // moving pose: show one frame of the sheet at a time
        const rows = Math.ceil(c.frames / c.cols);
        el = document.createElement('div'); el.className = 'pose';
        el.style.backgroundImage = `url(${im.src})`; el.style.backgroundSize = `${c.cols*100}% ${rows*100}%`;
        el.naturalWidth = im.naturalWidth / c.cols; el.naturalHeight = im.naturalHeight / rows;
      }
      $('pin').appendChild(el); imgs[n] = el; res(true); };
    let tries = 0;                                   // weak signal: try twice more before giving up
    im.onerror = () => c.optional || ++tries > 2 ? res(false) : setTimeout(() => { im.src = c.src + '?r=' + tries; }, 600 * tries);
    im.src = c.src;
  });
}
async function loadPoses(cfg){
  const FIRST = mobile ? ['walk','hi','stand','scroll'] : ['pull','lean','point','stand','tada'];      // enough to begin; the rest arrive while he moves
  const ok = await Promise.all(FIRST.map(n => loadPose(n, cfg[n])));
  photoMode = ok.every(Boolean);
  if (!photoMode) { Object.values(imgs).forEach(el => el.remove()); imgs = {}; body.style.display = ''; }
  $('pin').classList.remove('waiting');
  if (photoMode) Object.keys(cfg).filter(n => !FIRST.includes(n)).forEach(n => loadPose(n, cfg[n]));
}
const bang2 = mk('text',{'font-family':'Anton, Impact, sans-serif','font-size':60,fill:'#ff4d00','text-anchor':'middle',opacity:0});
bang2.textContent = '!';
const charHeight = () => H * (mobile ? .3 : .6);

const photoFor = n => [n, FALLBACK[n], 'stand'].find(k => imgs[k]);
function drawPhotos(A, B, k, kRaw, cx, x0, fs, footY, depth){
  const charH = charHeight() * depth, kc = k < .5 ? 0 : 1;      // clean switch: only ever one photo on screen
  const amp = B.walk && kRaw > .04 && kRaw < .96;
  const w = {}; for (const n in imgs) w[n] = 0;
  const a = photoFor(A.pose), b = photoFor(B.pose);
  w[a] += 1 - kc; w[b] += kc;
  if (amp && imgs.walk && B.pose === 'stand') { for (const n in w) w[n] = 0; w.walk = 1; }
  const tall = n => (POSE_IMAGES[n].h || 1) * charH;
  let hand = null;
  const headY = footY - lerp(tall(a), tall(b), k) * .95;
  for (const n in imgs) {
    const el = imgs[n], c = POSE_IMAGES[n], h = charH * (c.h || 1), wd = h * el.naturalWidth / el.naturalHeight;
    el.style.opacity = w[n];
    if (w[n] < .001) continue;
    el.style.height = h + 'px'; el.style.width = wd + 'px';
    let fr = 0;
    if (c.frames) {
      const cyc = c.ms ? performance.now() / (c.ms * c.frames)                 // waves on its own
                : A.pose === 'walk' ? kRaw * 3                                 // phone: 3 step cycles towards the viewer
                : Math.abs(cx - x0) / (charH * c.stride);                      // feet match the distance covered
      fr = reduce && c.ms ? 0 : Math.floor(cyc * c.frames + .001) % c.frames;
      const rows = Math.ceil(c.frames / c.cols);
      el.style.backgroundPosition = `${fr % c.cols / (c.cols - 1) * 100}% ${Math.floor(fr / c.cols) / (rows - 1) * 100}%`;
    }
    const left = n === 'pull' || A.pose === 'walk' ? cx - wd/2 : clamp(cx - wd/2, W*.01, W*.99 - wd);   // keep the photo on screen
    el.style.transform = `translate(${left}px, ${footY - h}px) scaleX(${fs < 0 ? -1 : 1})`;                        // turns by flipping, never squeezed thin
    if (n === 'pull' && c.hand) hand = [cx + (c.hand[0] - .5) * wd * Math.sign(fs), footY - h + (c.hand[1] + (c.dy ? c.dy[fr] : 0)) * h];
  }
  return { hand, headY };
}

/* Phone: the first part (walk in, wave, "scroll") plays by itself like a GIF; scrolling takes over from there. */
const INTRO = [[0,0],[300,0],[3300,90],[3700,104],[5900,146],[6500,180]], INTRO_END = 180;      // [milliseconds, timeline]
let introMs = 0, introDone = reduce, lastNow = 0;
function playIntro(now){
  if (photoMode) introMs += Math.min(250, now - lastNow);
  const n = INTRO.findIndex(p => p[0] > introMs);
  if (n < 0 || scrollY > 12) { introDone = true; return n < 0 ? INTRO_END : t; }
  const [a, b] = [INTRO[n-1], INTRO[n]];
  return lerp(a[1], b[1], seg(introMs, a[0], b[0]));
}

function frame(){
  const now = performance.now();
  if (mobile && !introDone) t = playIntro(now);
  else t = reduce ? target : t + (target - t) * .12;
  const dt = now - lastNow; lastNow = now;
  if ((!mobile || introDone) && Math.abs(target - t) < .01) t = target;

  // --- character pose from timeline ---
  let i = 0; while (i < TL.length-2 && t > TL[i+1].at) i++;
  const A = TL[i], B = TL[i+1], kRaw = seg(t, A.at, B.at), k = B.linear ? kRaw : ease(kRaw);
  const P = {}; KEYS.forEach(key => P[key] = lerp(POSES[A.pose][key], POSES[B.pose][key], k));
  const x0 = X(A.x), x1 = X(B.x), cx = lerp(x0, x1, k);
  const f = lerp(A.f, B.f, ease(kRaw));
  if (B.walk) {                                     // walk cycle on top of the pose
    const amp = Math.min(1, kRaw*5, (1-kRaw)*5), ph = Math.abs(cx - x0) / (S*26), s = Math.sin(ph);
    P.lh += 24*s*amp; P.rh -= 24*s*amp;
    P.lk -= 26*Math.max(0, s)*amp; P.rk -= 26*Math.max(0, -s)*amp;
    P.lean += (B.pose==='pull' ? 0 : 5) * amp;
    P.sit -= 3*Math.abs(Math.cos(ph))*amp;
  }
  // height above the floor and distance from the viewer (phone opening)
  const lb = leanBox(), size = q => CLOSE.includes(q.d) ? closeUp(q.d).d : q.d === 'n' ? lb.d : q.d === 'big' ? BIG() : q.d === 'sit' ? SIT() : (q.d || 1);
  const floor = groundY - (mobile ? H*.12*(1 - ease(seg(t - shift, 260, 305))) : 0);      // phone opening: stand higher on the screen
  const lift = q => (q.y || 0) * H + (CLOSE.includes(q.d) ? floor - closeUp(q.d).foot : 0);
  ground.setAttribute('opacity', mobile ? 1 - seg(t,262,280) + seg(t,405,425)*(1 - seg(t,538,552)) : 1);
  ground.setAttribute('y1', floor); ground.setAttribute('y2', floor);
  const footY = floor - lerp(lift(A), lift(B), k) - (B.hop ? Math.sin(Math.PI*kRaw) * B.hop * H : 0);
  const depth = lerp(size(A), size(B), k), Z = S * depth;
  const hipY = footY - (80 - P.sit) * Z;
  const fs = Math.sign(f)*Math.max(Math.abs(f), .15);
  body.setAttribute('transform', `translate(${cx} ${hipY}) scale(${fs*Z} ${Z})`);
  const out = drawRig(P);
  let hand = [cx + out.hand[0]*fs*Z, hipY + out.hand[1]*Z], headY = hipY + (out.head[1]-30)*Z;
  if (photoMode) { const r = drawPhotos(A, B, k, kRaw, cx, x0, fs, footY, depth); if (r.hand) hand = r.hand; headY = r.headY; }

  // --- the name: dragged by the rope, then shrinks to a title ---
  const u = t - shift;                               // same clock as desktop once the opening is over
  const m = ease(seg(u, 260, 305));
  const fx = mobile ? W*.05 : W*.06, fy = mobile ? Math.max(H*.085, 62) : H*.13, fsc = mobile ? .36 : wide ? .5 : .3;
  // JASON is his size from the first pull; one last yank slides it into its final place
  const bx = lb.w/wordW, by = lb.h/wordH, g = ease(seg(t, 170, 212));
  const dragLeft = cx - handOff()*lb.d - pullRope() - lb.w;
  const gx = lerp(lerp(dragLeft, lb.left, g), fx, m), gy = lerp(groundY - lb.h, fy, m);
  const gsx = lerp(bx, fsc, m), gsy = lerp(by, fsc, m);
  let nx, ny, ropeEnd = 0;                                        // where the rope is tied
  if (mobile) {
    // JASON fills the width and falls to the top of the screen when he pulls the rope
    const hn = heroName(), sx = hn.sx, sy = hn.sy, nameTall = hn.h, fall = seg(t, 222, 250);
    const drop = fall * fall, bounce = Math.sin(Math.PI*seg(t, 250, 264)) * H*.018;
    const top = lerp(-nameTall*1.1, heroTop(), drop) - bounce;
    nameGroup.style.transform = `translate(${lerp(W*.04, fx, m)}px, ${lerp(top, fy, m)}px) scale(${lerp(sx, fsc, m)}, ${lerp(sy, fsc, m)})`;
    // the rope hangs where his hand will be when he jumps, then stays in that hand
    const gn = photoFor('jump'), gc = POSE_IMAGES[gn] || {}, gi = imgs[gn], gh = charHeight()*1.3*(gc.h||1);
    const grip = gi && gc.grip ? [(gc.grip[0]-.5)*gh*gi.naturalWidth/gi.naturalHeight, gc.grip[1]*gh - gh] : [0, -charHeight()*1.4];
    nx = W*.5 + grip[0]; ny = Math.max(-20, top + nameTall);
    ropeEnd = (t < 222 ? floor - .12*H : footY) + grip[1];
  } else {
    nameGroup.style.transform = `translate(${gx}px, ${gy}px) scale(${gsx}, ${gsy})`;
    nx = gx + lb.w - 6; ny = gy + lb.h*.5;
  }
  nameGroup.style.opacity = 1 - seg(u, 415, 440);
  hiText.style.opacity = mobile ? 0 : seg(t, 175, 215) * (1 - seg(t, 365, 385));
  if (mobile) {
    const o = [seg(t,92,104)*(1-seg(t,146,154)), seg(t,262,278)*(1-seg(t,378,392))];
    says.forEach((el, n) => { el.style.opacity = o[n]; el.style.transform = `translateY(${(1-o[n])*18}px)`; });
    says[1].style.top = `${heroTop() - says[1].offsetHeight - W*.035 - $('say').offsetTop}px`;
  }
  const pulling = !mobile && t < 172 ? Math.min(1, (170 - t)/10 + .2) : 0;
  letters.forEach((l, n) => {
    const j = Math.sin(t*.35 + n*1.3) * 3 * pulling;
    l.style.transform = `rotate(${j}deg) translateY(${-Math.abs(j)}px)`;
  });

  // --- rope from hands to the N ---
  const ropeA = mobile ? seg(t, 200, 208) * (1 - seg(t, 240, 250)) : 1 - seg(t, 168, 195);
  rope.setAttribute('opacity', ropeA);
  if (ropeA > 0) {
    const sag = 8 + 30*seg(t,165,195);
    if (mobile) rope.setAttribute('d', `M${nx} ${ny} L${nx} ${Math.max(ny, ropeEnd)}`);   // hangs straight down
    else rope.setAttribute('d', `M${hand[0]} ${hand[1]} Q${(hand[0]+nx)/2} ${Math.max(hand[1],ny)+sag} ${nx} ${ny}`);
  }
  const bangO = mobile ? 0 : seg(t,200,215) * (1 - seg(t,224,230));
  bang.setAttribute('opacity', bangO);
  bang2.setAttribute('opacity', photoMode ? bangO : 0); bang2.setAttribute('x', cx + charHeight()*.16); bang2.setAttribute('y', headY + 60);

  // --- "scroll ↓" tag follows the character's head, like in the sketch ---
  const off = 34*S*Math.abs(fs);
  const tagX = photoMode ? cx - 40 : cx + (f>0 ? off : -off - 90);
  if (photoMode) headY -= 34;
  if (mobile && t < 300) {                           // phone: right beside his fingertip while he points up
    const im = imgs.scroll, h = charHeight() * depth * POSE_IMAGES.scroll.h, wd = im ? h*im.naturalWidth/im.naturalHeight : 0;
    tag.style.transform = `translate(${cx + (POSE_IMAGES.scroll.tip - .5)*wd + 16}px, ${footY - h - 4}px)`;
    tag.style.opacity = seg(t,152,162) * (1 - seg(t,200,208));
  } else {
    // sits to the LEFT of his head, never on it.  side: head's left edge from his centre, in body heights
    const side = q => q.pose === 'point' || q.pose === 'lean' ? (q.f > 0 ? .026 : -.15) : -.06;
    const pulling = A.pose === 'pull' && t <= 175;
    const tx = photoMode && !pulling ? cx + lerp(side(A), side(B), k)*charHeight()*depth - tag.offsetWidth - 14 : tagX;
    const ty = photoMode && !pulling ? headY + 34 : headY;
    tag.style.transform = `translate(${clamp(tx, 8, W - tag.offsetWidth - 8)}px, ${ty}px)`;
    // hidden while his arms are up or waving, so it never crosses a hand
    tag.style.opacity = (1 - seg(u, 498, 508)) * (mobile ? seg(t,440,460) * (1 - seg(u,415,430)) : 1 - seg(t,165,175)*(1 - seg(t,296,308)));
  }

  // --- panels 6, 7, 8 ---
  const show = (el, o) => { el.style.opacity = o; el.classList.toggle('live', o > .5); };
  const oD = seg(u,285,320) * (1 - seg(u,415,440));
  show(pDesc, oD); pDesc.style.transform = `translateY(${(1-seg(u,285,320))*40}px)`;
  roles.forEach((r,n) => r.classList.toggle('on', u > 300 + n*6));
  const lit = Math.floor(seg(u, 320, 405) * words.length);
  words.forEach((w,n) => w.classList.toggle('on', n < lit));

  const oT = seg(u,430,462) * (1 - seg(u,518,540));
  show(pTools, oT); pTools.style.transform = `translateX(${-(1-seg(u,430,462))*40}px)`;
  ROWS.forEach((r,n) => r.row.classList.toggle('on', u > 438 + n*7));
  if (oT > 0) moveTools(u, Math.min(100, dt));

  show(pEdu, seg(u,548,580));
  const step = Math.min(12, 16 / Math.max(1, cards.length - 1));
  cards.forEach((c,n) => { const kk = ease(seg(u, 556 + n*step, 584 + n*step));
    c.style.opacity = kk; c.style.transform = `translateX(${(1-kk)*80}px)`; });

  requestAnimationFrame(frame);
}

function onScroll(){
  const r = stage.getBoundingClientRect();
  target = scrollToTimeline(clamp(-r.top / (r.height - innerHeight)), mobile ? SCROLL_PHONE : SCROLL_DESKTOP);
  $('progress').style.width = (scrollY / (document.documentElement.scrollHeight - innerHeight) * 100) + '%';
  const jl = $('journeyList').getBoundingClientRect();
  $('journeyFill').style.height = clamp((innerHeight*.6 - jl.top) / jl.height) * jl.height + 'px';
}
addEventListener('scroll', onScroll, {passive:true});
addEventListener('resize', () => { layout(); onScroll(); });
layout(); onScroll(); t = mobile && !introDone && scrollY < 12 ? 0 : target;
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { layout(); });
requestAnimationFrame(frame);
loadPoses(POSE_IMAGES);
