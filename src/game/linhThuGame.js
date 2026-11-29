(()=>{
'use strict';
// ====== Hằng số sân ======
const W=1080,H=580,BX=120,BY=50,CW=100,CH=100,COLS=9,ROWS=5;
const cellCX=c=>BX+c*CW+CW/2, rowCY=r=>BY+r*CH+CH/2;
const rnd=(a,b)=>a+Math.random()*(b-a), rint=(a,b)=>Math.floor(rnd(a,b+1));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pickOne=a=>a[Math.floor(Math.random()*a.length)];

// ====== Màu & tô bóng ======
const _hc={};
function hx(h){let v=_hc[h];if(v)return v;let s=h.slice(1);if(s.length===3)s=s.split('').map(x=>x+x).join('');const n=parseInt(s.slice(0,6),16);return _hc[h]=[n>>16&255,n>>8&255,n&255];}
function tint(h,a){const[r,g,b]=hx(h);const t=a>0?255:0,k=Math.abs(a);return`rgb(${r+(t-r)*k|0},${g+(t-g)*k|0},${b+(t-b)*k|0})`;}
let SHADE=false;
function paint(c,fill,x0,y0,x1,y1){
  if(SHADE&&typeof fill==='string'&&fill[0]==='#'){const sz=Math.max(x1-x0,y1-y0)/2;
    if(sz>=3){const g=c.createLinearGradient(x0,y0,x0+(x1-x0)*.35,y1);g.addColorStop(0,tint(fill,.4));g.addColorStop(.5,fill);g.addColorStop(1,tint(fill,-.3));c.fillStyle=g;c.fill();
      if(sz>=4.5){c.lineWidth=1.3;c.strokeStyle=tint(fill,-.58);c.stroke();}return;}}
  c.fillStyle=fill;c.fill();
}
function ell(c,x,y,rx,ry,fill,rot=0){rx=Math.abs(rx);ry=Math.abs(ry);c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);if(fill)paint(c,fill,x-rx,y-ry,x+rx,y+ry);}
function circ(c,x,y,r,fill){r=Math.abs(r);c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill)paint(c,fill,x-r,y-r,x+r,y+r);}
function rr(c,x,y,w,h,r,fill){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);if(fill)paint(c,fill,x,y,x+w,y+h);}
function poly(c,pts,fill){c.beginPath();c.moveTo(pts[0],pts[1]);let x0=pts[0],x1=pts[0],y0=pts[1],y1=pts[1];for(let i=2;i<pts.length;i+=2){c.lineTo(pts[i],pts[i+1]);x0=Math.min(x0,pts[i]);x1=Math.max(x1,pts[i]);y0=Math.min(y0,pts[i+1]);y1=Math.max(y1,pts[i+1]);}c.closePath();if(fill)paint(c,fill,x0,y0,x1,y1);}
function star(c,x,y,r,fill){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rv=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rv,y+Math.sin(a)*rv);}c.closePath();c.fillStyle=fill;c.fill();c.lineWidth=1;c.strokeStyle='rgba(0,0,0,.55)';c.stroke();}
function eyes(c,x,y,gap,r,col='#2a2440'){const s=SHADE;SHADE=false;for(const k of gap?[-1,1]:[0]){const ex=x+k*gap;c.beginPath();c.ellipse(ex,y,r*.9,r*1.15,0,0,Math.PI*2);c.fillStyle=col;c.fill();circ(c,ex+r*.32,y-r*.42,r*.4,'#fff');circ(c,ex-r*.28,y+r*.4,r*.2,'rgba(255,255,255,.75)');}SHADE=s;}
function blush(c,x,y,gap){const s=SHADE;SHADE=false;ell(c,x-gap,y,3.6,2.1,'rgba(255,130,160,.5)');ell(c,x+gap,y,3.6,2.1,'rgba(255,130,160,.5)');SHADE=s;}
function stroke(c,col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke();}

// ====== Dữ liệu ======
const SPECIES={
  tho   :{name:'Thỏ Ngọc',   unlock:1, cost:50, cool:7,  hp:90,  role:'gen',  every:14, desc:'Sinh Linh Khí đều đặn. Bậc UR hồi máu cho nhân vật xung quanh.'},
  holy  :{name:'Hồ Ly Lửa',  unlock:1, cost:100,cool:7,  hp:110, role:'shoot',rate:1.45,dmg:20, desc:'Bắn cầu lửa. Mỗi bậc thêm đuôi; SSR nổ lan, UR bắn 3 hàng.'},
  rua   :{name:'Rùa Đá',     unlock:2, cost:50, cool:18, hp:520, role:'wall', desc:'Chắn đường, máu trâu. SSR phản sát thương, UR tự hồi máu.'},
  ech   :{name:'Ếch Sương',  unlock:3, cost:150,cool:8,  hp:110, role:'shoot',rate:1.7,dmg:15,slow:true, desc:'Đạn băng làm chậm. Bậc UR có thể đóng băng.'},
  cu    :{name:'Cú Lôi',     unlock:4, cost:175,cool:9,  hp:110, role:'shoot',rate:2.1,dmg:18,pierce:true, desc:'Lông sét xuyên thấu cả hàng. SSR giật lan, UR bắn 3 hàng.'},
  kylan :{name:'Kỳ Lân Hỏa', unlock:5, cost:200,cool:8,  hp:110, role:'lob',  rate:2.6,dmg:32, desc:'Ném cầu lửa vòng cung qua khiên, nổ lan ra xung quanh.'},
  nhim  :{name:'Nhím Gai',   unlock:6, cost:100,cool:9,  hp:300, role:'trap', dps:18, desc:'Nằm sát đất, yêu ma đi qua bị gai đâm liên tục. Không bị ăn.'},
  gau   :{name:'Gấu Trúc Côn',unlock:7,cost:150,cool:8,  hp:280, role:'melee',rate:1.1,dmg:44,range:135, desc:'Vung côn tre đánh mọi yêu ma ở ngay trước mặt.'},
  lac   :{name:'Chim Lạc',   unlock:8, cost:300,cool:8,  hp:110, role:'shoot',rate:1.5,dmg:17,tri:true, desc:'Bắn lông vũ đồng ra cả 3 hàng cùng lúc.'},
  meo   :{name:'Mèo Thần Tài',unlock:9,cost:125,cool:10, hp:90,  role:'gen',  every:18,genMul:1.7,itemCh:.14, desc:'Vẫy tay ra Linh Khí lớn và thỉnh thoảng nhả ra trang bị.'},
  rong  :{name:'Thủy Long',  unlock:10,cost:250,cool:12, hp:120, role:'beam', rate:3.5,dmg:55, desc:'Phun tia nước xuyên toàn bộ hàng.'},
  huou  :{name:'Hươu Sao',   unlock:11,cost:150,cool:15, hp:140, role:'heal', heal:12, desc:'Hồi máu liên tục cho mọi nhân vật trong ô 3×3 quanh nó.'},
  tete  :{name:'Tê Tê Giáp', unlock:12,cost:125,cool:25, hp:1400,role:'wall', tall:true, desc:'Tường cao, máu cực trâu, yêu ma không nhảy qua được.'},
  buom  :{name:'Bướm Mộng',  unlock:13,cost:175,cool:12, hp:100, role:'aura', aura:[.25,.35,.5,.7], desc:'Rắc phấn mộng, tăng tốc đánh cho nhân vật trong ô 3×3.'},
  sutu  :{name:'Lân Sư',     unlock:14,cost:200,cool:15, hp:220, role:'roar', rate:6,dmg:40,push:70, desc:'Gầm vang hất lùi yêu ma trong 3 ô phía trước.'},
  phuong:{name:'Phượng Hoàng',unlock:15,cost:325,cool:15,hp:140, role:'shoot',rate:1.3,dmg:28,fireburn:6, desc:'Đạn lửa gây bỏng. Khi gục sẽ hồi sinh một lần với nửa máu.'},
};
const ORDER=Object.keys(SPECIES);
const ROLE_LABEL={gen:'Hỗ trợ',shoot:'Tấn công',wall:'Phòng thủ',lob:'Pháo kích',trap:'Bẫy',melee:'Cận chiến',beam:'Xuyên hàng',heal:'Hồi máu',aura:'Tăng sức',roar:'Khống chế'};
const TIERS=[
  {code:'R',  stars:1,label:'Thường',     col:'#c9ced6',glow:'rgba(220,225,235,0)',  dmg:1,  hp:1,  rate:1,   gen:25},
  {code:'SR', stars:2,label:'Hiếm',       col:'#3ad6a0',glow:'rgba(58,214,160,.45)', dmg:2.5,hp:2.2,rate:.85, gen:85},
  {code:'SSR',stars:4,label:'Siêu Hiếm',  col:'#b26bff',glow:'rgba(178,107,255,.55)',dmg:6,  hp:5,  rate:.72, gen:280},
  {code:'UR', stars:5,label:'Huyền Thoại',col:'#ffd23f',glow:'rgba(255,210,63,.7)',  dmg:14, hp:11, rate:.6,  gen:900},
];
const ETYPES={
  walker:{hp:110,spd:20,dmg:22,sc:1,   drop:.1, label:'Bộ binh'},
  runner:{hp:65, spd:42,dmg:15,sc:.9,  drop:.08,label:'Chạy nhanh'},
  brute :{hp:480,spd:12,dmg:45,sc:1.3, drop:.35,label:'Máu trâu'},
  shield:{hp:110,spd:18,dmg:22,sc:1,shield:240,drop:.22,label:'Có khiên'},
  splitter:{hp:180,spd:17,dmg:22,sc:1.05,drop:.15,label:'Chết thì tách đôi'},
  hopper:{hp:130,spd:26,dmg:22,sc:1,   drop:.15,label:'Nhảy qua nhân vật'},
  mini  :{hp:50, spd:36,dmg:12,sc:.65, drop:.03,label:'Con nhỏ'},
  boss  :{hp:3200,spd:7,dmg:120,sc:2,  drop:1,  label:'Trùm, gọi quân'},
};
const BIOMES=[
  {name:'Tiên Cảnh Phương Đông',short:'Tiên Cảnh',
   en:{walker:'Đèn Lồng Ma',runner:'Ma Trơi',brute:'Thạch Sư Yêu',shield:'Ô Giấy Yêu',splitter:'Bình Gốm Nứt',hopper:'Khỉ Mặt Nạ',mini:'Ma Trơi Con',boss:'Hắc Long Hồn'}},
  {name:'Phế Tích Hậu Tận Thế',short:'Phế Tích',
   en:{walker:'Robot Gỉ',runner:'Drone Ruồi',brute:'Golem Sắt Vụn',shield:'Lính Biển Báo',splitter:'Slime Phóng Xạ',hopper:'Chuột Đột Biến',mini:'Slime Con',boss:'Lõi Hủy Diệt'}},
  {name:'Đảo Hoang & Biển Sâu',short:'Biển Sâu',
   en:{walker:'Cá Đèn Lồng',runner:'Sứa Điện',brute:'Cua Thép',shield:'Ốc Mượn Hồn',splitter:'Mực Nhân Bản',hopper:'Cá Chuồn Gai',mini:'Mực Con',boss:'Kraken'}},
];
// ====== Vật phẩm: 30 hình dạng × 5 chất liệu = 150 món thường; 30 × 5 huyền thoại = 150 món ★ ======
const SHAPES=['sword','dagger2','axe','spear','hammer','bow','staff','wand','fan','shield','helmet','armor','boots','gloves','ring','amulet','crown','gem','crystal','orb','potion','scroll','book','feather','bell','key','lantern','mushroom','peach','mask'];
const SHAPE_NAME={sword:'Kiếm',dagger2:'Song Đao',axe:'Rìu',spear:'Thương',hammer:'Chùy',bow:'Cung',staff:'Trượng',wand:'Đũa Phép',fan:'Quạt',shield:'Khiên',helmet:'Mũ Giáp',armor:'Giáp',boots:'Giày',gloves:'Găng',ring:'Nhẫn',amulet:'Bùa Đeo',crown:'Vương Miện',gem:'Ngọc',crystal:'Pha Lê',orb:'Châu',potion:'Bình',scroll:'Cuộn Thư',book:'Sách',feather:'Lông Vũ',bell:'Chuông',key:'Chìa Khóa',lantern:'Đèn Lồng',mushroom:'Nấm',peach:'Đào Tiên',mask:'Mặt Nạ'};
const SHAPE_STAT={sword:'dmg',dagger2:'dmg',axe:'dmg',spear:'dmg',hammer:'dmg',bow:'crit',staff:'dmg',wand:'rate',fan:'rate',shield:'hp',helmet:'armor',armor:'hp',boots:'rate',gloves:'crit',ring:'crit',amulet:'gen',crown:'gen',gem:'gen',crystal:'crit',orb:'dmg',potion:'hp',scroll:'dmg',book:'rate',feather:'rate',bell:'armor',key:'crit',lantern:'gen',mushroom:'hp',peach:'hp',mask:'armor'};
const STAT_BASE={dmg:.15,rate:.14,hp:.25,armor:.1,crit:.12,gen:.2};
const MATS=[
  {name:'Đồng',pal:['#e8b070','#c98a4a','#6a3a1a'],fx:{bleed:4},fxName:'Chảy máu',fxDesc:'gây chảy máu 4/giây trong 3 giây'},
  {name:'Sắt',pal:['#c8ccd6','#8a90a0','#3a3e4a'],fx:{thorns:.12},fxName:'Gai sắt nhỏ',fxDesc:'phản 12% sát thương khi bị cắn'},
  {name:'Ngọc Bích',pal:['#5ae0a0','#bff2d8','#1f6a4a'],fx:{regen:.01},fxName:'Linh khí',fxDesc:'hồi 1% máu mỗi giây'},
  {name:'Huyết',pal:['#ff6a7a','#ffd0d6','#7a1a2a'],fx:{burn:5},fxName:'Âm ỉ',fxDesc:'gây bỏng 5/giây trong 3 giây'},
  {name:'Băng',pal:['#9fe6ff','#ffffff','#2a6a8a'],fx:{slow:.15},fxName:'Hơi lạnh',fxDesc:'đòn đánh làm chậm 15%'},
];
const LEGENDS=[
  {name:'Hỏa Long',pal:['#ff7a2a','#ffe27a','#7a1a10'],glow:'rgba(255,140,60,.45)'},
  {name:'Hư Không',pal:['#9a6aff','#e0d0ff','#2a1050'],glow:'rgba(160,110,255,.45)'},
  {name:'Hoàng Kim',pal:['#ffd23f','#fff6c4','#8a5a10'],glow:'rgba(255,215,80,.5)'},
  {name:'Thiên Thanh',pal:['#5ac8ff','#e6fbff','#1a4a8a'],glow:'rgba(110,200,255,.45)'},
  {name:'U Linh',pal:['#5ae0c8','#d8fff6','#0a4a40'],glow:'rgba(90,230,200,.45)'},
];
const EFFECT_LIB=[
  ['Xử trảm',{execute:.12},'tiêu diệt ngay yêu ma dưới 12% máu (trừ trùm)'],['Liên kích',{double:1},'mỗi lượt đánh 2 lần'],
  ['Gai sắt',{thorns:.45},'phản 45% sát thương khi bị cắn'],['Thiêu đốt',{burn:15},'gây bỏng 15/giây trong 3 giây'],
  ['Xuyên thấu',{pierce:1},'đạn xuyên qua mọi yêu ma'],['Đóng băng',{freezeCh:.2},'20% đóng băng mục tiêu 1,2 giây'],
  ['Cuồng phong',{rage:.45},'máu dưới 50%: tốc đánh +45%'],['Né tránh',{dodge:.25},'né 25% sát thương nhận vào'],
  ['Choáng',{stunCh:.12},'12% làm choáng mục tiêu 1 giây'],['Sét lan',{chain:1},'sét lan sang 2 yêu ma gần nhất'],
  ['Bão tuyết',{slow:.45},'làm chậm 45% trong 3 giây'],['Hộ thể',{barrier:.3},'mỗi 8 giây tạo lá chắn bằng 30% máu'],
  ['Liên hoa',{healAura:8},'hồi 8 máu/giây cho nhân vật trong ô 3×3'],['Phản chiếu',{stunBite:.2},'20% làm choáng yêu ma đang cắn'],
  ['Giáp lạnh',{frostArmor:.5},'yêu ma cắn vào bị chậm 50%'],['Tụ bảo',{gold:15},'hạ yêu ma rơi thêm 15 Linh Khí'],
  ['Hút máu',{lifesteal:.2},'hồi máu bằng 20% sát thương gây ra'],['Hồi sinh',{revive:1},'gục lần đầu sẽ hồi sinh với 60% máu'],
  ['Thiên nhãn',{critx:1},'chí mạng gây x3 sát thương'],['Mộng băng',{critFreeze:1.2},'đòn chí mạng đóng băng 1,2 giây'],
  ['Độc cộng dồn',{poison:6},'độc 6/giây mỗi tầng, tối đa 5 tầng'],
];
const ITEMS={},BASE=[],STARS=[];
SHAPES.forEach((sh,si)=>{
  MATS.forEach((m,mi)=>{const k=SHAPE_STAT[sh],v=+(STAT_BASE[k]*(.85+((si*7+mi*3)%6)*.06)).toFixed(3),id=`b${si}_${mi}`;
    ITEMS[id]={name:`${SHAPE_NAME[sh]} ${m.name}`,shape:sh,pal:m.pal,st:{[k]:v},fx:m.fx,fxName:m.fxName,fxDesc:m.fxDesc,si,mi};BASE.push(id);});
  LEGENDS.forEach((L,li)=>{const[fn,fx,fd]=EFFECT_LIB[(si*3+li*5)%21],id=`s${si}_${li}`;
    ITEMS[id]={name:`${SHAPE_NAME[sh]} ${L.name}`,shape:sh,pal:L.pal,glow:L.glow,st:{},fx,fxName:fn,fxDesc:fd,star:true,si,li};STARS.push(id);});
});
// Ghép: món chọn trước quyết định hình dáng; chất liệu của 2 món quyết định hệ huyền thoại; chỉ số = tổng của cả 2.
const ICACHE={};
function IT(key){let d=ICACHE[key]||ITEMS[key];if(d)return d;const[sid,a,b]=key.split('|');const t=ITEMS[sid],st={};
  for(const s of[ITEMS[a].st,ITEMS[b].st])for(const q in s)st[q]=+((st[q]||0)+s[q]).toFixed(3);
  return ICACHE[key]=Object.assign({},t,{st,parts:[a,b]});}
const comboKey=(a,b)=>`s${ITEMS[a].si}_${(ITEMS[a].mi+ITEMS[b].mi*2)%5}|${a}|${b}`;
const STAT_NAME={dmg:'Sát thương',rate:'Tốc đánh',hp:'Máu',gen:'Linh Khí',crit:'Chí mạng',armor:'Giáp'};
const statLines=id=>{const e=Object.entries(IT(id).st);return e.length?e.map(([k,v])=>`${STAT_NAME[k]} +${Math.round(v*100)}%`):['Chỉ số = tổng 2 món đem ghép'];};
const fxLine=id=>`${IT(id).fxName}: ${IT(id).fxDesc}`;
const itemLines=id=>[...statLines(id),fxLine(id)];
const randStar=()=>{const a=pickOne(BASE),b=pickOne(BASE);return comboKey(a,b);};


// ====== Lưu tiến độ ======
let save={done:0,seen:0,deck:[]};
try{const s=JSON.parse(localStorage.getItem('linhthu-save')||'null');if(s&&typeof s.done==='number')save=Object.assign(save,s);}catch(e){}
function persist(){try{localStorage.setItem('linhthu-save',JSON.stringify(save))}catch(e){}}

// ====== Canvas ======
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
let K=1;
function resize(){const r=cv.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,window.devicePixelRatio||1);cv.width=Math.max(1,Math.round(r.width*d));cv.height=Math.max(1,Math.round(r.height*d));K=cv.width/W;}
window.addEventListener('resize',resize);

function drawOrb(c,x,y,r,t){
  const g=c.createRadialGradient(x,y,0,x,y,r*1.9);g.addColorStop(0,'rgba(120,255,200,.55)');g.addColorStop(1,'rgba(120,255,200,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r*1.9,0,7);c.fill();
  const g2=c.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);g2.addColorStop(0,'#eafff6');g2.addColorStop(.5,'#5ee8b4');g2.addColorStop(1,'#1d9b72');c.fillStyle=g2;c.beginPath();c.arc(x,y,r,0,7);c.fill();
  c.save();c.translate(x,y);c.rotate(t*2);c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=r*.14;c.beginPath();c.arc(0,0,r*.55,0,Math.PI*1.1);c.stroke();c.restore();
}

// ====== Vẽ Yêu Ma ======
const fakeE=(type,biome,x,y,sc,t)=>({type,biome,x,y,yo:0,sc,t,ph:0,flash:0,hp:1,maxHp:1,shield:1,maxShield:1,slowT:0,freezeT:0,burnT:0});
// ====== Yêu ma pixel (thiết kế gốc) – khung đi & khung tấn công riêng ======
const ESZ={walker:[40,48],runner:[36,44],brute:[54,52],shield:[46,48],splitter:[40,46],hopper:[42,44],mini:[28,32],boss:[84,84]};
const MOVE=[
  {walker:{m:'hop',r:1.4,lunge:7},runner:{m:'float',r:2.2,lunge:10},brute:{m:'stomp',r:.9,lunge:6},shield:{m:'hop',r:1.6,lunge:5},splitter:{m:'crawl',r:1.1,lunge:6},hopper:{m:'crawl',r:1.8,lunge:9},mini:{m:'float',r:2.4,lunge:8},boss:{m:'float',r:.6,lunge:10}},
  {walker:{m:'stomp',r:1.5,lunge:6},runner:{m:'float',r:3,lunge:12},brute:{m:'stomp',r:.8,lunge:7},shield:{m:'crawl',r:1.3,lunge:8},splitter:{m:'squish',r:1.2,lunge:7},hopper:{m:'hop',r:2,lunge:10},mini:{m:'squish',r:1.8,lunge:6},boss:{m:'stomp',r:.5,lunge:6}},
  {walker:{m:'crawl',r:1.3,lunge:8},runner:{m:'float',r:1.6,lunge:8},brute:{m:'stomp',r:1,lunge:6},shield:{m:'crawl',r:1,lunge:5},splitter:{m:'float',r:1.4,lunge:8},hopper:{m:'hop',r:2.2,lunge:12},mini:{m:'float',r:2,lunge:7},boss:{m:'float',r:.5,lunge:8}},
];
function mkG(g){
  const P=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const E=(x,y,rx,ry,col,rot=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),rot,0,7);g.fill();};
  const L=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();};
  const S=(pts,col,w=1)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();};
  const Q=(x0,y0,cx,cy,x1,y1,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx,cy,x1,y1);g.stroke();};
  const eye=(x,y,r,iris,pupil='#120a10')=>{E(x,y,r,r,'#f4efe2');E(x-r*.25,y,r*.62,r*.62,iris);E(x-r*.35,y,r*.3,r*.3,pupil);P(x-r*.05,y-r*.6,1,1,'#ffffff');};
  const teeth=(x,y,w,dir=1,col='#f4efe2',n)=>{n=n||Math.max(2,Math.floor(w/2.5));const st=w/n;for(let i=0;i<n;i++)L([x+i*st,y,x+i*st+st,y,x+i*st+st/2,y+dir*st*1.2],col);};
  const maw=(x,y,w,h,open)=>{E(x,y,w,Math.max(1,h*open),'#3a0a14');E(x,y+h*open*.3,w*.7,Math.max(.5,h*open*.4),'#7a1a2a');teeth(x-w,y-h*open,w*2,1);teeth(x-w,y+h*open,w*2,-1);};
  return{P,E,L,S,Q,eye,teeth,maw};
}
const MON=[
 { // Tiên Cảnh
  walker(g,w,a){const{P,E,L,S,eye,maw}=mkG(g),b=Math.sin(w*Math.PI*2),dx=-3*a;
    for(const k of[0,1]){const lift=k?Math.max(0,b):Math.max(0,-b);P(16+k*7,40-lift*2,3,5,'#3a1418');P(15+k*7,44-lift*2,5,2,'#1a0a0c');}
    E(20+dx,24,11,14,'#a01e2c');E(19+dx,23,10,13,'#d8362f');for(const x of[14,19,24])P(x+dx,12,1,24,'#8a1a24');
    P(12+dx,9,16,3,'#e8b84a');P(13+dx,37,14,3,'#e8b84a');P(19+dx,6,2,3,'#3a1418');
    for(let i=0;i<4;i++)L([13+i*4+dx,40,15+i*4+dx,40,14+i*4+dx,43+((i+Math.round(w*4))%2)],'#e8d8b0');
    eye(18+dx,19,4.2,'#ffd23f');maw(18+dx,29,6,3,.5+a*1.4);S([26+dx,38,27+dx+b*2,44],'#e8b84a',1.4);},
  runner(g,w,a){const{P,E,L,eye,teeth}=mkG(g),f=Math.sin(w*Math.PI*2),dx=-4*a;
    for(let i=0;i<5;i++){const x=10+i*4+dx,h=14+((i*3+Math.round(w*6))%4)*3+a*4;L([x-3,30,x+3,30,x+1+f,30-h],i%2?'#8fd3ff':'#3a7bff');}
    E(18+dx,27,10,8,'#2a5ad8');E(17+dx,27,8,7.5,'#e8e0d0');E(14+dx,26,2.6,3,'#0a1030');E(21+dx,26,2.6,3,'#0a1030');P(13+dx,25,2,2,'#8fd3ff');P(20+dx,25,2,2,'#8fd3ff');
    P(12+dx,31,11,3,'#e8e0d0');teeth(12+dx,31,11,1,'#0a1030',5);for(let i=0;i<4;i++)P(9+i*5,36+((i+Math.round(w*4))%3),2,2,'#8fd3ff');},
  brute(g,w,a){const{P,E,L,eye,maw}=mkG(g),b=Math.sin(w*Math.PI*2),hd=a*5;
    for(let k=0;k<4;k++){const lift=Math.max(0,(k%2?b:-b))*3;P(16+k*9,40-lift,6,10,'#5a5a66');P(15+k*9,48-lift,8,3,'#3a3a44');}
    E(30,32,20,12,'#6a6a78');E(29,30,18,10,'#8a8a98');for(let i=0;i<6;i++)L([22+i*5,22,25+i*5,22,23.5+i*5,15-(i%2)*3],'#e2683a');
    for(let i=0;i<12;i++){const an=i/12*Math.PI*2;L([14+Math.cos(an)*9,26+hd+Math.sin(an)*9,14+Math.cos(an+.25)*16,26+hd+Math.sin(an+.25)*15,14+Math.cos(an+.5)*9,26+hd+Math.sin(an+.5)*9],i%2?'#c8402a':'#e8783a');}
    E(14,27+hd,10,9,'#9a9aa8');eye(10,23+hd,2.4,'#ff3a3a');eye(17,23+hd,2.4,'#ff3a3a');maw(12,31+hd,6,2.5,.4+a);},
  shield(g,w,a,sh){const{P,E,L,S,eye}=mkG(g),b=Math.abs(Math.sin(w*Math.PI));
    P(27,38-b*3,3,8,'#3a2418');P(25,45-b*3,6,2,'#1a0a0c');E(28,26,8,13,'#5a3a8a');E(30,20,6,6,'#efe2c8');eye(29,19,2.6,'#ff3a3a');
    const tl=4+a*16;S([25,25,25-tl*.6,27,25-tl,24+Math.sin(w*9)*2],'#ff5a8a',2.2);
    if(sh){L([20,8,6,14,1,26,6,38,20,44],'#c83a2a');L([20,10,8,15,4,26,8,36,20,41],'#e6533d');for(const y of[14,26,36])S([20,26,5,y],'#7a1d12',1);eye(9,24,3.6,'#ffd23f');P(19,6,2,40,'#6a4a2a');}
    else{P(19,14,2,30,'#6a4a2a');L([19,14,12,18,14,22],'#c83a2a');}},
  splitter(g,w,a){const{P,E,L,S,Q,eye}=mkG(g),f=Math.sin(w*Math.PI*2);
    for(let i=0;i<4;i++){const y=14+i*7,ex=-a*10;Q(14,y,6+f*3+ex*.5,y-4,2+ex,y+2+f*2,'#7a3ab8',2.4);}
    L([14,10,26,10,25,15,31,26,28,42,12,42,9,26,15,15],'#2a5ab8');L([15,11,25,11,24,15,29,26,27,40,13,40,11,26,16,15],'#3b6fd5');P(14,8,12,3,'#1e3a80');
    S([18,12,21,20,16,27,22,35],'#0a0a20',1.2);S([25,18,22,24],'#0a0a20',1);eye(18,22,2.4,'#ffd23f');eye(22,30,2,'#ffd23f');eye(16,35,1.6,'#ff3a3a');
    for(let i=0;i<3;i++)E(14+i*6,6-((w*3+i)%1)*6,2,2,'rgba(166,107,255,.85)');},
  hopper(g,w,a){const{P,E,L,S,Q,eye}=mkG(g),b=Math.sin(w*Math.PI*2),ax=a*13;
    Q(32,32,42,26,36,12,'#3a2016',3.2);Q(32,32,42,26,36,12,'#6a3a1a',1.6);E(36,11,3,3,'#6a3a1a');
    P(29+b*2,36,4,7,'#4a2a16');P(21-b*2,36,4,7,'#4a2a16');P(28+b*2,42,6,2,'#2a160c');P(20-b*2,42,6,2,'#2a160c');
    E(26,30,11,9,'#4a2a16');E(25,29,10,8,'#7a4a24');E(23,32,6,5,'#c89a6a');for(const[x,y]of[[30,24],[33,28],[19,25]])L([x,y,x+2,y-3,x+3,y],'#4a2a16');
    S([20,27,12-ax,33+b*2,6-ax,38],'#4a2a16',3.4);S([20,27,12-ax,33+b*2,6-ax,38],'#7a4a24',2);for(let i=0;i<3;i++)L([4-ax+i*2,37,6-ax+i*2,37,3-ax+i*2,42],'#f4efe2');
    E(17,19,9,8.5,'#4a2a16');E(16,19,8,7.5,'#d8362f');L([10,14,6,4,13,11],'#f4efe2');L([22,13,25,4,20,11],'#f4efe2');
    P(11,16,4,3,'#1a0a0a');P(17,16,4,3,'#1a0a0a');P(12,17,2,1,'#ffd23f');P(18,17,2,1,'#ffd23f');P(13,21,8,1,'#7a1a1a');
    L([12,23,22,23,21,26,13,26],'#2a0a0a');for(let i=0;i<4;i++)L([12.5+i*2.3,23,14.5+i*2.3,23,13.5+i*2.3,25.5],'#f4efe2');P(14,14,6,1,'#ffd23f');},
  mini(g,w,a){const{P,E,L}=mkG(g),f=Math.sin(w*Math.PI*2);for(let i=0;i<4;i++)L([6+i*4.5,21,12+i*4.5,21,9+i*4.5+f,6-(i%2)*3-a*3],i%2?'#8fd3ff':'#3a7bff');E(14,22,8,6.5,'#2a5ad8');E(14,21,7,6,'#e8e0d0');P(10,19,2,3,'#0a1030');P(15,19,2,3,'#0a1030');P(11,24,6,1,'#0a1030');P(11,25,1,1,'#e8e0d0');P(13,25,1,1,'#e8e0d0');P(15,25,1,1,'#e8e0d0');},
  boss(g,w,a){const{P,E,L,S,Q,eye,maw}=mkG(g),f=Math.sin(w*Math.PI*2),hy=-a*6;
    for(let i=0;i<6;i++){const x=46+i*6,y=56+Math.sin(w*Math.PI*2+i*.9)*6;E(x,y,9-i*.4,9-i*.4,i%2?'#2a1640':'#3b1f5c');L([x-2,y-8,x,y-15+(i%2)*2,x+2,y-8],'#d4b25a');}
    E(66,42,12,16,'#2a1640');E(40,36+hy,22,18,'#3b1f5c');E(38,34+hy,20,15,'#4b2a72');
    L([34,20+hy,24,4+hy,38,16+hy],'#d4b25a');L([46,20+hy,46,2+hy,52,18+hy],'#d4b25a');L([30,24+hy,22,14+hy,32,22+hy],'#b8902a');
    eye(30,28+hy,3.4,'#ff3bd0');eye(40,26+hy,3.8,'#ff3bd0');eye(48,30+hy,2.6,'#ff3bd0');
    maw(28,42+hy,12,4,.5+a*1.2);Q(18,40+hy,8,44+f*4,4,36+f*3,'#8a5ad6',1.6);Q(20,46+hy,10,54,6,58+f*3,'#8a5ad6',1.4);
    for(let i=0;i<5;i++)E(16+i*12,72+((i+Math.round(w*5))%3),3,2,'rgba(255,59,208,.6)');},
 },
 { // Phế Tích
  walker(g,w,a){const{P,E,L,S,eye}=mkG(g),b=Math.sin(w*Math.PI*2);
    for(const k of[0,1]){const lift=Math.max(0,k?b:-b)*3;P(14+k*10,34-lift,4,4,'#4a4038');P(15+k*10,37-lift,2,5,'#9aa0aa');P(13+k*10,42-lift,7,3,'#3a3430');P(13+k*10,42-lift,7,1,'#5a5048');}
    P(10,13,22,22,'#5a4838');P(11,14,20,20,'#9c7b5c');P(11,14,20,3,'#b8946a');P(8,15,4,8,'#7a6450');P(30,15,4,8,'#7a6450');
    for(const[x,y]of[[12,16],[28,16],[12,31],[28,31]])P(x,y,2,2,'#e8c89a');E(24,28,3,2,'#7a3a1a');E(15,25,2,1.6,'#7a3a1a');
    P(12,18,17,7,'#1a1418');P(13,19,15,5,'#0c2a30');const ex=13+((w*2)%1)*11;E(ex,21.5,2.4,1.6,'#5af0ff');E(ex,21.5,4,2.5,'rgba(90,240,255,.35)');
    P(16,27,9,5,'#3a3030');E(20.5,29.5,2,2,'#ff7a1a');P(20,7,1,6,'#5a4535');E(20,6,1.8,1.8,'#ff5a3a');
    const ex2=a*11;P(3-ex2,24,9+ex2,4,'#6a5a4a');P(3-ex2,24,9+ex2,1,'#8a7a6a');L([3-ex2,22,-4-ex2,26,3-ex2,30],'#c8ccd6');for(let i=0;i<3;i++)P(-2-ex2+i*2,25+((i+Math.round(w*8+a*5))%2)*2,1,2,'#6a7080');P(30,24,4,9,'#6a5a4a');P(30,32,4,2,'#3a3430');},
  runner(g,w,a){const{P,E,L,S,eye}=mkG(g),fl=Math.round(w*4)%2,tilt=a*4;
    g.globalAlpha=.75;L([18,18,10,4+fl*3,26,14],'#cfe0ea');L([22,18,30,4+fl*3,26,16],'#b8d0dc');g.globalAlpha=1;
    E(22,24+tilt,9,6,'#c8902a');for(const x of[19,23,27])P(x,19+tilt,2,10,'#3a2a1a');E(12,23+tilt*.6,6,6,'#3a3a44');eye(11,22+tilt*.6,3.4,'#ff3a3a','#5a0a0a');
    L([30,25+tilt,36+a*2,28+tilt,30,28+tilt],'#ffd23f');for(let i=0;i<3;i++)S([16+i*4,29+tilt,14+i*4,35+tilt],'#3a2a1a',1);},
  brute(g,w,a){const{P,E,L,S}=mkG(g),b=Math.sin(w*Math.PI*2),fy=a*10;
    for(let k=0;k<2;k++){const lift=Math.max(0,k?b:-b)*3;P(20+k*14,40-lift,8,10,'#4a4038');P(18+k*14,48-lift,12,3,'#2a2420');}
    P(14,12,32,30,'#6b5e52');P(16,14,28,26,'#857464');for(const[x,y]of[[16,14],[40,14],[16,36],[40,36]])P(x,y,2,2,'#3a2f26');
    E(30,26,7,7,'#ff7a1a');E(30,26,4+Math.abs(Math.sin(w*9)),4,'#fff2a0');P(36,4,4,9,'#4a4038');P(42,7,3,6,'#4a4038');E(38,2-((w*2)%1)*3,3,2,'rgba(140,130,120,.7)');
    P(20,6,16,7,'#7a6b5c');P(23,8,10,3,'#ff3a1a');P(4,22-fy*.4,12,8+fy,'#5a4e42');P(2,28+fy*.6,14,10,'#7a6b5c');for(let i=0;i<3;i++)P(3+i*4,37+fy*.6,3,2,'#3a2f26');},
  shield(g,w,a,sh){const{P,E,L,S,eye}=mkG(g),b=Math.sin(w*Math.PI*2),bx=-a*9;
    for(const k of[0,1]){const lift=Math.max(0,k?b:-b)*2;P(20+k*7,37-lift,5,7,'#3a4030');P(19+k*7,44-lift,7,2,'#1a1a1a');}
    P(18,18,15,20,'#4a5638');P(19,19,13,18,'#6a7a4a');P(19,26,13,2,'#3a3020');P(24,26,3,2,'#c99a4a');for(const x of[20,28])P(x,28,3,4,'#5a4a30');
    E(26,13,8,7,'#4a5638');E(26,12,7,6,'#6a7a4a');P(19,9,14,3,'#3a4a2a');E(22,14,2.6,2.6,'#1a2a1a');E(29,14,2.6,2.6,'#1a2a1a');E(22,14,1.6,1.6,'#7af07a');E(29,14,1.6,1.6,'#7af07a');P(24,17,4,4,'#2a2a2a');S([26,20,30,26,32,32],'#2a2a2a',1.4);
    if(sh){const ring=(r,col)=>{const o=[];for(let i=0;i<8;i++){const an=i*Math.PI/4+Math.PI/8;o.push(9+bx+Math.cos(an)*r,24+Math.sin(an)*r);}L(o,col);};
      P(9+bx,33,2,12,'#7a7a7a');ring(11,'#5a0a0a');ring(10,'#b81e1e');ring(8.4,'#e2383a');P(3+bx,22,12,4,'#ffffff');P(3+bx,22,12,1,'#d8d8d8');for(const[x,y]of[[2,17],[15,17],[2,30],[15,30]])P(x+bx,y,1,1,'#c8ccd6');P(11+bx,27,3,2,'#8a1a1a');}
    else{S([19,26,8-a*9,20],'#6a5a4a',2.6);E(7-a*9,19,3,3,'#8a8a8a');}},
  splitter(g,w,a){const{P,E,L,eye}=mkG(g),q=Math.sin(w*Math.PI*2),ex=a*8;
    L([5-ex,44,4-ex,30,9,18,20,14,31,18,36,30,35,44],'#3a9a1a');L([7-ex,42,6-ex,30,10,20,20,16,30,20,34,30,33,42],'#7be04a');E(17,22,4,2,'#d8ff9a');
    eye(14+q,30,3,'#2a2a2a','#c8283a');eye(24-q,26,2.4,'#2a2a2a','#c8283a');eye(22,36+q,2,'#2a2a2a','#c8283a');
    for(let i=0;i<4;i++)E(10+i*7,40-((w*2+i*.3)%1)*24,1.4,1.4,'#d8ff9a');if(a>0)E(6-ex,34,3,4,'#2a5a12');},
  hopper(g,w,a){const{P,E,L,S,eye}=mkG(g),b=Math.sin(w*Math.PI*2),ex=a*6;
    S([32,34,40,30,40,20],'#d99aa5',1.5);E(25,32,12,8,'#6a6a76');E(25,31,11,7,'#8a8a96');for(const[x,y]of[[22,27],[29,30],[25,35]])E(x,y,1.6,1.6,'#6bff6b');
    P(28+b*2,37,3,6,'#5a5a66');P(18-b*2,37,3,6,'#5a5a66');E(12-ex,27,8,6,'#9a9aa8');E(16-ex,21,3,3,'#9a9aa8');E(16-ex,21,1.6,1.6,'#d99aa5');eye(9-ex,25,2,'#ff3a3a');
    P(4-ex,29,2,3+a*2,'#fff8e0');P(6-ex,29,2,3+a*2,'#fff8e0');P(3-ex,27,1,1,'#2a1a1a');},
  mini(g,w,a){const{P,E,L,eye}=mkG(g),q=Math.sin(w*Math.PI*2);L([4-a*4,28,4,18,10,10,18,10,24,18,24,28],'#3a9a1a');L([6-a*4,27,6,18,11,12,17,12,22,18,22,27],'#7be04a');eye(11,19+q,2.2,'#2a2a2a','#c8283a');E(17,24,1.2,1.2,'#d8ff9a');},
  boss(g,w,a){const{P,E,L,S,eye}=mkG(g),f=Math.sin(w*Math.PI*2),rc=a*6;
    P(8,62,70,14,'#2a2a2a');for(let i=0;i<9;i++){const x=10+((i*8+w*8*3)%68);E(x,69,3,3,'#555560');}P(8,62,70,2,'#1a1a1a');
    P(12,26,62,38,'#5a4a3a');P(14,28,58,34,'#7a6550');for(let i=0;i<7;i++)L([14+i*9,26,18+i*9,26,16+i*9,18],'#c8ccd6');
    P(22,10,40,18,'#6b5a48');P(24,12,36,14,'#857464');E(42,44,13,13,'#2a0a0a');E(42,44,10+a*2,10+a*2,'#ff2a2a');E(42,44,5+Math.abs(f),5,'#fff0e0');E(40,42,2,2,'#ffffff');
    P(-2+rc,34,18,6,'#3a3a3a');P(-2+rc,46,18,6,'#3a3a3a');P(-4+rc,33,4,8,'#1a1a1a');P(-4+rc,45,4,8,'#1a1a1a');if(a>.5){E(-6,37,4,3,'#ffb04a');E(-6,49,4,3,'#ffb04a');}
    P(64,4,6,16,'#4a4038');P(54,8,5,12,'#4a4038');E(67,2-((w*2)%1)*4,4,3,'rgba(120,110,100,.7)');for(const x of[30,54])E(x,18,2,2,'#ff7a1a');},
 },
 { // Biển Sâu
  walker(g,w,a){const{P,E,L,S,Q,eye,maw}=mkG(g),b=Math.sin(w*Math.PI*2);
    for(const k of[0,1])L([18+k*8,38,22+k*8+b*2*(k?1:-1),46,14+k*8,44],'#1a2a4a');E(23,28,15,13,'#1a2744');E(22,27,14,12,'#2c3e66');E(26,33,9,6,'#3a5280');
    Q(20,15,14,2,6,8,'#5b7aa8',1.4);E(6,8,2.6+Math.abs(b),2.6+Math.abs(b),'#fff08a');E(6,8,5,5,'rgba(255,240,140,.35)');
    eye(22,21,3,'#e9f1ff','#000');maw(13,30,7,4,.6+a*1.3);L([36,24,42,18,42,34],'#1a2744');},
  runner(g,w,a){const{P,E,L,S,Q}=mkG(g),f=Math.sin(w*Math.PI*2);
    for(let i=0;i<5;i++){const x=9+i*4;Q(x,24,x+f*4*(i%2?1:-1)-a*6,32,x-a*10,40+((i*3)%4),i%2?'#c8b4ff':'#ff9af0',1.6);}
    E(18,20,12,9,'#7a5cff');E(18,19,11,8,'#c48aff');E(15,16,4,3,'#ffd6ff');P(13,20,2,2,'#2a0a40');P(20,20,2,2,'#2a0a40');
    if(a>0||f>.6)for(let i=0;i<3;i++)S([4+i*10,14+i*3,7+i*10,18+i*3,4+i*10,21+i*3],'#fff36b',1.2);},
  brute(g,w,a){const{P,E,L,S,eye}=mkG(g),b=Math.sin(w*Math.PI*2),sn=a;
    for(let k=0;k<3;k++){const lift=Math.max(0,(k%2?b:-b))*2;S([26+k*8,40,21+k*8,49-lift],'#0f4a3e',2.6);S([26+k*8,40,21+k*8,49-lift],'#1a6a5a',1.4);S([30+k*7,40,37+k*7,49-lift],'#0f4a3e',2.6);}
    E(34,32,19,12,'#0f4a3e');E(33,30,17,10,'#2a9a7a');E(31,27,12,5,'#4ac8a0');for(let i=0;i<8;i++)L([20+i*4.3,24-(i%2),23+i*4.3,24-(i%2),21.5+i*4.3,14-(i%3)*2],i%2?'#ff9a3a':'#ff6a2a');
    S([24,24,22,15],'#2a9a7a',1.6);S([30,23,31,14],'#2a9a7a',1.6);eye(22,14,2.2,'#ffd23f');eye(31,13,2.2,'#ffd23f');
    E(13,31,10,8,'#0f4a3e');E(12,30,9,7,'#2a9a7a');L([5,26,-2+sn*3,20-sn*5,-1+sn*3,25-sn*2,9,28],'#ff7a2a');L([5,34,-2+sn*3,40+sn*5,-1+sn*3,35+sn*2,9,32],'#ff7a2a');P(1,29,6,3,'#3a0a10');for(const y of[28,32])P(3,y,1,1,'#f4efe2');P(18,30,7,3,'#1a6a5a');},
  shield(g,w,a,sh){const{P,E,L,S,eye}=mkG(g),b=Math.sin(w*Math.PI*2);
    E(30,36,10,7,'#e6b98a');S([28,30,26,20+b],'#e6b98a',1.5);S([33,30,34,19-b],'#e6b98a',1.5);eye(26,19+b,2,'#1a1a1a');eye(34,18-b,2,'#1a1a1a');
    S([22,36,14-a*10,38],'#c8784a',2);L([12-a*10,35,8-a*10,38,12-a*10,41],'#c8784a');
    if(sh){E(16,28,15,15,'#a85a3a');E(16,28,13,13,'#e6a07a');g.strokeStyle='#7a3a22';g.lineWidth=1.6;g.beginPath();for(let t2=0;t2<12;t2+=.3)g.lineTo(16+Math.cos(t2)*t2,28+Math.sin(t2)*t2);g.stroke();for(let i=0;i<5;i++)L([6+i*5,16-(i%2)*2,8+i*5,10,10+i*5,16],'#ffd0b0');}
    else{E(30,36,11,8,'#ffb3a0');}},
  splitter(g,w,a){const{P,E,L,Q,eye}=mkG(g),f=Math.sin(w*Math.PI*2);
    for(let i=0;i<6;i++){const x=12+i*3.5,sway=f*4*(i%2?1:-1);Q(x,30,x+sway-a*6,37,x-1-a*14+sway*.5,44-a*6,'#5a2a85',3);Q(x,30,x+sway-a*6,37,x-1-a*14+sway*.5,44-a*6,'#a65fd6',1.6);}
    E(22,18,12.5,15,'#5a2a85');E(21,17,11,14,'#a65fd6');L([22,0,11,11,33,11],'#a65fd6');E(18,12,4,6,'#c48aff');
    for(const[x,y]of[[16,6],[27,8],[13,25]])E(x,y,1.4,1.4,'#7a3aa5');eye(16,22,3.2,'#ffd23f');eye(25,20,2.6,'#ffd23f');eye(20,28,2,'#ffd23f');eye(28,27,1.6,'#ff6a6a');},
  hopper(g,w,a){const{P,E,L,eye}=mkG(g),fl=Math.sin(w*Math.PI*4);
    L([22,22,30,10-fl*4,34,22],'rgba(140,200,255,.85)');E(22,26,14,7,'#2a68c8');E(22,25,13,6,'#3a7ad6');E(24,29,10,3,'#cfe6ff');L([34,26,42,18,40,34],'#3a7ad6');
    for(let i=0;i<5;i++)L([14+i*4,20,16+i*4,13-a*3,18+i*4,20],'#ffd23f');eye(13,24,2.4,'#1a1a1a');P(7-a*4,26,4+a*4,2,'#ffd23f');},
  mini(g,w,a){const{E,L,Q,eye}=mkG(g),f=Math.sin(w*Math.PI*2);for(let i=0;i<4;i++)Q(9+i*3,20,9+i*3+f*3,25,7+i*3-a*5,30,'#8a4ab5',1.8);E(14,13,7,9,'#a65fd6');L([14,1,8,7,20,7],'#a65fd6');eye(11,14,2.2,'#ffd23f');eye(16,13,1.6,'#ffd23f');},
  boss(g,w,a){const{P,E,L,S,Q,eye,maw}=mkG(g);
    for(let i=0;i<9;i++){const bx=10+i*8,ph=w*Math.PI*2+i*.8,up=a*14*(i%2);Q(bx,64,bx+Math.sin(ph)*10,44-up,bx+Math.sin(ph+1)*14,22-up-((i*5)%10),i%2?'#5a1a4a':'#7a2a5a',5-(i%3));E(bx+Math.sin(ph+1)*14,22-up-((i*5)%10),2,2,'#ffe066');}
    E(44,58,32,20,'#3a0a2a');E(43,56,30,18,'#5a1a4a');for(const[x,y,r]of[[30,50,3.4],[52,48,3],[40,44,2.6],[60,56,2.4],[24,60,2],[48,62,2.2],[66,48,2]])eye(x,y,r,'#ffe066','#2a0010');
    maw(38,62,11,4,.45+a);E(14,66,8,6,'#5a1a4a');maw(12,66,4,2,.4+a*.8);for(let i=0;i<5;i++)E(10+i*16,78,4,2,'rgba(90,26,74,.8)');},
 },
];
const EFC={},EWF=12;
// hệ số tốc độ theo nhịp bước: tiến khi chân/thân đẩy, chậm lại khi tiếp đất → nhìn như đang thật sự di chuyển
function gaitPh(e){const mv=MOVE[e.biome][e.type];return((e.t*(mv.r||1.3)+e.ph)%1+1)%1;}
function gaitMul(e){const mv=MOVE[e.biome][e.type],ph=gaitPh(e),s1=Math.sin(ph*Math.PI),s2=Math.sin(ph*Math.PI*2);
  switch(mv.m){case'hop':return .1+1.41*s1;case'stomp':return .35+1.02*Math.abs(s2);case'squish':return .3+2.2*Math.max(0,s2);case'float':return 1+.25*s2;default:return .5+.785*Math.abs(s2);}}
function bevel(cv,outline='#22162a'){const g=cv.getContext('2d'),w=cv.width,h=cv.height,id=g.getImageData(0,0,w,h),d=id.data,[or,og,ob]=hx(outline),out=new Uint8ClampedArray(d);
  const body=i=>d[i*4+3]&&!(d[i*4]===or&&d[i*4+1]===og&&d[i*4+2]===ob);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!body(i))continue;const up=y>0&&body(i-w),dn=y<h-1&&body(i+w),lf=x>0&&body(i-1),rt=x<w-1&&body(i+1);
    let k=0;if(!up)k=.32;else if(!lf)k=.14;if(!dn)k=-.3;else if(!rt&&k===0)k=-.14;if(!k)continue;
    for(let c=0;c<3;c++){const v=d[i*4+c];out[i*4+c]=k>0?v+(255-v)*k:v*(1+k);}}
  g.putImageData(new ImageData(out,w,h),0,0);return cv;}
const EGLOW=[{runner:'rgba(90,150,255,.55)',mini:'rgba(90,150,255,.5)',boss:'rgba(255,59,208,.4)',walker:'rgba(255,90,60,.22)'},{splitter:'rgba(120,230,60,.4)',mini:'rgba(120,230,60,.4)',boss:'rgba(255,60,60,.4)',brute:'rgba(255,140,40,.3)',walker:'rgba(90,240,255,.2)'},{runner:'rgba(200,140,255,.5)',walker:'rgba(255,240,140,.3)',boss:'rgba(255,224,102,.3)',splitter:'rgba(166,95,214,.3)'}];
function enemyFrame(type,biome,sh,mode,k){
  const key=type+biome+(sh?1:0)+mode+k;let f=EFC[key];if(f)return f;
  const[w,h]=ESZ[type],o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');
  const sx=w/40,sy=h/48;if(type==='brute'||type==='boss'||type==='mini'){}
  const ret=MON[biome][type](g,mode==='w'?k/EWF:.0,mode==='a'?k/5:0,sh);if(ret&&ret.getContext)return EFC[key]=ret;
  g.globalCompositeOperation='source-atop';const sg=g.createLinearGradient(0,0,w*.75,h);sg.addColorStop(0,'rgba(255,255,255,.26)');sg.addColorStop(.38,'rgba(255,255,255,.04)');sg.addColorStop(.62,'rgba(16,6,34,0)');sg.addColorStop(1,'rgba(16,6,34,.48)');g.fillStyle=sg;g.fillRect(0,0,w,h);
  g.globalCompositeOperation='source-over';
  return EFC[key]=bevel(pixelize(o));
}
function enemyImg(e,k=0){return enemyFrame(e.type,e.biome,e.type==='shield'&&e.shield>0,'w',k);}
function enemyCorpse(e){const img=enemyImg(e,0),feet=e.y+26+e.yo;addCorpse(img,e.x-img.width,feet-(img.height-2)*2,2,ENEMY_DEATH[e.biome][e.type]);}
function drawEnemy(c,e){
  const t=e.t,mv=MOVE[e.biome][e.type],sh=e.type==='shield'&&e.shield>0;
  const wph=((t*(mv.r||1.3)+e.ph)%1+1)%1;let img,dx=0,yo=0,sx=1,sy=1;
  const atk=e.eating||e.castT>0;
  let rot=0;
  if(atk){const ph=e.eating?e.atkPh%1:Math.min(1,1-e.castT/.9);
    const a=ph<.4?(ph/.4)**2:ph<.6?1:1-((ph-.6)/.4)**1.5,wind=ph<.25?Math.sin(ph/.25*Math.PI)*.7:0;
    img=enemyFrame(e.type,e.biome,sh,'a',Math.round(a*5));dx=-(mv.lunge??7.5)*a+wind*5;rot=-.13*a+wind*.08;sx=1+a*.09-wind*.06;sy=1-a*.07+wind*.08;if(mv.m==='float')yo=-5+Math.sin(t*3)*2;}
  else{img=enemyFrame(e.type,e.biome,sh,'w',Math.floor(wph*EWF)%EWF);const lean=e.type==='runner'?-.09:-.04;
    switch(mv.m){case'hop':{const s2=Math.sin(wph*Math.PI);yo=-s2*11;const land=1-Math.min(1,s2*3.5),up=wph<.5?1:0;sx=1+land*.15-s2*.04;sy=1-land*.14+s2*.09;rot=(up?-.11:.06)*s2+lean;dx=-s2*3;break;}
      case'float':{const q=Math.sin(wph*Math.PI*2);yo=q*5-6;rot=-.06+Math.cos(wph*Math.PI*2)*.06;sy=1+q*.06;sx=1-q*.04;dx=-Math.cos(wph*Math.PI*2)*2.5;break;}
      case'stomp':{const q=Math.abs(Math.sin(wph*Math.PI*2));yo=-q*4.2;rot=Math.sin(wph*Math.PI*2)*.07+lean;sy=1-(1-q)*.09;sx=1+(1-q)*.07;dx=-q*2.5;break;}
      case'squish':{const q=Math.sin(wph*Math.PI*2);sx=1+q*.17;sy=1-q*.15;dx=-Math.max(0,q)*5;rot=lean*.5;break;}
      default:{const q=Math.sin(wph*Math.PI*2);yo=-Math.abs(q)*3.2;rot=q*.06+lean;sx=1+Math.abs(q)*.05;sy=1-Math.abs(q)*.04;dx=-Math.abs(q)*2.4;}}}
  if(e.freezeT>0||e.stunT>0){img=enemyFrame(e.type,e.biome,sh,'w',0);yo=mv.m==='float'?-5:0;dx=0;rot=0;sx=sy=1;}
  const W2=img.width*2*sx,H2=img.height*2*sy,feet=e.y+26+e.yo,xa=e.x+dx-W2/2,ya=feet+yo-(img.height-2)*2*sy;
  SHADE=false;const shw=img.width*.8*(mv.m==='float'?.7:1);c.globalAlpha=mv.m==='float'?.25:.38;ell(c,e.x,e.y+27,shw,5+img.width*.06,'#000');c.globalAlpha=1;
  const gl=EGLOW[e.biome][e.type];if(gl){const gx=e.x+dx,gy=(ya+feet)/2,gr=Math.max(W2,H2)*.64,gg=c.createRadialGradient(gx,gy,2,gx,gy,gr);gg.addColorStop(0,gl);gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.beginPath();c.arc(gx,gy,gr,0,7);c.fill();}
  // Vệt bóng tốc độ (afterimage) cho quái chạy nhanh & nhảy
  if(!atk&&e.freezeT<=0&&e.stunT<=0&&(e.type==='runner'||e.jump)){
    c.save();c.globalAlpha=.22;c.imageSmoothingEnabled=false;
    c.drawImage(silhouette(img,e.biome===0?'#b26bff':e.biome===1?'#ff9a3d':'#5eead4'),xa+10,ya+1,W2,H2);
    c.globalAlpha=.1;c.drawImage(silhouette(img,e.biome===0?'#b26bff':e.biome===1?'#ff9a3d':'#5eead4'),xa+20,ya+2,W2,H2);
    c.restore();
  }
  c.save();c.translate(e.x+dx,feet+yo);c.rotate(rot);c.imageSmoothingEnabled=false;const ox=-W2/2,oy=-(img.height-2)*2*sy;
  c.drawImage(img,ox,oy,W2,H2);
  if(e.flash>0){c.globalAlpha=.75;c.drawImage(silhouette(img),ox,oy,W2,H2);c.globalAlpha=1;}
  if(e.type==='boss'&&e.castT>0){c.globalAlpha=.35*Math.sin(t*20)**2;c.drawImage(silhouette(img,'#ff3bd0'),ox,oy,W2,H2);c.globalAlpha=1;}
  c.restore();
  const midY=(ya+feet)/2;
  if(e.shield>0){
    c.save();c.globalAlpha=.32+.12*Math.sin(t*6);c.strokeStyle='#8fd3ff';c.lineWidth=2;
    c.beginPath();const sr=Math.max(W2,H2)*.42;for(let i=0;i<6;i++){const a=t*1.2+i*Math.PI/3;const px=e.x+dx+Math.cos(a)*sr,py=midY+Math.sin(a)*sr;i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();c.stroke();c.restore();
  }
  if(e.burnT>0){c.globalAlpha=.8;for(let i=0;i<4;i++){const fx=e.x-12+i*8,fy=ya+10-((t*48+i*13)%20);c.fillStyle=i%2?'#ffe27a':'#ff7a2a';c.fillRect(Math.round(fx),Math.round(fy),4,6);}c.globalAlpha=1;}
  if(e.poisonT>0){c.globalAlpha=.75;for(let i=0;i<3;i++){const px=e.x-10+i*10+Math.sin(t*5+i)*3,py=midY+6-((t*28+i*11)%24);circ(c,px,py,2.6,'#a3e635');circ(c,px-.8,py-.8,1,'#ecfccb');}c.globalAlpha=1;}
  if(e.slowT>0){c.globalAlpha=.25;ell(c,e.x,midY,W2*.45,(feet-ya)*.5,'#8fe3ff');c.globalAlpha=1;}
  if(e.freezeT>0){c.globalAlpha=.46;rr(c,xa-2,ya-2,W2+4,H2+4,6,'#bff2ff');c.globalAlpha=.9;c.strokeStyle='#ffffff';c.lineWidth=1.8;c.strokeRect(xa-2,ya-2,W2+4,H2+4);c.fillStyle='rgba(255,255,255,.55)';c.fillRect(xa+2,ya+2,4,H2*.5);c.globalAlpha=1;}
  let top=ya-6;
  if(e.hp<e.maxHp&&e.type!=='boss'){const w=Math.min(56,img.width*1.4);rr(c,e.x-w/2,top,w,5,2,'rgba(0,0,0,.55)');rr(c,e.x-w/2,top,w*Math.max(0,e.hp/e.maxHp),5,2,'#ff5a5a');
    if(e.shield>0)rr(c,e.x-w/2,top-6,w*e.shield/e.maxShield,4,2,'#8fd3ff');top-=e.shield>0?8:2;}
  const db=[];if(e.burnT>0)db.push(['burn',e.burnT/3]);if(e.bleedT>0)db.push(['bleed',e.bleedT/3]);if(e.poisonT>0)db.push(['poison',e.poisonT/4,e.poisonN]);
  if(e.slowT>0)db.push(['slow',Math.min(1,e.slowT/3)]);if(e.freezeT>0)db.push(['freeze',Math.min(1,e.freezeT/1.5)]);if(e.stunT>0)db.push(['stun',e.stunT]);
  if(db.length){const sz=15,gap=3,tw=db.length*(sz+gap)-gap,ty=top-sz-6;let x=e.x-tw/2;c.imageSmoothingEnabled=false;
    for(const[k,f,n]of db){rr(c,x-1.5,ty-1.5,sz+3,sz+3,4,'rgba(16,10,28,.75)');c.drawImage(debuffIcon(k),x,ty,sz,sz);
      rr(c,x,ty+sz+1,sz*Math.max(0,Math.min(1,f)),2,1,{burn:'#ff8a2a',bleed:'#ff4a5a',poison:'#7be04a',slow:'#9fe6ff',freeze:'#e6fbff',stun:'#ffd23f'}[k]);
      if(n>1){c.font='900 10px Phudu,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1a0a20';c.strokeText(n,x+sz-1,ty+sz-1);c.fillStyle='#d8ff9a';c.fillText(n,x+sz-1,ty+sz-1);}
      x+=sz+gap;}}
  if(e.stunT>0){for(let i=0;i<3;i++){const an=t*6+i*2.1;star(c,e.x+Math.cos(an)*14,ya+6+Math.sin(an)*4,3.5,'#ffd23f');}}
}
function drawEnemyTo(c,e){const mv=MOVE[e.biome][e.type],k=Math.floor(((e.t*(mv.r||1.3))%1)*EWF)%EWF,img=enemyFrame(e.type,e.biome,true,'w',k),ps=2*Math.min(1.15,e.sc);c.imageSmoothingEnabled=false;
  const yo=mv.m==='hop'?-Math.abs(Math.sin(((e.t*mv.r)%1)*Math.PI))*6:mv.m==='float'?Math.sin(e.t*3)*4-5:0;c.drawImage(img,e.x-img.width*ps/2,e.y+26+yo-(img.height-2)*ps,img.width*ps,img.height*ps);}
function drawEnemyIcon(c,type,biome,cx,cy,box){const img=type==='boss'?bossFrame(biome,biome===1?'robot':'idle',0):enemyFrame(type,biome,true,'w',0),k=Math.min(box/img.width,box/img.height);c.imageSmoothingEnabled=false;c.drawImage(img,cx-img.width*k/2,cy-img.height*k/2,img.width*k,img.height*k);}

// ---- 5 yêu ma vẽ lại bằng bộ pixel đổ bóng (PXA) ----
const MR5={st:['#24222c','#3e3c4a','#615f6e','#8c8a98','#b8b6c2','#e2e0e4'],jd:['#0c3428','#16604a','#2a9068','#56c494','#a4ecc6'],rd:['#3e080e','#7a1220','#b8222c','#e8504a','#ff9a80'],gd:['#4a2c06','#8a5a0c','#c8901a','#eec040','#fff0a0'],
  fur:['#22120a','#3e2414','#623a1e','#8c582e','#b88048','#e0b07a'],msk:['#8a8478','#b8b2a2','#e2dccc','#f8f4e8','#ffffff'],
  stl:['#14161b','#262a33','#3e4450','#5e6676','#8a93a4','#bcc4d2'],rs:['#2a1206','#52260e','#7e3e16','#ac5e26','#d88a44'],tir:['#060608','#111216','#1e2026','#2e3138','#444852'],
  jel:['#2a1050','#4a2280','#7444b4','#a070e0','#cca4ff','#f2e4ff'],jt:['#1a3a5a','#2a6a94','#46a0c8','#7ad0ec','#c4f2ff'],
  sh:['#2e1c12','#5a3620','#8a5a36','#bc8a5a','#e6bc8a','#fbe2c0'],cr:['#3a0c0a','#6a1a12','#a2301e','#d65a34','#f8905e'],gh:['#2a1a4a','#4a3488','#7a5cc4','#a88ef0','#d8c8ff']};
// Thạch Sư Yêu: sư tử đá giữ đền, bờm xoăn, vòng cổ ngọc bích
function monStoneLion(w,a){
  const A=PXA(54,52),{part,det}=A,K=MR5,b=Math.sin(w*Math.PI*2),hd=a*4,hx=13-a*3;
  const leg=(x,lift,R)=>{part(g=>{g.beginPath();g.roundRect(x-3,34-lift,7,15,2);g.fill();},R,{D:2.5,vg:.4,b:1.2});part(g=>pEl(g,x,48.5-lift,4.6,2.6),R,{D:1.6,vg:0,b:1.4});
    det(g=>{g.fillStyle=R[1];for(let i=0;i<3;i++)g.fillRect(x-3+i*2.5,49-lift,1,2);},1);};
  leg(41,Math.max(0,-b)*3,K.st.slice(0,5));leg(23,Math.max(0,b)*3,K.st.slice(0,5));
  // đuôi xoăn
  for(const[x,y,r]of[[48,20,4.5],[50,14,3.6],[46,10,3.2],[52,22,3]])part(g=>pEl(g,x,y-b,r,r),K.st,{D:2.4,vg:.3,b:1.1});
  part(g=>{pEl(g,33,31,15,10);},K.st,{D:7,vg:.8,b:1.05,tex:(x,y,L,d)=>d>2&&(x*3+y*5)%11===0?L-1:L});
  leg(36,Math.max(0,b)*3,K.st);leg(18,Math.max(0,-b)*3,K.st);
  // bờm
  for(let i=0;i<11;i++){const an=-.4+i/11*Math.PI*1.9,x=hx+5+Math.cos(an)*12,y=21+hd+Math.sin(an)*11;part(g=>pEl(g,x,y,4.2,4.2),K.st,{D:2.6,vg:.2,b:1.2});}
  part(g=>pEl(g,hx+3,22+hd,11,10.5),K.st,{D:6,vg:.6,b:1.15});
  // vòng cổ ngọc + chuông
  part(g=>{g.beginPath();g.ellipse(hx+11,33+hd*.5,8,3,-.5,0,7);g.fill();},K.jd,{D:1.6,vg:0,b:1.3});
  part(g=>pEl(g,hx+7,37+hd*.4,2.6,2.6),K.gd,{D:1.5,vg:0,b:1.5,spec:1});
  // mặt: lông mày xoăn, mắt lồi, mũi to, miệng
  part(g=>{pEl(g,hx-6,25+hd,5.5,4.5);},K.st,{D:2.4,vg:.4,b:1.3});
  det(g=>{const y=18+hd;g.fillStyle=K.st[1];g.fillRect(hx-4,y-4,6,2);g.fillRect(hx+4,y-4,5,2);
    g.fillStyle='#05040a';g.fillRect(hx-4,y-2,5,5);g.fillRect(hx+4,y-2,5,5);g.fillStyle='#ffd23f';g.fillRect(hx-3,y-1,3,3);g.fillRect(hx+5,y-1,3,3);g.fillStyle='#ffffff';g.fillRect(hx-3,y-1,1,1);g.fillRect(hx+5,y-1,1,1);
    g.fillStyle='#05040a';g.fillRect(hx-10,y+5,2,2);g.fillRect(hx-6,y+5,2,2);
    const mo=1+a*4;g.fillStyle='#3a0a14';g.fillRect(hx-10,y+9,10,mo+1);g.fillStyle='#f4efe2';for(let i=0;i<4;i++)g.fillRect(hx-10+i*2.6,y+9,1.4,2);if(a>.2){g.fillStyle='#b8222c';g.fillRect(hx-8,y+10+mo-2,5,2);}});
  return A.finish('#120f18');
}
// Khỉ Mặt Nạ: khỉ nhào lộn đeo mặt nạ tuồng đỏ trắng
function monMaskMonkey(w,a){
  const A=PXA(42,44),{part,det}=A,K=MR5,b=Math.sin(w*Math.PI*2),cr=Math.max(0,-b),ax=a*9;
  // đuôi cuộn
  const tp=bzP([30,30,40,26,40,10,32,8],22,2.2,1.4);curl(tp,-1,8,1.6);part(g=>stamp(g,tp),K.fur,{D:1.6,vg:0,b:1.1});
  // chân sau gập
  part(g=>stamp(g,bzP([28,30,34,34+cr*2,30,38+cr,26,41],12,4,2.4)),K.fur,{D:2.4,vg:.3,b:1});
  part(g=>pEl(g,24,42,4,1.8),K.fur,{D:1,vg:0,b:.9});
  // thân
  part(g=>{pEl(g,24,28-cr,8.5,9.5,.4);},K.fur,{D:5,vg:.6,b:1.1});
  part(g=>pEl(g,21,30-cr,4.5,6,.4),K.fur.slice(2),{D:3,vg:.3,b:1.2});
  // tay trước chống đất / vồ
  part(g=>stamp(g,bzP([18,24-cr,13-ax*.4,30-ax*.6,10-ax,36-ax*1.4,8-ax,41-ax*1.6],12,2.8,2)),K.fur,{D:2,vg:.2,b:1});
  det(g=>{g.fillStyle='#f4efe2';for(let i=0;i<3;i++)g.fillRect(5-ax+i*2,41-ax*1.6,1,2);});
  // đầu + tai
  part(g=>{pEl(g,6,16-cr,3,3);pEl(g,22,14-cr,3,3);},K.fur,{D:1.6,vg:0,b:1.2});
  part(g=>pEl(g,14,16-cr,8.5,8),K.fur,{D:4.5,vg:.5,b:1.1});
  // mặt nạ tuồng
  part(g=>{g.beginPath();g.ellipse(12,17-cr,7,7.5,0,0,7);g.fill();},K.msk,{D:3,vg:.5,b:1.6,spec:1});
  det(g=>{const y=17-cr;g.fillStyle='#c8222c';g.beginPath();g.moveTo(5,y-3);g.lineTo(9,y-6);g.lineTo(12,y-2);g.lineTo(15,y-6);g.lineTo(19,y-3);g.lineTo(12,y-8);g.closePath();g.fill();
    g.fillRect(6,y+2,2,4);g.fillRect(16,y+2,2,4);g.fillStyle='#1a0a10';g.fillRect(7,y-1,4,2);g.fillRect(13,y-1,4,2);g.fillStyle='#ffd23f';g.fillRect(8,y-1,2,1);g.fillRect(14,y-1,2,1);
    g.fillStyle='#1a0a10';g.fillRect(9,y+4,6,1+Math.round(a*2));g.fillStyle='#e8b84a';g.fillRect(11,y-9,2,2);});
  return A.finish('#140a0a');
}
// Golem Sắt Vụn: ghép từ thùng phuy, lốp xe, ống nước, lò lửa trong ngực
function monScrapGolem(w,a){
  const A=PXA(54,52),{part,det}=A,K=MR5,b=Math.sin(w*Math.PI*2),fy=a<.5?-a*22:(-11+(a-.5)*44),fx=a*4;
  // chân dầm thép
  for(const[x,s]of[[38,1],[26,-1]]){const l=Math.max(0,b*s)*3;part(g=>{g.fillRect(x-3,36-l,6,12);},K.stl,{D:1.6,vg:.3,b:1.3});part(g=>{g.fillRect(x-5,47-l,10,4);},K.stl,{D:1.6,vg:0,b:1.2});}
  // tay sau (ống)
  part(g=>stamp(g,bzP([40,18,46,24,47,30,45,36],10,2.8,2.4)),K.rs,{D:2,vg:0,b:1});
  // ống xả lưng
  part(g=>{g.fillRect(42,2,4,12);g.fillRect(41,1,6,3);},K.stl,{D:1.4,vg:0,b:1.2});
  // thân thùng phuy
  part(g=>{g.beginPath();g.roundRect(20,12,24,26,6);g.fill();},K.stl,{D:6,vg:.8,b:1.2,spec:1});
  det(g=>{g.fillStyle=K.stl[1];g.fillRect(20,18,24,1);g.fillRect(20,31,24,1);g.fillStyle=K.stl[4];g.fillRect(20,19,24,1);g.fillRect(20,32,24,1);
    for(const[x,y,r]of[[38,14,4],[22,34,3.5],[41,28,3]]){g.fillStyle=K.rs[2];pEl(g,x,y,r,r*.8);g.fillStyle=K.rs[3];g.fillRect(x-1,y-1,2,1);}
    g.fillStyle='#0a0a0e';g.fillRect(25,21,11,8);g.fillStyle='#ff6a1a';g.fillRect(26,22,9,6);g.fillStyle='#ffd27a';g.fillRect(28,23,5,4);g.fillStyle='#0a0a0e';for(let i=0;i<4;i++)g.fillRect(26+i*2.6,22,1,6);});
  // vai lốp xe
  part(g=>{pEl(g,40,15,7,7);},K.tir,{D:3,vg:.3,b:1.4});det(g=>{g.fillStyle=K.tir[0];pEl(g,40,15,3,3);g.fillStyle=K.tir[4];for(let i=0;i<6;i++){const an=i/6*Math.PI*2;g.fillRect(40+Math.cos(an)*5.5,15+Math.sin(an)*5.5,1,1);}},1);
  // đầu hộp + mắt đơn
  part(g=>{g.beginPath();g.roundRect(21,3,13,11,2);g.fill();},K.rs,{D:2.5,vg:.6,b:1.2});
  det(g=>{g.fillStyle='#0a0a0e';g.fillRect(23,7,8,4);g.fillStyle='#ff3a2a';g.fillRect(24,8,4,2);g.fillStyle='#ffd0b0';g.fillRect(24,8,1,1);g.fillStyle=K.stl[3];g.fillRect(31,1,1,3);g.fillStyle='#ff3a2a';g.fillRect(31,0,1,1);});
  // tay trước: khối động cơ làm nắm đấm
  part(g=>stamp(g,bzP([22,18,16,20+fy*.3,12+fx,26+fy*.6,10+fx,32+fy],10,3,2.6)),K.stl,{D:2,vg:0,b:1.2});
  part(g=>{g.beginPath();g.roundRect(2+fx,30+fy,14,12,3);g.fill();},K.rs,{D:3,vg:.5,b:1.2});
  det(g=>{g.fillStyle=K.stl[4];for(let i=0;i<3;i++)g.fillRect(4+fx+i*4,31+fy,2,1);g.fillStyle=K.rs[0];g.fillRect(3+fx,36+fy,12,1);g.fillStyle=K.stl[5];g.fillRect(4+fx,32+fy,1,1);});
  return A.finish('#0c0a0a');
}
// Sứa Điện: chuông phát quang, xúc tu xoăn tích điện
function monElecJelly(w,a){
  const A=PXA(36,44),{part,det}=A,K=MR5,p=Math.sin(w*Math.PI*2),ry=10-p*1.4,rx=12+p*1.4,by=13;
  // xúc tu mảnh
  for(let i=0;i<5;i++){const x0=9+i*4.5,pts=[];for(let j=0;j<=14;j++){const t=j/14;pts.push([x0+Math.sin(w*Math.PI*2+i+t*5)*2.4*t,by+6+t*(22+(i%2)*4),1.1-t*.4]);}part(g=>stamp(g,pts),K.jt,{D:1,vg:0,b:1.4});}
  // tay miệng xoăn
  for(const s of[-1,1])part(g=>stamp(g,bzP([18+s*3,by+6,18+s*6+p*2,by+14,18+s*1-p*2,by+20,18+s*4,by+27],16,2.6,1.2)),K.jel,{D:1.6,vg:.2,b:1.3});
  // chuông
  part(g=>{g.beginPath();g.ellipse(18,by,rx,ry,0,Math.PI,0);g.lineTo(18+rx,by+3);for(let i=6;i>=0;i--)g.quadraticCurveTo(18-rx+(i+.5)*rx*2/7,by+6,18-rx+i*rx*2/7,by+3);g.closePath();g.fill();},K.jel,{D:6,vg:.4,b:1.25,spec:1});
  det(g=>{g.fillStyle=K.jel[4];pEl(g,18,by-1,rx*.55,ry*.45);g.fillStyle='#fff6a0';pEl(g,18,by,3.4+a*2,2.6+a*1.6);g.fillStyle='#ffffff';g.fillRect(17,by-1,2,1);
    g.fillStyle=K.jel[5];g.fillRect(10,by-ry+3,3,1);g.fillRect(9,by-ry+4,1,2);g.fillStyle='#120a20';g.fillRect(13,by+1,2,2);g.fillRect(21,by+1,2,2);});
  // tia điện
  det(g=>{const n=2+Math.round(a*4);g.fillStyle='#fff36b';for(let k=0;k<n;k++){let x=6+((k*11+Math.round(w*12)*3)%24),y=by+8;for(let s=0;s<5;s++){const nx=x+((s+k)%2?2:-2);g.fillRect(Math.min(x,nx),y,Math.abs(nx-x)+1,1);g.fillRect(nx,y,1,3);x=nx;y+=3;}}
    if(a>.3){g.fillStyle='#bff8ff';for(let i=0;i<6;i++){const an=i/6*Math.PI*2+w;g.fillRect(18+Math.cos(an)*(rx+3),by+Math.sin(an)*(ry+3),2,1);}}});
  return A.finish('#100820');
}
// Ốc Mượn Hồn: cua ẩn sĩ hồn ma trú trong vỏ ốc xoắn
function monGhostHermit(w,a,sh){
  const A=PXA(46,48),{part,det}=A,K=MR5,b=Math.sin(w*Math.PI*2),cx=-a*7;
  // chân
  for(let i=0;i<3;i++){const x=16+i*6,l=(i%2?b:-b)*2;part(g=>stamp(g,bzP([x,36,x-3,40+l,x-5,44,x-6,47],8,1.6,1)),K.cr,{D:1.2,vg:0,b:1.2});}
  if(sh){// vỏ ốc xoắn có vết nứt phát sáng
    part(g=>{pEl(g,31,24,14,15);pPo(g,[20,34,44,34,40,40,22,40]);},K.sh,{D:8,vg:.6,b:1.1,spec:1});
    det(g=>{g.strokeStyle=K.sh[1];g.lineWidth=1.4;g.beginPath();for(let t=0;t<16;t+=.2){const r=12-t*.72;g.lineTo(31+Math.cos(t)*r,24+Math.sin(t)*r);}g.stroke();
      g.fillStyle=K.sh[5];for(let i=0;i<5;i++){const an=-2.4+i*.35;g.fillRect(31+Math.cos(an)*13,24+Math.sin(an)*14,2,1);}
      g.fillStyle='#b48cff';g.fillRect(34,14,1,4);g.fillRect(35,17,2,1);g.fillRect(36,18,1,3);g.fillRect(26,30,3,1);g.fillRect(28,31,1,2);
      for(let i=0;i<4;i++){g.fillStyle=K.sh[4];pPo(g,[22+i*6,10-((i%2)*2),24+i*6,4-((i%2)*2),26+i*6,10-((i%2)*2)]);}},1);}
  else{// bụng hồn ma lộ ra
    part(g=>stamp(g,curl(bzP([24,32,34,34,40,26,36,18],16,6,3.4),-1,8,1.6)),K.gh,{D:3,vg:.3,b:1.4,spec:1});
    det(g=>{g.fillStyle=K.gh[4];for(let i=0;i<4;i++)g.fillRect(28+i*3,30-i*2,2,1);g.globalAlpha=.6;g.fillStyle='#d8c8ff';g.fillRect(38,12,1,3);g.fillRect(42,16,1,2);});}
  // thân cua
  part(g=>pEl(g,17,31,9,6.5),K.cr,{D:4,vg:.6,b:1.15,spec:1});
  // mắt cuống
  for(const[x,dx]of[[12,-2],[18,1]]){part(g=>stamp(g,[[x,28,1.1],[x+dx,20,1]]),K.cr,{D:1,vg:0,b:1.3});part(g=>pEl(g,x+dx,19,2.4,2.4),K.gh,{D:1.4,vg:0,b:1.8});}
  det(g=>{g.fillStyle='#5af0ff';g.fillRect(9,18,2,2);g.fillRect(18,18,2,2);g.fillStyle='#ffffff';g.fillRect(9,18,1,1);g.fillRect(18,18,1,1);});
  // càng lớn
  part(g=>stamp(g,bzP([12,33,8,34,6+cx*.5,32,5+cx,30],8,2.4,2.4)),K.cr,{D:1.6,vg:0,b:1.1});
  part(g=>{pPo(g,[2+cx,22,-1+cx,30,4+cx,35,9+cx,30,6+cx,26]);},K.cr,{D:2.4,vg:.4,b:1.25,spec:1});
  part(g=>{pPo(g,[1+cx,32-a*3,-2+cx,38-a*2,5+cx,37]);},K.cr,{D:1.4,vg:0,b:1.1});
  det(g=>{g.fillStyle=K.cr[4];g.fillRect(3+cx,26,2,1);g.fillStyle=K.cr[0];g.fillRect(1+cx,31,5,1);});
  return A.finish('#120814');
}
MON[0].brute=(g,w,a)=>monStoneLion(w,a);MON[0].hopper=(g,w,a)=>monMaskMonkey(w,a);MON[1].brute=(g,w,a)=>monScrapGolem(w,a);MON[2].runner=(g,w,a)=>monElecJelly(w,a);MON[2].shield=(g,w,a,sh)=>monGhostHermit(w,a,sh);
// ====== Pixel sprite: hậu xử lý ======
function pixelize(cv2,outline='#22162a'){
  const g=cv2.getContext('2d'),w=cv2.width,h=cv2.height,id=g.getImageData(0,0,w,h),d=id.data,op=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){if(d[i*4+3]>110){op[i]=1;d[i*4+3]=255;}else d[i*4+3]=0;}
  const[or,og,ob]=hx(outline);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(op[i])continue;
    if((x>0&&op[i-1])||(x<w-1&&op[i+1])||(y>0&&op[i-w])||(y<h-1&&op[i+w])){d[i*4]=or;d[i*4+1]=og;d[i*4+2]=ob;d[i*4+3]=255;}}
  g.putImageData(id,0,0);return cv2;
}
function sticker(cv2){if(cv2._st)return cv2._st;const o=document.createElement('canvas');o.width=cv2.width+4;o.height=cv2.height+4;o.getContext('2d').drawImage(cv2,2,2);pixelize(o,'#ffffff');return cv2._st=o;}
function silhouette(cv2,col='#ffffff'){const k='_sil'+col;if(cv2[k])return cv2[k];const o=document.createElement('canvas');o.width=cv2.width;o.height=cv2.height;const g=o.getContext('2d');g.drawImage(cv2,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,o.width,o.height);return cv2[k]=o;}
function blocksOf(cv2){if(cv2._bl)return cv2._bl;const d=cv2.getContext('2d').getImageData(0,0,cv2.width,cv2.height).data,out=[];
  for(let y=0;y<cv2.height;y+=2)for(let x=0;x<cv2.width;x+=2){const i=(y*cv2.width+x)*4;if(d[i+3])out.push({sx:x,sy:y,col:`rgb(${d[i]},${d[i+1]},${d[i+2]})`});}
  return cv2._bl=out;}

// ====== Gái thú: cấu hình nhân vật (thiết kế gốc) ======
const GIRLS={
  tho   :{fashion:'hanfu',hair:'#eef6f2',hairD:'#b9d3cc',hairL:'#ffffff',style:'odango_long',bangs:'parted',ears:'bunny',earCol:'#f7fbf8',earIn:'#f5b3c6',eye:'#2fbf8a',top:'#f4fbf7',outfit:'#3fbf8f',outfit2:'#1f6a4a',trim:'#ffd23f',tail:'bunny',prop:'orb'},
  holy  :{fashion:'miko',hair:'#ff8a3d',hairD:'#c8561e',hairL:'#ffc28a',style:'sidebraid',bangs:'swept',ears:'fox',earCol:'#ff8a3d',earIn:'#5a2010',eye:'#ffb020',top:'#f6f4f0',outfit:'#d8362f',outfit2:'#5a2010',trim:'#ffd23f',tail:'fox',tailCol:'#ff8a3d',prop:'fire'},
  rua   :{fashion:'lolita',hair:'#3f7a52',hairD:'#2a5238',hairL:'#7fbf8a',style:'shell_buns',bangs:'blunt',ears:'none',eye:'#8a5a20',top:'#e8dcc0',outfit:'#6b8a5a',outfit2:'#4a3a2a',trim:'#c99a4a',back:'shell',prop:'none'},
  ech   :{fashion:'sailor',hair:'#9fe6ff',hairD:'#5cb8d8',hairL:'#e6fbff',style:'bubble_bob',bangs:'wispy',ears:'frog',earCol:'#7fd4f0',eye:'#2a9fd0',top:'#ffffff',outfit:'#7fd4f0',outfit2:'#2a6a8a',trim:'#ffffff',prop:'snow'},
  cu    :{fashion:'gothic',hair:'#3b3f7a',hairD:'#262a55',hairL:'#7a80c8',style:'hime',bangs:'blunt',ears:'tuft',earCol:'#4a4f8a',eye:'#ffd23f',top:'#c9c6ff',outfit:'#4a3f8a',outfit2:'#2a2050',trim:'#ffd23f',back:'wings_bird',wingCol:'#3b3f7a',prop:'bolt'},
  kylan :{fashion:'qipao',hair:'#e8503a',hairD:'#a82a1a',hairL:'#ff9a6a',style:'high_pony',bangs:'swept',ears:'horn1',earCol:'#ffe27a',eye:'#ffb020',top:'#ffd88a',outfit:'#c8382a',outfit2:'#6a1a10',trim:'#ffd23f',tail:'lion',tailCol:'#ffb43a',prop:'fireorb'},
  nhim  :{fashion:'hoodie',hair:'#8a5a36',hairD:'#5a3420',hairL:'#c08a5a',style:'wolfcut',bangs:'spiky',ears:'round',earCol:'#8a5a36',earIn:'#f2d2a8',eye:'#3a2010',top:'#f2d2a8',outfit:'#7a4a2a',outfit2:'#3a2010',trim:'#e8b84a',prop:'none',sit:true},
  gau   :{fashion:'kungfu',hair:'#f6f6f8',hairD:'#b8b8c4',hairL:'#ffffff',style:'twin_buns',bangs:'parted',ears:'round',earCol:'#2a2a36',earIn:'#4a4a56',eye:'#3a3a46',top:'#fdfdfd',outfit:'#3aa86a',outfit2:'#1f5a3a',trim:'#ffd23f',prop:'staff'},
  lac   :{fashion:'aodai',hair:'#2f9f96',hairD:'#1f6a64',hairL:'#7ae0d4',style:'drill',bangs:'parted',ears:'crest',earCol:'#c99a4a',eye:'#2fbfb0',top:'#e8c88a',outfit:'#c99a4a',outfit2:'#6a4a1a',trim:'#2f9f96',back:'wings_bird',wingCol:'#2f9f96',tail:'feather',tailCol:'#c99a4a',prop:'bow',pattern:true},
  meo   :{fashion:'kimono',hair:'#fffaf2',hairD:'#d8cfc0',hairL:'#ffffff',style:'calico_bob',bangs:'wispy',ears:'cat',earCol:'#fffaf2',earIn:'#f5b3c6',eye:'#ffb020',top:'#ffffff',outfit:'#e2483d',outfit2:'#8a1a1a',trim:'#ffd23f',tail:'cat',tailCol:'#fffaf2',prop:'coin',wave:true,bell:true,patches:['#f0a050','#3a3030']},
  rong  :{fashion:'idol',hair:'#4aa0f0',hairD:'#2a68b0',hairL:'#a8d8ff',style:'waterfall',bangs:'swept',ears:'horns2',earCol:'#fff0b8',fins:true,eye:'#3ae0e0',top:'#d6f0ff',outfit:'#2f78c8',outfit2:'#123a6a',trim:'#7af0e0',tail:'dragon',tailCol:'#4aa0f0',prop:'water'},
  huou  :{fashion:'cottage',hair:'#c98a52',hairD:'#8a5a30',hairL:'#f0c08a',style:'braids',bangs:'parted',ears:'antler',earCol:'#efe2c0',eye:'#d08a30',top:'#fff4e0',outfit:'#5aa86a',outfit2:'#2a5a30',trim:'#ffd6e0',prop:'leaf'},
  tete  :{fashion:'knight',hair:'#b8865a',hairD:'#7a5230',hairL:'#e0b88a',style:'knight_helm',bangs:'swept',ears:'none',eye:'#8a5a20',top:'#f0d4b0',outfit:'#9a6a42',outfit2:'#5a3a20',trim:'#e8b84a',tail:'scaly',tailCol:'#9a6a42',back:'scales',prop:'none'},
  buom  :{fashion:'ballet',hair:'#e6c8ff',hairD:'#b48ae0',hairL:'#fff0ff',style:'ribbon_bun',bangs:'wispy',ears:'antenna',earCol:'#5a3a8a',eye:'#b26bff',top:'#ffffff',outfit:'#c9a2ff',outfit2:'#6a4aa0',trim:'#7ad6ff',back:'wings_butterfly',prop:'wand'},
  sutu  :{fashion:'cheer',hair:'#ffd23f',hairD:'#e2483d',hairL:'#fff0a0',style:'lion_mane',bangs:'spiky',ears:'lion',earCol:'#ffd23f',earIn:'#e2483d',eye:'#3abf6a',top:'#ffd23f',outfit:'#e2483d',outfit2:'#7a1020',trim:'#ffd23f',tail:'lion',tailCol:'#ffd23f',prop:'pompom',roar:true},
  phuong:{fashion:'gown',hair:'#ff5a3a',hairD:'#b82a1a',hairL:'#ffd36b',style:'flame_waves',bangs:'parted',ears:'crest',earCol:'#ff7a2a',eye:'#ff8a2a',top:'#ffd88a',outfit:'#e2383a',outfit2:'#6a1010',trim:'#ffd23f',back:'wings_fire',tail:'feather',tailCol:'#ff7a2a',prop:'fire'},
};

// Hình dạng tiến hóa (SR, SSR, UR) – mỗi bậc đổi ngoại hình như tiến hóa
const FORMS={
  tho:[{style:'odango_long',outfit:'#2fa6a0'},{style:'waterfall',outfit:'#e8f6ff',top:'#ffffff',back:'moon'},{hair:'#ffffff',hairD:'#cfe3ea',outfit:'#fffaf0',top:'#ffe9a8',outfit2:'#b8902a',back:'moon',halo:true}],
  holy:[{outfit:'#b82a5a'},{hair:'#ff6a2a',hairD:'#b83a10',outfit:'#3a1a3a',back:'cape',capeCol:'#d8362f'},{hair:'#fff0d8',hairD:'#ffb060',hairL:'#ffffff',earCol:'#fff0d8',tailCol:'#fff0d8',outfit:'#ffffff',top:'#ffd88a',halo:true,back:'cape',capeCol:'#ff8a3d'}],
  rua:[{style:'bubble_bob'},{style:'hime',hair:'#2a6a7a',hairD:'#1a4a56',outfit:'#3a6a7a',prop:'shield'},{hair:'#7ae0b0',hairD:'#3a9a7a',outfit:'#2a4a3a',top:'#ffd88a',prop:'shield',halo:true}],
  ech:[{style:'odango_long'},{style:'waterfall',outfit:'#4a8ad8',back:'cape',capeCol:'#bff2ff'},{hair:'#ffffff',hairD:'#9fe6ff',outfit:'#e6fbff',top:'#7fd4f0',back:'wings_ice',halo:true}],
  cu:[{style:'drill'},{hair:'#5a3a9a',hairD:'#3a2470',outfit:'#2a2050',top:'#ffd23f',back:'wings_big'},{hair:'#1a1a3a',hairD:'#0a0a20',hairL:'#ffd23f',outfit:'#1a1a3a',top:'#ffd23f',back:'wings_big',wingCol:'#ffd23f',halo:true}],
  kylan:[{style:'flame_waves'},{hair:'#ffb43a',hairD:'#d06a1a',ears:'horns2',back:'cape',capeCol:'#c8382a'},{hair:'#ffe27a',hairD:'#ff8a2a',outfit:'#ffffff',top:'#e8503a',ears:'horns2',back:'wings_fire',halo:true}],
  nhim:[{sit:false},{sit:false,style:'lion_mane',outfit:'#4a2a1a',prop:'staff'},{sit:false,hair:'#d8a060',hairD:'#8a5a30',style:'lion_mane',outfit:'#ffd23f',top:'#7a4a2a',prop:'staff',halo:true}],
  gau:[{},{style:'high_pony',outfit:'#c8382a',outfit2:'#5a1a10',back:'cape',capeCol:'#2a2a36'},{outfit:'#ffd23f',top:'#2a2a36',outfit2:'#1a1a1a',back:'cape',capeCol:'#ffffff',halo:true}],
  lac:[{style:'ribbon_bun'},{back:'wings_big',wingCol:'#c99a4a',outfit:'#2f9f96',top:'#e8c88a'},{hair:'#ffd23f',hairD:'#c99a4a',back:'wings_big',wingCol:'#ffd23f',outfit:'#ffffff',top:'#c99a4a',halo:true}],
  meo:[{style:'sidebraid'},{outfit:'#ffd23f',top:'#e2483d',back:'cape',capeCol:'#e2483d'},{hair:'#ffe9a8',hairD:'#e0b84a',patches:null,outfit:'#ffd23f',top:'#ffffff',back:'moon',halo:true}],
  rong:[{style:'drill'},{hair:'#2a4ad8',hairD:'#1a2a90',outfit:'#e6f4ff',top:'#2f78c8',back:'cape',capeCol:'#7af0e0'},{hair:'#e6fbff',hairD:'#7ad6ff',outfit:'#ffffff',top:'#4aa0f0',back:'wings_ice',halo:true}],
  huou:[{style:'odango_long'},{outfit:'#e8a0c0',top:'#ffffff',back:'cape',capeCol:'#5aa86a'},{hair:'#ffe9c8',hairD:'#d0a070',outfit:'#ffffff',top:'#7af08a',back:'wings_angel',halo:true}],
  tete:[{},{outfit:'#6a4a2a',outfit2:'#3a2410',prop:'shield'},{outfit:'#c99a4a',outfit2:'#8a6a20',hair:'#ffe0a8',prop:'shield',halo:true}],
  buom:[{style:'drill'},{outfit:'#7ad6ff',top:'#ffffff'},{hair:'#ffffff',hairD:'#e6c8ff',outfit:'#ffe9a8',top:'#ffffff',halo:true}],
  sutu:[{},{outfit:'#ffd23f',top:'#e2483d',back:'cape',capeCol:'#e2483d'},{hair:'#ffffff',hairD:'#ffd23f',outfit:'#e2483d',top:'#ffffff',back:'cape',capeCol:'#ffd23f',halo:true}],
  phuong:[{style:'high_pony'},{hair:'#ff8a2a',hairD:'#c84a10',outfit:'#ffd23f',top:'#e2383a'},{hair:'#fff0b0',hairD:'#ffb43a',hairL:'#ffffff',outfit:'#ffffff',top:'#ffd23f',halo:true}],
};
const cfgOf=(sp,tier)=>tier?Object.assign({},GIRLS[sp],FORMS[sp][tier-1]):GIRLS[sp];
const TSC=[.86,.96,1.06,1.16];
const DEATH_STYLE={tho:'soul',holy:'burn',rua:'crumble',ech:'shatter',cu:'drift',kylan:'burn',nhim:'crumble',gau:'soul',lac:'drift',meo:'sparkle',rong:'melt',huou:'soul',tete:'crumble',buom:'sparkle',sutu:'shatter',phuong:'burn'};
const ENEMY_DEATH=[
  {walker:'burn',runner:'soul',brute:'crumble',shield:'shatter',splitter:'shatter',hopper:'soul',mini:'soul',boss:'burn'},
  {walker:'shatter',runner:'spin',brute:'crumble',shield:'shatter',splitter:'melt',hopper:'soul',mini:'melt',boss:'shatter'},
  {walker:'soul',runner:'melt',brute:'crumble',shield:'shatter',splitter:'melt',hopper:'spin',mini:'melt',boss:'melt'},
];

function drawGirl(g,C,pose,tier){
  const P=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);};
  const E=(x,y,rx,ry,col,rot=0)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,7);g.fill();};
  const L=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();};
  const S=(pts,col,w=1)=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();};
  const atk=pose==='atk',cast=pose==='cast',hurt=pose==='hurt',i1=pose==='idle1',blink=pose==='blink';
  const sit=C.sit?4:0,oy=(i1?1:0)+sit,ox=atk?1:hurt?-1:0,sway=i1?1:0;
  const acc=tier>0?TIERS[tier].col:C.trim,skin='#ffe8da',skinD='#f2c2ae',dark='#2a1a2e';
  const hair=C.hair,hD=C.hairD,hL=C.hairL,sleeve=C.top||C.outfit;
  // --- lớp sau: cánh, mai, trăng, áo choàng
  if(C.back==='moon'){E(20,15+oy,13,13,'#ffe9a8');g.globalCompositeOperation='destination-out';E(24,12+oy,11.5,11.5,'#000');g.globalCompositeOperation='source-over';}
  if(C.back==='cape')L([12,28+oy,28,28+oy,33+sway,45,7+sway,45],C.capeCol);
  if(C.back==='wings_ice')for(const k of[-1,1]){L([20+k*5,30+oy,20+k*18,16+oy-(i1?2:0),20+k*14,27+oy],'#bff2ff');L([20+k*5,32+oy,20+k*16,30+oy,20+k*12,37+oy],'#7fd4f0');P(20+k*12,22+oy,1,1,'#ffffff');}
  if(C.back==='wings_big')for(const k of[-1,1]){L([20+k*5,30+oy,20+k*19,18+oy-(i1?2:0),20+k*20,26+oy,20+k*17,33+oy,20+k*12,38+oy],C.wingCol);L([20+k*8,31+oy,20+k*16,24+oy,20+k*15,31+oy],tint(C.wingCol,.3));}
  if(C.back==='wings_angel')for(const k of[-1,1]){L([20+k*5,30+oy,20+k*18,17+oy-(i1?2:0),20+k*19,25+oy,20+k*16,32+oy,20+k*11,37+oy],'#ffffff');L([20+k*9,31+oy,20+k*15,25+oy,20+k*14,31+oy],'#e6f0ff');}
  if(C.back==='wings_butterfly'){const f=i1||cast?.82:1;for(const k of[-1,1]){E(20+k*10*f,21+oy,8*f,8,tier?acc:'#c9a2ff',k*.5);E(20+k*9*f,32+oy,6*f,5.5,'#7ad6ff',-k*.5);P(20+k*11*f-1,20+oy,2,2,'#ffffff');P(20+k*8*f,31+oy,1,1,'#ffffff');}}
  if(C.back==='wings_bird')for(const k of[-1,1])L([20+k*6,30+oy,20+k*15,23+oy-(i1?1:0),20+k*17,29+oy,20+k*14,36+oy],C.wingCol);
  if(C.back==='wings_fire')for(const k of[-1,1]){L([20+k*5,32+oy,20+k*17,17+oy-(i1?2:0),20+k*15,26+oy,20+k*19,25+oy,20+k*14,37+oy],'#ff7a2a');L([20+k*6,32+oy,20+k*13,23+oy,20+k*12,34+oy],'#ffd36b');}
  if(C.back==='shell'){E(20,33+oy,12.5,10,'#4f6f5a');E(20,32+oy,11,8.5,'#7fa58a');for(const[x,y]of[[13,30],[19,27],[25,30],[16,35],[22,35]])P(x,y+oy,3,2,'#4f6f5a');}
  if(C.back==='scales')E(20,32+oy,12,11,C.outfit2);
  // --- đuôi
  const tc=C.tailCol;
  switch(C.tail){
    case'fox':{const n=[1,3,6,9][tier];for(let i=0;i<n;i++){const a=n===1?-.35:Math.PI*(1.08-1.16*i/(n-1));const px=20+Math.cos(a)*12,py=33+oy+Math.sin(a)*9;E(px,py,5.5,2.8,tc,a);E(px+Math.cos(a)*4.5,py+Math.sin(a)*4.5,2.2,1.8,'#fff4e0',a);}break;}
    case'cat':S([26,40+oy,32,38+oy,33+sway,32+oy,31+sway,29+oy],tc,2);break;
    case'dragon':E(30,39+oy,6,3,tc,-.4);E(35,35+oy,3,2,tc,-.9);P(33,33+oy,1,1,'#fff0b8');P(29,36+oy,1,1,'#fff0b8');break;
    case'lion':S([26,40+oy,31,38+oy,33,33+oy],tc,1.5);E(33,31+oy,2.6,2.6,C.hairD);break;
    case'bunny':E(28,40+oy,3,3,'#ffffff');break;
    case'feather':for(let k=0;k<3;k++)E(31+k*2,39+oy+k,7,1.8,k%2?tc:acc,.3+k*.15);break;
    case'scaly':E(29,41+oy,6,3,tc,-.3);P(27,40+oy,1,1,'#5a3a20');P(31,40+oy,1,1,'#5a3a20');break;
  }
  // --- 16 kiểu tóc sau độc bản (mỗi nhân vật một kiểu tóc khác nhau)
  switch(C.style){
    case'odango_long':
      for(const k of[-1,1]){E(20+k*11,16+oy,3.2,3.2,hD);E(20+k*11,15.5+oy,2.4,2.4,hair);L([20+k*9,18+oy,20+k*14,18+oy,20+k*15+sway,39+oy,20+k*10+sway,40+oy],hD);L([20+k*10,19+oy,20+k*13,19+oy,20+k*13+sway,36+oy,20+k*11+sway,37+oy],hair);P(20+k*11-1,18+oy,3,2,acc);}
      E(20,21+oy,11.5,9,hD);break;
    case'sidebraid':
      L([9,14+oy,31,14+oy,31,36+oy,24,39+oy,12,37+oy,9,34+oy],hD);
      for(let k=0;k<4;k++){E(28+k*.6+sway*.5,24+oy+k*4.2,3.4,2.6,k%2?hair:hD,.25);P(27+k*.6,23+oy+k*4.2,1,1,hL);}
      P(29,39+oy,3,2,acc);break;
    case'shell_buns':
      E(20,21+oy,11.5,9,hD);
      for(const k of[-1,1]){E(20+k*10,14+oy,4.4,4.2,hD);E(20+k*10,13.5+oy,3.2,3,hair);P(20+k*10-1,13+oy,2,2,acc);}break;
    case'bubble_bob':
      E(20,22+oy,13,10.5,hD);E(11,26+oy,4.2,4.5,hair);E(29,26+oy,4.2,4.5,hair);
      P(9,25+oy,2,1,hL);P(29,25+oy,2,1,hL);break;
    case'hime':
      L([8,14+oy,32,14+oy,33,40+oy,28,40+oy,27,36+oy,13,36+oy,12,40+oy,7,40+oy],hD);
      L([10,15+oy,30,15+oy,30,35+oy,10,35+oy],tint(hD,.12));break;
    case'high_pony':
      E(20,21+oy,11.5,9,hD);
      L([25,11+oy,34,11+oy,37+sway,26+oy,34+sway,36+oy,29+sway,33+oy,30,22+oy],hD);
      L([26,12+oy,33,13+oy,35+sway,25+oy,32+sway,32+oy,30,22+oy],hair);
      P(25,11+oy,4,2,acc);break;
    case'wolfcut':
      for(let i=0;i<10;i++){const a=Math.PI*(.85+i*.15);L([20+Math.cos(a)*8,19+oy+Math.sin(a)*7,20+Math.cos(a+.16)*16,19+oy+Math.sin(a+.16)*13.5,20+Math.cos(a+.34)*8,19+oy+Math.sin(a+.34)*7],i%2?hD:hair);}
      E(20,22+oy,11.5,9,hD);break;
    case'twin_buns':
      E(20,21+oy,11.5,9,hD);
      for(const k of[-1,1]){E(20+k*8.5,7+oy,4,4,hD);E(20+k*8.5,6.5+oy,3,3,hair);P(20+k*8.5-2,9+oy,4,2,acc);L([20+k*9,11+oy,20+k*12,11+oy,20+k*14+sway,19+oy,20+k*11+sway,19+oy],acc);}break;
    case'drill':
      E(20,21+oy,11.5,9,hD);
      for(const k of[-1,1]){for(let r=0;r<4;r++){E(20+k*(12.5-r*.4)+sway*.4,20+oy+r*5.2,3.8-r*.4,2.8,r%2?hair:hD,k*.2);P(20+k*(12-r*.4),19+oy+r*5.2,1,1,hL);}P(20+k*11-1,16+oy,3,2,acc);}break;
    case'calico_bob':
      E(20,22+oy,12.5,10,hD);L([8,21+oy,12,21+oy,11,30+oy,7,28+oy],hair);L([32,21+oy,28,21+oy,29,30+oy,33,28+oy],hair);break;
    case'waterfall':
      L([8,14+oy,32,14+oy,34+sway,26+oy,31+sway,32+oy,34+sway,40+oy,28+sway,42+oy,23,39+oy,20,42+oy,17,39+oy,12+sway,42+oy,6+sway,40+oy,9+sway,32+oy,6+sway,26+oy],hD);
      L([11,16+oy,29,16+oy,30+sway,34+oy,20,37+oy,10+sway,34+oy],hair);break;
    case'braids':
      E(20,21+oy,11.5,9,hD);
      for(const k of[-1,1]){for(let r=0;r<4;r++){E(20+k*11.5,22+oy+r*4.5,2.8,2.4,r%2?hair:hD);}P(20+k*11.5-1,39+oy,3,2,acc);}break;
    case'knight_helm':
      E(20,21+oy,12.5,10.5,C.outfit2);
      L([26,15+oy,33,17+oy,35+sway,31+oy,30+sway,34+oy,27,24+oy],hair);break;
    case'ribbon_bun':
      E(20,21+oy,11.5,9,hD);E(20,5+oy,5.5,4.2,hD);E(20,4.5+oy,4.4,3.4,hair);
      L([14,8+oy,20,9+oy,15,12+oy],acc);L([26,8+oy,20,9+oy,25,12+oy],acc);
      for(const k of[-1,1])E(20+k*11,28+oy,2.6,6,hair,k*.2);break;
    case'lion_mane':
      for(let i=0;i<14;i++){const a=i/14*Math.PI*2;E(20+Math.cos(a)*12.5,21+oy+Math.sin(a)*11.5,4.5,4.3,i%2?hD:hair);}
      E(20,22+oy,12,10,hD);break;
    case'flame_waves':
      L([7,14+oy,33,14+oy,36+sway,28+oy,33+sway,37+oy,36+sway,43+oy,27,40+oy,20,44+oy,13,40+oy,4+sway,43+oy,7+sway,37+oy,4+sway,28+oy],hD);
      L([10,16+oy,30,16+oy,32+sway,35+oy,20,39+oy,8+sway,35+oy],hair);break;
    default:
      L([9,14+oy,31,14+oy,32,38+oy,28,40+oy,24,37+oy,20,39+oy,16,37+oy,12,40+oy,8,38+oy],hD);break;
  }
  // --- trang phục theo phong cách (16 bộ trang phục độc lập tinh xảo)
  const FS=C.fashion,hem=41+(sit?4:0),O=C.outfit,O2=C.outfit2,T=C.top||C.outfit,metal='#c8ccd6',metalD='#8a90a0';
  const legs=(col,shoe,sock)=>{if(sit)return;P(16,39,3,5,col);P(21,39,3,5,col);if(sock){P(16,41,3,2,sock);P(21,41,3,2,sock);}P(15,43,4,3,shoe);P(21,43,4,3,shoe);};
  const SLV={hanfu:'wide',miko:'wide',lolita:'puff',sailor:'short',gothic:'puff',qipao:'bare',hoodie:'normal',kungfu:'normal',aodai:'normal',kimono:'wide',idol:'short',cottage:'puff',knight:'armor',ballet:'bare',cheer:'bare',gown:'glove'}[FS]||'normal';
  switch(FS){
    case'hanfu':L([14+ox,30+oy,26+ox,30+oy,30,45,10,45],O);P(18,34+oy,4,11-oy,T);for(let x=11;x<29;x+=3)P(x,44,2,1,tint(O,.35));
      L([15+ox,29+oy,25+ox,29+oy,26+ox,33+oy,14+ox,33+oy],T);L([16+ox,29+oy,18+ox,29+oy,21+ox,33+oy,19+ox,33+oy],O2);L([24+ox,29+oy,22+ox,29+oy,20+ox,32+oy],O2);
      P(14+ox,32+oy,12,2,acc);P(20+ox,34+oy,1,6,acc);E(20+ox,40+oy,1.3,1.3,acc);
      S([11,33+oy,8+sway,38+oy,9+sway,43+oy],tint(acc,.25),1.2);S([29,33+oy,32+sway,38+oy,31+sway,43+oy],tint(acc,.25),1.2);break;
    case'miko':L([14,33+oy,26,33+oy,28,45,21,45,20,39,19,45,12,45],O);P(19,36+oy,2,3,tint(O,-.25));P(15,45,3,1,'#f6f4f0');P(22,45,3,1,'#f6f4f0');
      L([15+ox,28+oy,25+ox,28+oy,26+ox,35+oy,14+ox,35+oy],T);L([17+ox,28+oy,19+ox,28+oy,21+ox,32+oy],O);L([23+ox,28+oy,21+ox,28+oy,20+ox,31+oy],O);P(16+ox,33+oy,8,1,O);E(20+ox,33+oy,2.2,1.4,acc);break;
    case'lolita':legs('#ffffff','#3a2a2a');L([15+ox,30+oy,25+ox,30+oy,30,40,10,40],O);for(let x=10;x<30;x+=3)E(x+1.5,40.5,1.9,1.4,T);P(12,37,16,1,acc);
      L([15+ox,29+oy,25+ox,29+oy,25+ox,34+oy,15+ox,34+oy],T);for(let y=30;y<34;y+=2)P(19+ox,y+oy,2,1,O2);E(20+ox,29.5+oy,2.6,1.5,acc);break;
    case'sailor':legs(skin,'#3a2a2a','#ffffff');L([14+ox,34+oy,26+ox,34+oy,28,40,12,40],O2);for(let x=14;x<27;x+=3)P(x,36,1,4,tint(O2,-.3));
      L([15+ox,29+oy,25+ox,29+oy,25+ox,35+oy,15+ox,35+oy],'#ffffff');L([14+ox,29+oy,26+ox,29+oy,25+ox,32+oy,20+ox,34+oy,15+ox,32+oy],O);P(15+ox,31+oy,4,1,'#ffffff');P(21+ox,31+oy,4,1,'#ffffff');L([18+ox,32+oy,22+ox,32+oy,20+ox,37+oy],acc);break;
    case'gothic':legs('#2a2a36','#1a1020');for(let y=40;y<43;y+=2){P(16,y,3,1,'#c9c6ff');P(21,y,3,1,'#c9c6ff');}
      L([15+ox,30+oy,25+ox,30+oy,29,42,27,40,25,42,22,40,20,42,18,40,15,42,13,40,11,42],O2);P(12,38,16,1,'#c9c6ff');
      L([15+ox,29+oy,25+ox,29+oy,24+ox,35+oy,16+ox,35+oy],O);for(let y=30;y<35;y+=2){P(18+ox,y+oy,1,1,acc);P(21+ox,y+oy,1,1,acc);P(19+ox,y+oy+1,2,1,acc);}P(19+ox,28+oy,2,1,'#ffffff');P(20+ox,29+oy,1,3,acc);break;
    case'qipao':legs(skin,'#2a1010');L([15+ox,29+oy,25+ox,29+oy,25,44,15,44],O);P(22,38,2,6,skin);for(const[a,b]of[[17,32],[18,36],[17,40],[22,33]])P(a,b+oy,2,1,tint(acc,.2));
      P(18+ox,28+oy,4,1,acc);for(let i=0;i<3;i++)P(21+ox+i,30+oy+i,2,1,acc);break;
    case'hoodie':legs(skin,'#ffffff');if(!sit){P(15,43,4,1,'#e2483d');P(21,43,4,1,'#e2483d');}P(15,38+(sit?4:0),10,3,O2);
      L([12+ox,29+oy,28+ox,29+oy,29,39+(sit?4:0),11,39+(sit?4:0)],O);P(15+ox,34+oy,10,3,tint(O,-.25));P(18+ox,30+oy,1,3,'#ffffff');P(22+ox,30+oy,1,3,'#ffffff');P(13+ox,38+oy,14,1,tint(O,-.3));break;
    case'kungfu':P(15,37,4,7,O2);P(21,37,4,7,O2);P(15,43,4,3,'#1a1a1a');P(21,43,4,3,'#1a1a1a');
      L([14+ox,29+oy,26+ox,29+oy,27,37,13,37],O);for(let y=30;y<36;y+=2)P(17+ox,y+oy,6,1,acc);P(13,35,14,2,acc);P(25,37,2,4,acc);P(19+ox,28+oy,2,1,tint(O,-.3));break;
    case'aodai':P(14,37,4,8,'#ffffff');P(22,37,4,8,'#ffffff');P(14,45,4,1,'#c99a4a');P(22,45,4,1,'#c99a4a');
      L([15+ox,29+oy,25+ox,29+oy,26,37,14,37],O);L([16,37,24,37,23,46,17,46],O);P(18+ox,28+oy,4,1,acc);
      for(const[a,b]of[[19,39],[20,42],[18,43],[21,40]])P(a,b,1,1,acc);E(20,40,1.6,1.6,tint(acc,.3));break;
    case'kimono':L([14+ox,29+oy,26+ox,29+oy,27,45,13,45],O);L([16+ox,29+oy,18+ox,29+oy,21+ox,33+oy],'#ffffff');L([24+ox,29+oy,22+ox,29+oy,20+ox,32+oy],'#ffffff');
      P(14+ox,33+oy,12,3,acc);P(14+ox,34+oy,12,1,O2);for(const[a,b]of[[15,39],[24,41],[18,43],[22,37]]){P(a,b,2,2,'#ffffff');P(a,b,1,1,acc);}P(16,45,3,1,'#8a5a2a');P(21,45,3,1,'#8a5a2a');break;
    case'idol':legs(skin,'#ffffff');if(!sit){P(15,40,4,4,'#ffffff');P(21,40,4,4,'#ffffff');}
      L([14,35+oy,26,35+oy,28,38,12,38],O);L([12,38,28,38,30,41,10,41],tint(O,.3));for(let x=12;x<29;x+=4)P(x,40,1,1,'#ffffff');
      P(16+ox,33+oy,8,2,skin);L([14+ox,29+oy,26+ox,29+oy,25+ox,33+oy,15+ox,33+oy],T);P(19+ox,30+oy,1,1,'#ffffff');P(22+ox,31+oy,1,1,'#ffffff');for(const[a,b]of[[17,30]])P(a+ox,b+oy,1,1,acc);break;
    case'cottage':legs('#ffffff','#6a3a1a');L([14+ox,30+oy,26+ox,30+oy,29,42,11,42],O);L([16,32+oy,24,32+oy,25,41,15,41],'#fff8ee');P(18,36,4,2,'#f0e0d0');
      for(const[a,b]of[[17,34],[22,38],[19,40]])P(a,b,1,1,'#ff8ab0');L([15+ox,29+oy,25+ox,29+oy,25+ox,33+oy,15+ox,33+oy],T);P(15+ox,32+oy,10,1,acc);break;
    case'knight':P(15,39,4,7,metal);P(21,39,4,7,metal);P(15,39,4,1,metalD);P(21,39,4,1,metalD);
      L([14,33,26,33,27,41,13,41],tint(metalD,-.2));for(let y=34;y<41;y+=2)for(let x=13;x<27;x+=2)P(x+(y%4?1:0),y,1,1,metalD);
      P(18,30,4,11,O);P(18,40,4,1,acc);L([14+ox,29+oy,26+ox,29+oy,26+ox,35+oy,14+ox,35+oy],metal);P(15+ox,30+oy,3,1,'#ffffff');P(13+ox,34+oy,14,1,O2);E(20+ox,32+oy,1.6,1.6,acc);break;
    case'ballet':if(!sit){P(16,37,3,6,'#ffd6e0');P(21,37,3,6,'#ffd6e0');P(16,43,3,3,'#ffb3c6');P(21,43,3,3,'#ffb3c6');P(16,41,3,1,acc);P(21,41,3,1,acc);}
      L([15+ox,29+oy,25+ox,29+oy,24+ox,36+oy,16+ox,36+oy],O);P(17+ox,29+oy,6,1,skin);E(20,36+oy,12,3.2,'#ffffff');E(20,35.5+oy,11,2.4,tint(O,.35));for(let x=10;x<31;x+=3)P(x,37+oy,1,1,tint(O,.1));break;
    case'cheer':legs(skin,'#ffffff','#ffffff');L([14,35+oy,26,35+oy,28,40,12,40],O);for(let x=14;x<27;x+=3)P(x,37,1,3,'#ffffff');
      P(16+ox,33+oy,8,2,skin);L([15+ox,29+oy,25+ox,29+oy,25+ox,33+oy,15+ox,33+oy],T);L([16+ox,29+oy,20+ox,32+oy,24+ox,29+oy,24+ox,30+oy,20+ox,33+oy,16+ox,30+oy],O);P(15+ox,32+oy,10,1,'#ffffff');break;
    case'gown':L([15+ox,30+oy,25+ox,30+oy,33,46,7,46],O);for(let r=0;r<3;r++)for(let x=9+r*2;x<32-r*2;x+=3)P(x,44-r*4,2,1,tint(O,.35));
      L([15+ox,30+oy,25+ox,30+oy,25+ox,34+oy,15+ox,34+oy],T);P(14+ox,29+oy,12,1,skin);P(15+ox,30+oy,10,1,acc);E(20+ox,33+oy,1.6,1.6,acc);break;
    default:legs(skin,O2);L([14+ox,30+oy,26+ox,30+oy,29,hem,11,hem],O);P(12,hem-1,17,1,acc);L([15+ox,29+oy,25+ox,29+oy,26+ox,34+oy,14+ox,34+oy],T);
  }
  ({hanfu:()=>{for(let x=11;x<29;x+=2)P(x,43,1,1,acc);P(17+ox,30+oy,1,3,tint(T,-.2));P(12,41,16,1,tint(O,-.2));},
    miko:()=>{for(const x of[14,17,23,26])P(x,37,1,8,tint(O,-.22));P(14+ox,34+oy,12,1,tint(T,-.12));},
    lolita:()=>{for(let x=11;x<29;x+=2)P(x,38,1,1,'#ffffff');P(12,34,16,1,tint(O,.25));P(13,36,14,1,tint(O,-.15));},
    sailor:()=>{P(14+ox,30+oy,1,2,'#ffffff');P(25+ox,30+oy,1,2,'#ffffff');P(13,39,14,1,tint(O2,-.35));},
    gothic:()=>{for(let x=12;x<28;x+=2)P(x,39,1,1,'#c9c6ff');P(17+ox,34+oy,6,1,acc);},
    qipao:()=>{E(19,37,1.4,1.4,tint(acc,.3));E(17,41,1.2,1.2,tint(acc,.3));P(15,43,8,1,acc);},
    hoodie:()=>{P(19+ox,32+oy,2,1,acc);P(20+ox,33+oy,1,1,acc);P(12+ox,29+oy,16,1,tint(O,-.25));},
    kungfu:()=>{P(20+ox,29+oy,1,6,tint(O,-.3));for(const y of[38,41])P(15,y,10,1,tint(O2,-.3));},
    aodai:()=>{for(let y=38;y<46;y+=2)P(17,y,1,1,tint(O,.3));E(21,42,1.3,1.3,tint(acc,.2));},
    kimono:()=>{E(16,39,1.3,1.3,'#ffb3d0');E(24,42,1.3,1.3,'#ffb3d0');E(19,43,1.1,1.1,'#ffd6e6');P(13,44,14,1,tint(O,-.25));},
    idol:()=>{P(13,38,1,1,'#fff6c4');P(27,39,1,1,'#fff6c4');P(20,36,1,1,'#fff6c4');E(20+ox,31+oy,1.8,1.2,acc);},
    cottage:()=>{for(let y=31;y<41;y+=2)for(let x=12;x<28;x+=2)if((x+y)%4===0&&(x<16||x>23))P(x,y,1,1,tint(O,-.18));P(16,32+oy,8,1,'#ffffff');},
    knight:()=>{P(19,31+oy,2,2,acc);P(14+ox,35+oy,12,1,'#ffd23f');P(18,36,4,1,tint(O,-.3));},
    ballet:()=>{for(let x=10;x<31;x+=2)P(x,36+oy,1,1,'#ffffff');P(18+ox,30+oy,4,1,tint(O,.3));},
    cheer:()=>{P(19+ox,30+oy,2,2,'#ffffff');P(13,39,14,1,tint(O,-.25));},
    gown:()=>{for(const[a,b]of[[12,42],[27,40],[20,44],[16,38],[24,36]])P(a,b,1,1,'#fff6c4');P(9,45,22,1,tint(O,-.3));},
  }[FS]||(()=>{}))();
  if(C.bell){E(20+ox,32+oy,1.6,1.6,'#ffd23f');P(19+ox,29+oy,3,1,'#e2483d');}
  if(C.back==='scales')for(let r=0;r<3;r++)for(let x=13+r%2*2;x<27;x+=4)P(x,33+oy+r*3,3,1,C.outfit2);
  // --- tay theo kiểu tay áo
  const slc=SLV==='bare'?skin:SLV==='glove'?'#ffffff':SLV==='armor'?metal:T;
  const armDown=(x)=>{if(SLV==='wide'){L([x,30+oy,x+3,30+oy,x+4,38+oy,x-1,38+oy],slc);P(x,38+oy,3,1,skin);return;}
    if(SLV==='puff'){P(x,32+oy,3,5,skin);E(x+1.5,31+oy,2.4,2,T);}else if(SLV==='short'){P(x,30+oy,3,3,T);P(x,33+oy,3,4,skin);}else if(SLV==='glove'){P(x,30+oy,3,2,skin);P(x,32+oy,3,5,'#ffffff');}
    else{P(x,30+oy,3,7,slc);if(SLV==='armor')E(x+1.5,30.5+oy,2.6,2,metalD);}P(x,36+oy,3,2,SLV==='glove'?'#ffffff':skin);};
  const raiseL=cast||(C.wave&&!atk),raiseR=cast;
  if(!raiseL)armDown(12+ox);
  if(atk){P(25+ox,30+oy,7,3,SLV==='wide'?T:slc);if(SLV==='wide')P(25+ox,33+oy,4,1,T);P(32+ox,30+oy,2,3,SLV==='glove'?'#ffffff':skin);}
  else if(!raiseR)armDown(25+ox);
  g.save();g.globalCompositeOperation='source-atop';
  const sg=g.createLinearGradient(11,0,30,0);sg.addColorStop(0,'rgba(255,255,255,.18)');sg.addColorStop(.42,'rgba(255,255,255,0)');sg.addColorStop(.6,'rgba(30,14,50,0)');sg.addColorStop(1,'rgba(30,14,50,.36)');
  g.fillStyle=sg;g.fillRect(0,28+oy,40,20);g.fillStyle='rgba(30,14,50,.22)';g.fillRect(13+ox,29+oy,14,1);g.restore();
  P(19+ox,27+oy,3,3,skinD);
  // --- đầu & kiểu mái tóc riêng biệt
  E(20+ox,20+oy,9.5,8.5,skin);
  const cx=20+ox,cy=13+oy;
  if(C.style==='knight_helm'){
    E(cx,cy+1,12,8.5,C.outfit2);E(cx,cy,11.5,8,metal);P(cx-5,cy-5,6,1,'#ffffff');
    for(let r=0;r<2;r++)for(let x=-7+r*2;x<=7;x+=4)P(cx+x,cy-3+r*3,2,1,metalD);
    L([cx-2,cy-7,cx,cy-11,cx+2,cy-7],acc);
    L([cx-8,cy+5,cx+8,cy+5,cx+5,cy+9,cx,cy+7,cx-5,cy+9],hair);
  }else{
    E(cx,cy+1,11,8,hD);E(cx,cy,11,7.5,hair);
    // Tóc mai 2 bên theo phong cách
    if(C.style==='hime'){
      P(cx-11,cy+1,3,17,hair);P(cx+8,cy+1,3,17,hair);P(cx-10,cy+17,2,1,hD);P(cx+8,cy+17,2,1,hD);
    }else{
      L([cx-11,cy,cx-8,cy,cx-8,cy+14,cx-10,cy+16],hair);L([cx+11,cy,cx+8,cy,cx+8,cy+14,cx+10,cy+16],hair);
    }
    // Mái tóc theo từng kiểu (blunt, swept, parted, spiky, wispy)
    if(C.bangs==='blunt'){
      P(cx-9,cy+2,18,6,hair);P(cx-8,cy+7,16,1,hD);
    }else if(C.bangs==='swept'){
      L([cx-10,cy+2,cx+10,cy+2,cx+9,cy+9,cx+3,cy+8,cx-3,cy+6,cx-9,cy+9],hair);
      for(const[x,len]of[[-7,7],[1,6],[6,8]])L([cx+x-2,cy+3,cx+x+2,cy+3,cx+x+1,cy+3+len],hair);
    }else if(C.bangs==='parted'){
      L([cx-10,cy+2,cx,cy+2,cx-2,cy+8,cx-9,cy+10],hair);L([cx,cy+2,cx+10,cy+2,cx+9,cy+10,cx+2,cy+8],hair);
    }else if(C.bangs==='spiky'){
      for(const[x,len]of[[-9,9],[-5,6],[-1,8],[3,6],[7,9]])L([cx+x-2.4,cy+2,cx+x+2.4,cy+2,cx+x,cy+3+len],hair);
    }else{
      for(const[x,len]of[[-9,8],[-6,5],[-2,6],[2,6],[6,5],[9,8]])L([cx+x-2.2,cy+3,cx+x+2.2,cy+3,cx+x+.3,cy+4+len],hair);
    }
    // Vệt bóng tóc 2 lớp (anime gloss)
    P(cx-7,cy-4,5,1,hL);P(cx+1,cy-5,5,1,hL);P(cx-8,cy-3,2,1,hL);P(cx+3,cy-3,2,1,hL);
    if(C.patches){E(cx-6,cy-3,3,2,C.patches[0]);E(cx+6,cy-4,2.5,2,C.patches[1]);}
    if(C.streak)P(cx-3,cy-6,2,8,C.streak);
  }
  // --- tai / sừng
  const ex=cx,ey=oy;
  switch(C.ears){
    case'bunny':{const w=i1?.07:0;E(ex-6,ey+3,2.6,7,C.earCol,-.25-w);E(ex+6,ey+3,2.6,7,C.earCol,.25+w);E(ex-6,ey+4,1.1,5,C.earIn,-.25-w);E(ex+6,ey+4,1.1,5,C.earIn,.25+w);break;}
    case'fox':for(const k of[-1,1]){L([ex+k*10,ey+11,ex+k*9,ey+1,ex+k*4,ey+7],C.earCol);L([ex+k*8.6,ey+9,ex+k*8.6,ey+4,ex+k*6,ey+7.5],C.earIn);P(ex+k*9-(k<0?0:1),ey+1,2,2,'#2a1a1a');}break;
    case'cat':for(const k of[-1,1]){L([ex+k*10,ey+11,ex+k*9,ey+3,ex+k*5,ey+7],C.earCol);L([ex+k*8.8,ey+9,ex+k*8.6,ey+5,ex+k*6.5,ey+7.5],C.earIn);}break;
    case'round':for(const k of[-1,1]){E(ex+k*8,ey+6,3.6,3.6,C.earCol);E(ex+k*8,ey+6,1.8,1.8,C.earIn);}break;
    case'lion':for(const k of[-1,1]){E(ex+k*9,ey+6,3.2,3.2,C.earCol);E(ex+k*9,ey+6,1.6,1.6,C.earIn);}L([ex-1.5,ey+6,ex,ey-1,ex+1.5,ey+6],acc);break;
    case'tuft':for(const k of[-1,1]){L([ex+k*9,ey+9,ex+k*11,ey+1,ex+k*5,ey+6],C.earCol);P(ex+k*11-(k<0?0:1),ey+1,1,2,C.hairL);}break;
    case'horn1':L([ex-1.6,ey+7,ex,ey-1,ex+1.6,ey+7],C.earCol);P(ex,ey+1,1,4,'#ffffff');break;
    case'horns2':for(const k of[-1,1])L([ex+k*6,ey+7,ex+k*9,ey,ex+k*7,ey,ex+k*4,ey+6],C.earCol);break;
    case'antler':for(const k of[-1,1]){S([ex+k*5,ey+7,ex+k*7,ey+2,ex+k*10,ey-1],C.earCol,1.6);S([ex+k*7,ey+3,ex+k*4,ey],C.earCol,1.3);S([ex+k*9,ey,ex+k*12,ey+1],C.earCol,1.2);E(ex+k*11,ey+10,3,1.6,C.hair,k*-.5);}break;
    case'frog':for(const k of[-1,1]){E(ex+k*6,ey+6,3.6,3.3,C.earCol);E(ex+k*6,ey+5.6,2.3,2.3,'#ffffff');P(ex+k*6-1,ey+5,2,2,'#1b2a40');}break;
    case'crest':L([ex-2,ey+6,ex-7,ey-2,ex-1,ey+3],acc);L([ex-1,ey+6,ex,ey-4,ex+2,ey+5],C.earCol);L([ex+1,ey+6,ex+6,ey-2,ex+2,ey+3],acc);break;
    case'antenna':for(const k of[-1,1]){S([ex+k*3,ey+6,ex+k*6,ey+1,ex+k*8,ey-1],C.earCol,1);E(ex+k*8,ey-1,1.6,1.6,acc);}break;
  }
  if(C.halo){g.strokeStyle='#ffe27a';g.lineWidth=1.3;g.beginPath();g.ellipse(cx,1.5+oy,7,1.8,0,0,7);g.stroke();}
  if(tier>=2){P(cx-10,oy+23,1,2,acc);P(cx+9,oy+23,1,2,acc);}
  if(C.fins)for(const k of[-1,1])L([ex+k*10,ey+17,ex+k*15,ey+13,ex+k*14,ey+19,ex+k*10,ey+21],'#7af0e0');
  if(!['odango_long','high_pony','twin_buns','shell_buns','knight_helm'].includes(C.style)&&C.ears!=='crest')P(ex+6,ey+9,2,2,acc);
  // --- mặt (hỗ trợ chớp mắt tự nhiên!)
  const fx=cx,fy=oy,iD=tint(C.eye,-.35),iL=tint(C.eye,.4);
  for(const[x0,side]of[[fx-6,-1],[fx+3,1]]){
    if(hurt){const pts=side<0?[[0,21],[1,22],[2,23],[1,24],[0,25]]:[[2,21],[1,22],[0,23],[1,24],[2,25]];for(const[a,b]of pts)P(x0+a,fy+b-1,1,1,dark);}
    else if(cast){P(x0,fy+22,3,1,dark);P(x0-1,fy+23,1,1,dark);P(x0+3,fy+23,1,1,dark);}
    else if(blink){P(x0,fy+23,3,1,dark);}
    else{P(side<0?x0-1:x0,fy+21,4,1,dark);if(atk)P(side<0?x0+2:x0,fy+20,1,1,dark);P(x0,fy+22,3,2,iD);P(x0,fy+24,3,1,iL);P(x0+1,fy+23,1,1,C.eye);P(x0+(side<0?0:1),fy+22,1,1,'#ffffff');}
  }
  P(fx-8,fy+25,2,1,'#ffa8b8');P(fx+6,fy+25,2,1,'#ffa8b8');
  if(C.roar&&atk)P(fx-1,fy+25,3,3,'#8a2a3a');else if(atk||hurt)P(fx-1,fy+26,2,2,'#8a2a3a');else P(fx-1,fy+26,2,1,'#c0607a');
  // --- tay giơ lên
  if(raiseL){const w=C.wave&&!cast&&i1?1:0;P(10+ox,22+oy+w,3,9,slc);P(10+ox,20+oy+w,3,2,SLV==='glove'?'#ffffff':skin);}
  if(raiseR){P(27+ox,22+oy,3,9,slc);P(27+ox,20+oy,3,2,skin);}
  // --- vật cầm tay
  let hx2,hy2;if(atk){hx2=33+ox;hy2=31+oy;}else if(cast){hx2=28+ox;hy2=20+oy;}else{hx2=26+ox;hy2=37+oy;}
  switch(C.prop){
    case'orb':E(hx2,hy2-2,2.7,2.7,'#5ee8b4');P(hx2-1,hy2-3,1,1,'#ffffff');break;
    case'fire':L([hx2-2,hy2,hx2+2,hy2,hx2+1,hy2-4,hx2,hy2-6+(i1?1:0),hx2-1,hy2-3],'#ff7a2a');L([hx2-1,hy2,hx2+1,hy2,hx2,hy2-3],'#ffe27a');break;
    case'fireorb':E(hx2,hy2-2,2.9,2.9,'#ff5a2a');P(hx2-1,hy2-3,1,1,'#ffe27a');L([hx2-1,hy2-4,hx2+1,hy2-4,hx2,hy2-7],'#ffb43a');break;
    case'snow':P(hx2-3,hy2-2,7,1,'#e6fbff');P(hx2,hy2-5,1,7,'#e6fbff');for(const[a,b]of[[-2,-4],[2,0],[2,-4],[-2,0]])P(hx2+a,hy2+b,1,1,'#7fd4f0');break;
    case'bolt':L([hx2,hy2-7,hx2+3,hy2-7,hx2+1,hy2-3,hx2+3,hy2-3,hx2-1,hy2+2,hx2,hy2-2,hx2-2,hy2-2],'#ffd23f');break;
    case'staff':if(atk){P(21+ox,30+oy,18,2,'#6bbf4a');P(26+ox,30+oy,1,2,'#3e8a2a');P(33+ox,30+oy,1,2,'#3e8a2a');}else{P(hx2,hy2-17,2,23,'#6bbf4a');P(hx2,hy2-11,2,1,'#3e8a2a');P(hx2,hy2-4,2,1,'#3e8a2a');}break;
    case'bow':g.strokeStyle='#8a5a2a';g.lineWidth=1.5;g.beginPath();g.arc(hx2-4,hy2-1,7,-1.1,1.1);g.stroke();S([hx2-4+7*Math.cos(-1.1),hy2-1+7*Math.sin(-1.1),atk?hx2-3:hx2-1,hy2-1,hx2-4+7*Math.cos(1.1),hy2-1+7*Math.sin(1.1)],'#ffffff',.8);break;
    case'coin':E(hx2,hy2-1,3,3,'#ffd23f');P(hx2-1,hy2-2,2,2,'#a87a10');break;
    case'water':E(hx2,hy2-2,3,3,'#4aa0f0');E(hx2-1,hy2-3,1.2,1.2,'#d6f0ff');break;
    case'leaf':P(hx2,hy2-14,1,18,'#8a5a30');E(hx2+1,hy2-15,3,2,'#5ae07a',.6);E(hx2-1,hy2-12,2.4,1.6,'#5ae07a',-.6);break;
    case'shield':E(hx2-1,hy2-3,4.5,5.2,'#c99a4a');E(hx2-1,hy2-3,3,3.6,acc);P(hx2-2,hy2-4,2,2,'#ffffff');break;
    case'pompom':E(hx2,hy2-1,3.6,3.4,acc);P(hx2-1,hy2-3,1,1,'#ffffff');P(hx2+1,hy2,1,1,'#ffffff');if(!raiseL&&!cast){E(13+ox,37+oy,3.4,3.2,acc);P(12+ox,36+oy,1,1,'#ffffff');}break;
    case'wand':P(hx2,hy2-8,1,9,'#ffffff');P(hx2-2,hy2-10,5,1,acc);P(hx2,hy2-12,1,5,acc);break;
  }
}
const GSC={};
function girlSprite(sp,tier,pose){const k=sp+tier+pose;let s=GSC[k];if(s)return s;const o=document.createElement('canvas');o.width=40;o.height=48;const g=o.getContext('2d');drawGirl(g,cfgOf(sp,tier),pose,tier);g.globalCompositeOperation='source-atop';const rg=g.createLinearGradient(6,4,34,46);rg.addColorStop(0,'rgba(255,250,235,.18)');rg.addColorStop(.4,'rgba(255,255,255,0)');rg.addColorStop(.72,'rgba(20,10,40,0)');rg.addColorStop(1,'rgba(20,10,40,.24)');g.fillStyle=rg;g.fillRect(0,0,40,48);g.globalCompositeOperation='source-over';return GSC[k]=pixelize(o);}
const PS=1.9;
function drawBeast(c,sp,tier,x,y,s,t,o={}){
  const T=TIERS[tier];
  s*=TSC[tier];
  c.save();c.translate(x,y);c.scale(s,s);
  const prev=SHADE;SHADE=false;
  ell(c,0,30,26,7,'rgba(0,0,0,.32)');
  if(tier>0){
    const pulse=1+Math.sin(t*3.2)*.08;
    const g=c.createRadialGradient(0,0,4,0,0,58*pulse);g.addColorStop(0,T.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,58*pulse,0,7);c.fill();
  }
  if(tier===3){
    c.lineWidth=3.2;for(let i=0;i<12;i++){c.strokeStyle=`hsl(${i*30+t*110},95%,64%)`;c.beginPath();c.ellipse(0,30,32,9.5,0,i*Math.PI/6,(i+1)*Math.PI/6);c.stroke();}
    // Hạt sao cầu vồng bay lên quanh Thần Thú UR
    for(let i=0;i<4;i++){const ph=((t*.8+i*.25)%1),ang=t*2.4+i*1.57,px=Math.cos(ang)*26,py=26-ph*68;c.globalAlpha=(1-ph)*.9;circ(c,px,py,2.2,`hsl(${(t*140+i*90)%360},95%,70%)`);}
    c.globalAlpha=1;
  }else{
    c.strokeStyle=T.col;c.lineWidth=2.5;c.beginPath();c.ellipse(0,30,27,7.5,0,0,Math.PI*2);c.stroke();
    if(tier>=1){for(let i=0;i<tier+1;i++){const ang=t*(1.8+tier*.4)+i*Math.PI*2/(tier+1),px=Math.cos(ang)*26,py=29+Math.sin(ang)*6.5;c.globalAlpha=.85;circ(c,px,py,2.1,T.col);}c.globalAlpha=1;}
  }
  const blinkPhase=(t+(o.ph||0))%4.2;
  const pose=o.pose||(blinkPhase>4.04?'blink':Math.floor(t*1.6+(o.ph||0))%2?'idle1':'idle0');
  const top=30-46.5*PS;
  c.imageSmoothingEnabled=false;
  if(o.evo){
    // Hoạt ảnh tiến hóa nâng cấp: Vòng ma pháp xoay + Cột sáng thiên giới + Bay lơ lửng + Chuyển hình thái!
    const p=Math.min(1,o.evo.t/o.evo.dur),show=p<.82&&Math.sin(p*p*85)>0?o.evo.from:tier,k=TSC[show]/TSC[tier];
    const col=tier===3?`hsl(${t*240%360},95%,65%)`:T.col;
    // 1. Vòng tròn ma pháp cổ ngữ xoay nhanh dưới chân
    c.save();c.translate(0,28);c.scale(1,.32);c.rotate(t*(4+p*10));
    const mr=34+p*22;c.strokeStyle=col;c.lineWidth=3;c.globalAlpha=.9;
    c.beginPath();c.arc(0,0,mr,0,7);c.stroke();
    c.beginPath();c.arc(0,0,mr*.72,0,7);c.stroke();
    for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.moveTo(Math.cos(a)*mr*.72,Math.sin(a)*mr*.72);c.lineTo(Math.cos(a+Math.PI*2/3)*mr*.72,Math.sin(a+Math.PI*2/3)*mr*.72);c.stroke();}
    c.restore();
    // 2. Cột ánh sáng thiên giới từ trên trời chiếu xuống
    const beamW=(36*(1-p*.55)+12)*Math.sin(Math.min(1,p*1.2)*Math.PI);
    const bg=c.createLinearGradient(-beamW,0,beamW,0);
    bg.addColorStop(0,'rgba(255,255,255,0)');bg.addColorStop(.3,col);bg.addColorStop(.5,'#ffffff');bg.addColorStop(.7,col);bg.addColorStop(1,'rgba(255,255,255,0)');
    c.globalAlpha=.45+p*.45;c.fillStyle=bg;c.fillRect(-beamW,-220,beamW*2,254);c.globalAlpha=1;
    // 3. Hào quang cầu tụ năng lượng
    const g=c.createRadialGradient(0,-10,2,0,-10,76*(.5+p*.7));g.addColorStop(0,`rgba(255,255,255,${.75*p})`);g.addColorStop(.5,T.glow);g.addColorStop(1,'rgba(255,255,255,0)');
    c.fillStyle=g;c.beginPath();c.arc(0,-10,76*(.5+p*.7),0,7);c.fill();
    // 4. Nhân vật bay lơ lửng và chuyển hình thái rực sáng
    const lift=-Math.sin(p*Math.PI)*20;
    const img=girlSprite(sp,show,'cast');c.save();c.translate(0,30+lift);c.scale(k*(1+p*.08),k*(1+p*.08));c.translate(0,-30);
    if(p<.82)c.drawImage(silhouette(img,'#ffffff'),-20*PS,top,40*PS,48*PS);
    else{c.drawImage(img,-20*PS,top,40*PS,48*PS);c.globalAlpha=(1-p)/.18;c.drawImage(silhouette(img,'#ffffff'),-20*PS,top,40*PS,48*PS);c.globalAlpha=1;}
    c.restore();
    // 5. Hạt xoắn ốc hội tụ
    for(let i=0;i<8;i++){const a=t*8+i*Math.PI/4,rr2=(1-p)*48+6;circ(c,Math.cos(a)*rr2,-10+lift+Math.sin(a)*rr2*.6,2.4,'#ffffff');}
    SHADE=prev;c.restore();return;
  }
  const img=girlSprite(sp,tier,pose);
  c.save();c.translate(o.dx||0,30+(o.dy||0));if(o.rot)c.rotate(o.rot);c.scale(1+(o.sx||0),1+(o.sy||0));c.translate(0,-30);
  c.drawImage(img,-20*PS,top,40*PS,48*PS);
  if(o.flash>0){c.globalAlpha=.65;c.drawImage(silhouette(img),-20*PS,top,40*PS,48*PS);c.globalAlpha=1;}
  if(tier===3){SHADE=true;poly(c,[-9,top+2,-11,top-8,-4,top-3,0,top-11,4,top-3,11,top-8,9,top+2],'#ffd23f');SHADE=false;circ(c,0,top-3,2,'#ff5a7a');}
  c.restore();
  if(!o.noStars){const n=T.stars,y0=top-(tier===3?16:6);for(let i=0;i<n;i++)star(c,(i-(n-1)/2)*8.5,y0,4.4,tier===0?'#e8ecf2':T.col);}
  SHADE=prev;c.restore();
}
function drawIcon(c,sp,tier,cx,cy,h,pose='idle0'){const img=sticker(girlSprite(sp,tier,pose)),k=h/img.height;c.imageSmoothingEnabled=false;c.drawImage(img,cx-img.width*k/2,cy-img.height*k/2,img.width*k,img.height*k);}

// ====== Icon trang bị 24×24: mỗi món một thiết kế riêng (30 loại × 10 kiểu) ======
const IR={wd:['#24120a','#46260f','#6e421e','#9a6632','#c89052'],lt:['#24100c','#442016','#683626','#8e5236','#b8784e'],gd:['#3e2406','#7a4e0a','#b8841a','#e8b832','#fff0a0'],
  st:['#1c1e26','#363a46','#5e6474','#9298aa','#d2d6e2'],bn:['#3a3028','#6e6052','#a6988a','#d6ccbc','#fbf6ec'],pp:['#2a2418','#5a4e36','#a8986e','#e0d4b0','#fffaea'],
  gm:[['#3a0610','#7a0e22','#c8203a','#ff5a6a','#ffc0c8'],['#061a3a','#0e3a7a','#2070c8','#5ab0ff','#c8ecff'],['#06301a','#0e5a30','#20a058','#5ae08a','#c8ffd8'],['#3a2a06','#7a5a0e','#c89a20','#ffd23f','#fff4b8'],['#24083a','#4a1078','#8030c8','#b86aff','#ecd0ff']]};
const mixH=(a,b,t)=>{const A=hx2(a),B=hx2(b);return'#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');};
const rampOf=p=>[mixH(p[2],'#000000',.45),p[2],p[0],mixH(p[0],p[1],.55),p[1]];
const IA={};// IA[shape] = 10 hàm (A,R,K)
(function(){
  const r45=g=>{g.translate(12,12);g.rotate(Math.PI/4);};
  const ln=(g,x0,y0,x1,y1,w)=>{g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke();};
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
  const arc=(g,x,y,r,a0,a1,w)=>{g.lineWidth=w;g.beginPath();g.arc(x,y,r,a0,a1);g.stroke();};
  const hole=(g,f)=>{g.globalCompositeOperation='destination-out';f();g.globalCompositeOperation='source-over';};
  const star5=(g,x,y,R1,R2,rot=0)=>{const p=[];for(let i=0;i<10;i++){const a=rot-Math.PI/2+i*Math.PI/5,r=i%2?R2:R1;p.push(x+Math.cos(a)*r,y+Math.sin(a)*r);}pPo(g,p);};
  const glint=(g,pts)=>{g.fillStyle='#ffffff';for(const[x,y]of pts)g.fillRect(x,y,1,1);};
  const O={D:2,vg:.35,b:1.25,spec:1},F={D:1.2,vg:0,b:1.3};
  // ---------- vũ khí cầm tay (vẽ dọc rồi xoay 45°) ----------
  const hilt=(A,R,K,guard,grip,pom)=>{const{part:T}=A;
    T(g=>{r45(g);g.fillRect(-1.2,4,2.4,grip);},R.lt,F);
    T(g=>{r45(g);guard(g);},R.gd,O);
    T(g=>{r45(g);pEl(g,0,4+grip+1,pom,pom);},K.gem,O);};
  const blade=(A,R,K,pts,hi)=>{A.part(g=>{r45(g);pPo(g,pts);},R.m,{D:2,vg:0,b:1.3,spec:1});if(hi)A.det(g=>{r45(g);g.fillStyle=R.m[4];for(const[x,y,h]of hi)g.fillRect(x,y,1,h);},1);};
  const gStd=g=>g.fillRect(-5,3,10,2.4),gCurl=g=>{g.fillRect(-4,3,8,2);pEl(g,-5,2,1.8,1.8);pEl(g,5,2,1.8,1.8);},gDisc=g=>pEl(g,0,4,3.6,1.8),gWing=g=>{pPo(g,[0,3,-7,0,-5,5,0,5]);pPo(g,[0,3,7,0,5,5,0,5]);},gCup=g=>pEl(g,0,4.5,4.4,3);
  IA.sword=[
    (A,R,K)=>{blade(A,R,K,[-1.8,4,-1.8,-10,0,-13,1.8,-10,1.8,4],[[-.5,-10,13]]);hilt(A,R,K,gStd,5,1.6);},
    (A,R,K)=>{A.part(g=>{r45(g);g.beginPath();g.moveTo(-1.6,4);g.quadraticCurveTo(-3,-6,2,-13);g.quadraticCurveTo(1,-5,1.4,4);g.closePath();g.fill();},R.m,{D:1.6,vg:0,b:1.3,spec:1});hilt(A,R,K,gDisc,6,1.3);},
    (A,R,K)=>{blade(A,R,K,[-3.2,4,-3.2,-8,0,-12,3.2,-8,3.2,4],[[0,-9,12]]);hilt(A,R,K,gWing,4,1.8);},
    (A,R,K)=>{const p=[];for(let i=0;i<=8;i++)p.push(-2+Math.sin(i*1.4)*1.1,4-i*2);p.push(0,-13);for(let i=8;i>=0;i--)p.push(2+Math.sin(i*1.4)*1.1,4-i*2);blade(A,R,K,p);hilt(A,R,K,gCurl,5,1.6);},
    (A,R,K)=>{A.part(g=>{r45(g);g.beginPath();g.moveTo(-1.5,4);g.lineTo(-2,-4);g.quadraticCurveTo(-1,-12,4,-12);g.quadraticCurveTo(1,-6,1.8,4);g.closePath();g.fill();},R.m,{D:1.8,vg:0,b:1.3,spec:1});hilt(A,R,K,gStd,5,1.5);},
    (A,R,K)=>{blade(A,R,K,[-.8,3,0,-13,.8,3]);hilt(A,R,K,gCup,5,1.4);A.det(g=>{r45(g);g.strokeStyle=R.gd[3];arc(g,0,6,4,0,Math.PI,1);},0);},
    (A,R,K)=>{blade(A,R,K,[-1.5,4,-3.4,-3,0,-10,3.4,-3,1.5,4],[[0,-8,10]]);hilt(A,R,K,gStd,4,1.6);},
    (A,R,K)=>{const p=[-2,4];for(let i=0;i<7;i++)p.push(i%2?-2:-3.2,2-i*2);p.push(0,-13);for(let i=6;i>=0;i--)p.push(i%2?2:3.2,2-i*2);p.push(2,4);blade(A,R,K,p);hilt(A,R,K,gStd,5,1.6);},
    (A,R,K)=>{blade(A,R,K,[-2,4,-2,-8,-3,-13,0,-9,3,-13,2,-8,2,4],[[0,-8,11]]);hilt(A,R,K,gWing,5,1.6);},
    (A,R,K)=>{A.part(g=>{r45(g);pPo(g,[-2,4,-3,-4,-1,-6,-2.4,-10,0,-13,2.4,-9,1,-6,3,-3,2,4]);},K.gem,{D:1.6,vg:0,b:1.5,spec:1});hilt(A,R,K,gDisc,5,1.8);},
  ];
  IA.dagger2=[
    (A,R,K)=>{A.part(g=>{r45(g);pPo(g,[-2,0,0,-10,2,0]);},R.m,O);A.part(g=>{r45(g);g.fillRect(-1,0,2,6);},R.lt,F);A.part(g=>{r45(g);g.lineWidth=1.4;g.strokeStyle='#fff';g.beginPath();g.arc(0,8.6,2.4,0,7);g.stroke();},R.gd,F);},
    (A,R,K)=>{A.part(g=>{r45(g);g.beginPath();g.moveTo(-1.6,2);g.lineTo(-1.6,-6);g.lineTo(1.8,-10);g.lineTo(1.8,2);g.closePath();g.fill();},R.m,O);A.part(g=>{r45(g);pEl(g,0,2.5,2.6,1.2);},R.gd,F);A.part(g=>{r45(g);g.fillRect(-1.2,3,2.4,7);},R.lt,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.6;g.beginPath();g.arc(13,10,7,Math.PI*.9,Math.PI*1.9);g.stroke();},R.m,O);A.part(g=>{g.fillRect(15,13,3,8);},R.lt,F);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.4;g.beginPath();g.arc(16.5,21,2,0,7);g.stroke();},R.gd,F);},
    (A,R,K)=>{A.part(g=>{r45(g);pPo(g,[-.9,2,0,-12,.9,2]);},R.m,O);A.part(g=>{r45(g);g.fillRect(-3.5,2,7,1.6);},R.gd,F);A.part(g=>{r45(g);g.fillRect(-1,3.6,2,6);},R.wd,F);},
    (A,R,K)=>{A.part(g=>{rr(g,3,4,13,10,1.5);},R.m,O);A.det(g=>{g.fillStyle='#fff';g.fillRect(4,5,11,1);hole(g,()=>pEl(g,13,7,1.4,1.4));},1);A.part(g=>{g.fillRect(15,11,7,3);},R.wd,F);},
    (A,R,K)=>{const p=[-1.6,2];for(let i=0;i<6;i++)p.push(-1.6+Math.sin(i*1.5),-i*2);p.push(0,-12);for(let i=5;i>=0;i--)p.push(1.6+Math.sin(i*1.5),-i*2);p.push(1.6,2);A.part(g=>{r45(g);pPo(g,p);},R.m,O);A.part(g=>{r45(g);pPo(g,[-3,2,3,2,0,5]);},R.gd,F);A.part(g=>{r45(g);g.fillRect(-1,4,2,6);},R.wd,F);},
    (A,R,K)=>{A.part(g=>{r45(g);pPo(g,[-1.4,1,-1.4,-8,0,-11,1.4,-8,1.4,1]);},R.m,O);A.part(g=>{r45(g);g.fillRect(-2.6,1,1.6,9);g.fillRect(1,1,1.6,9);},R.st,F);A.det(g=>{r45(g);g.fillStyle=R.st[0];for(let i=0;i<4;i++)g.fillRect(-2.6,3+i*2,1.6,1);},1);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.4;g.beginPath();g.arc(9,10,7,-Math.PI*.7,Math.PI*.15);g.stroke();},R.m,O);A.part(g=>{g.save();g.translate(14,14);g.rotate(.8);g.fillRect(-1.2,0,2.4,9);g.restore();},R.wd,F);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.translate(12,12);g.rotate(Math.PI/4*s);pPo(g,[-1.4,-1,0,-11,1.4,-1]);},R.m,O);for(const s of[-1,1])A.part(g=>{g.translate(12,12);g.rotate(Math.PI/4*s);g.fillRect(-1.1,0,2.2,7);},R.lt,F);A.part(g=>pEl(g,12,12,2,2),K.gem,F);},
    (A,R,K)=>{A.part(g=>{r45(g);pPo(g,[0,-12,3,-4,1.2,2,-1.2,2,-3,-4]);},K.gem,{D:1.8,vg:0,b:1.5,spec:1});A.part(g=>{r45(g);g.fillRect(-3.6,2,7.2,1.6);g.fillRect(-1,3.6,2,6);},R.gd,F);},
  ];
  // ---------- rìu ----------
  const haft=(A,R,top=2,bot=22,x=12)=>A.part(g=>{g.fillRect(x-1.2,top,2.4,bot-top);},R.wd,{D:1.2,vg:0,b:1.2});
  IA.axe=[
    (A,R,K)=>{haft(A,R);A.part(g=>{g.beginPath();g.moveTo(13,4);g.quadraticCurveTo(22,4,21,13);g.quadraticCurveTo(17,10,13,11);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{haft(A,R);for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12,5);g.quadraticCurveTo(12+s*10,2,12+s*10,10);g.quadraticCurveTo(12+s*6,8,12,11);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{haft(A,R);A.part(g=>{pPo(g,[13,4,19,4,21,9,20,17,16,11,13,10]);},R.m,O);},
    (A,R,K)=>{haft(A,R,6,22);A.part(g=>{pPo(g,[11,4,20,2,20,8,13,9]);},R.m,O);A.part(g=>{pPo(g,[11,4,4,6,11,8]);},R.st,F);A.det(g=>{g.fillStyle='#c8283a';g.fillRect(10,10,4,2);},0);},
    (A,R,K)=>{haft(A,R,1,23);A.part(g=>{g.beginPath();g.arc(12,10,8,-Math.PI*.45,Math.PI*.45);g.lineTo(14,10);g.closePath();g.fill();},R.m,O);A.part(g=>pPo(g,[11,2,12,-2,13,2]),R.m,F);A.part(g=>pPo(g,[11,8,5,10,11,12]),R.st,F);},
    (A,R,K)=>{haft(A,R);A.part(g=>{rr(g,12,4,9,8,1);},R.m,O);A.det(g=>{hole(g,()=>pEl(g,18,7,1.3,1.3));},1);},
    (A,R,K)=>{haft(A,R,5,22);A.part(g=>{pPo(g,[12,4,22,7,12,8]);pPo(g,[12,4,3,8,12,8]);},R.m,O);A.det(g=>{g.fillStyle=R.lt[3];g.fillRect(11,12,2,4);},0);},
    (A,R,K)=>{haft(A,R,4,22);A.part(g=>{pPo(g,[12,4,21,6,12,9]);pPo(g,[12,4,5,2,8,6]);},R.m,O);A.part(g=>pEl(g,12,6,2,2),R.gd,F);},
    (A,R,K)=>{haft(A,R);for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12,7);g.arc(12+s*4,7,6,s>0?-Math.PI/2:Math.PI/2,s>0?Math.PI/2:Math.PI*1.5);g.closePath();g.fill();},R.m,O);A.part(g=>pEl(g,12,7,1.8,1.8),K.gem,F);},
    (A,R,K)=>{haft(A,R);A.part(g=>{pPo(g,[13,3,18,2,22,7,21,14,17,12,13,11]);},K.gem,{D:2,vg:0,b:1.5,spec:1});A.det(g=>{g.fillStyle='#fff';g.fillRect(18,4,1,6);},0);},
  ];
  // ---------- thương ----------
  const pole=(A,R,K,x0=4,y0=20,x1=17,y1=7)=>A.part(g=>{g.strokeStyle='#fff';ln(g,x0,y0,x1,y1,2);},R.wd,{D:1,vg:0,b:1.2});
  const tipAt=(A,R,fn,ramp)=>A.part(g=>{g.translate(18,6);g.rotate(Math.PI/4);fn(g);},ramp||R.m,O);
  IA.spear=[
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>pPo(g,[0,-6,2.4,-1,0,2,-2.4,-1]));A.part(g=>pEl(g,16,8,1.6,1.6),R.gd,F);},
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>{pPo(g,[-.8,1,0,-7,.8,1]);pPo(g,[-4,1,-4,-5,-3,-5,-3,0]);pPo(g,[4,1,4,-5,3,-5,3,0]);g.fillRect(-4,0,8,1.6);});},
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>{g.beginPath();g.moveTo(-1,2);g.quadraticCurveTo(-4,-4,1,-8);g.quadraticCurveTo(3,-2,1.4,2);g.closePath();g.fill();});},
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>{g.beginPath();g.moveTo(-1.4,2);g.quadraticCurveTo(-5,-3,-2,-8);g.quadraticCurveTo(4,-6,1.4,2);g.closePath();g.fill();});A.part(g=>pEl(g,15,9,2,2),'#c8283a'&&K.gem,F);},
    (A,R,K)=>{pole(A,R,K,4,21,18,6);tipAt(A,R,g=>{pPo(g,[-.8,0,0,-7,.8,0]);g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(7,-1,6,4);g.quadraticCurveTo(4,1,1,2);g.closePath();g.fill();pPo(g,[-1,0,-4,2,-1,2]);});},
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>{pPo(g,[0,-7,2.6,-2,1,1,3,1,0,3,-3,1,-1,1,-2.6,-2]);});},
    (A,R,K)=>{pole(A,R,K,6,18,18,6);tipAt(A,R,g=>pPo(g,[0,-6,2,0,-2,0]));A.part(g=>{g.translate(6,18);g.rotate(Math.PI/4);pPo(g,[0,6,2,0,-2,0]);},R.m,O);},
    (A,R,K)=>{pole(A,R,K);tipAt(A,R,g=>{pPo(g,[0,-7,1.6,-3,3.6,0,1,-1,1,1,-1,1,-1,-1,-3.6,0,-1.6,-3]);});A.det(g=>{g.strokeStyle=R.pp[3];ln(g,4,20,2,23,1);},0);},
    (A,R,K)=>{pole(A,R,K,4,21,15,10);tipAt(A,R,g=>{g.beginPath();g.moveTo(-1.6,4);g.quadraticCurveTo(-2,-6,3,-9);g.quadraticCurveTo(1,-2,1.6,4);g.closePath();g.fill();});A.part(g=>pEl(g,15,10,1.8,1.4,-.8),R.gd,F);},
    (A,R,K)=>{pole(A,R,K,6,18,14,10);tipAt(A,R,g=>{pPo(g,[0,-8,4,4,-4,4]);},K.gem);A.part(g=>{pEl(g,13,11,3.4,2,-.8);},R.gd,F);},
  ];
  // ---------- chùy / búa ----------
  IA.hammer=[
    (A,R,K)=>{haft(A,R,8);A.part(g=>rr(g,5,3,14,7,1),R.m,O);},
    (A,R,K)=>{haft(A,R,8);A.part(g=>{rr(g,8,3,9,7,1);pPo(g,[17,4,22,6.5,17,9]);},R.m,O);},
    (A,R,K)=>{haft(A,R,8);A.part(g=>pEl(g,12,7,6,6),R.m,O);A.det(g=>{g.fillStyle=R.m[1];for(const[x,y]of[[10,5],[14,8],[11,10]])g.fillRect(x,y,2,1);},1);},
    (A,R,K)=>{haft(A,R,8);for(let i=0;i<6;i++)A.part(g=>{g.translate(12,7);g.rotate(i/6*Math.PI*2);pPo(g,[-1.4,0,0,-7,1.4,0]);},R.m,F);A.part(g=>pEl(g,12,7,3.4,3.4),R.m,O);},
    (A,R,K)=>{A.part(g=>{g.fillRect(3,14,8,2.4);},R.wd,F);A.part(g=>{g.strokeStyle='#fff';ln(g,10,14,15,10,1);},R.st,F);A.part(g=>pEl(g,17,8,4.2,4.2),R.m,O);for(let i=0;i<8;i++)A.part(g=>{g.translate(17,8);g.rotate(i/8*Math.PI*2);pPo(g,[-1,-3.6,0,-6.4,1,-3.6]);},R.st,F);},
    (A,R,K)=>{haft(A,R,8,23);A.part(g=>rr(g,4,2,16,8,2),R.m,O);A.det(g=>{g.fillStyle=R.gd[3];g.fillRect(4,5,16,2);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(10,22);g.lineTo(9,10);g.quadraticCurveTo(12,1,16,8);g.lineTo(13,22);g.closePath();g.fill();},R.wd,{D:3,vg:.3,b:1.2});for(const[x,y]of[[10,9],[14,7],[12,13],[15,12],[11,17]])A.part(g=>pPo(g,[x-1,y,x,y-2.6,x+1,y]),R.st,F);},
    (A,R,K)=>{A.part(g=>{g.save();g.translate(12,12);g.rotate(-.6);g.fillRect(-1,-1,2,12);g.restore();},R.wd,F);A.part(g=>{g.translate(12,10);g.rotate(-.6);rr(g,-6,-4,12,6,2.5);},R.m,O);A.det(g=>{g.translate(12,10);g.rotate(-.6);g.fillStyle=R.gd[3];g.fillRect(-4,-4,1.4,6);g.fillRect(3,-4,1.4,6);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(11,22);g.lineTo(9,4);g.quadraticCurveTo(12,1,15,4);g.lineTo(13,22);g.closePath();g.fill();},R.m,{D:3,vg:.4,b:1.2});A.det(g=>{for(let y=4;y<16;y+=3)for(let x=9;x<15;x+=3){g.fillStyle=R.gd[3];g.fillRect(x+((y/3)%2),y,1,1);}},1);},
    (A,R,K)=>{haft(A,R,9);A.part(g=>{rr(g,3,4,7,6,1);rr(g,14,4,7,6,1);g.fillRect(9,6,6,2);},R.m,O);A.part(g=>pEl(g,12,7,2,2),K.gem,F);},
  ];
  // ---------- cung ----------
  const strg=(A,x0,y0,x1,y1)=>A.det(g=>{g.strokeStyle='#e8e2d0';ln(g,x0,y0,x1,y1,.8);},0);
  IA.bow=[
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,4,12,10,-1.2,1.2,2);},R.wd,O);strg(A,7.6,2.6,7.6,21.4);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,0,12,13,-1.05,1.05,2);},R.wd,O);strg(A,6.4,1,6.4,23);A.part(g=>g.fillRect(4,10,4,4),R.lt,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(9,2);g.quadraticCurveTo(13,5,6,9);g.quadraticCurveTo(3,12,6,15);g.quadraticCurveTo(13,19,9,22);g.stroke();},R.m,O);strg(A,9,2,9,22);},
    (A,R,K)=>{A.part(g=>{g.fillRect(4,11,16,3);},R.wd,O);A.part(g=>{g.strokeStyle='#fff';arc(g,8,24,13,-Math.PI*.68,-Math.PI*.32,2.2);},R.m,O);strg(A,3,13,13,13);A.part(g=>pPo(g,[18,12.5,22,12.5,20,10]),R.st,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,4,12,9,-1.1,1.1,2);},R.m,O);A.part(g=>{pEl(g,8,4,2.4,2.4);pEl(g,8,20,2.4,2.4);},R.st,F);strg(A,8,4,8,20);strg(A,6,5,6,19);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.6;g.beginPath();g.moveTo(8,12);g.quadraticCurveTo(14,12+s*4,10,12+s*10);g.stroke();},R.bn,O);strg(A,10,2,10,22);A.part(g=>pEl(g,8,12,2,2.6),R.lt,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,12,22,12,13,2.4);g.lineWidth=2.4;g.beginPath();g.moveTo(12,13);g.lineTo(7,6);g.moveTo(12,13);g.lineTo(17,6);g.stroke();},R.wd,O);A.det(g=>{g.strokeStyle='#c8a070';g.lineWidth=1;g.beginPath();g.moveTo(7,6);g.quadraticCurveTo(12,12,17,6);g.stroke();},0);},
    (A,R,K)=>{A.part(g=>{g.fillRect(6,11,14,3);},R.st,O);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.4;g.beginPath();g.moveTo(3,3);g.quadraticCurveTo(10,12,3,21);g.stroke();},R.m,O);strg(A,3,3,3,21);A.part(g=>pPo(g,[20,10,23,12.5,20,15]),R.m,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(10,2);g.quadraticCurveTo(4,6,8,9);g.quadraticCurveTo(12,12,8,15);g.quadraticCurveTo(4,18,10,22);g.stroke();},R.m,O);strg(A,10,2,10,22);A.part(g=>pEl(g,8,12,1.6,1.6),K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,2,12,11,-1.1,1.1,2.6);},K.gem,{D:1.4,vg:0,b:1.5,spec:1});strg(A,7,2,7,22);A.part(g=>{g.fillRect(7,11.2,13,1.6);pPo(g,[19,10,23,12,19,14]);},R.gd,F);},
  ];
  // ---------- trượng & đũa ----------
  const rod=(A,R,x=12,y0=8,y1=23,w=2.2,ramp)=>A.part(g=>g.fillRect(x-w/2,y0,w,y1-y0),ramp||R.wd,{D:1,vg:0,b:1.2});
  IA.staff=[
    (A,R,K)=>{rod(A,R);A.part(g=>pEl(g,12,5,4.4,4.4),K.gem,O);A.part(g=>{g.strokeStyle='#fff';arc(g,12,5,5,Math.PI*.15,Math.PI*.85,1.4);},R.gd,F);},
    (A,R,K)=>{rod(A,R,15,6);A.part(g=>{g.strokeStyle='#fff';arc(g,11,6,4,-Math.PI,0,2.2);ln(g,7,6,7,9,2.2);},R.wd,F);A.part(g=>pEl(g,7,9.5,1.6,1.6),K.gem,F);},
    (A,R,K)=>{rod(A,R,12,10);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(12,11);g.lineTo(7,2);g.moveTo(12,11);g.lineTo(17,2);g.stroke();},R.wd,F);A.part(g=>pEl(g,12,6,2.4,2.4),K.gem,O);},
    (A,R,K)=>{rod(A,R,12,9,23,2,R.st);A.part(g=>{g.strokeStyle='#fff';arc(g,12,6,5,0,7,1.6);},R.gd,F);for(const[x,y]of[[7,8],[17,8],[9,11],[15,11]])A.part(g=>{g.strokeStyle='#fff';arc(g,x,y,1.4,0,7,1);},R.gd,F);},
    (A,R,K)=>{rod(A,R);A.part(g=>pPo(g,[12,0,15,4,13,9,11,9,9,4]),K.gem,O);A.part(g=>{pPo(g,[8,8,16,8,12,11]);},R.gd,F);},
    (A,R,K)=>{rod(A,R,12,10,23,2,R.bn);A.part(g=>{pEl(g,12,6,4.6,4.4);g.fillRect(9.5,8,5,3);},R.bn,O);A.det(g=>{g.fillStyle='#120a10';g.fillRect(10,5,2,2);g.fillRect(13,5,2,2);g.fillRect(11,9,1,1);g.fillRect(13,9,1,1);g.fillStyle=K.gem[3];g.fillRect(10,5,1,1);g.fillRect(13,5,1,1);},1);},
    (A,R,K)=>{rod(A,R);A.part(g=>{g.beginPath();g.arc(12,6,5.4,0,7);g.fill();hole(g,()=>pEl(g,14.6,4.6,4.4,4.4));},R.gd,O);A.part(g=>{star5(g,9,3,1.8,.8);},K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.4;g.beginPath();g.moveTo(12,23);for(let y=23;y>4;y-=1)g.lineTo(12+Math.sin(y*.7)*1.6,y);g.stroke();g.lineWidth=1.4;g.beginPath();g.moveTo(12,6);g.lineTo(8,2);g.moveTo(12,7);g.lineTo(16,3);g.stroke();},R.wd,O);A.part(g=>pEl(g,12,4.5,1.8,1.8),K.gem,F);},
    (A,R,K)=>{rod(A,R,12,4);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();for(let y=21;y>4;y--)g.lineTo(12+Math.sin(y*.55)*4,y);g.stroke();},R.m,F);A.part(g=>{pEl(g,13,4,3,2.4);},R.m,O);A.det(g=>{g.fillStyle='#ffd23f';g.fillRect(12,3,1,1);g.fillStyle='#c8283a';g.fillRect(9,5,2,1);},1);},
    (A,R,K)=>{rod(A,R,12,10,23,2.2,R.gd);A.part(g=>{g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(18,6,14,11);g.lineTo(10,11);g.quadraticCurveTo(6,6,12,1);g.fill();},K.gem,{D:2,vg:0,b:1.6,spec:1});A.det(g=>{g.fillStyle='#fff8c0';pPo(g,[12,5,13.6,9,10.4,9]);},1);},
  ];
  IA.wand=[
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,13,11,2);},R.wd,F);A.part(g=>star5(g,16,8,5.4,2.4,.3),K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,13,11,1.8);},R.st,F);A.part(g=>{g.translate(15.5,8.5);g.rotate(Math.PI/4);pPo(g,[0,-6,2.4,0,0,3,-2.4,0]);},K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,12,12,1.8);},R.wd,F);A.part(g=>{g.beginPath();g.moveTo(16,13);g.bezierCurveTo(10,8,13,3,16,6);g.bezierCurveTo(19,3,22,8,16,13);g.fill();},K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,3,21,11,13,1.8);},R.gd,F);A.part(g=>{g.beginPath();g.moveTo(10,14);g.quadraticCurveTo(13,4,21,2);g.quadraticCurveTo(19,10,10,14);g.fill();},R.m,O);A.det(g=>{g.strokeStyle=R.m[1];ln(g,11,13,19,4,.8);},1);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.2;g.beginPath();for(let t=0;t<=1;t+=.04){const x=4+t*14,y=20-t*14;g.lineTo(x+Math.sin(t*20)*1.4,y+Math.cos(t*20)*1.4);}g.stroke();},R.m,O);A.part(g=>pEl(g,19,5,2.2,2.2),K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,5,19,15,9,2.2);},R.bn,O);A.part(g=>{pEl(g,4,20,2.2,2.2);pEl(g,16,8,2.2,2.2);pEl(g,18,6,1.6,1.6);},R.bn,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,14,10,2.4);},R.st,F);A.part(g=>pEl(g,16.5,7.5,3.8,3.8),K.gem,O);A.part(g=>{g.strokeStyle='#fff';arc(g,16.5,7.5,4.6,Math.PI*.6,Math.PI*1.1,1.2);},R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,12,12,1.8);},R.wd,F);A.part(g=>{g.translate(15,9);g.rotate(-Math.PI/4);pEl(g,0,0,3,6);},R.m,O);A.det(g=>{g.translate(15,9);g.rotate(-Math.PI/4);g.fillStyle=R.m[1];g.fillRect(-.5,-5,1,10);},1);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,10,14,2);},R.wd,F);A.part(g=>pPo(g,[17,1,10,11,14,11,9,21,20,8,16,8,21,1]),K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';ln(g,4,20,13,11,2);},R.gd,F);A.part(g=>{g.strokeStyle='#fff';arc(g,16,8,3.6,0,7,2);},R.gd,O);A.part(g=>{pPo(g,[5,19,8,16,9,17,6,20]);},R.gd,F);A.part(g=>pEl(g,16,8,1.4,1.4),K.gem,F);},
  ];
  // ---------- quạt ----------
  const ribs=(A,R,cx,cy,r,a0,a1,n)=>A.det(g=>{g.strokeStyle=R.m[1];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;ln(g,cx,cy,cx+Math.cos(a)*r,cy+Math.sin(a)*r,.8);}},1);
  IA.fan=[
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,20);g.arc(12,20,11,-Math.PI*.95,-Math.PI*.05);g.closePath();g.fill();},R.m,O);ribs(A,R,12,20,10,-Math.PI*.95,-Math.PI*.05,7);A.part(g=>pEl(g,12,20,1.6,1.6),R.gd,F);},
    (A,R,K)=>{A.part(g=>pEl(g,12,9,8,7.4),R.m,O);A.part(g=>{g.fillRect(11,15,2,8);},R.wd,F);A.det(g=>{g.fillStyle=K.gem[3];pEl(g,12,9,3,3);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,16);g.bezierCurveTo(2,12,4,1,12,1);g.bezierCurveTo(20,1,22,12,12,16);g.fill();},R.m,O);A.det(g=>{g.strokeStyle=R.m[1];ln(g,12,2,12,15,1);for(let i=0;i<4;i++){ln(g,12,4+i*3,8,2+i*3,.6);ln(g,12,4+i*3,16,2+i*3,.6);}},1);A.part(g=>g.fillRect(11,15,2,8),R.wd,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(12,14,10,Math.PI,0);g.lineTo(18,14);g.arc(12,14,6,0,Math.PI,true);g.closePath();g.fill();},R.m,O);ribs(A,R,12,14,10,-Math.PI,0,6);A.part(g=>pEl(g,12,16,1.8,1.8),R.gd,F);},
    (A,R,K)=>{for(let i=0;i<7;i++){const a=-Math.PI*.9+i*Math.PI*.8/6;A.part(g=>{g.translate(12,20);g.rotate(a+Math.PI/2);pEl(g,0,-9,2.4,6);},i%2?R.m:R.pp,F);}A.part(g=>pEl(g,12,20,2,2),R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,21);g.arc(12,21,11,-Math.PI*.85,-Math.PI*.15);g.closePath();g.fill();},R.st,O);ribs(A,R,12,21,10,-Math.PI*.85,-Math.PI*.15,5);A.det(g=>{g.fillStyle=K.gem[2];star5(g,12,14,2.6,1.2);},1);},
    (A,R,K)=>{A.part(g=>{g.translate(12,12);g.rotate(Math.PI/4);rr(g,-2.4,-11,4.8,20,1.6);},R.m,O);A.det(g=>{g.translate(12,12);g.rotate(Math.PI/4);g.fillStyle=R.m[1];for(let i=0;i<5;i++)g.fillRect(-2.4,-9+i*4,4.8,1);},1);A.part(g=>{g.translate(12,12);g.rotate(Math.PI/4);g.fillRect(-.5,9,1,4);pEl(g,0,13.5,1.4,1.4);},K.gem,F);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12,18);g.bezierCurveTo(12+s*14,16,12+s*12,2,12+s*2,6);g.closePath();g.fill();},R.m,O);A.part(g=>{g.fillRect(11,14,2,9);},R.wd,F);A.det(g=>{g.fillStyle=K.gem[3];pEl(g,7,9,1.6,1.6);pEl(g,17,9,1.6,1.6);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(10,15);g.arc(10,15,10,-Math.PI*.9,-Math.PI*.15);g.closePath();g.fill();},R.m,O);ribs(A,R,10,15,9,-Math.PI*.9,-Math.PI*.15,6);A.part(g=>{g.fillRect(9.5,15,1.2,5);pEl(g,10,21,1.6,2.4);},K.gem,F);},
    (A,R,K)=>{A.part(g=>{pEl(g,12,8,7,7.6);},R.m,O);A.det(g=>{g.strokeStyle=R.m[1];for(let i=0;i<7;i++)ln(g,12,15,6+i*2,2+Math.abs(i-3)*1.4,.7);},1);A.part(g=>{g.fillRect(11,14,2,9);},R.gd,F);},
  ];
  // ---------- khiên ----------
  const boss=(A,K,x=12,y=11,r=2.4)=>A.part(g=>pEl(g,x,y,r,r),K.gem,O);
  IA.shield=[
    (A,R,K)=>{A.part(g=>pPo(g,[3,3,21,3,21,11,12,22,3,11]),R.m,O);A.det(g=>{g.fillStyle=R.gd[3];g.fillRect(11,4,2,15);g.fillRect(4,9,16,2);},1);},
    (A,R,K)=>{A.part(g=>pEl(g,12,12,10,10),R.m,{D:4,vg:.3,b:1.2,spec:1});A.det(g=>{g.strokeStyle=R.m[1];arc(g,12,12,7,0,7,1);},1);boss(A,K,12,12,2.6);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(21,3,20,9);g.quadraticCurveTo(17,18,12,23);g.quadraticCurveTo(7,18,4,9);g.quadraticCurveTo(3,3,12,1);g.fill();},R.m,O);A.det(g=>{g.fillStyle=R.m[4];g.fillRect(11,3,2,17);},1);},
    (A,R,K)=>{A.part(g=>rr(g,5,2,14,20,2),R.m,O);A.det(g=>{g.fillStyle=R.gd[2];g.fillRect(5,6,14,1.4);g.fillRect(5,17,14,1.4);},1);boss(A,K,12,11.5,2.2);},
    (A,R,K)=>{A.part(g=>pEl(g,12,12,8,8),R.m,O);for(let i=0;i<8;i++)A.part(g=>{g.translate(12,12);g.rotate(i/8*Math.PI*2);pPo(g,[-1.6,-7,0,-11.6,1.6,-7]);},R.st,F);boss(A,K,12,12,2);},
    (A,R,K)=>{A.part(g=>{const p=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2-Math.PI/2;p.push(12+Math.cos(a)*10,12+Math.sin(a)*10);}pPo(g,p);},R.m,O);A.det(g=>{g.strokeStyle=R.m[1];const p=[];g.beginPath();for(let i=0;i<=6;i++){const a=i/6*Math.PI*2-Math.PI/2;g.lineTo(12+Math.cos(a)*6,12+Math.sin(a)*6);}g.stroke();},1);},
    (A,R,K)=>{A.part(g=>pEl(g,12,12,7.4,10.4),R.m,O);A.part(g=>pEl(g,12,12,3.4,4),R.gd,O);A.det(g=>{g.fillStyle=R.gd[4];g.fillRect(11,9,1,2);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(5,2);g.quadraticCurveTo(12,0,19,2);g.lineTo(19,22);g.quadraticCurveTo(12,24,5,22);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle=R.gd[3];g.fillRect(5,11,14,2);star5(g,12,6,2.4,1);},1);},
    (A,R,K)=>{A.part(g=>pEl(g,12,13,10,8.6),R.m,{D:5,vg:.4,b:1.15,spec:1});A.det(g=>{g.strokeStyle=R.m[1];g.lineWidth=1;const hx=[[12,9],[7,13],[17,13],[12,17]];for(const[x,y]of hx){g.beginPath();for(let i=0;i<=6;i++){const a=i/6*Math.PI*2;g.lineTo(x+Math.cos(a)*3,y+Math.sin(a)*3);}g.stroke();}},1);A.part(g=>pEl(g,12,4,3,2.4),R.m,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(12,12,10,0,7);g.fill();hole(g,()=>pEl(g,17,8,7,7));},K.gem,{D:2.6,vg:0,b:1.5,spec:1});A.part(g=>star5(g,16,9,3,1.4),R.gd,F);},
  ];
  // ---------- mũ giáp ----------
  IA.helmet=[
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(4,22);g.lineTo(4,9);g.quadraticCurveTo(12,0,20,9);g.lineTo(20,22);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle='#120a14';g.fillRect(6,11,12,2);g.fillRect(11,13,2,6);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12+s*7,12);g.quadraticCurveTo(12+s*12,10,12+s*11,2);g.quadraticCurveTo(12+s*9,8,12+s*5,9);g.fill();},R.bn,O);A.part(g=>{g.beginPath();g.arc(12,15,8,Math.PI,0);g.lineTo(20,17);g.lineTo(4,17);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle=R.m[1];g.fillRect(11,8,2,12);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,12);g.quadraticCurveTo(4,4,6,0);g.quadraticCurveTo(9,7,12,8);g.quadraticCurveTo(15,7,18,0);g.quadraticCurveTo(20,4,12,12);g.fill();},R.gd,O);A.part(g=>{g.beginPath();g.arc(12,17,8,Math.PI,0);g.lineTo(22,20);g.lineTo(2,20);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{A.part(g=>{pPo(g,[4,12,6,4,9,9,12,2,15,9,18,4,20,12]);},R.gd,O);A.part(g=>{rr(g,4,11,16,10,3);},R.m,O);A.part(g=>pEl(g,12,7,1.6,1.6),K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(5,6);g.quadraticCurveTo(12,-2,22,8);g.quadraticCurveTo(16,4,8,9);g.fill();},K.gem,O);A.part(g=>{g.beginPath();g.moveTo(5,22);g.lineTo(5,10);g.quadraticCurveTo(12,3,19,10);g.lineTo(19,22);g.lineTo(14,22);g.lineTo(14,14);g.lineTo(10,14);g.lineTo(10,22);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(12,15,9,Math.PI,0);g.fill();},R.m,{D:5,vg:.3,b:1.2,spec:1});A.part(g=>{g.fillRect(2,14,20,3);},R.m,F);A.part(g=>pEl(g,12,6,1.8,1.8),R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(22,8,20,22);g.lineTo(4,22);g.quadraticCurveTo(2,8,12,1);g.fill();},R.m,{D:4,vg:.4,b:1.1});A.part(g=>pEl(g,12,15,5,5.6),R.lt.map(c=>mixH(c,'#000',.5)),{D:2,vg:0,b:.6});A.det(g=>{g.fillStyle=K.gem[3];g.fillRect(9,14,2,1);g.fillRect(13,14,2,1);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12+s*6,12);g.lineTo(12+s*11,4);g.lineTo(12+s*10,9);g.lineTo(12+s*12,8);g.lineTo(12+s*8,14);g.closePath();g.fill();},R.pp,O);A.part(g=>{g.beginPath();g.arc(12,15,7,Math.PI,0);g.lineTo(19,20);g.lineTo(5,20);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{A.part(g=>{pEl(g,12,10,8,8);g.fillRect(7,14,10,6);},R.bn,O);A.det(g=>{g.fillStyle='#120a14';pEl(g,9,11,2.2,2.6);pEl(g,15,11,2.2,2.6);g.fillRect(11,15,2,2);for(let i=0;i<4;i++)g.fillRect(8+i*2.4,18,1,2);g.fillStyle=K.gem[3];g.fillRect(9,11,1,1);g.fillRect(15,11,1,1);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,9);g.quadraticCurveTo(10,1,18,0);g.quadraticCurveTo(14,4,15,9);g.fill();},K.gem,O);A.part(g=>{g.beginPath();g.moveTo(4,22);g.lineTo(4,12);g.quadraticCurveTo(12,4,20,12);g.lineTo(20,22);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle='#120a14';g.fillRect(6,14,12,2);},1);},
  ];
  // ---------- giáp thân ----------
  IA.armor=[
    (A,R,K)=>{A.part(g=>pPo(g,[3,4,8,3,12,6,16,3,21,4,19,21,5,21]),R.m,O);A.det(g=>{g.fillStyle=R.m[1];g.fillRect(11.5,6,1,15);g.fillStyle=R.m[4];g.fillRect(6,7,2,3);},1);},
    (A,R,K)=>{A.part(g=>pPo(g,[4,4,9,3,12,5,15,3,20,4,21,12,18,12,18,21,6,21,6,12,3,12]),R.m,O);A.det(g=>{g.fillStyle=R.m[1];for(let y=6;y<21;y+=2)for(let x=6+(y%4?1:0);x<18;x+=2)g.fillRect(x,y,1,1);},1);},
    (A,R,K)=>{A.part(g=>{pPo(g,[7,3,17,3,20,22,4,22]);},R.m,O);A.part(g=>{pPo(g,[9,3,12,9,15,3]);},R.pp,F);A.part(g=>{g.fillRect(6,12,12,2.4);},R.gd,F);},
    (A,R,K)=>{A.part(g=>pPo(g,[4,4,20,4,19,21,5,21]),R.m,O);A.det(g=>{for(let y=6;y<21;y+=3){g.fillStyle=R.m[1];g.fillRect(5,y,14,1);g.fillStyle=R.gd[3];for(let x=6;x<19;x+=3)g.fillRect(x+(y%2),y+1,1,1);}},1);},
    (A,R,K)=>{A.part(g=>pPo(g,[7,5,17,5,18,20,12,22,6,20]),R.m,O);for(const s of[-1,1])A.part(g=>{pEl(g,12+s*8,6,4.6,3.6);},R.m,O);A.part(g=>pEl(g,12,11,2.2,2.2),K.gem,F);},
    (A,R,K)=>{A.part(g=>pPo(g,[5,3,10,3,12,8,14,3,19,3,19,21,5,21]),R.lt,O);A.det(g=>{g.fillStyle=R.gd[3];for(let y=10;y<20;y+=4)g.fillRect(13,y,2,2);g.fillStyle=R.lt[1];g.fillRect(12,8,1,13);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(8,3);g.lineTo(16,3);g.quadraticCurveTo(24,14,21,22);g.lineTo(3,22);g.quadraticCurveTo(0,14,8,3);g.fill();},R.m,O);A.part(g=>pEl(g,12,4,4,2.4),R.gd,F);A.det(g=>{g.strokeStyle=R.m[1];ln(g,9,8,7,21,1);ln(g,15,8,17,21,1);},1);},
    (A,R,K)=>{A.part(g=>pPo(g,[4,4,9,3,12,10,15,3,20,4,20,14,17,14,18,22,6,22,7,14,4,14]),R.m,O);A.part(g=>{pPo(g,[9,3,12,10,15,3,12,13]);},R.pp,F);A.part(g=>g.fillRect(6,14,12,2.4),K.gem,F);},
    (A,R,K)=>{A.part(g=>pPo(g,[4,4,20,4,19,21,5,21]),R.m,O);A.det(g=>{for(let y=5;y<21;y+=3)for(let x=5;x<19;x+=3){g.fillStyle=R.m[1];g.beginPath();g.arc(x+1.5+((y/3|0)%2?1.5:0),y+2,1.6,0,Math.PI);g.fill();}},1);},
    (A,R,K)=>{A.part(g=>pPo(g,[5,5,19,5,18,21,6,21]),R.m,O);for(const[x,y]of[[4,4],[20,4],[8,2],[16,2],[12,12]])A.part(g=>pPo(g,[x-1.6,y+1,x,y-3,x+1.6,y+1]),R.st,F);A.part(g=>pEl(g,12,15,2.2,2.2),K.gem,F);},
  ];
  // ---------- giày ----------
  IA.boots=[
    (A,R,K)=>{A.part(g=>{pPo(g,[6,2,13,2,13,14,21,17,21,22,6,22]);},R.m,O);A.det(g=>{g.fillStyle=R.m[1];g.fillRect(6,21,15,1);g.fillStyle=R.gd[3];g.fillRect(6,4,7,2);},1);},
    (A,R,K)=>{A.part(g=>rr(g,3,17,18,4,2),R.lt,O);A.det(g=>{g.strokeStyle=R.m[3];g.lineWidth=1.6;g.beginPath();g.moveTo(8,17);g.lineTo(12,11);g.lineTo(16,17);g.moveTo(10,14);g.lineTo(14,14);g.stroke();},0);},
    (A,R,K)=>{A.part(g=>{pPo(g,[8,4,14,4,14,14,21,17,21,22,8,22]);},R.m,O);for(const y of[4,8])A.part(g=>{g.beginPath();g.moveTo(8,y+3);g.quadraticCurveTo(1,y,2,y-2);g.quadraticCurveTo(5,y+1,8,y);g.fill();},R.pp,F);},
    (A,R,K)=>{A.part(g=>{pPo(g,[5,1,14,1,14,13,21,16,21,22,5,22]);},R.st,O);A.det(g=>{g.fillStyle=R.st[1];for(let y=4;y<14;y+=3)g.fillRect(5,y,9,1);g.fillStyle=R.gd[3];g.fillRect(9,13,3,3);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(3,22);g.lineTo(3,15);g.quadraticCurveTo(10,12,17,15);g.quadraticCurveTo(22,13,22,9);g.quadraticCurveTo(24,16,19,22);g.closePath();g.fill();},R.m,O);A.part(g=>pEl(g,21,9,1.6,1.6),K.gem,F);},
    (A,R,K)=>{A.part(g=>rr(g,3,13,18,4,1),R.wd,O);A.part(g=>{g.fillRect(5,17,3,5);g.fillRect(16,17,3,5);},R.wd,F);A.det(g=>{g.strokeStyle=R.m[3];g.lineWidth=1.4;g.beginPath();g.moveTo(8,13);g.lineTo(12,9);g.lineTo(14,13);g.stroke();},0);},
    (A,R,K)=>{A.part(g=>{pPo(g,[6,4,14,4,14,14,21,17,21,22,6,22]);},R.lt,O);A.part(g=>{rr(g,4,1,12,6,3);},R.pp,{D:2,vg:0,b:1.4});A.det(g=>{g.fillStyle=R.pp[2];for(let i=0;i<5;i++)g.fillRect(5+i*2.2,6,1,2);},1);},
    (A,R,K)=>{A.part(g=>{pPo(g,[7,2,14,2,14,13,20,15,20,18,7,18]);},R.m,O);A.part(g=>{g.fillRect(4,20,18,1.4);g.fillRect(9,18,1.4,2);g.fillRect(17,18,1.4,2);},R.st,{D:1,vg:0,b:1.6});},
    (A,R,K)=>{A.part(g=>{pPo(g,[6,3,13,3,13,14,21,17,21,21,6,21]);},R.m,O);for(let i=0;i<5;i++)A.part(g=>pPo(g,[7+i*3,21,8.5+i*3,24,10+i*3,21]),R.st,F);for(const y of[6,10])A.part(g=>pPo(g,[13,y,16,y+1.4,13,y+2.8]),R.st,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(4,22);g.lineTo(4,12);g.quadraticCurveTo(10,8,14,12);g.quadraticCurveTo(22,14,21,22);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle='#ffffff';g.fillRect(4,20,17,2);g.fillStyle=K.gem[2];for(let i=0;i<3;i++)g.fillRect(8+i*3,13+i,2,1);},1);},
  ];
  // ---------- găng ----------
  IA.gloves=[
    (A,R,K)=>{A.part(g=>{rr(g,6,8,11,12,3);for(let i=0;i<4;i++)rr(g,6+i*2.8,2+(i%3===0?2:0),2.6,8,1.2);rr(g,15,10,6,3,1.4);},R.m,O);A.part(g=>g.fillRect(6,18,11,4),R.gd,F);},
    (A,R,K)=>{A.part(g=>{rr(g,5,9,13,11,2);for(let i=0;i<4;i++)rr(g,5+i*3.2,3,3,8,1);},R.st,O);A.det(g=>{g.fillStyle=R.st[1];for(let i=0;i<4;i++){g.fillRect(5+i*3.2,6,3,1);}g.fillStyle=R.gd[3];g.fillRect(5,16,13,2);},1);},
    (A,R,K)=>{A.part(g=>{rr(g,5,6,13,13,4);},R.pp,O);A.det(g=>{g.fillStyle=R.pp[1];for(let i=0;i<5;i++)g.fillRect(5,8+i*2.4,13,1);g.fillStyle=K.gem[3];g.fillRect(10,4,3,3);},1);},
    (A,R,K)=>{A.part(g=>{rr(g,6,9,11,12,2);},R.lt,O);for(let i=0;i<3;i++)A.part(g=>{g.beginPath();g.moveTo(7+i*4,10);g.quadraticCurveTo(6+i*4,3,9+i*4,1);g.quadraticCurveTo(9+i*4,5,10+i*4,10);g.fill();},R.st,F);},
    (A,R,K)=>{A.part(g=>{pEl(g,11,11,7,8);pEl(g,18,13,2.6,4,-.5);},R.m,O);A.part(g=>rr(g,5,17,12,5,2),R.pp,F);},
    (A,R,K)=>{A.part(g=>{rr(g,6,9,11,12,3);for(let i=0;i<4;i++)rr(g,6+i*2.8,6,2.6,4,1);rr(g,15,11,5,3,1.4);},R.lt,O);A.det(g=>{g.fillStyle=R.lt[4];for(let i=0;i<4;i++)g.fillRect(6+i*2.8,6,2.6,1);g.fillStyle=R.gd[3];g.fillRect(9,13,5,1);},1);},
    (A,R,K)=>{A.part(g=>{pPo(g,[6,4,18,4,19,20,5,20]);},R.lt,O);A.det(g=>{g.fillStyle=R.gd[3];for(let y=6;y<20;y+=4){g.fillRect(6,y,13,1);}g.fillStyle=K.gem[3];pEl(g,12,12,1.6,1.6);},1);},
    (A,R,K)=>{A.part(g=>{rr(g,3,6,18,14,4);},R.st,{D:4,vg:.4,b:1.15,spec:1});A.det(g=>{g.fillStyle=R.st[1];for(let i=1;i<4;i++)g.fillRect(3+i*4.5,6,1,7);g.fillStyle='#ff6a1a';g.fillRect(9,15,6,2);},1);A.part(g=>pEl(g,12,16,1.6,1.4),K.gem,F);},
    (A,R,K)=>{A.part(g=>{rr(g,6,8,12,13,3);},R.m,O);for(let i=0;i<4;i++)A.part(g=>pPo(g,[6+i*3.6,9,7.6+i*3.6,3,9.2+i*3.6,9]),R.st,F);},
    (A,R,K)=>{A.part(g=>{rr(g,6,8,11,12,3);for(let i=0;i<4;i++)rr(g,6+i*2.8,3,2.6,7,1.2);},R.m,O);for(let i=0;i<4;i++)A.part(g=>g.fillRect(6+i*2.8,6,2.6,1.6),R.gd,F);A.part(g=>pEl(g,11.5,14,2.2,2.2),K.gem,F);},
  ];
  // ---------- nhẫn ----------
  const band=(A,R,x=12,y=15,rx=6,ry=5,w=2.2,ramp)=>A.part(g=>{g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();hole(g,()=>pEl(g,x,y,rx-w,ry-w));},ramp||R.m,{D:1.4,vg:.2,b:1.3,spec:1});
  IA.ring=[
    (A,R,K)=>{band(A,R);A.part(g=>pEl(g,12,8,3.6,3.6),K.gem,O);},
    (A,R,K)=>{band(A,R);A.part(g=>rr(g,8.5,4.5,7,6,1),K.gem,O);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(8,4,8,7);},R.gd,F);},
    (A,R,K)=>{band(A,R,10,15,6,5,2);band(A,R,14,13,6,5,2,R.gd);},
    (A,R,K)=>{band(A,R,12,16,6,5);A.part(g=>pEl(g,12,9,4.4,3.4),R.m,O);A.det(g=>{g.fillStyle=R.m[1];star5(g,12,9,2.2,1);},1);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=2.4;g.beginPath();for(let t=0;t<=1.9;t+=.05){const a=t*Math.PI*2;g.lineTo(12+Math.cos(a)*(6-t*.6),14+Math.sin(a)*(5-t*.5));}g.stroke();},R.m,O);A.part(g=>pEl(g,18,13,2.2,1.8),R.m,F);A.det(g=>{g.fillStyle='#c8283a';g.fillRect(19,12,1,1);},1);},
    (A,R,K)=>{band(A,R);for(let i=0;i<5;i++)A.part(g=>{g.translate(12,15);g.rotate(-Math.PI/2+(i-2)*.5);pPo(g,[-1.2,-5,0,-9,1.2,-5]);},R.st,F);},
    (A,R,K)=>{band(A,R);A.part(g=>{pEl(g,9,8,2.4,2.4);pEl(g,15,8,2.4,2.4);},K.gem,O);},
    (A,R,K)=>{band(A,R,12,16,6,4.6);A.part(g=>pPo(g,[7,11,7,5,9.5,8,12,4,14.5,8,17,5,17,11]),R.gd,O);},
    (A,R,K)=>{band(A,R);for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12+s*3,9);g.quadraticCurveTo(12+s*10,7,12+s*11,2);g.quadraticCurveTo(12+s*7,4,12+s*2,6);g.fill();},R.pp,F);A.part(g=>pEl(g,12,8,2,2),K.gem,F);},
    (A,R,K)=>{band(A,R,12,16,6,5,2,R.gd);A.part(g=>{g.beginPath();g.arc(12,8,5,0,7);g.fill();hole(g,()=>pEl(g,14.4,6.6,4,4));},K.gem,O);},
  ];
  // ---------- bùa đeo ----------
  const chain=(A,R,y=9,ramp)=>A.det(g=>{g.strokeStyle=(ramp||R.gd)[3];g.lineWidth=1;g.beginPath();g.moveTo(4,1);g.quadraticCurveTo(12,y+3,20,1);g.stroke();},0);
  IA.amulet=[
    (A,R,K)=>{chain(A,R);A.part(g=>{g.beginPath();g.moveTo(12,9);g.quadraticCurveTo(18,16,12,22);g.quadraticCurveTo(6,16,12,9);g.fill();},K.gem,O);},
    (A,R,K)=>{chain(A,R);A.part(g=>pEl(g,12,15,6,6),R.gd,O);A.part(g=>pEl(g,12,15,3.4,3.4),R.m,O);},
    (A,R,K)=>{chain(A,R);A.part(g=>star5(g,12,15,7,3),R.m,O);A.part(g=>pEl(g,12,15,1.6,1.6),K.gem,F);},
    (A,R,K)=>{chain(A,R);A.part(g=>{g.beginPath();g.arc(12,15,6.6,0,7);g.fill();hole(g,()=>pEl(g,15,13,5.6,5.6));},R.m,O);},
    (A,R,K)=>{chain(A,R);A.part(g=>{g.fillRect(10.6,9,2.8,13);g.fillRect(7,12,10,2.8);},R.gd,O);A.part(g=>pEl(g,12,13.4,1.6,1.6),K.gem,F);},
    (A,R,K)=>{chain(A,R);A.part(g=>{g.beginPath();g.moveTo(12,22);g.bezierCurveTo(3,15,6,8,12,12);g.bezierCurveTo(18,8,21,15,12,22);g.fill();},K.gem,O);},
    (A,R,K)=>{chain(A,R,8,R.lt);A.part(g=>{g.beginPath();g.moveTo(10,10);g.quadraticCurveTo(9,18,13,22);g.quadraticCurveTo(14,15,14,10);g.closePath();g.fill();},R.bn,O);A.part(g=>g.fillRect(9,9,6,2),R.m,F);},
    (A,R,K)=>{chain(A,R);A.part(g=>pEl(g,12,15,6.4,6.4),R.gd,{D:2,vg:.2,b:1.3,spec:1});A.det(g=>{g.fillStyle=R.gd[1];g.fillRect(10,12,4,6);g.fillStyle=R.gd[4];g.fillRect(11,13,2,1);},1);},
    (A,R,K)=>{chain(A,R);A.part(g=>{g.beginPath();g.ellipse(12,15,7,4.4,0,0,7);g.fill();},R.m,O);A.det(g=>{g.fillStyle='#f4efe2';pEl(g,12,15,3.4,2.6);g.fillStyle=K.gem[2];pEl(g,12,15,1.8,1.8);g.fillStyle='#120a10';g.fillRect(11.5,14,1,2);},1);},
    (A,R,K)=>{chain(A,R);A.part(g=>pPo(g,[12,9,19,21,5,21]),K.gem,O);A.det(g=>{g.fillStyle='#fff';pEl(g,12,16,1.6,1.6);},1);},
  ];
  // ---------- vương miện ----------
  IA.crown=[
    (A,R,K)=>{A.part(g=>pPo(g,[3,20,3,8,8,13,12,5,16,13,21,8,21,20]),R.gd,O);A.part(g=>pEl(g,12,15,2,2),K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(2,18);g.quadraticCurveTo(12,4,22,18);g.quadraticCurveTo(12,12,2,18);g.fill();},R.gd,O);A.part(g=>pPo(g,[12,4,14.4,9,12,12,9.6,9]),K.gem,O);},
    (A,R,K)=>{for(const s of[-1,1])for(let i=0;i<5;i++){const a=Math.PI*(s>0?1.95-i*.17:1.05+i*.17);A.part(g=>{g.translate(12+Math.cos(a)*8,14+Math.sin(a)*8);g.rotate(a+Math.PI/2*s);pEl(g,0,0,1.6,3.2);},R.m,F);}A.part(g=>pEl(g,12,21,2,1.6),R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.fillRect(3,15,18,5);for(let i=0;i<5;i++)pPo(g,[3+i*4,15,5+i*4,4,7+i*4,15]);},R.m,O);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(12,15,10,4,0,0,7);g.fill();hole(g,()=>pEl(g,12,14,8,2.6));},R.gd,O);A.part(g=>pPo(g,[12,6,14.6,10.5,12,14,9.4,10.5]),K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(5,21);g.lineTo(6,9);g.quadraticCurveTo(12,0,18,9);g.lineTo(19,21);g.closePath();g.fill();},R.pp,O);A.part(g=>{g.fillRect(5,17,14,4);g.fillRect(11,3,2,16);},R.gd,F);A.part(g=>pEl(g,12,12,1.6,1.6),K.gem,F);},
    (A,R,K)=>{A.part(g=>rr(g,4,13,16,7,1),R.gd,O);for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12+s*5,14);g.quadraticCurveTo(12+s*12,10,12+s*9,2);g.quadraticCurveTo(12+s*8,9,12+s*2,13);g.fill();},R.bn,O);},
    (A,R,K)=>{A.part(g=>rr(g,4,15,16,6,1),R.gd,O);for(let i=0;i<3;i++)A.part(g=>{const x=7+i*5;g.beginPath();g.moveTo(x-2.4,16);g.quadraticCurveTo(x-2,9,x,4+(i%2)*3);g.quadraticCurveTo(x+2,9,x+2.4,16);g.fill();},K.gem,F);},
    (A,R,K)=>{A.part(g=>rr(g,3,13,18,6,2),R.m,O);for(let i=0;i<5;i++)A.part(g=>pEl(g,5+i*3.5,11-(i%2)*2,1.8,1.8),i%2?K.gem:R.gd,F);},
    (A,R,K)=>{A.part(g=>rr(g,4,15,16,5,1),R.lt,O);for(let i=0;i<4;i++){const x=6+i*4;for(let k=0;k<5;k++)A.part(g=>{g.translate(x,11);g.rotate(k/5*Math.PI*2);pEl(g,0,-1.8,1.1,1.8);},i%2?K.gem:R.pp,F);}},
  ];
  // ---------- ngọc ----------
  const facet=(A,f)=>A.det(g=>{g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=.8;f(g);},1);
  IA.gem=[
    (A,R,K)=>{A.part(g=>{const p=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8;p.push(12+Math.cos(a)*9,12+Math.sin(a)*9);}pPo(g,p);},K.gem,O);facet(A,g=>{g.beginPath();const p=[];for(let i=0;i<=8;i++){const a=i/8*Math.PI*2+Math.PI/8;g.lineTo(12+Math.cos(a)*5,12+Math.sin(a)*5);}g.stroke();});},
    (A,R,K)=>{A.part(g=>pPo(g,[7,4,17,4,20,7,20,17,17,20,7,20,4,17,4,7]),K.gem,O);facet(A,g=>g.strokeRect(8,8,8,8));},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,21);g.bezierCurveTo(1,13,5,3,12,8);g.bezierCurveTo(19,3,23,13,12,21);g.fill();},K.gem,O);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(21,12,12,23);g.quadraticCurveTo(3,12,12,1);g.fill();},K.gem,O);facet(A,g=>{g.beginPath();g.moveTo(12,3);g.lineTo(12,21);g.stroke();});},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,2);g.quadraticCurveTo(21,16,12,22);g.quadraticCurveTo(3,16,12,2);g.fill();},K.gem,O);},
    (A,R,K)=>{A.part(g=>pPo(g,[12,2,22,20,2,20]),K.gem,O);facet(A,g=>{g.beginPath();g.moveTo(12,8);g.lineTo(17,17);g.lineTo(7,17);g.closePath();g.stroke();});},
    (A,R,K)=>{A.part(g=>{const p=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2;p.push(12+Math.cos(a)*10,12+Math.sin(a)*9);}pPo(g,p);},K.gem,O);facet(A,g=>{for(let i=0;i<3;i++){const a=i/3*Math.PI;ln(g,12-Math.cos(a)*9,12-Math.sin(a)*8,12+Math.cos(a)*9,12+Math.sin(a)*8,.8);}});},
    (A,R,K)=>{A.part(g=>star5(g,12,13,10,4.4),K.gem,O);},
    (A,R,K)=>{A.part(g=>pEl(g,12,12,9,6.4),K.gem,{D:4,vg:.3,b:1.2,spec:1});A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.ellipse(12,12,9.6,7,0,0,7);g.stroke();},R.gd,F);},
    (A,R,K)=>{for(const[x,y,r]of[[8,15,5],[16,15,5],[12,8,5]])A.part(g=>pPo(g,[x,y-r,x+r,y,x,y+r,x-r,y]),K.gem,O);},
  ];
  // ---------- pha lê ----------
  const prism=(A,K,x,y,w,h,rot=0,ramp)=>A.part(g=>{g.translate(x,y);g.rotate(rot);pPo(g,[-w,0,-w,-h+w,0,-h,w,-h+w,w,0,0,w*.6]);},ramp||K.gem,{D:1.8,vg:0,b:1.4,spec:1});
  IA.crystal=[
    (A,R,K)=>{prism(A,K,12,21,4.6,19);},
    (A,R,K)=>{prism(A,K,8,21,3,12,-.4);prism(A,K,16,21,3,13,.4);prism(A,K,12,22,3.8,18);},
    (A,R,K)=>{A.part(g=>pPo(g,[12,1,17,7,17,17,12,23,7,17,7,7]),K.gem,O);facet(A,g=>{ln(g,12,2,12,22,.8);});},
    (A,R,K)=>{A.part(g=>pEl(g,12,13,9,8),R.st,{D:3,vg:.4,b:1.1});A.part(g=>pEl(g,12,13,6,5),K.gem.map(c=>mixH(c,'#000',.4)),{D:1,vg:0,b:.8});for(let i=0;i<5;i++)prism(A,K,8+i*2,16,1.2,4+(i%2)*3,(i-2)*.25);},
    (A,R,K)=>{for(const[x,y,h,r]of[[6,9,12,-.35],[18,9,13,.35],[12,17,12,0],[12,4,7,.1]])A.part(g=>{g.translate(x,y);g.rotate(r);pPo(g,[0,-h/2,3.6,0,0,h/2,-3.6,0]);},K.gem,O);},
    (A,R,K)=>{prism(A,K,12,23,3,22);A.part(g=>pPo(g,[6,23,18,23,15,19,9,19]),R.st,F);},
    (A,R,K)=>{A.part(g=>pPo(g,[12,3,20,7,20,17,12,21,4,17,4,7]),K.gem,O);facet(A,g=>{g.beginPath();g.moveTo(4,7);g.lineTo(12,11);g.lineTo(20,7);g.moveTo(12,11);g.lineTo(12,21);g.stroke();});},
    (A,R,K)=>{A.part(g=>pPo(g,[12,1,22,12,12,23,2,12]),K.gem,O);facet(A,g=>{ln(g,2,12,22,12,.8);ln(g,12,1,12,23,.6);});},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(8,22);g.quadraticCurveTo(4,10,14,2);g.quadraticCurveTo(10,12,15,22);g.closePath();g.fill();},K.gem,O);},
    (A,R,K)=>{A.part(g=>rr(g,4,17,16,5,1),R.gd,O);prism(A,K,12,18,4,15);A.part(g=>pEl(g,12,19.4,1.6,1.4),K.gem,F);},
  ];
  // ---------- châu (quả cầu) ----------
  const ball=(A,K,x=12,y=11,r=8,ramp)=>A.part(g=>pEl(g,x,y,r,r),ramp||K.gem,{D:r,vg:.2,b:1,k:3.4,spec:1});
  IA.orb=[
    (A,R,K)=>{ball(A,K,12,12,9);A.det(g=>{g.strokeStyle=K.gem[4];g.lineWidth=1;g.beginPath();for(let t=0;t<9;t+=.2)g.lineTo(12+Math.cos(t)*t*.8,12+Math.sin(t)*t*.8);g.stroke();},1);},
    (A,R,K)=>{ball(A,K,12,9,7);A.part(g=>{pPo(g,[5,22,19,22,16,17,8,17]);for(const s of[-1,1])pPo(g,[12+s*7,10,12+s*4,18,12+s*3,17]);},R.gd,O);},
    (A,R,K)=>{ball(A,K,12,12,7);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.ellipse(12,12,11,3.4,-.35,0,7);g.stroke();},R.gd,F);},
    (A,R,K)=>{ball(A,K,12,12,9);A.det(g=>{g.strokeStyle='#ffffff';g.lineWidth=1;g.beginPath();g.moveTo(10,3);g.lineTo(13,9);g.lineTo(9,13);g.lineTo(12,20);g.stroke();},1);},
    (A,R,K)=>{ball(A,K,12,12,9,R.bn);A.det(g=>{g.fillStyle=K.gem[2];pEl(g,12,12,4.4,4.4);g.fillStyle='#120a10';pEl(g,12,12,1.4,3.4);g.fillStyle='#fff';g.fillRect(10,10,1,1);},1);},
    (A,R,K)=>{ball(A,K,12,14,7);A.part(g=>{g.beginPath();g.moveTo(7,10);g.quadraticCurveTo(8,4,12,1);g.quadraticCurveTo(13,5,16,3);g.quadraticCurveTo(18,7,17,10);g.closePath();g.fill();},IR.gm[3],F);},
    (A,R,K)=>{ball(A,K,12,12,9);A.det(g=>{g.strokeStyle=K.gem[1];g.lineWidth=.8;g.beginPath();g.ellipse(12,12,4,9,0,0,7);g.moveTo(3,12);g.lineTo(21,12);g.stroke();},1);},
    (A,R,K)=>{A.part(g=>pEl(g,12,12,9,9),R.pp,{D:7,vg:.2,b:1.3,spec:1});A.det(g=>{g.fillStyle='#16101c';g.beginPath();g.arc(12,12,9,-Math.PI/2,Math.PI/2);g.arc(12,16.5,4.5,Math.PI/2,-Math.PI/2,true);g.arc(12,7.5,4.5,Math.PI/2,-Math.PI/2);g.fill();pEl(g,12,7.5,1.4,1.4);g.fillStyle=R.pp[4];pEl(g,12,16.5,1.4,1.4);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12+s*4,12);g.quadraticCurveTo(12+s*12,4,12+s*11,14);g.quadraticCurveTo(12+s*8,12,12+s*4,15);g.fill();},R.pp,F);ball(A,K,12,13,6);},
    (A,R,K)=>{ball(A,K,12,12,7);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.2;for(let i=0;i<4;i++){const x=5+i*4.6;g.beginPath();g.moveTo(12,2);g.quadraticCurveTo(x-1,12,12,22);g.stroke();}ln(g,4,12,20,12,1.2);},R.gd,F);},
  ];
  // ---------- bình thuốc ----------
  const cork=(A,x=12,y=2,w=4)=>A.part(g=>g.fillRect(x-w/2,y,w,3),IR.wd,F);
  const liquid=(A,K,fn)=>A.part(fn,K.gem,{D:3,vg:.2,b:1.2,spec:1});
  IA.potion=[
    (A,R,K)=>{cork(A);A.part(g=>{g.fillRect(10,4,4,5);pEl(g,12,15,7,7);},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>{g.beginPath();g.ellipse(12,15,6,6,0,.2,Math.PI-.2);g.fill();});},
    (A,R,K)=>{cork(A,12,1,3);A.part(g=>rr(g,9,4,6,18,3),IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>rr(g,10,10,4,11,2));},
    (A,R,K)=>{cork(A,12,2,4);A.part(g=>{g.fillRect(10,4,4,4);rr(g,5,8,14,14,2);},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>g.fillRect(6,12,12,9));A.det(g=>{g.fillStyle=R.pp[3];g.fillRect(8,14,8,4);},1);},
    (A,R,K)=>{cork(A,12,1,3);A.part(g=>{g.fillRect(10.5,4,3,4);g.beginPath();g.moveTo(12,22);g.bezierCurveTo(1,14,5,6,12,10);g.bezierCurveTo(19,6,23,14,12,22);g.fill();},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>{g.beginPath();g.moveTo(12,20);g.bezierCurveTo(4,14,6,12,12,14);g.bezierCurveTo(18,12,20,14,12,20);g.fill();});},
    (A,R,K)=>{cork(A,12,1,3);A.part(g=>pPo(g,[10,4,14,4,14,9,20,21,4,21,10,9]),IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>pPo(g,[7,15,17,15,19,20,5,20]));},
    (A,R,K)=>{A.part(g=>{pEl(g,12,7,4,4);pEl(g,12,16,6.4,6.4);g.fillRect(11,1,2,3);},R.gd,O);A.part(g=>{g.fillRect(9,10,6,1.6);},R.lt,F);A.det(g=>{g.fillStyle=K.gem[3];g.fillRect(9,15,6,2);},1);},
    (A,R,K)=>{A.part(g=>{g.translate(12,12);g.rotate(.5);rr(g,-2.6,-10,5.2,19,2.6);},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>{g.translate(12,12);g.rotate(.5);rr(g,-1.8,-2,3.6,10,1.8);});A.part(g=>{g.translate(12,12);g.rotate(.5);g.fillRect(-2.4,-12,4.8,2.6);},IR.wd,F);},
    (A,R,K)=>{cork(A,12,1,3);A.part(g=>{g.fillRect(10.5,4,3,3);pEl(g,12,13,7,6.4);g.fillRect(8,16,8,6);},R.bn,O);A.det(g=>{g.fillStyle=K.gem[2];pEl(g,9.4,12,2,2.2);pEl(g,14.6,12,2,2.2);g.fillStyle='#120a10';g.fillRect(11.5,15,1,2);for(let i=0;i<3;i++)g.fillRect(9.5+i*2,19,1,2);},1);},
    (A,R,K)=>{cork(A,12,1,3);A.part(g=>{g.fillRect(10.5,4,3,4);star5(g,12,15,9,4.6);},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,K,g=>star5(g,12,16,5,2.6));},
    (A,R,K)=>{for(const s of[-1,1]){cork(A,12+s*5,3,2.4);A.part(g=>{g.fillRect(12+s*5-1.2,5,2.4,4);pEl(g,12+s*5,15,4.6,6);},IR.st.map(c=>mixH(c,'#dfe8f0',.6)),O);liquid(A,s<0?K:{gem:IR.gm[(K.i+2)%5]},g=>pEl(g,12+s*5,17,3.6,3.6));}A.part(g=>g.fillRect(9,13,6,1.6),R.gd,F);},
  ];
  // ---------- cuộn thư ----------
  IA.scroll=[
    (A,R,K)=>{A.part(g=>rr(g,5,4,14,16,1),R.pp,{D:2,vg:.2,b:1.2});for(const y of[4,20])A.part(g=>rr(g,3,y-2,18,4,2),R.wd,F);A.part(g=>{g.fillRect(4,10,16,2);},R.m,F);},
    (A,R,K)=>{A.part(g=>g.fillRect(2,7,20,10),R.pp,{D:2,vg:.1,b:1.25});for(const x of[2,22])A.part(g=>rr(g,x-2,5,4,14,2),R.wd,F);A.det(g=>{g.fillStyle=R.m[1];for(let i=0;i<3;i++)g.fillRect(6,9+i*2.6,12-i*3,1);},1);},
    (A,R,K)=>{A.part(g=>rr(g,3,6,18,13,1),R.pp,O);A.det(g=>{g.strokeStyle=R.pp[1];g.lineWidth=1;g.beginPath();g.moveTo(3,6);g.lineTo(12,13);g.lineTo(21,6);g.stroke();},1);A.part(g=>pEl(g,12,13,2.4,2.4),R.m,O);},
    (A,R,K)=>{A.part(g=>pPo(g,[3,5,9,3,15,5,21,3,21,19,15,21,9,19,3,21]),R.pp,{D:2,vg:.1,b:1.2});A.det(g=>{g.fillStyle=R.pp[1];g.fillRect(9,3,1,16);g.fillRect(15,5,1,16);g.strokeStyle='#c8283a';g.setLineDash([1.4,1.4]);g.beginPath();g.moveTo(5,16);g.quadraticCurveTo(10,8,17,10);g.stroke();g.setLineDash([]);g.fillStyle='#c8283a';g.fillRect(16,9,2,2);},1);},
    (A,R,K)=>{A.part(g=>g.fillRect(7,1,10,22),IR.gm[3].map(c=>mixH(c,'#ffeeaa',.2)),{D:1.5,vg:.1,b:1.3});A.det(g=>{g.fillStyle='#b8202e';g.fillRect(11,3,2,17);g.fillRect(9,6,6,1);g.fillRect(9,11,6,1);g.fillRect(9,15,6,1);pEl(g,12,20,2,1.4);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.translate(12,12);g.rotate(s*.6);rr(g,-2.6,-10,5.2,20,2.4);},R.pp,O);for(const s of[-1,1])A.part(g=>{g.translate(12,12);g.rotate(s*.6);g.fillRect(-3.2,-1,6.4,2);},R.m,F);},
    (A,R,K)=>{A.part(g=>rr(g,4,3,16,18,1),R.pp,{D:2,vg:.2,b:1.2});A.part(g=>pEl(g,12,17,3.4,3.4),IR.gm[0],O);A.det(g=>{g.fillStyle=R.pp[1];for(let i=0;i<3;i++)g.fillRect(7,6+i*3,10,1);},1);A.part(g=>{pPo(g,[10,19,9,23,11,21]);pPo(g,[14,19,15,23,13,21]);},IR.gm[0],F);},
    (A,R,K)=>{for(let i=0;i<6;i++)A.part(g=>rr(g,3+i*3.2,4,2.6,16,1),IR.wd.map(c=>mixH(c,'#d8c890',.35)),F);A.det(g=>{g.fillStyle=R.m[1];g.fillRect(3,7,19,1);g.fillRect(3,16,19,1);g.fillStyle='#1a0a10';for(let i=0;i<6;i++){g.fillRect(4+i*3.2,10,1,1);g.fillRect(4+i*3.2,12,1,1);}},1);},
    (A,R,K)=>{A.part(g=>{rr(g,4,6,16,5,2.4);rr(g,4,13,16,5,2.4);},R.pp,O);A.part(g=>{g.fillRect(11,4,2,16);},R.m,F);A.part(g=>pEl(g,12,12,2.2,1.6),R.m,F);},
    (A,R,K)=>{A.part(g=>g.fillRect(3,2,18,2),R.wd,F);A.part(g=>pPo(g,[5,4,19,4,19,20,12,16,5,20]),R.m,O);A.det(g=>{g.fillStyle=R.gd[3];star5(g,12,10,3.4,1.5);},1);},
  ];
  // ---------- sách ----------
  const tome=(A,R,K,x=4,y=3,w=16,h=18,cov)=>{A.part(g=>rr(g,x,y,w,h,1.4),cov||R.m,O);A.part(g=>g.fillRect(x+w-2,y+1,2,h-2),R.pp,F);};
  IA.book=[
    (A,R,K)=>{tome(A,R,K);A.det(g=>{g.fillStyle=R.gd[3];g.fillRect(7,7,7,1);g.fillRect(7,10,5,1);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>{g.beginPath();g.moveTo(12,7);g.quadraticCurveTo(12+s*6,4,12+s*11,6);g.lineTo(12+s*11,19);g.quadraticCurveTo(12+s*6,17,12,20);g.closePath();g.fill();},R.pp,O);A.det(g=>{g.fillStyle=R.pp[1];for(let i=0;i<4;i++){g.fillRect(4,9+i*2.6,6,1);g.fillRect(14,9+i*2.6,6,1);}g.fillStyle=R.m[2];g.fillRect(11,7,2,13);},1);},
    (A,R,K)=>{tome(A,R,K,4,3,16,18);A.part(g=>{rr(g,15,9,6,6,1);},R.gd,O);A.det(g=>{g.fillStyle='#120a10';g.fillRect(17.5,11,1,2);},1);},
    (A,R,K)=>{tome(A,R,K,6,2,12,20);A.det(g=>{g.fillStyle=R.pp[3];for(let y=4;y<21;y+=2)g.fillRect(6,y,1,1);},1);},
    (A,R,K)=>{for(let i=0;i<3;i++)A.part(g=>rr(g,3+i*1.5,15-i*6,17-i*2,5,1),[R.m,IR.gm[(K.i+1)%5],R.lt][i],O);},
    (A,R,K)=>{tome(A,R,K);A.part(g=>pPo(g,[11,7,14,11,11,15,8,11]),K.gem,O);A.det(g=>{g.fillStyle=R.gd[3];g.fillRect(5,4,1,16);},1);},
    (A,R,K)=>{tome(A,R,K,4,3,16,18,R.lt);A.part(g=>pEl(g,11,12,4.4,4.4),K.gem,O);A.det(g=>{g.fillStyle=K.gem[4];star5(g,11,12,2.4,1);g.fillStyle=R.gd[3];for(const[x,y]of[[5,4],[17,4],[5,19],[17,19]])g.fillRect(x,y,2,2);},1);},
    (A,R,K)=>{tome(A,R,K);A.part(g=>{g.fillRect(4,8,16,2.4);g.fillRect(4,15,16,2.4);},R.lt,F);A.part(g=>{g.fillRect(16,7,3,4);g.fillRect(16,14,3,4);},R.gd,F);},
    (A,R,K)=>{A.part(g=>rr(g,4,3,15,18,5),R.m,O);A.part(g=>g.fillRect(17,4,2,16),R.pp,F);A.det(g=>{g.fillStyle=R.m[4];pEl(g,11,11,3,3);g.fillStyle=R.m[1];g.beginPath();g.moveTo(11,14);g.lineTo(11,21);g.stroke();},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(5,22);g.lineTo(5,7);g.quadraticCurveTo(12,0,19,7);g.lineTo(19,22);g.closePath();g.fill();},R.st,O);A.det(g=>{g.fillStyle=R.st[1];for(let i=0;i<4;i++)g.fillRect(8,10+i*3,8-(i%2)*3,1);g.fillStyle=K.gem[3];g.fillRect(11,5,2,2);},1);},
  ];
  // ---------- lông vũ ----------
  const vane=(A,R,ramp,cp)=>A.part(g=>{g.beginPath();g.moveTo(cp[0],cp[1]);g.bezierCurveTo(cp[2],cp[3],cp[4],cp[5],cp[6],cp[7]);g.bezierCurveTo(cp[8],cp[9],cp[10],cp[11],cp[0],cp[1]);g.fill();},ramp||R.m,O);
  const quill=(A,x0,y0,x1,y1,col='#f4efe2')=>A.det(g=>{g.strokeStyle=col;ln(g,x0,y0,x1,y1,1);},0);
  IA.feather=[
    (A,R,K)=>{vane(A,R,null,[6,18,4,10,12,2,20,2,18,8,14,16]);quill(A,3,22,18,4);},
    (A,R,K)=>{vane(A,R,IR.gm[2],[8,18,4,8,14,2,20,4,20,10,14,18]);A.part(g=>pEl(g,15,8,3.4,3),K.gem,F);A.det(g=>{g.fillStyle='#1a1050';pEl(g,15,8,1.4,1.4);},1);quill(A,3,22,17,6);},
    (A,R,K)=>{vane(A,R,null,[4,18,2,10,8,3,12,2,12,8,8,16]);vane(A,R,R.pp,[10,20,10,12,18,4,22,6,20,12,14,18]);quill(A,4,22,11,3);quill(A,9,22,20,6);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(4,22);g.bezierCurveTo(4,8,18,2,20,10);g.bezierCurveTo(21,16,14,15,15,10);g.bezierCurveTo(12,12,10,16,4,22);g.fill();},R.m,O);A.part(g=>pEl(g,17,10,2,2),K.gem,F);},
    (A,R,K)=>{A.part(g=>{g.fillRect(3,11,18,2);},R.wd,F);for(const s of[-1,1])A.part(g=>pPo(g,[14,12,20,12,22,12+s*6,16,12+s*5]),R.m,O);A.part(g=>pPo(g,[2,12,6,9,6,15]),R.st,F);},
    (A,R,K)=>{vane(A,R,null,[10,16,8,8,14,2,18,2,18,8,14,14]);quill(A,8,18,17,4);A.part(g=>{rr(g,3,16,8,6,2);},R.st,O);A.det(g=>{g.fillStyle='#120a14';g.fillRect(4,16,6,2);},1);},
    (A,R,K)=>{vane(A,R,null,[6,18,3,10,12,2,20,2,18,10,14,16]);A.det(g=>{g.fillStyle=R.m[1];for(let i=0;i<5;i++)g.fillRect(7+i*2.4,13-i*2.4,4,1);},1);quill(A,3,22,18,4);},
    (A,R,K)=>{A.part(g=>{pEl(g,12,11,5,6);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;pEl(g,12+Math.cos(a)*5,11+Math.sin(a)*5,3,3);}},R.pp,{D:3,vg:.2,b:1.4});quill(A,12,15,12,22,R.pp[1]);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(13,13,9,-Math.PI*.9,Math.PI*.2);g.arc(11,11,5,Math.PI*.2,-Math.PI*.9,true);g.fill();},R.m,O);quill(A,3,21,8,15);},
    (A,R,K)=>{for(let i=0;i<5;i++)A.part(g=>{g.translate(12,20);g.rotate((i-2)*.42);pEl(g,0,-10,2.6,7);},i%2?K.gem:R.m,F);A.part(g=>pEl(g,12,20,3,2),R.gd,F);},
  ];
  // ---------- chuông ----------
  const bellBody=(A,R,x=12,y=4,w=7,h=14,ramp)=>A.part(g=>{g.beginPath();g.moveTo(x-w*.45,y+2);g.quadraticCurveTo(x,y-2,x+w*.45,y+2);g.lineTo(x+w*.7,y+h-3);g.lineTo(x+w,y+h);g.lineTo(x-w,y+h);g.lineTo(x-w*.7,y+h-3);g.closePath();g.fill();},ramp||R.m,O);
  IA.bell=[
    (A,R,K)=>{bellBody(A,R,12,4,8,15);A.part(g=>rr(g,9,1,6,3,1),R.m,F);A.det(g=>{g.fillStyle=R.m[1];g.fillRect(6,13,12,1);},1);},
    (A,R,K)=>{bellBody(A,R,12,10,6,11);A.part(g=>g.fillRect(11,1,2,9),R.wd,F);A.part(g=>pEl(g,12,22,1.6,1.4),K.gem,F);},
    (A,R,K)=>{A.part(g=>pEl(g,12,13,8,8),R.gd,{D:6,vg:.2,b:1.2,spec:1});A.det(g=>{g.fillStyle='#1a0e06';g.fillRect(5,13,14,1.4);pEl(g,12,17,1.6,1.6);g.fillRect(11.5,17,1,4);},1);A.part(g=>{g.strokeStyle='#fff';arc(g,12,4,2.4,Math.PI,0,1.4);},R.gd,F);},
    (A,R,K)=>{A.part(g=>g.fillRect(3,2,18,2),R.wd,F);for(let i=0;i<5;i++){const h=8+(i%3)*4;A.part(g=>{g.fillRect(4.4+i*3.6,4,1,2);rr(g,3.6+i*3.6,6,2.6,h,1);},i%2?R.m:K.gem,F);}},
    (A,R,K)=>{A.part(g=>pPo(g,[7,4,17,4,19,19,5,19]),R.m,O);A.part(g=>{g.strokeStyle='#fff';arc(g,12,4,3,Math.PI,0,1.6);},R.lt,F);A.part(g=>pEl(g,12,20,1.8,1.6),R.st,F);},
    (A,R,K)=>{bellBody(A,R,8,6,5,12);bellBody(A,R,16,8,5,12,R.gd);A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.4;g.beginPath();g.moveTo(8,5);g.quadraticCurveTo(12,0,16,7);g.stroke();},R.lt,F);},
    (A,R,K)=>{A.det(g=>{g.strokeStyle='#c8283a';ln(g,2,4,22,16,1.2);},0);for(let i=0;i<4;i++)A.part(g=>pEl(g,4+i*5.4,6+i*3.4,2.6,2.6),R.gd,{D:2,vg:0,b:1.4,spec:1});},
    (A,R,K)=>{A.part(g=>pEl(g,12,13,9,9),R.gd,{D:4,vg:.3,b:1.2,spec:1});A.det(g=>{g.strokeStyle=R.gd[1];arc(g,12,13,6,0,7,1);g.fillStyle=R.gd[1];pEl(g,12,13,2,2);},1);A.part(g=>g.fillRect(11,1,2,3),R.wd,F);},
    (A,R,K)=>{bellBody(A,R,12,5,7,14);A.part(g=>{pPo(g,[12,4,6,1,8,6]);pPo(g,[12,4,18,1,16,6]);},IR.gm[0],F);A.part(g=>{g.fillRect(9,19,2,4);g.fillRect(13,19,2,4);},IR.gm[0],F);},
    (A,R,K)=>{for(let i=0;i<5;i++)A.part(g=>{g.translate(12,18);g.rotate((i-2)*.5);pEl(g,0,-7,2.6,6);},R.pp,F);bellBody(A,R,12,10,5,10,K.gem);},
  ];
  // ---------- chìa khóa ----------
  const shaft=(A,R,x0=10,y0=12,x1=21,y1=12)=>A.part(g=>{g.strokeStyle='#fff';ln(g,x0,y0,x1,y1,2.2);},R.m,F);
  const bits=(A,R,pts)=>A.part(g=>{for(const[x,y,w,h]of pts)g.fillRect(x,y,w,h);},R.m,F);
  IA.key=[
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(7,12,5,0,7);g.fill();hole(g,()=>pEl(g,7,12,2.2,2.2));},R.m,O);shaft(A,R);bits(A,R,[[17,13,2,4],[20,13,2,3]]);},
    (A,R,K)=>{A.part(g=>{g.beginPath();for(let i=0;i<4;i++){const a=i/4*Math.PI*2;g.arc(6+Math.cos(a)*3,12+Math.sin(a)*3,2.6,0,7);}g.fill();hole(g,()=>pEl(g,6,12,1.6,1.6));},R.m,O);shaft(A,R);bits(A,R,[[16,13,2,5],[19,13,3,3]]);},
    (A,R,K)=>{A.part(g=>{star5(g,7,12,6,2.8);},R.m,O);A.part(g=>pEl(g,7,12,1.6,1.6),K.gem,F);shaft(A,R);bits(A,R,[[18,13,2,4]]);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(7,17);g.bezierCurveTo(0,12,3,5,7,9);g.bezierCurveTo(11,5,14,12,7,17);g.fill();},K.gem,O);shaft(A,R,10,12);bits(A,R,[[17,13,2,3],[20,13,2,4]]);},
    (A,R,K)=>{A.part(g=>{rr(g,2,8,8,8,2);},R.m,O);shaft(A,R);bits(A,R,[[16,13,2,4],[16,7,2,4],[20,13,2,3],[20,8,2,3]]);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(3,7);g.lineTo(11,7);g.lineTo(11,17);g.lineTo(3,17);g.closePath();g.fill();hole(g,()=>rr(g,5,10,4,4,1));},R.m,O);shaft(A,R,11,12,21,12);bits(A,R,[[15,13,1.6,3],[18,13,1.6,4],[21,11,1.6,4]]);},
    (A,R,K)=>{A.part(g=>pPo(g,[2,16,2,7,5,10,7,5,9,10,12,7,12,16]),R.gd,O);shaft(A,R,12,12);bits(A,R,[[18,13,2,4]]);A.part(g=>pEl(g,7,13,1.4,1.4),K.gem,F);},
    (A,R,K)=>{A.part(g=>{pEl(g,7,10,5,5);g.fillRect(4.5,13,5,4);},R.bn,O);A.det(g=>{g.fillStyle='#120a10';g.fillRect(4.6,9,2,2);g.fillRect(7.6,9,2,2);g.fillRect(5,15,1,2);g.fillRect(7,15,1,2);},1);shaft(A,R,11,12);bits(A,R,[[18,13,2,4]]);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,12,9,6,0,7,1.6);},R.st,F);for(let i=0;i<3;i++)A.part(g=>{g.translate(12,9);g.rotate(.6+i*.7);g.fillRect(-1,5,2,10);g.fillRect(1,12,2,2);},[R.m,R.gd,K.gem][i],F);},
    (A,R,K)=>{A.part(g=>pPo(g,[7,4,12,12,7,20,2,12]),K.gem,O);A.part(g=>{g.fillRect(11,11,11,2);g.fillRect(17,13,2,4);g.fillRect(20,13,2,3);},K.gem,F);},
  ];
  // ---------- đèn lồng ----------
  IA.lantern=[
    (A,R,K)=>{A.part(g=>g.fillRect(11,0,2,3),R.gd,F);A.part(g=>pEl(g,12,12,8,8.6),R.m,O);A.part(g=>{g.fillRect(7,3,10,2);g.fillRect(7,19,10,2);},R.gd,F);A.det(g=>{g.fillStyle=R.m[1];for(const x of[8,12,16])g.fillRect(x,5,1,14);},1);A.part(g=>g.fillRect(11.5,21,1,3),R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';arc(g,12,6,5,Math.PI,0,1.4);},R.st,F);A.part(g=>{rr(g,7,6,10,14,2);},R.st,O);A.part(g=>rr(g,8.5,8,7,10,1),IR.gm[3],{D:3,vg:0,b:1.6,spec:1});A.det(g=>{g.fillStyle='#fff';g.fillRect(11,11,2,4);},1);},
    (A,R,K)=>{A.part(g=>{pPo(g,[5,7,12,2,19,7]);g.fillRect(8,7,8,8);g.fillRect(10,15,4,5);g.fillRect(6,20,12,3);},R.st,O);A.det(g=>{g.fillStyle='#ffd27a';g.fillRect(10,9,4,4);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(11,15,8,4.4,0,0,7);g.fill();pPo(g,[17,14,23,10,22,13,18,16]);},R.gd,O);A.part(g=>{g.beginPath();g.moveTo(3,15);g.quadraticCurveTo(0,13,2,11);g.lineTo(5,14);g.fill();},R.gd,F);A.part(g=>{g.beginPath();g.moveTo(21,10);g.quadraticCurveTo(20,4,22,1);g.quadraticCurveTo(25,6,21,10);g.fill();},IR.gm[3],F);},
    (A,R,K)=>{A.part(g=>rr(g,8,8,8,14,1),R.pp,{D:2,vg:.2,b:1.3});A.part(g=>{g.beginPath();g.moveTo(12,2);g.quadraticCurveTo(15,6,12,8);g.quadraticCurveTo(9,6,12,2);g.fill();},IR.gm[3],F);A.part(g=>rr(g,5,20,14,3,1),R.gd,F);},
    (A,R,K)=>{A.part(g=>{pPo(g,[6,4,18,4,16,2,8,2]);g.fillRect(7,20,10,2);},R.wd,F);A.part(g=>g.fillRect(7,4,10,16),R.m,O);A.det(g=>{g.fillStyle=R.wd[2];g.fillRect(7,11.5,10,1);g.fillRect(11.5,4,1,16);g.fillStyle=R.m[4];g.fillRect(8,5,3,3);},1);},
    (A,R,K)=>{A.part(g=>g.fillRect(11,0,2,4),R.gd,F);A.part(g=>star5(g,12,13,10,5),R.m,O);A.part(g=>pEl(g,12,13,2.4,2.4),IR.gm[3],F);},
    (A,R,K)=>{for(let i=0;i<5;i++)A.part(g=>{g.translate(12,18);g.rotate((i-2)*.45);pEl(g,0,-6,3,7);},i%2?R.m:R.pp,F);A.part(g=>pEl(g,12,18,7,2.4),IR.gm[2],O);A.det(g=>{g.fillStyle='#fff6b0';g.fillRect(11.4,4,1.2,4);},0);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(6,2);g.lineTo(18,2);g.lineTo(16,18);g.lineTo(8,18);g.closePath();g.fill();},R.m,O);A.part(g=>{g.beginPath();g.moveTo(12,23);g.quadraticCurveTo(15,20,12,17);g.quadraticCurveTo(9,20,12,23);g.fill();},IR.gm[3],F);A.det(g=>{g.fillStyle=R.m[4];g.fillRect(9,4,2,8);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(12,12,6,9,0,0,7);g.fill();},R.pp,O);A.part(g=>{g.fillRect(6,2,12,2);g.fillRect(6,20,12,2);},R.wd,F);A.det(g=>{g.fillStyle=K.gem[2];star5(g,12,12,3.2,1.4);},1);},
  ];
  // ---------- nấm ----------
  const stem=(A,x=12,y0=11,y1=22,w=4)=>A.part(g=>{rr(g,x-w/2,y0,w,y1-y0,1.6);},IR.pp,{D:2,vg:.2,b:1.3});
  IA.mushroom=[
    (A,R,K)=>{stem(A);A.part(g=>{g.beginPath();g.arc(12,12,9,Math.PI,0);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle='#fff';for(const[x,y,r]of[[8,8,1.6],[14,6,1.4],[16,10,1.2],[11,10,1]])pEl(g,x,y,r,r);},1);},
    (A,R,K)=>{stem(A,12,8,22,2.6);A.part(g=>{g.beginPath();g.moveTo(6,10);g.quadraticCurveTo(12,-4,18,10);g.closePath();g.fill();},R.m,O);},
    (A,R,K)=>{for(const[x,h,s]of[[7,12,.7],[12,8,1],[17,13,.6]]){stem(A,x,h+3,22,2.6*s);A.part(g=>{g.beginPath();g.arc(x,h+4,6*s,Math.PI,0);g.closePath();g.fill();},R.m,O);}},
    (A,R,K)=>{A.part(g=>g.fillRect(3,2,3,20),IR.wd,F);for(const y of[6,12,18])A.part(g=>{g.beginPath();g.ellipse(6,y,10-(y/8),3,0,-Math.PI/2,Math.PI/2);g.fill();},R.m,O);},
    (A,R,K)=>{A.part(g=>pEl(g,12,15,8,7),R.m,{D:6,vg:.3,b:1.2,spec:1});A.det(g=>{g.fillStyle=R.m[1];for(const[x,y]of[[9,13],[14,12],[12,17],[16,16]])g.fillRect(x,y,1,1);},1);},
    (A,R,K)=>{stem(A,12,13,22,3);A.part(g=>{g.beginPath();g.moveTo(12,1);g.quadraticCurveTo(18,6,16,14);g.lineTo(8,14);g.quadraticCurveTo(6,6,12,1);g.fill();},R.m,O);A.det(g=>{g.fillStyle=R.m[1];for(let y=4;y<14;y+=3)for(let x=8;x<17;x+=3)g.fillRect(x+(y%2),y,1,1);},1);},
    (A,R,K)=>{stem(A,12,12,22,3);A.part(g=>{g.beginPath();g.ellipse(12,11,10,3.4,0,0,7);g.fill();},R.m,O);A.det(g=>{g.fillStyle=R.m[1];for(let i=0;i<6;i++)g.fillRect(4+i*3,12,1,2);},1);},
    (A,R,K)=>{for(const[x,y]of[[8,16],[16,18]]){stem(A,x,y-2,y+5,2);A.part(g=>{g.beginPath();g.arc(x,y-1,4,Math.PI,0);g.closePath();g.fill();},R.m,O);}A.part(g=>star5(g,13,6,3,1.4),K.gem,F);},
    (A,R,K)=>{stem(A,12,10,22,3);A.part(g=>{g.beginPath();g.moveTo(4,11);g.quadraticCurveTo(6,2,12,2);g.quadraticCurveTo(22,3,20,11);g.quadraticCurveTo(16,8,12,11);g.quadraticCurveTo(8,8,4,11);g.fill();},R.m,O);},
    (A,R,K)=>{stem(A,12,10,22,3.4);A.part(g=>{g.beginPath();g.arc(12,11,9,Math.PI,0);g.closePath();g.fill();},K.gem,{D:4,vg:.2,b:1.5,spec:1});A.part(g=>{g.beginPath();g.ellipse(12,15,4.6,1.6,0,0,7);g.fill();},IR.pp,F);A.det(g=>{g.fillStyle='#fff';for(const[x,y]of[[8,8],[15,7],[12,5]])g.fillRect(x,y,2,1);},1);},
  ];
  // ---------- đào tiên & quả thần ----------
  const leaf=(A,x,y,r=.5,s=1)=>A.part(g=>{g.translate(x,y);g.rotate(r);pEl(g,3*s,0,3.6*s,1.8*s);},IR.gm[2],F);
  IA.peach=[
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,6);g.bezierCurveTo(22,6,22,22,12,22);g.bezierCurveTo(2,22,2,6,12,6);g.fill();},R.m,{D:7,vg:.3,b:1.2,spec:1});A.det(g=>{g.strokeStyle=R.m[1];g.beginPath();g.moveTo(12,7);g.quadraticCurveTo(9,14,12,21);g.stroke();},1);leaf(A,12,5,-.4);},
    (A,R,K)=>{for(const x of[8,16])A.part(g=>pEl(g,x,14,6,6.4),R.m,{D:5,vg:.3,b:1.2,spec:1});leaf(A,11,6,-.6);leaf(A,13,6,-2.6);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.6;g.beginPath();g.moveTo(2,4);g.quadraticCurveTo(12,2,20,6);g.stroke();},IR.wd,F);for(const[x,y]of[[8,13],[16,15]])A.part(g=>pEl(g,x,y,5,5.4),R.m,{D:4,vg:.3,b:1.2,spec:1});leaf(A,4,4,.5);leaf(A,14,4,.2);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.arc(12,13,9,0,Math.PI);g.closePath();g.fill();},R.m,O);A.part(g=>{g.beginPath();g.ellipse(12,13,9,3,0,0,7);g.fill();},IR.gm[3],{D:2,vg:0,b:1.3});A.part(g=>pEl(g,12,13,2.6,1.4),IR.wd,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,4);g.bezierCurveTo(22,8,22,20,12,20);g.bezierCurveTo(2,20,2,8,12,4);g.fill();},R.pp,{D:6,vg:.2,b:1.35,spec:1});A.det(g=>{g.fillStyle=R.m[3];pEl(g,12,6,3,2);},1);A.part(g=>rr(g,4,20,16,3,1),R.wd,F);},
    (A,R,K)=>{A.part(g=>{g.strokeStyle='#fff';g.lineWidth=1.2;g.beginPath();g.moveTo(12,2);g.quadraticCurveTo(9,8,7,12);g.moveTo(12,2);g.quadraticCurveTo(15,8,17,13);g.stroke();},IR.wd,F);for(const[x,y]of[[7,16],[17,17]])A.part(g=>pEl(g,x,y,4.4,4.4),R.m,{D:4,vg:.2,b:1.2,spec:1});leaf(A,12,2,-.2);},
    (A,R,K)=>{A.part(g=>pEl(g,12,13,9,8.6),R.m,{D:7,vg:.3,b:1.15,spec:1});A.part(g=>pPo(g,[9,5,10,2,12,4,14,2,15,5]),R.gd,F);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(12,14,9,7.4,0,0,7);g.fill();},R.m,{D:6,vg:.3,b:1.2,spec:1});A.part(g=>{for(let i=0;i<4;i++){g.save();g.translate(12,8);g.rotate(i*Math.PI/2+.4);pEl(g,3,0,3,1.4);g.restore();}},IR.gm[2],F);},
    (A,R,K)=>{for(const[x,y]of[[9,8],[15,8],[6,13],[12,13],[18,13],[9,18],[15,18]])A.part(g=>pEl(g,x,y,3.2,3.2),R.m,{D:3,vg:.1,b:1.2,spec:1});},
    (A,R,K)=>{A.part(g=>star5(g,12,13,10,5.4,.15),R.m,O);A.det(g=>{g.strokeStyle=R.m[1];for(let i=0;i<5;i++){const a=-Math.PI/2+.15+i*Math.PI*2/5;ln(g,12,13,12+Math.cos(a)*6,13+Math.sin(a)*6,.8);}},1);},
  ];
  // ---------- mặt nạ ----------
  IA.mask=[
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>pPo(g,[12+s*5,6,12+s*8,0,12+s*8,7]),R.bn,F);A.part(g=>{g.beginPath();g.ellipse(12,13,8,9,0,0,7);g.fill();},R.m,O);A.det(g=>{g.fillStyle='#120a10';pPo(g,[6,10,10,12,6,13]);pPo(g,[18,10,14,12,18,13]);g.fillRect(8,17,8,2);g.fillStyle='#f4efe2';for(let i=0;i<4;i++)g.fillRect(8+i*2,17,1,1);g.fillRect(8,18,1,2);g.fillRect(15,18,1,2);},1);},
    (A,R,K)=>{for(const s of[-1,1])A.part(g=>pPo(g,[12+s*3,6,12+s*9,0,12+s*9,9]),R.pp,F);A.part(g=>pPo(g,[4,8,20,8,18,16,12,22,6,16]),R.pp,O);A.det(g=>{g.fillStyle='#c8283a';pPo(g,[6,10,10,12,7,13]);pPo(g,[18,10,14,12,17,13]);g.fillRect(11,20,2,1);g.fillStyle='#120a10';g.fillRect(7,11,2,1);g.fillRect(15,11,2,1);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(12,12,8,10,0,0,7);g.fill();},R.pp,O);A.det(g=>{g.strokeStyle='#120a10';g.lineWidth=1;g.beginPath();g.arc(8.5,11,2,Math.PI*1.1,Math.PI*1.9);g.stroke();g.beginPath();g.arc(15.5,11,2,Math.PI*1.1,Math.PI*1.9);g.stroke();g.fillStyle='#c8283a';g.beginPath();g.arc(12,16,3,0,Math.PI);g.fill();g.fillStyle='#ff9aa8';pEl(g,7,15,1.4,1);pEl(g,17,15,1.4,1);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(12,12,9,10,0,0,7);g.fill();},R.pp,O);A.det(g=>{g.fillStyle=R.m[2];g.beginPath();g.moveTo(12,2);g.lineTo(9,10);g.lineTo(12,13);g.lineTo(15,10);g.closePath();g.fill();g.fillRect(4,9,5,4);g.fillRect(15,9,5,4);g.fillStyle='#120a10';g.fillRect(6,10,3,2);g.fillRect(15,10,3,2);g.fillRect(10,17,4,1);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(2,10);g.quadraticCurveTo(12,4,22,10);g.quadraticCurveTo(20,16,14,14);g.lineTo(12,12);g.lineTo(10,14);g.quadraticCurveTo(4,16,2,10);g.fill();},R.m,O);A.det(g=>{hole(g,()=>{pEl(g,7,10.4,2.4,1.6);pEl(g,17,10.4,2.4,1.6);});},1);A.part(g=>{g.strokeStyle='#fff';ln(g,22,10,23,20,1);},R.gd,F);},
    (A,R,K)=>{A.part(g=>{pEl(g,12,10,8,8);g.fillRect(7,14,10,7);},R.bn,O);A.det(g=>{g.fillStyle='#120a10';pEl(g,8.6,10,2.4,2.8);pEl(g,15.4,10,2.4,2.8);pPo(g,[12,14,11,16,13,16]);for(let i=0;i<4;i++)g.fillRect(8+i*2.6,18,1,3);g.fillStyle=K.gem[3];g.fillRect(8,10,1,1);g.fillRect(15,10,1,1);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.moveTo(12,12);g.quadraticCurveTo(6,22,2,23);g.quadraticCurveTo(10,18,10,12);g.fill();},R.lt,O);A.part(g=>{g.beginPath();g.ellipse(14,9,7,7,0,0,7);g.fill();},R.lt,O);A.part(g=>{pEl(g,11,8,2.4,2.4);pEl(g,17,8,2.4,2.4);},IR.st.map(c=>mixH(c,'#bff2ff',.3)),{D:1.4,vg:0,b:1.6,spec:1});},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(14,11,8,9,0,0,7);g.fill();},R.m,O);A.part(g=>{g.beginPath();g.moveTo(9,12);g.lineTo(0,15);g.lineTo(9,15);g.closePath();g.fill();},R.m,O);A.det(g=>{g.fillStyle='#120a10';pPo(g,[10,7,14,9,10,10]);g.fillRect(16,8,3,1);g.fillStyle=R.gd[3];g.fillRect(9,4,10,1.4);},1);},
    (A,R,K)=>{A.part(g=>pPo(g,[12,1,20,6,19,16,12,23,5,16,4,6]),R.wd,O);A.det(g=>{g.fillStyle='#f4efe2';pPo(g,[6,9,10,9,10,12]);pPo(g,[18,9,14,9,14,12]);g.fillStyle=K.gem[2];g.fillRect(11,3,2,6);g.fillRect(7,15,10,1.4);g.fillRect(9,18,6,1.4);},1);},
    (A,R,K)=>{A.part(g=>{g.beginPath();g.ellipse(9,10,6.6,7.4,-.2,0,7);g.fill();},R.pp,O);A.part(g=>{g.beginPath();g.ellipse(15,14,6.6,7.4,.2,0,7);g.fill();},K.gem,O);A.det(g=>{g.fillStyle='#120a10';g.fillRect(6,8,2,1);g.fillRect(10,8,2,1);g.beginPath();g.arc(9,12,2.2,0,Math.PI);g.fill();g.fillRect(12,13,2,1);g.fillRect(16,13,2,1);g.beginPath();g.arc(15,18,2.2,Math.PI,0);g.fill();},1);},
  ];
})();
// ====== Icon trang bị pixel 16×16 ======
const ICON_SHAPE={
  axe(P,E,L,p){P(7,2,2,13,p[2]);L([8,2,15,1,15,9,8,7],p[0]);L([9,3,14,2,14,5,9,5],'#ffffff');P(7,14,2,2,p[1]);},
  spear(P,E,L,p,g){g.strokeStyle=p[2];g.lineWidth=1.8;g.beginPath();g.moveTo(2,15);g.lineTo(12,4);g.stroke();L([11,1,15,0,14,5,10,5],p[0]);P(9,5,3,2,p[1]);P(12,1,1,2,'#ffffff');},
  hammer(P,E,L,p){P(7,6,2,10,p[2]);P(3,1,10,6,p[0]);P(3,1,10,1,'#ffffff');P(2,3,1,3,p[1]);P(13,3,1,3,p[1]);P(7,14,2,2,p[1]);},
  staff(P,E,L,p){P(7,5,2,11,p[2]);E(8,4,3.6,3.6,p[0]);E(8,4,2,2,p[1]);P(6,7,4,1,p[1]);P(7,2,1,1,'#ffffff');},
  wand(P,E,L,p){L([2,14,3,15,11,7,10,6],p[2]);L([11,1,12,4,15,5,12,6,11,9,10,6,7,5,10,4],p[0]);P(11,4,1,1,'#ffffff');},
  fan(P,E,L,p,g){L([8,14,1,5,3,2,8,1,13,2,15,5],p[0]);g.strokeStyle=p[2];g.lineWidth=.7;for(let i=0;i<5;i++){g.beginPath();g.moveTo(8,14);g.lineTo(2+i*3,2.5);g.stroke();}P(7,13,2,3,p[1]);},
  helmet(P,E,L,p){E(8,8,6.5,6,p[0]);P(2,8,13,6,p[0]);P(4,9,9,2,p[2]);P(7,1,2,4,p[1]);P(4,4,2,1,'#ffffff');P(2,13,13,1,p[1]);},
  gloves(P,E,L,p){L([3,4,11,4,12,14,4,14],p[0]);P(3,1,2,4,p[0]);P(5,0,2,4,p[0]);P(7,0,2,4,p[0]);P(9,1,2,4,p[0]);L([11,6,14,4,15,6,12,9],p[0]);P(3,12,9,3,p[1]);P(5,6,1,4,'#ffffff');},
  scroll(P,E,L,p){P(3,3,10,11,p[1]);E(3,8.5,2,6,p[0]);E(13,8.5,2,6,p[0]);P(5,5,6,1,p[2]);P(5,8,6,1,p[2]);P(5,11,4,1,p[2]);},
  book(P,E,L,p){P(2,2,12,13,p[0]);P(2,2,2,13,p[2]);P(12,3,2,11,'#fff6e0');P(6,5,5,4,p[1]);P(7,6,3,2,p[2]);P(5,12,6,1,p[1]);},
  key(P,E,L,p,g){E(4.5,5,3.6,3.6,p[0]);g.globalCompositeOperation='destination-out';E(4.5,5,1.5,1.5,'#000');g.globalCompositeOperation='source-over';L([6,7,8,6,15,13,13,15],p[0]);P(11,12,2,3,p[0]);P(13,10,2,2,p[0]);P(3,3,1,1,'#ffffff');},
  lantern(P,E,L,p){P(7,0,2,2,p[2]);P(5,2,6,1,p[2]);E(8,8.5,5.5,6,p[0]);P(5,14,6,1,p[2]);for(const x of[5,8,11])P(x,4,1,9,tint(p[0],-.25));E(8,8.5,2,2.5,p[1]);P(8,15,1,1,p[1]);},
  mushroom(P,E,L,p){P(6,8,4,7,'#fff0e0');E(8,7,7,5,p[0]);P(1,7,15,2,p[0]);E(5,5,1.6,1.4,p[1]);E(11,4,1.6,1.4,p[1]);E(9,7,1.2,1,p[1]);P(6,14,4,1,'#e0c8b0');},
  peach(P,E,L,p){E(8,9.5,6,5.5,p[0]);E(9,9,3,3,p[1]);L([8,4,6,1,9,0,12,2],'#4aa85a');P(8,3,1,4,'#6a3a1a');P(4,8,1,2,'#ffffff');},
  sword(P,E,L,p){L([13,1,15,3,7,11,5,9],p[0]);L([13,1,14,2,6,10,5,9],'#ffffff');L([2,10,4,8,8,12,6,14],p[1]);L([1,14,3,12,4,13,2,15],p[2]);P(0,14,2,2,p[1]);},
  dagger2(P,E,L,p){L([13,2,15,4,9,10,7,8],p[0]);L([3,2,1,4,7,10,9,8],tint(p[0],-.15));L([5,9,7,7,10,10,8,12],p[1]);L([11,9,9,7,6,10,8,12],p[1]);P(3,12,3,3,p[2]);P(10,12,3,3,p[2]);},
  bow(P,E,L,p,g){g.strokeStyle=p[1];g.lineWidth=2;g.beginPath();g.arc(3,8,7,-1.25,1.25);g.stroke();g.strokeStyle='#ffffff';g.lineWidth=.8;g.beginPath();g.moveTo(5.2,1.3);g.lineTo(5.2,14.7);g.stroke();L([3,7,14,7,14,9,3,9],p[0]);L([14,6,16,8,14,10],p[2]);P(2,6,2,4,p[2]);},
  feather(P,E,L,p,g){L([14,1,15,3,7,12,3,13,4,9],p[0]);L([13,3,14,4,7,11,5,10],p[1]);g.strokeStyle=p[2];g.lineWidth=1;g.beginPath();g.moveTo(2,15);g.lineTo(14,2);g.stroke();},
  shield(P,E,L,p){L([1,2,15,2,15,8,8,15,1,8],p[2]);L([2,3,14,3,14,8,8,14,2,8],p[0]);E(8,7.5,2.6,2.6,p[1]);P(3,4,3,1,'#ffffff');P(3,5,1,2,'#ffffff');},
  gem(P,E,L,p){L([5,2,11,2,15,6,8,15,1,6],p[0]);L([5,2,8,6,11,2],p[1]);L([1,6,8,6,8,15],p[2]);P(4,4,2,1,'#ffffff');},
  ring(P,E,L,p,g){E(8,10.5,5.5,4.5,p[0]);g.globalCompositeOperation='destination-out';E(8,10.5,3.2,2.4,'#000');g.globalCompositeOperation='source-over';P(4,13,3,1,p[2]);E(8,4.5,3.2,3.2,p[1]);P(7,3,1,1,'#ffffff');},
  potion(P,E,L,p){P(6,1,4,2,'#8a5a2a');P(6,3,4,3,'#dfe8f0');E(8,10.5,6,5,'#dfe8f0');E(8,11.2,5,3.9,p[0]);P(5,10,2,1,p[1]);P(9,12,1,1,p[1]);P(4,8,1,2,'#ffffff');},
  boots(P,E,L,p){L([4,1,10,1,10,9,15,11,15,15,4,15],p[0]);P(4,1,6,3,p[1]);P(4,14,11,1,p[2]);P(5,5,1,4,'#ffffff');},
  armor(P,E,L,p){L([1,3,5,2,8,4,11,2,15,3,13,15,3,15],p[0]);P(8,4,1,11,p[2]);P(1,3,3,2,p[1]);P(12,3,3,2,p[1]);P(4,6,2,2,'#ffffff');},
  wings(P,E,L,p){L([8,12,1,2,1,9,5,14],p[0]);L([8,12,15,2,15,9,11,14],p[0]);L([7,11,3,5,3,9],p[1]);L([9,11,13,5,13,9],p[1]);P(7,11,2,3,p[2]);},
  bell(P,E,L,p){L([3,12,4,5,8,1,12,5,13,12],p[0]);P(2,12,12,2,p[2]);E(8,14.5,1.6,1.4,p[1]);P(6,4,1,5,'#ffffff');P(4,9,8,1,p[1]);},
  orb(P,E,L,p){E(8,8,6.5,6.5,p[1]);E(8,8,5,5,tint(p[1],.2));L([9,2,6,8,9,8,6,14,11,7,8,7,11,2],p[0]);P(4,4,2,1,'#ffffff');},
  lotus(P,E,L,p){E(3,10,2,3.6,p[0],-1.1);E(13,10,2,3.6,p[0],1.1);E(5,8.5,2.4,4.5,p[0],-.55);E(11,8.5,2.4,4.5,p[0],.55);E(8,7.5,2.6,5.5,tint(p[0],.2));E(8,13,6.5,1.8,p[2]);P(7,8,2,2,p[1]);},
  mask(P,E,L,p){E(8,8.5,6.5,6.8,p[0]);P(3,7,4,2,p[2]);P(9,7,4,2,p[2]);L([5,2,8,0,11,2,8,5],p[1]);P(6,12,4,1,p[2]);P(4,5,2,1,'#ffffff');},
  chest(P,E,L,p){E(8,11.5,6.5,4.5,p[1]);P(1,7,14,2,p[2]);E(5,5.5,2.3,1.6,p[0]);E(11,5,2.3,1.6,p[0]);E(8,3.5,2.3,1.6,p[0]);E(8,6,2.3,1.6,tint(p[0],-.15));P(4,10,2,2,'#ffffff');},
  crown(P,E,L,p){L([1,14,1,4,5,9,8,2,11,9,15,4,15,14],p[0]);P(1,11,15,3,p[2]);P(7,11,2,2,p[1]);P(3,11,2,2,'#3ab8d6');P(11,11,2,2,'#3ab8d6');P(8,3,1,1,'#ffffff');},
  amulet(P,E,L,p,g){g.strokeStyle=p[2];g.lineWidth=1.2;g.beginPath();g.arc(8,4,6,Math.PI*.05,Math.PI*.95,true);g.stroke();E(8,10.5,4.5,4.8,p[0]);E(8,10.5,3,1.8,'#ffffff');P(7,9.5,2,2,p[1]);},
  crystal(P,E,L,p){L([8,0,13,5,11,15,5,15,3,5],p[0]);L([8,0,8,15,5,15,3,5],p[1]);P(6,4,1,5,'#ffffff');},
};
const ICC={};
const MAT_DECO=[P=>{P(1,13,2,2,'#c98a4a');P(13,1,1,1,'#ffe0b0');},P=>{P(2,13,3,1,'#ffffff');P(13,2,1,1,'#ffffff');},P=>{P(12,12,2,2,'#5ae0a0');P(12,12,1,1,'#ffffff');},P=>{P(3,14,1,2,'#c8283a');P(13,10,1,2,'#c8283a');},P=>{P(13,0,1,3,'#ffffff');P(12,1,3,1,'#ffffff');P(1,13,1,1,'#bff2ff');},
  P=>{P(0,12,2,3,'#ffb04a');P(1,10,1,2,'#ffe27a');P(14,13,1,2,'#ff7a2a');},P=>{P(13,12,2,2,'#2a1050');P(14,11,1,1,'#e0d0ff');P(0,13,1,1,'#9a6aff');},P=>{P(13,13,2,2,'#ffd23f');P(14,12,1,1,'#ffffff');P(0,12,1,2,'#fff6c4');},P=>{P(11,13,4,1,'#ffffff');P(12,12,2,1,'#e6fbff');P(0,13,2,1,'#5ac8ff');},P=>{P(1,12,2,2,'#5ae0c8');P(0,11,1,1,'#d8fff6');P(14,12,1,2,'#5ae0c8');}];
function itemIcon(id){const it=IT(id),v=it.star?5+it.li:it.mi,ck=it.si+'_'+v;let c=ICC[ck];if(c)return c;
  const A=PXA(24,24),gi=(it.si*3+v*2)%5,R=Object.assign({m:rampOf(it.pal)},IR),K={gem:it.star?rampOf([it.pal[1],'#ffffff',it.pal[0]]).map((c,i)=>i<2?mixH(c,it.pal[2],.3):c):IR.gm[gi],i:gi};
  try{IA[it.shape][v](A,R,K);}catch(e){console.error('item art',it.shape,v,e);}
  if(it.star)A.det(g=>{g.fillStyle='#ffffff';g.fillRect(1,2,3,1);g.fillRect(2,1,1,3);g.fillRect(21,20,1,1);},0);
  return ICC[ck]=A.finish(it.star?mixH(it.pal[2],'#000000',.55):'#160c18');}
function drawItem(c,id,x,y,s){const it=IT(id),img=itemIcon(id),prev=SHADE;SHADE=false;c.imageSmoothingEnabled=false;
  if(it.star){const g=c.createRadialGradient(x,y,1,x,y,s*.62);g.addColorStop(0,it.glow);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-s/2,y-s/2,s,s);}
  c.drawImage(img,x-s/2,y-s/2,s,s);if(it.star&&s>=20)star(c,x+s*.38,y-s*.38,s*.13,'#ffd23f');SHADE=prev;}
// ====== Icon hiệu ứng xấu trên đầu quái ======
const DEBUFF_SHAPE={
  burn(P,E,L){L([5,0,9,6,8,10,2,10,1,6,3,4,4,6],'#ff7a2a');L([5,4,7,7,6,10,4,10,3,7],'#ffe27a');},
  bleed(P,E,L){L([5,0,8,5,2,5],'#e2283a');E(5,6.5,3.2,3.2,'#e2283a');P(3,5,1,2,'#ff9aa8');},
  poison(P,E,L){E(5,5.5,4.2,4,'#7be04a');P(3,4,1,2,'#1a3a0a');P(6,4,1,2,'#1a3a0a');P(4,7,2,1,'#1a3a0a');P(3,2,1,1,'#d8ff9a');},
  slow(P,E,L){P(0,4,10,2,'#9fe6ff');P(4,0,2,10,'#9fe6ff');P(1,1,2,2,'#e6fbff');P(7,7,2,2,'#e6fbff');P(7,1,2,2,'#e6fbff');P(1,7,2,2,'#e6fbff');},
  freeze(P,E,L){P(1,1,8,8,'#bff2ff');P(2,2,3,2,'#ffffff');P(6,6,2,2,'#7fd4f0');},
  stun(P,E,L){L([5,0,6,3.5,10,4,7,6,8,10,5,8,2,10,3,6,0,4,4,3.5],'#ffd23f');},
};
const DBC={};
function debuffIcon(k){let v=DBC[k];if(v)return v;const o=document.createElement('canvas');o.width=12;o.height=12;const g=o.getContext('2d');g.translate(1,1);
  const P=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);},E=(x,y,rx,ry,col)=>{g.fillStyle=col;g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();},L=(pts,col)=>{g.fillStyle=col;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();};
  DEBUFF_SHAPE[k](P,E,L);return DBC[k]=pixelize(o);}

// ====== Âm thanh: nhạc nền & hiệu ứng tổng hợp bằng Web Audio (không cần file) ======
const AU={ctx:null,mode:2,song:null,songKey:null,step:0,next:0,timer:null,last:{},voices:0};
try{const v=localStorage.getItem('linhthu-audio');if(v!==null&&['0','1','2'].includes(v))AU.mode=+v;}catch(e){}
function auInit(){
  if(!AU.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=AU.ctx=new C();
    AU.master=c.createGain();AU.master.gain.value=.85;const comp=c.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;AU.master.connect(comp);comp.connect(c.destination);
    AU.mus=c.createGain();AU.mus.connect(AU.master);AU.sfx=c.createGain();AU.sfx.connect(AU.master);
    AU.dly=c.createDelay(1);AU.dly.delayTime.value=.27;const fb=c.createGain();fb.gain.value=.32;const dl=c.createGain();dl.gain.value=.35;AU.dly.connect(fb);fb.connect(AU.dly);AU.dly.connect(dl);dl.connect(AU.mus);
    const n=c.sampleRate,buf=c.createBuffer(1,n,n),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;AU.noise=buf;auApply();
    AU.timer=setInterval(auTick,25);}
  if(AU.ctx.state==='suspended')AU.ctx.resume();
}
function auApply(){if(AU.ctx){const t=AU.ctx.currentTime;AU.mus.gain.setTargetAtTime(AU.mode===2?.34:0,t,.15);AU.sfx.gain.setTargetAtTime(AU.mode>=1?.6:0,t,.05);}
  for(const el of document.querySelectorAll('.snd-btn')){el.dataset.m=AU.mode;const s=el.querySelector('span');if(s)s.textContent=['Tắt tiếng','Hiệu ứng','Âm thanh'][AU.mode];el.title=['Âm thanh: tắt (M)','Chỉ hiệu ứng (M)','Nhạc + hiệu ứng (M)'][AU.mode];}}
function auCycle(){auInit();AU.mode=(AU.mode+2)%3;try{localStorage.setItem('linhthu-audio',AU.mode);}catch(e){}auApply();}
['pointerdown','keydown'].forEach(ev=>window.addEventListener(ev,()=>auInit(),{passive:true}));
window.addEventListener('keydown',e=>{if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))auCycle();});
const mtof=m=>440*Math.pow(2,(m-69)/12);
// ---- nhạc cụ ----
function tone(t,f,dur,o={}){const c=AU.ctx,g=c.createGain(),os=c.createOscillator();os.type=o.type||'sine';os.frequency.setValueAtTime(f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+(o.glide||dur));if(o.det)os.detune.value=o.det;
  if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=o.vib;lg.gain.value=f*.012;l.connect(lg);lg.connect(os.frequency);l.start(t);l.stop(t+dur+.1);}
  const v=o.vol??.2,a=o.a??.005;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
  let node=os;if(o.lp){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;fl.Q.value=o.q||1;os.connect(fl);node=fl;}node.connect(g);g.connect(o.bus||AU.sfx);if(o.echo)g.connect(AU.dly);os.start(t);os.stop(t+dur+.05);}
function noise(t,dur,o={}){const c=AU.ctx,s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=AU.noise;f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f||1200,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+dur);f.Q.value=o.q||1;
  const v=o.vol??.2;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.003));g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(o.bus||AU.sfx);s.start(t,Math.random()*.5);s.stop(t+dur+.05);}
const DR={k:(t,b)=>{tone(t,150,.28,{to:42,glide:.18,vol:.5,bus:b});},s:(t,b)=>{noise(t,.16,{f:1800,q:.7,vol:.22,bus:b});tone(t,190,.1,{vol:.12,bus:b,type:'triangle'});},h:(t,b)=>noise(t,.04,{ft:'highpass',f:7000,vol:.07,bus:b}),
  o:(t,b)=>noise(t,.18,{ft:'highpass',f:6000,vol:.06,bus:b}),T:(t,b)=>{tone(t,95,.45,{to:60,glide:.3,vol:.42,bus:b});noise(t,.08,{f:400,vol:.1,bus:b});},t:(t,b)=>tone(t,180,.18,{to:120,vol:.18,bus:b}),
  c:(t,b)=>{tone(t,2200,.05,{type:'square',vol:.03,bus:b});},x:(t,b)=>noise(t,.5,{ft:'highpass',f:3500,vol:.09,bus:b})};
const INST={
  pluck:(t,f,d,b)=>{tone(t,f,Math.min(.9,d*1.6),{type:'triangle',vol:.16,bus:b,echo:1});tone(t,f*2,.12,{vol:.05,bus:b});},
  flute:(t,f,d,b)=>tone(t,f,d*1.05,{vol:.11,a:.06,vib:5.5,bus:b,echo:1}),
  sq:(t,f,d,b)=>tone(t,f,d*.9,{type:'square',vol:.06,lp:2400,bus:b,echo:1}),
  saw:(t,f,d,b)=>{tone(t,f,d*.95,{type:'sawtooth',vol:.06,lp:1800,bus:b});tone(t,f,d*.95,{type:'sawtooth',vol:.05,det:12,lp:1800,bus:b});},
  bell:(t,f,d,b)=>{tone(t,f,1.2,{vol:.1,bus:b,echo:1});tone(t,f*2.76,.5,{vol:.03,bus:b});},
  glass:(t,f,d,b)=>{tone(t,f,1,{vol:.09,a:.02,bus:b,echo:1});tone(t,f*1.5,.6,{vol:.03,bus:b,echo:1});},
  bass:(t,f,d,b)=>tone(t,f,d*.9,{type:'triangle',vol:.24,bus:b}),
  sbass:(t,f,d,b)=>tone(t,f,d*.8,{type:'sawtooth',vol:.1,lp:700,q:4,bus:b}),
  pad:(t,f,d,b)=>{tone(t,f,d,{vol:.045,a:.4,bus:b});tone(t,f*1.5,d,{vol:.03,a:.5,bus:b});},
};
// ---- bài nhạc: 32 nhịp (móc đơn), giai điệu theo bậc thang âm, nhiều đoạn luân phiên ----
const PENT=[0,3,5,7,10,12,15,17,19,22,24],MINH=[0,2,3,5,7,8,11,12,14,15,17,19],LYD=[0,2,4,6,7,9,11,12,14,16,18,19];
const SONGS={
  menu:{bpm:84,root:52,sc:PENT,lead:'flute',leads:[[4,-1,-1,5,4,-1,3,-1,2,-1,-1,-1,-1,-1,-1,-1,3,-1,-1,4,3,-1,2,-1,0,-1,-1,-1,-1,-1,-1,-1],[5,-1,6,-1,7,-1,-1,6,5,-1,4,-1,3,-1,-1,-1,4,-1,3,-1,2,-1,-1,1,0,-1,-1,-1,-1,-1,-1,-1]],
    bass:[0,0,-5,-5],pad:1,drums:['T...............','T.......t.......'],arp:'pluck',arpN:[0,2,4,2]},
  b0:{bpm:104,root:57,sc:PENT,lead:'pluck',leads:[[4,-1,3,-1,2,-1,3,4,5,-1,4,-1,3,-1,-1,-1,2,-1,3,-1,1,-1,2,-1,0,-1,-1,-1,1,2,3,-1],[5,-1,6,5,4,-1,5,-1,7,-1,6,-1,5,4,3,-1,4,-1,3,-1,2,3,4,-1,3,-1,-1,-1,2,-1,-1,-1]],
    lead2:'flute',bass:[0,-4,-2,-7],pad:1,drums:['T...t...T.t.t...','T...t...T.t.tt.t']},
  b1:{bpm:116,root:45,sc:MINH,lead:'sq',leads:[[7,-1,7,6,4,-1,2,-1,4,-1,6,-1,7,-1,-1,-1,7,-1,9,-1,8,7,6,-1,4,-1,-1,-1,-1,-1,-1,-1],[4,4,-1,4,6,-1,7,-1,8,-1,7,-1,6,-1,4,-1,2,-1,4,-1,6,-1,4,-1,3,-1,-1,-1,-1,-1,-1,-1]],
    bass8:1,bassI:'sbass',bass:[0,0,-4,-5],pad:0,drums:['k.h.s.h.k.hks.h.','k.h.s.hhk.h.s.ho']},
  b2:{bpm:88,root:50,sc:LYD,lead:'glass',leads:[[7,-1,-1,9,-1,-1,11,-1,9,-1,-1,7,-1,-1,4,-1,6,-1,-1,4,-1,-1,2,-1,4,-1,-1,-1,-1,-1,-1,-1],[4,-1,6,-1,7,-1,9,-1,11,-1,-1,-1,9,-1,7,-1,6,-1,4,-1,2,-1,4,-1,0,-1,-1,-1,-1,-1,-1,-1]],
    bass:[0,2,-3,-5],pad:1,drums:['x...............','........c.......'],arp:'bell',arpN:[0,4,7,4]},
  boss:{bpm:148,root:45,sc:MINH,lead:'saw',leads:[[7,-1,7,8,7,-1,6,-1,4,-1,4,6,7,-1,-1,-1,9,-1,8,-1,7,-1,6,-1,7,-1,8,-1,6,-1,-1,-1],[11,-1,9,-1,8,-1,7,-1,8,-1,9,-1,8,7,6,-1,7,-1,6,-1,4,-1,6,-1,7,-1,-1,-1,4,6,7,8]],
    bass8:1,bassI:'sbass',bass:[0,0,-4,-2],pad:0,drums:['k.hks.h.k.hks.hk','kkh.s.h.k.hks.ss']},
};
function playSong(key){if(AU.songKey===key)return;AU.songKey=key;AU.song=SONGS[key]||null;AU.step=0;if(AU.ctx)AU.next=AU.ctx.currentTime+.08;}
function musicFor(){if(!G||gameEl.hidden)return'menu';if(G.over)return null;return G.enemies.some(e=>e.type==='boss'&&!e.dead)?'boss':'b'+G.b;}
function auTick(){const c=AU.ctx;if(!c||c.state!=='running')return;const want=musicFor();if(want!==AU.songKey)playSong(want);const S=AU.song;if(!S)return;
  if(AU.next<c.currentTime)AU.next=c.currentTime+.05;const sp=60/S.bpm/2,b=AU.mus;
  while(AU.next<c.currentTime+.15){const t=AU.next,i=AU.step%32,sec=Math.floor(AU.step/32),bar=Math.floor(i/8),root=S.root+(S.bass[bar]||0);
    const L=S.leads[sec%S.leads.length][i];if(L>=0){const deg=S.sc[L%S.sc.length]+12*Math.floor(L/S.sc.length),inst=S.lead2&&sec%4===3?S.lead2:S.lead;let d=1;while(d<4&&S.leads[sec%S.leads.length][(i+d)%32]===-1)d++;INST[inst](t,mtof(S.root+12+deg),sp*d,b);}
    if(S.bass8?true:i%4===0)INST[S.bassI||'bass'](t,mtof(root-12+(S.bass8&&i%4===2?12:0)),sp*(S.bass8?1:4),b);
    if(S.pad&&i%8===0){for(const iv of[0,7,S.sc===LYD?16:15])INST.pad(t,mtof(root+iv),sp*8,b);}
    if(S.arp&&i%2===0&&sec%2===1)INST[S.arp](t,mtof(root+12+S.arpN[(i/2)%S.arpN.length]),sp*2,b);
    const dp=S.drums[sec%S.drums.length][i%16];if(dp!=='.'&&DR[dp])DR[dp](t,b);
    AU.next+=sp;AU.step++;}}
// ---- hiệu ứng ----
function sfx(name,arg){if(!AU.ctx||AU.mode===0||AU.ctx.state!=='running')return;const t=AU.ctx.currentTime,gap=SFXGAP[name]??.04;const k=name+(arg||'');if(t-(AU.last[k]||-9)<gap)return;AU.last[k]=t;try{(SFX[name]||(()=>{}))(t,arg);}catch(e){}}
const SFXGAP={hit:.06,coin:.05,edie:.05,shoot:.07,place:.05};
const SFX={
  shoot:(t,sp)=>{switch(sp){
    case'holy':case'phuong':noise(t,.12,{f:900,to:300,vol:.12});tone(t,520,.1,{to:260,type:'triangle',vol:.08});break;
    case'ech':tone(t,1400,.14,{to:900,vol:.06});tone(t+.03,2100,.08,{vol:.03});break;
    case'cu':tone(t,1200,.09,{to:180,type:'square',vol:.04,lp:3000});noise(t,.06,{f:4000,vol:.06});break;
    case'kylan':tone(t,240,.18,{to:90,vol:.16});noise(t,.1,{f:500,vol:.06});break;
    case'lac':tone(t,800,.06,{to:1300,type:'triangle',vol:.05});tone(t+.04,900,.06,{to:1400,type:'triangle',vol:.04});break;
    default:tone(t,700,.08,{to:400,type:'triangle',vol:.06});}},
  melee:t=>{noise(t,.14,{f:3000,to:600,q:2,vol:.18});tone(t+.05,160,.08,{vol:.1});},
  beam:t=>{tone(t,420,.35,{to:300,vib:14,vol:.08});noise(t,.3,{ft:'lowpass',f:1200,vol:.08});},
  roar:t=>{tone(t,110,.32,{type:'sawtooth',vol:.08,lp:900,to:80});noise(t,.25,{f:600,vol:.08});},
  heal:t=>{tone(t,880,.25,{vol:.04,echo:1});tone(t+.08,1320,.25,{vol:.03});},
  cast:(t,ty)=>{[0,4,7,12].forEach((s,i)=>tone(t+i*.05,mtof(76+s),.3,{vol:.06,type:'triangle'}));noise(t,.45,{f:600,to:4000,vol:.08});
    const big={quake:1,meteor:1,roar:1,shock:1,spikes:1};if(big[ty]){tone(t+.2,90,.6,{to:40,vol:.3});noise(t+.2,.5,{ft:'lowpass',f:500,vol:.2});}
    if(ty==='geyser'||ty==='tornado')noise(t+.15,.6,{ft:'lowpass',f:900,to:300,vol:.14});
    if(ty==='dream'||ty==='moon'||ty==='bloom'||ty==='rain')[0,5,9,12,16].forEach((s,i)=>tone(t+.15+i*.07,mtof(84+s),.5,{vol:.04,echo:1}));
    if(ty==='strike'||ty==='volley')for(let i=0;i<4;i++)tone(t+.15+i*.07,1400-i*150,.08,{type:'square',vol:.025,lp:3000});
    if(ty==='dash'||ty==='wave'||ty==='spin')noise(t+.1,.5,{f:1800,to:400,q:1.5,vol:.12});},
  edie:(t,type)=>{const big=type==='brute';tone(t,big?260:520,big?.3:.16,{to:big?60:120,type:'square',vol:big?.07:.05,lp:1600});noise(t,big?.3:.12,{f:big?500:1400,vol:big?.18:.1});},
  bdie:t=>{[0,-3,-7].forEach((s,i)=>tone(t+i*.12,mtof(72+s),.35,{type:'triangle',vol:.1}));noise(t,.3,{f:700,vol:.06});},
  place:t=>{tone(t,660,.12,{type:'triangle',vol:.08});tone(t+.05,990,.12,{vol:.05});},
  coin:t=>{tone(t,1320,.12,{vol:.05});tone(t+.06,1760,.18,{vol:.05});},
  bossroar:t=>{tone(t,70,1.2,{type:'sawtooth',vol:.2,lp:700,vib:7,to:45,glide:1.1});tone(t,105,1,{type:'sawtooth',vol:.12,lp:900,det:20});noise(t,1,{ft:'lowpass',f:700,to:200,vol:.3,a:.05});},
  boom:t=>{tone(t,120,.9,{to:30,vol:.4});noise(t,1.2,{ft:'lowpass',f:2000,to:120,vol:.4});},
  win:t=>{[0,4,7,12,16].forEach((s,i)=>tone(t+i*.11,mtof(72+s),.5,{type:'triangle',vol:.1,echo:1}));},
  lose:t=>{[0,-2,-5,-9].forEach((s,i)=>tone(t+i*.22,mtof(64+s),.6,{type:'triangle',vol:.1}));},
  warn:t=>{for(let i=0;i<3;i++)tone(t+i*.22,880,.16,{type:'square',vol:.04,lp:2500});},
};

function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const bgCache={};
function getBg(b){
  if(bgCache[b])return bgCache[b];
  const S=2,o=document.createElement('canvas');o.width=W*S;o.height=H*S;const c=o.getContext('2d');c.scale(S,S);const R=mulberry(77+b);
  const rr2=(a,b2)=>a+R()*(b2-a);
  const BW=COLS*CW, BR=BX+BW;
  const lin=(x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,col])=>g.addColorStop(p,col));return g;};
  const rad=(x,y,r0,r1,stops)=>{const g=c.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(([p,col])=>g.addColorStop(p,col));return g;};
  const tile=(x,y,base,hi,lo,rad2=10)=>{rr(c,x+2,y+2,CW-4,CH-4,rad2,lin(x,y,x+CW,y+CH,[[0,hi],[.5,base],[1,lo]]));c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1.5;c.stroke();
    c.save();c.beginPath();c.roundRect?c.roundRect(x+2,y+2,CW-4,CH-4,rad2):c.rect(x+2,y+2,CW-4,CH-4);c.clip();c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=2;c.beginPath();c.moveTo(x+6,y+CH-6);c.lineTo(x+6,y+6);c.lineTo(x+CW-6,y+6);c.stroke();c.restore();};
  const mount=(base,amp,col,step,seed)=>{c.fillStyle=col;c.beginPath();c.moveTo(0,base);let x=0;while(x<=W){const h=amp*(.4+R()*.6);c.quadraticCurveTo(x+step/2,base-h*1.6,x+step,base-R()*amp*.3);x+=step;}c.lineTo(W,H);c.lineTo(0,H);c.closePath();c.fill();};
  const vign=()=>{c.fillStyle=rad(W*.55,H*.55,H*.35,W*.75,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.42)']]);c.fillRect(0,0,W,H);};
  const blades=(x,y,n,cols,len=7)=>{c.lineWidth=1.2;c.lineCap='round';for(let i=0;i<n;i++){const bx=x+8+R()*(CW-16),by=y+12+R()*(CH-18);c.strokeStyle=cols[i%cols.length];c.beginPath();c.moveTo(bx,by);c.quadraticCurveTo(bx+rr2(-3,3),by-len*.6,bx+rr2(-4,4),by-len*rr2(.6,1.2));c.stroke();}c.lineCap='butt';};
  // ---- sân chơi riêng từng vùng (không bàn cờ): ô đánh dấu bằng mốc góc theo chủ đề ----
  const field=b=>{
    const BW=COLS*CW,BH=ROWS*CH,x0=BX,y0=BY,x1=BX+BW,y1=BY+BH;
    const blob=(px,py,rg,col)=>{c.fillStyle=rad(px,py,0,rg,[[0,col],[1,'rgba(0,0,0,0)']]);c.fillRect(px-rg,py-rg,rg*2,rg*2);};
    c.save();
    if(b===0){
      // ---- Thảo nguyên tiên cảnh: cỏ gió thổi, luống hoa, đá bước chân ở góc ô ----
      c.fillStyle='#2f6e52';c.fillRect(x0-8,y0-4,BW+16,BH+8);
      c.beginPath();c.roundRect(x0-2,y0,BW+4,BH,10);c.clip();
      c.fillStyle=lin(0,y0,0,y1,[[0,'#7ccf9a'],[.5,'#5fb784'],[1,'#468f68']]);c.fillRect(x0,y0,BW,BH);
      for(let r=0;r<ROWS;r++){c.fillStyle=r%2?'rgba(255,255,255,.035)':'rgba(0,40,20,.04)';c.fillRect(x0,y0+r*CH,BW,CH);}
      for(let i=0;i<26;i++)blob(x0+R()*BW,y0+R()*BH,rr2(50,130),R()<.5?'rgba(220,255,160,.16)':'rgba(30,110,120,.14)');
      // cỏ gió thổi
      c.lineCap='round';
      for(let i=0;i<9000;i++){const x=x0+R()*BW,y=y0+R()*BH,l=rr2(6,13),a=-.55+Math.sin(x*.012+y*.02)*.25;c.strokeStyle=['rgba(40,110,70,.45)','rgba(150,230,160,.35)','rgba(90,175,110,.4)','rgba(210,250,190,.22)'][i%4];c.lineWidth=rr2(.8,1.5);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.sin(a)*l*.3,y-l*.6,x+Math.sin(a)*l,y-Math.cos(a)*l);c.stroke();}
      // luống hoa
      for(let i=0;i<34;i++){const cx=x0+R()*BW,cy=y0+R()*BH,pc=[['#ffc4dc','#ff8ab8'],['#d8c4ff','#a98af0'],['#fff6d8','#ffd27a'],['#ffffff','#ffe9a0']][Math.floor(R()*4)],n=Math.floor(rr2(5,12));
        for(let j=0;j<n;j++){const x=cx+rr2(-16,16),y=cy+rr2(-9,9);c.fillStyle='rgba(30,90,60,.6)';c.beginPath();c.ellipse(x+2,y+3,4,2,.5,0,7);c.fill();c.fillStyle='#3f9a64';c.beginPath();c.ellipse(x-2,y+2,3.5,1.6,-.6,0,7);c.fill();
          for(let k=0;k<5;k++){const a=k*1.256+j;c.fillStyle=pc[0];c.beginPath();c.arc(x+Math.cos(a)*2.3,y+Math.sin(a)*2.3,1.7,0,7);c.fill();}c.fillStyle=pc[1];c.beginPath();c.arc(x,y,1.3,0,7);c.fill();}}
      for(let i=0;i<60;i++)ell(c,x0+R()*BW,y0+R()*BH,2.6,1.5,R()<.5?'#ffd0e4':'#fff0f6',R()*3);
      // lưới mảnh + đá bước chân ở giao điểm
      c.strokeStyle='rgba(255,255,240,.13)';c.lineWidth=1;c.setLineDash([3,6]);for(let r=1;r<ROWS;r++){c.beginPath();c.moveTo(x0,y0+r*CH);c.lineTo(x1,y0+r*CH);c.stroke();}for(let k=1;k<COLS;k++){c.beginPath();c.moveTo(x0+k*CW,y0);c.lineTo(x0+k*CW,y1);c.stroke();}c.setLineDash([]);
      for(let r=0;r<=ROWS;r++)for(let k=0;k<=COLS;k++){const x=x0+k*CW,y=y0+r*CH,rx=rr2(7,10),ry=rx*.62;ell(c,x+1,y+2,rx,ry,'rgba(20,60,40,.45)');ell(c,x,y,rx,ry,'#b9b2a2');ell(c,x-1,y-1.4,rx*.8,ry*.6,'#d8d2c2');ell(c,x-rx*.35,y-ry*.4,rx*.25,ry*.2,'#f2eee4');
        if(R()<.5){c.fillStyle='#4aa070';c.beginPath();c.ellipse(x+rx*.7,y+ry*.5,3,1.6,.3,0,7);c.fill();}}
      c.lineCap='butt';
    } else if(b===1){
      // ---- Phế tích: sàn thép gân, đinh tán, gỉ sét, tấm vỡ lộ đất ----
      c.fillStyle='#16181c';c.fillRect(x0-8,y0-4,BW+16,BH+8);
      for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++){const x=x0+k*CW+2,y=y0+r*CH+2,w=CW-4,h=CH-4;
        if(R()<.13){// tấm vỡ: đất + đá vụn + cỏ dại
          c.fillStyle=lin(x,y,x,y+h,[[0,'#4a3c2c'],[1,'#33291e']]);c.fillRect(x,y,w,h);
          for(let i=0;i<220;i++){c.fillStyle=R()<.5?'rgba(0,0,0,.25)':'rgba(200,170,120,.18)';c.fillRect(x+R()*w,y+R()*h,rr2(1,2.5),rr2(1,2.5));}
          for(let i=0;i<9;i++){const px=x+8+R()*(w-16),py=y+8+R()*(h-16),s=rr2(3,7);poly(c,[px-s,py,px-s*.3,py-s*.8,px+s*.8,py-s*.4,px+s,py+s*.5,px,py+s*.7],R()<.5?'#6a6460':'#847c72');}
          c.strokeStyle='#6f9a34';c.lineWidth=1.6;c.lineCap='round';for(let i=0;i<14;i++){const px=x+10+R()*(w-20),py=y+20+R()*(h-26);c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+rr2(-6,6),py-8,px+rr2(-8,8),py-rr2(10,18));c.stroke();}c.lineCap='butt';
          c.strokeStyle='#8a8e96';c.lineWidth=2;c.beginPath();c.moveTo(x,y+4);c.lineTo(x+8,y+12);c.lineTo(x+4,y+20);c.stroke();continue;}
        const t=rr2(-4,4);c.fillStyle=lin(x,y,x+w,y+h,[[0,`hsl(210,8%,${44+t}%)`],[1,`hsl(215,9%,${33+t}%)`]]);c.fillRect(x,y,w,h);
        // gân kim cương
        for(let yy=y+6;yy<y+h-4;yy+=8)for(let xx=x+5+((yy-y)/8%2)*5;xx<x+w-6;xx+=10){c.fillStyle='rgba(0,0,0,.28)';c.save();c.translate(xx,yy);c.rotate(R()<.5?.6:-.6);c.fillRect(-3,0,6,1.6);c.fillStyle='rgba(255,255,255,.18)';c.fillRect(-3,-1,6,1);c.restore();}
        // mép vát
        c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x,y,w,2);c.fillRect(x,y,2,h);c.fillStyle='rgba(0,0,0,.4)';c.fillRect(x,y+h-2,w,2);c.fillRect(x+w-2,y,2,h);
        for(const[px,py]of[[x+6,y+6],[x+w-8,y+6],[x+6,y+h-8],[x+w-8,y+h-8]]){circ(c,px+1,py+1,2.6,'rgba(0,0,0,.45)');circ(c,px,py,2.4,'#9aa0aa');circ(c,px-.6,py-.6,1,'#e4e8ee');}
        // gỉ sét + trầy xước
        for(let i=0;i<Math.floor(rr2(0,4));i++){const px=x+R()*w,py=y+R()*h,rg=rr2(10,26);blob(px,py,rg,'rgba(150,70,25,.55)');for(let j=0;j<30;j++){c.fillStyle=R()<.5?'rgba(190,100,40,.6)':'rgba(90,40,15,.6)';c.fillRect(px+rr2(-rg,rg)*.7,py+rr2(-rg,rg)*.7,1.5,1.5);}}
        c.strokeStyle='rgba(230,235,240,.18)';c.lineWidth=.8;for(let i=0;i<4;i++){const px=x+R()*w,py=y+R()*h;c.beginPath();c.moveTo(px,py);c.lineTo(px+rr2(-18,18),py+rr2(-6,6));c.stroke();}
        if(R()<.12){const py=y+h-12;c.save();c.beginPath();c.rect(x,py,w,8);c.clip();for(let xx=x-10;xx<x+w;xx+=12){poly(c,[xx,py+8,xx+6,py+8,xx+14,py,xx+8,py],'rgba(240,190,40,.75)');}c.restore();}}
      // vũng dầu ánh cầu vồng
      for(let i=0;i<7;i++){const px=x0+R()*BW,py=y0+R()*BH,rx=rr2(14,26),ry=rx*.5;ell(c,px,py,rx,ry,'rgba(10,8,14,.55)');c.strokeStyle='rgba(120,200,255,.25)';c.lineWidth=1.2;c.beginPath();c.ellipse(px-2,py-1,rx*.6,ry*.5,0,0,7);c.stroke();c.strokeStyle='rgba(255,120,220,.2)';c.beginPath();c.ellipse(px+1,py,rx*.75,ry*.65,0,0,7);c.stroke();}
      for(let i=0;i<6;i++)blob(x0+R()*BW,y0+R()*BH,rr2(70,130),'rgba(255,170,90,.1)');
    } else {
      // ---- Đáy biển phát quang: cát xanh xám, san hô ở mép ô, vỏ sò đánh dấu góc ----
      c.fillStyle='#0f3044';c.fillRect(x0-8,y0-4,BW+16,BH+8);
      c.beginPath();c.roundRect(x0-2,y0,BW+4,BH,14);c.clip();
      c.fillStyle=lin(0,y0,0,y1,[[0,'#ead69e'],[.45,'#c9b886'],[1,'#86a08e']]);c.fillRect(x0,y0,BW,BH);
      for(let i=0;i<22;i++)blob(x0+R()*BW,y0+R()*BH,rr2(50,120),R()<.5?'rgba(255,245,210,.16)':'rgba(30,90,120,.18)');
      for(let i=0;i<9000;i++){c.fillStyle=R()<.5?'rgba(60,50,30,.18)':'rgba(255,255,240,.18)';c.fillRect(x0+R()*BW,y0+R()*BH,1.2,1.2);}
      // gợn cát dạng vảy
      c.lineWidth=1.3;for(let r=0;r<26;r++){const y=y0+r*20+rr2(-4,4);for(let x=x0-20;x<x1;x+=rr2(24,40)){const w=rr2(16,30);c.strokeStyle='rgba(255,250,225,.3)';c.beginPath();c.arc(x+w/2,y+w*.7,w*.75,Math.PI*1.2,Math.PI*1.8);c.stroke();c.strokeStyle='rgba(70,60,40,.2)';c.beginPath();c.arc(x+w/2,y+w*.7+2,w*.75,Math.PI*1.2,Math.PI*1.8);c.stroke();}}
      // san hô + hải quỳ nhỏ dọc mép ô
      const coral=(x,y,col,col2)=>{c.strokeStyle=col;c.lineCap='round';const br=(px,py,a,l,d)=>{if(d>3||l<2)return;const ex=px+Math.cos(a)*l,ey=py+Math.sin(a)*l;c.lineWidth=4-d;c.beginPath();c.moveTo(px,py);c.lineTo(ex,ey);c.stroke();br(ex,ey,a-.5,l*.7,d+1);br(ex,ey,a+.45,l*.65,d+1);};br(x,y,-Math.PI/2,13,0);c.fillStyle=col2;for(let i=0;i<4;i++){c.beginPath();c.arc(x+rr2(-8,8),y-rr2(8,18),1.4,0,7);c.fill();}c.lineCap='butt';};
      const anem=(x,y,col)=>{c.strokeStyle=col;c.lineWidth=1.6;c.lineCap='round';for(let i=0;i<8;i++){const a=-Math.PI/2+(i-3.5)*.28;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(a)*5,y+Math.sin(a)*6,x+Math.cos(a)*8+Math.sin(i)*1.5,y+Math.sin(a)*9);c.stroke();}ell(c,x,y+1,4,2,'#7a3a6a');c.lineCap='butt';};
      for(let r=0;r<ROWS;r++)for(let k=0;k<COLS;k++){const x=x0+k*CW,y=y0+r*CH;if(R()<.45)coral(x+rr2(8,CW-8),y+CH-4,R()<.5?'#ff7a7a':'#ffa04a','#ffe0a0');if(R()<.25)anem(x+rr2(10,CW-10),y+CH-6,R()<.5?'#c86ad8':'#5ad8c0');}
      // mốc vỏ sò ở giao điểm
      for(let r=0;r<=ROWS;r++)for(let k=0;k<=COLS;k++){const x=x0+k*CW,y=y0+r*CH;c.save();c.translate(x,y);c.rotate(rr2(-.4,.4));ell(c,1,2,6.5,4,'rgba(20,40,50,.35)');c.fillStyle='#f4e2cc';c.beginPath();c.moveTo(0,4);for(let a=-2.6;a<=-.5;a+=.15)c.lineTo(Math.cos(a)*7,Math.sin(a)*7+4);c.closePath();c.fill();c.strokeStyle='#c8987a';c.lineWidth=.8;for(let a=-2.4;a<=-.7;a+=.34){c.beginPath();c.moveTo(0,4);c.lineTo(Math.cos(a)*7,Math.sin(a)*7+4);c.stroke();}c.restore();}
      c.strokeStyle='rgba(230,255,255,.1)';c.lineWidth=1;c.setLineDash([2,7]);for(let r=1;r<ROWS;r++){c.beginPath();c.moveTo(x0,y0+r*CH);c.lineTo(x1,y0+r*CH);c.stroke();}for(let k=1;k<COLS;k++){c.beginPath();c.moveTo(x0+k*CW,y0);c.lineTo(x0+k*CW,y1);c.stroke();}c.setLineDash([]);
      // sinh vật phù du phát sáng + caustics
      for(let i=0;i<120;i++){const px=x0+R()*BW,py=y0+R()*BH,col=R()<.6?'120,255,230':'190,150,255';blob(px,py,rr2(3,6),`rgba(${col},.55)`);c.fillStyle=`rgb(${col})`;c.fillRect(px-.5,py-.5,1.2,1.2);}
      c.strokeStyle='rgba(235,255,250,.15)';c.lineWidth=1.5;for(let i=0;i<60;i++){const x=x0+R()*BW,y=y0+R()*BH,s=rr2(14,26);c.beginPath();for(let t=0;t<=6.3;t+=.5){const rv=s*(.7+.3*Math.sin(t*3+i));c.lineTo(x+Math.cos(t)*rv,y+Math.sin(t)*rv*.55);}c.closePath();c.stroke();}
    }
    c.restore();
    // Khung ánh sáng & viền sân đấu riêng từng Thế Giới
    if(b===0){
      c.strokeStyle='rgba(255,218,130,.35)';c.lineWidth=2;c.beginPath();c.roundRect(x0-2,y0,BW+4,BH,10);c.stroke();
      c.fillStyle=rad(x0,y0+BH/2,10,220,[[0,'rgba(255,220,130,.22)'],[1,'rgba(255,220,130,0)']]);c.fillRect(x0-20,y0,240,BH);
    }else if(b===1){
      c.strokeStyle='rgba(255,130,60,.32)';c.lineWidth=2;c.strokeRect(x0-2,y0,BW+4,BH);
      c.fillStyle=rad(x1,y0+BH/2,10,240,[[0,'rgba(255,90,45,.2)'],[1,'rgba(255,90,45,0)']]);c.fillRect(x1-240,y0,250,BH);
    }else{
      c.strokeStyle='rgba(110,240,230,.32)';c.lineWidth=2;c.beginPath();c.roundRect(x0-2,y0,BW+4,BH,14);c.stroke();
      c.fillStyle=lin(0,y0,0,y1,[[0,'rgba(140,245,255,.14)'],[.35,'rgba(140,245,255,0)'],[1,'rgba(10,35,65,.22)']]);c.fillRect(x0,y0,BW,BH);
    }
    c.fillStyle=lin(0,y0,0,y0+22,[[0,'rgba(0,0,0,.3)'],[1,'rgba(0,0,0,0)']]);c.fillRect(x0,y0,BW,22);
  };
  if(b===0){
    // trời bình minh + núi mây
    c.fillStyle=lin(0,0,0,BY+40,[[0,'#ffe2b8'],[.5,'#f6aaa4'],[1,'#b77fb8']]);c.fillRect(0,0,W,H);
    c.fillStyle=rad(840,26,4,90,[[0,'rgba(255,250,225,1)'],[.25,'rgba(255,236,190,.8)'],[1,'rgba(255,220,180,0)']]);c.fillRect(700,0,300,BY+20);
    mount(BY-8,22,'rgba(205,160,200,.8)',70);mount(BY-2,18,'rgba(170,120,175,.9)',55);mount(BY+6,12,'#7d5894',40);
    c.fillStyle=lin(0,BY-20,0,BY+8,[[0,'rgba(255,240,245,0)'],[1,'rgba(255,240,245,.55)']]);c.fillRect(0,BY-20,W,30);
    const cloud=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='rgba(255,246,244,.92)';c.strokeStyle='rgba(214,150,180,.8)';c.lineWidth=1.4;
      c.beginPath();c.arc(0,0,9,Math.PI,0);c.arc(14,-3,11,Math.PI,0);c.arc(30,0,8,Math.PI,0);c.lineTo(38,4);c.lineTo(-9,4);c.closePath();c.fill();c.stroke();
      c.beginPath();c.arc(14,-3,5,Math.PI*.9,Math.PI*2.2);c.stroke();c.restore();};
    cloud(250,18,.9);cloud(560,12,.7);cloud(980,24,.8);
    c.strokeStyle='rgba(70,40,80,.7)';c.lineWidth=1.3;for(const[x,y]of[[640,16],[658,22],[676,14]]){c.beginPath();c.moveTo(x-6,y-3);c.quadraticCurveTo(x-2,y-1,x,y+1);c.quadraticCurveTo(x+2,y-1,x+6,y-3);c.stroke();}
    // nền vườn
    c.fillStyle='#2d644c';c.fillRect(BX-8,BY,BW+16,H-BY);
    field(0);
    // đền đỏ bên trái
    c.fillStyle=lin(0,0,BX,0,[[0,'#3c0f18'],[1,'#6e1b26']]);c.fillRect(0,BY,BX-6,H-BY);
    c.strokeStyle='rgba(232,184,74,.35)';c.lineWidth=1;for(let y=BY+40;y<H;y+=18)for(let x=36;x<BX-36;x+=18){c.strokeRect(x,y,18,18);}
    for(const px of[16,BX-34]){rr(c,px,BY-10,16,H,3,lin(px,0,px+16,0,[[0,'#a1231f'],[.5,'#e2483d'],[1,'#8e1d1a']]));for(let y=BY+30;y<H;y+=90){rr(c,px-2,y,20,6,2,'#e8b84a');}}
    c.fillStyle='#24121d';c.beginPath();c.moveTo(-10,BY+10);c.quadraticCurveTo(BX/2,BY-28,BX+16,BY-4);c.lineTo(BX+18,BY+4);c.quadraticCurveTo(BX/2,BY-14,-10,BY+22);c.closePath();c.fill();
    c.strokeStyle='#3a2232';c.lineWidth=1;for(let i=0;i<12;i++){const x=i*11;c.beginPath();c.moveTo(x,BY+14-i*.4);c.lineTo(x+4,BY-4-i*.6);c.stroke();}
    c.strokeStyle='#e8b84a';c.lineWidth=2;c.beginPath();c.moveTo(-10,BY+10);c.quadraticCurveTo(BX/2,BY-28,BX+16,BY-4);c.stroke();
    circ(c,BX+14,BY-6,4,'#e8b84a');
    for(const ly of[BY+120,BY+320]){c.fillStyle=rad(BX/2,ly,2,40,[[0,'rgba(255,170,90,.5)'],[1,'rgba(255,120,60,0)']]);c.fillRect(BX/2-40,ly-40,80,80);rr(c,BX/2-10,ly-14,20,28,9,'#e2483d');rr(c,BX/2-7,ly-17,14,4,1,'#e8b84a');rr(c,BX/2-7,ly+13,14,4,1,'#e8b84a');}
    for(let y=BY;y<H;y+=24){rr(c,BX-14,y+1,14,22,2,y%48?'#9a8e86':'#b0a49a');}
    // cổng hư vô bên phải
    c.fillStyle=lin(BR-60,0,W,0,[[0,'rgba(60,20,100,0)'],[.6,'rgba(60,20,100,.7)'],[1,'rgba(30,8,60,.95)']]);c.fillRect(BR-60,BY,W,H);
    for(let i=0;i<7;i++){c.strokeStyle=`rgba(${190-i*10},${120+i*8},255,${.35-i*.04})`;c.lineWidth=2;c.beginPath();c.ellipse(W+10,BY+250,40+i*18,140+i*30,0,Math.PI*.5,Math.PI*1.5);c.stroke();}
    // dây đèn lồng
    c.strokeStyle='rgba(60,20,30,.8)';c.lineWidth=1.2;c.beginPath();c.moveTo(BX,4);for(let x=BX;x<W;x+=150){c.quadraticCurveTo(x+75,26,x+150,4);}c.stroke();
    for(let x=BX+75;x<W;x+=150){c.fillStyle=rad(x,26,2,22,[[0,'rgba(255,190,110,.6)'],[1,'rgba(255,150,80,0)']]);c.fillRect(x-22,4,44,44);rr(c,x-7,17,14,18,6,'#e2483d');rr(c,x-5,15,10,3,1,'#e8b84a');rr(c,x-5,34,10,3,1,'#e8b84a');c.strokeStyle='#e8b84a';c.beginPath();c.moveTo(x,37);c.lineTo(x,43);c.stroke();}
    // cành hoa anh đào cổ thụ rủ xuống trên mép trên
    c.strokeStyle='#4a262a';c.lineWidth=4;c.lineCap='round';
    c.beginPath();c.moveTo(BX+20,0);c.quadraticCurveTo(BX+90,26,BX+165,18);c.moveTo(W-10,0);c.quadraticCurveTo(W-95,30,W-175,20);c.stroke();c.lineCap='butt';
    for(const[cx2,cy2]of[[BX+65,18],[BX+105,26],[BX+148,18],[W-60,22],[W-115,28],[W-162,20]]){
      for(let i=0;i<7;i++)ell(c,cx2+rr2(-16,16),cy2+rr2(-9,9),rr2(6,10),rr2(4,7),i%2?'#ffc4dc':'#ff92be',rr2(-1,1));
      ell(c,cx2,cy2-2,5,4,'#fff0f6',0);
    }
    // tia sáng
    c.globalCompositeOperation='lighter';for(let k=0;k<4;k++){const x=300+k*190;c.fillStyle=lin(x,0,x+160,H,[[0,'rgba(255,230,200,.08)'],[1,'rgba(255,230,200,0)']]);c.beginPath();c.moveTo(x,0);c.lineTo(x+50,0);c.lineTo(x+220,H);c.lineTo(x+130,H);c.closePath();c.fill();}c.globalCompositeOperation='source-over';
  } else if(b===1){
    c.fillStyle=lin(0,0,0,BY+40,[[0,'#ffcf86'],[.45,'#f08a48'],[1,'#7a3424']]);c.fillRect(0,0,W,H);
    c.fillStyle=rad(300,30,6,70,[[0,'rgba(255,235,190,.9)'],[.3,'rgba(255,200,140,.5)'],[1,'rgba(255,170,100,0)']]);c.fillRect(200,0,200,BY+10);
    c.fillStyle='rgba(150,70,50,.55)';for(let x=0;x<W;){const w=rr2(30,70),h=rr2(14,40);c.fillRect(x,BY-h,w,h+4);x+=w+rr2(0,10);}
    for(let x=-10;x<W;){const w=rr2(34,64),h=rr2(10,34);c.fillStyle='#3a2221';c.beginPath();c.moveTo(x,BY+2);c.lineTo(x,BY-h);for(let i=1;i<=4;i++)c.lineTo(x+w*i/4,BY-h+(R()<.5?rr2(0,10):0));c.lineTo(x+w,BY+2);c.closePath();c.fill();
      c.fillStyle='rgba(255,180,90,.55)';for(let i=0;i<4;i++)if(R()<.4)c.fillRect(x+4+R()*(w-10),BY-h+6+R()*(h-10),3,3);x+=w+3;}
    c.strokeStyle='#2a1818';c.lineWidth=2;c.beginPath();c.moveTo(720,BY+2);c.lineTo(720,BY-46);c.lineTo(800,BY-46);c.moveTo(720,BY-40);c.lineTo(690,BY-46);c.stroke();c.lineWidth=1;c.beginPath();c.moveTo(790,BY-46);c.lineTo(790,BY-30);c.stroke();
    for(const[x,y,r]of[[520,BY-30,14],[540,BY-44,18],[560,BY-62,22],[900,BY-26,10],[912,BY-40,14]]){circ(c,x,y,r,'rgba(60,40,40,.35)');}
    c.fillStyle='#35302b';c.fillRect(BX-8,BY,BW+16,H-BY);
    field(1);
    c.fillStyle='#29241e';c.fillRect(0,BY,BX-6,H);
    for(let y=BY+40;y<H;y+=60){c.fillStyle=lin(0,y,0,y+46,[[0,'#7a7266'],[1,'#4a443c']]);c.fillRect(6,y,BX-24,46);c.strokeStyle='rgba(0,0,0,.35)';for(let x=12;x<BX-20;x+=8){c.beginPath();c.moveTo(x,y);c.lineTo(x,y+46);c.stroke();}}
    for(let y=BY+6;y<H;y+=20)for(let x=((y-BY)/20%2)*16-6;x<BX-10;x+=30){rr(c,x,y,28,17,8,lin(x,y,x,y+17,[[0,'#b4a27a'],[1,'#7e6e4e']]));c.strokeStyle='rgba(60,50,30,.6)';c.setLineDash([2,2]);c.beginPath();c.moveTo(x+4,y+8);c.lineTo(x+24,y+8);c.stroke();c.setLineDash([]);}
    // Ống năng lượng phát sáng cam-xanh dọc chiến lũy
    rr(c,BX-18,BY+14,8,H-BY-28,4,'#1c222a');rr(c,BX-16,BY+18,4,H-BY-36,2,'#38bdf8');
    c.fillStyle=rad(BX-14,BY+160,2,26,[[0,'rgba(56,189,248,.45)'],[1,'rgba(56,189,248,0)']]);c.fillRect(BX-40,BY+134,52,52);
    c.save();c.beginPath();c.rect(0,BY-4,BX,12);c.clip();for(let x=-20;x<BX;x+=16){poly(c,[x,BY+8,x+8,BY+8,x+20,BY-4,x+12,BY-4],'#f2c230');poly(c,[x+8,BY+8,x+16,BY+8,x+28,BY-4,x+20,BY-4],'#1a1a1a');}c.restore();
    c.strokeStyle='#9a9a9a';c.lineWidth=1;for(let x=0;x<BX;x+=10){c.beginPath();c.arc(x,BY-8,6,0,Math.PI*2);c.stroke();}
    c.fillStyle=lin(BR-60,0,W,0,[[0,'rgba(110,230,60,0)'],[1,'rgba(110,230,60,.4)']]);c.fillRect(BR-60,BY,W,H);
    poly(c,[W-30,BY+20,W-10,BY+52,W-50,BY+52],'#f2c230');c.fillStyle='#1a1a1a';c.font='900 18px sans-serif';c.textAlign='center';c.fillText('!',W-30,BY+48);
    c.fillStyle='rgba(40,30,25,.18)';c.fillRect(0,0,W,H);
  } else {
    c.fillStyle=lin(0,0,0,H,[[0,'#9be8f7'],[.06,'#3aa7d0'],[.25,'#1b6f9c'],[1,'#082a48']]);c.fillRect(0,0,W,H);
    c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=1.5;c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,5+Math.sin(x*.05)*2.5+Math.sin(x*.13)*1.2);c.stroke();
    mount(BY+4,16,'rgba(20,70,100,.75)',60);mount(BY+8,10,'#123f5e',38);
    for(let x=6;x<W;x+=rr2(28,60)){const h=rr2(30,60);c.strokeStyle=R()<.5?'#2e7a4a':'#4a7a2a';c.lineWidth=3;c.beginPath();c.moveTo(x,BY+10);c.bezierCurveTo(x+8,BY-h*.3,x-8,BY-h*.6,x+3,BY-h);c.stroke();for(let i=1;i<4;i++){ell(c,x+(i%2?5:-3),BY+10-h*i/4,5,2.5,'rgba(70,150,80,.85)',i%2?-.6:.6);}}
    c.fillStyle='#173f58';c.fillRect(BX-8,BY,BW+16,H-BY);
    field(2);
    c.fillStyle=lin(0,BY,0,H,[[0,'rgba(20,120,170,.05)'],[1,'rgba(8,40,90,.35)']]);c.fillRect(BX-8,BY,BW+16,H-BY);
    c.fillStyle=lin(0,0,BX,0,[[0,'#0c2438'],[1,'#164462']]);c.fillRect(0,BY,BX-6,H);
    // Cột đá cổ ngữ Atlantis phát sáng bên cổng đền biển sâu
    rr(c,BX-24,BY+8,14,H-BY-16,4,'#1d4f6e');c.strokeStyle='rgba(120,245,235,.55)';c.lineWidth=1.5;
    for(let y=BY+34;y<H-30;y+=44){c.strokeRect(BX-20,y,6,18);circ(c,BX-17,y+9,2,'#7af0e0');}
    for(let i=0;i<5;i++){const x=rr2(10,BX-30),y=BY+30+i*100;circ(c,x,y,18,'#e88a9a');c.strokeStyle='#b85a6a';c.lineWidth=1.5;c.beginPath();for(let a=0;a<20;a+=.5)c.lineTo(x+Math.cos(a)*a*.8,y+Math.sin(a*1.3)*a*.6);c.stroke();}
    for(let i=0;i<4;i++){const x=rr2(15,BX-30),y=BY+80+i*120;c.strokeStyle='#ffb84a';c.lineWidth=1.3;for(let a=-1.2;a<=1.2;a+=.18){c.beginPath();c.moveTo(x,y+26);c.lineTo(x+Math.sin(a)*28,y+26-Math.cos(a)*30);c.stroke();}}
    for(let i=0;i<10;i++){const x=rr2(6,BX-16),y=rr2(BY+10,H-20);c.strokeStyle=['#e86ad6','#7ae0c8','#ff7a8a'][i%3];c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(x,y+18);c.lineTo(x,y);c.stroke();c.lineCap='butt';circ(c,x,y,3,'#ffe6f6');}
    {const cx3=BX/2,cy3=H-60;ell(c,cx3,cy3,34,14,'#6a7fa6');c.fillStyle='#8aa0c8';c.beginPath();c.ellipse(cx3,cy3-4,34,20,0,Math.PI,0);c.fill();c.fillStyle=rad(cx3,cy3-6,1,22,[[0,'rgba(255,255,255,.95)'],[.3,'rgba(220,240,255,.6)'],[1,'rgba(200,230,255,0)']]);c.fillRect(cx3-22,cy3-28,44,44);circ(c,cx3,cy3-6,6,'#f6faff');}
    c.fillStyle=lin(BR-60,0,W,0,[[0,'rgba(2,8,24,0)'],[1,'rgba(2,8,24,.95)']]);c.fillRect(BR-60,BY,W,H);
    for(let i=0;i<26;i++){const x=rr2(BR,W),y=rr2(BY,H),col=R()<.5?'120,240,255':'200,140,255';c.fillStyle=rad(x,y,0,6,[[0,`rgba(${col},.9)`],[1,`rgba(${col},0)`]]);c.fillRect(x-6,y-6,12,12);}
    c.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const x=120+k*170;c.fillStyle=lin(x,0,x+100,H,[[0,'rgba(200,245,255,.13)'],[1,'rgba(200,245,255,0)']]);c.beginPath();c.moveTo(x,0);c.lineTo(x+46,0);c.lineTo(x+170,H);c.lineTo(x+70,H);c.closePath();c.fill();}c.globalCompositeOperation='source-over';
  }
  vign();
  try{const id=c.getImageData(0,0,o.width,o.height),d=id.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*14;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}c.putImageData(id,0,0);}catch(e){}
  return bgCache[b]=o;
}
const inR=(e,r)=>e.row===r||(e.type==='boss'&&e.tgt);

// ====== Trạng thái ======
let G=null;
const deckSize=L=>6+(L>=8?1:0)+(L>=12?1:0);
const unlockedAt=L=>ORDER.filter(s=>SPECIES[s].unlock<=L);
function buildQueue(L){
  const b=Math.floor((L-1)/5),i=(L-1)%5;
  const pool=[['walker',10]];
  if(i>=1||b>0)pool.push(['runner',4]);
  if(i>=1)pool.push(['shield',3+b]);
  if(i>=2||b>0)pool.push(['brute',2+b]);
  if(i>=2)pool.push(['splitter',3]);
  if(i>=3||b>0)pool.push(['hopper',3]);
  const wsum=pool.reduce((s,p)=>s+p[1],0);
  const pick=()=>{let r=Math.random()*wsum;for(const p of pool){r-=p[1];if(r<=0)return p[0];}return'walker';};
  const total=10+L*2+i*2,q=[];let t=18,lastRow=-1;
  const gap=Math.max(2.3,8.5-L*.33),nW=L<=2?1:L<=7?2:3,fl=[];for(let k=1;k<nW;k++)fl.push(Math.floor(total*k/nW*.9));fl.push(total-Math.floor(4+L*.6));const bl=4+L*.3;
  for(let k=0;k<total;k++){
    const fi=fl.indexOf(k);if(fi>=0){q.push({t,flag:fi===nW-1?'Đợt cuối!':`Đợt tấn công ${fi+1}/${nW}`,wave:fi+1});t+=3;}
    let row;do{row=rint(0,ROWS-1);}while(row===lastRow&&Math.random()<.7);lastRow=row;
    q.push({t,type:k<3?'walker':pick(),row});
    const burst=fl.some(f=>k>=f&&k<f+bl)||k>=fl[fl.length-1];
    t+=burst?rnd(.5,1.3):gap*rnd(.7,1.3);
  }
  if(i===4){q.push({t:t+1,flag:'Trùm xuất hiện!'});q.push({t:t+3,type:'boss',row:2});}
  return q;
}
function newGame(L){
  const b=Math.floor((L-1)/5),i=(L-1)%5;
  G={L,b,i,mult:1+b*.55+i*.08,energy:150+b*50,beasts:[],enemies:[],projs:[],orbs:[],drops:[],parts:[],texts:[],
     time:0,q:buildQueue(L),qi:0,spawned:0,skyT:6,cds:{},deck:[],sel:null,shovel:false,speed:1,paused:false,over:false,phase:'unlock',
     tal:Array.from({length:ROWS},(_,r)=>({row:r,x:BX-48,state:'ready'})),banner:null,hover:null,inspect:null,seq:0,amb:[],
     bag:[],bagSel:[],ui:[],corpses:[],skills:[],skillName:null,bfx:[],shake:0,flashFx:null,bossLeft:null};
  G.total=G.q.filter(x=>x.type).length;
  ORDER.forEach(s=>G.cds[s]=0);
  showScreen('game');
  for(const id of['msg','pauseOv','prep','unlock','bag'])document.getElementById(id).hidden=true;
  document.getElementById('lvlInfo').textContent=`Màn ${L}`;document.getElementById('lvSub').textContent=`${BIOMES[b].name}${i===4?' · Trận trùm':''}`;
  cardsEl.innerHTML='';renderBag();updateTools();buildWave();
  const fresh=ORDER.filter(s=>SPECIES[s].unlock===L);
  if(fresh.length&&save.seen<L)showUnlock(fresh);else showPrep();
}
function setBanner(text,dur=2){G.banner={text,t:dur,max:dur};}

// ====== Thông báo thú mới ======
const unlockEl=document.getElementById('unlock');let unlockList=[];
function showUnlock(list){
  G.phase='unlock';unlockList=list;unlockEl.hidden=false;
  document.getElementById('unlockName').textContent=list.map(s=>SPECIES[s].name).join(' & ');
  document.getElementById('unlockRole').textContent=list.map(s=>`${ROLE_LABEL[SPECIES[s].role]} · ${SPECIES[s].cost} Linh Khí`).join('   ·   ');
  document.getElementById('unlockDesc').textContent=list.map(s=>SPECIES[s].desc).join(' ');
}
document.getElementById('unlockOk').onclick=()=>{save.seen=Math.max(save.seen,G.L);for(const s of unlockList)if(!save.deck.includes(s))save.deck.push(s);persist();unlockEl.hidden=true;showPrep();};
const ucv=document.getElementById('unlockCv'),uctx=ucv.getContext('2d');
function renderUnlock(ts){
  const c=uctx;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,440,260);
  c.save();c.translate(220,140);
  for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillStyle=i%2?'rgba(255,210,63,.10)':'rgba(255,160,60,.06)';c.beginPath();c.moveTo(0,0);c.lineTo(-26,-260);c.lineTo(26,-260);c.closePath();c.save();c.rotate(ts*.25);c.fill();c.restore();}
  const g=c.createRadialGradient(0,0,10,0,0,140);g.addColorStop(0,'rgba(255,220,120,.35)');g.addColorStop(1,'rgba(255,220,120,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,140,0,7);c.fill();
  c.restore();
  c.globalCompositeOperation='destination-in';const m=c.createRadialGradient(220,140,20,220,140,150);m.addColorStop(0,'#000');m.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=m;c.fillRect(0,0,440,260);c.globalCompositeOperation='source-over';
  const n=unlockList.length;unlockList.forEach((sp,k)=>{const ph=(ts*1.2+k*.4)%3;drawIcon(c,sp,0,220+(k-(n-1)/2)*150,150+Math.sin(ts*2+k)*3,n>1?150:180,ph<.35?'atk':ph<1.7?'idle0':ph<2.6?'idle1':'cast');});
  for(let i=0;i<14;i++){const a=ts*.8+i*.45,r=90+Math.sin(ts*2+i)*14;c.globalAlpha=.5+.5*Math.sin(ts*3+i);star(c,220+Math.cos(a)*r*1.5,140+Math.sin(a)*r*.75,2.5+i%3,'#ffe27a');}
  c.globalAlpha=1;
}

// ====== Chọn đội đầu màn ======
const prepEl=document.getElementById('prep');let prepDeck=[];
function iconCanvas(w,h,draw){const cv2=document.createElement('canvas');cv2.width=w*2;cv2.height=h*2;const c=cv2.getContext('2d');c.scale(2,2);draw(c);return cv2;}
function showPrep(){
  G.phase='prep';prepEl.hidden=false;
  const L=G.L,max=deckSize(L),avail=unlockedAt(L);
  prepDeck=save.deck.filter(s=>avail.includes(s)).slice(0,max);
  for(const s of avail)if(prepDeck.length<max&&!prepDeck.includes(s)&&!save.deck.includes(s))prepDeck.push(s);
  document.getElementById('prepWorld').textContent=`${BIOMES[G.b].name} · ${G.b+1}-${G.i+1} · ${G.q.filter(x=>x.wave).length} đợt tấn công`;
  document.getElementById('prepTitle').textContent=G.i===4?`Màn ${L} · Trận trùm`:`Màn ${L}`;
  const el=document.getElementById('prepEnemies');el.innerHTML='';
  const types=[...new Set(G.q.filter(x=>x.type).map(x=>x.type))];
  if(types.includes('splitter')||types.includes('boss'))types.push('mini');
  const ord=['walker','runner','shield','brute','splitter','mini','hopper','boss'];
  types.sort((a,b)=>ord.indexOf(a)-ord.indexOf(b));
  for(const ty of types){const d=document.createElement('div');d.className='ecard';
    const sc={boss:.95,brute:.9,mini:1.2}[ty]||.85;
    d.appendChild(iconCanvas(72,72,c=>drawEnemyIcon(c,ty,G.b,36,36,68)));
    d.insertAdjacentHTML('beforeend',`${BIOMES[G.b].en[ty]}<span>${ETYPES[ty].label}</span>`);el.appendChild(d);}
  const pk=document.getElementById('prepPick');pk.innerHTML='';
  for(const sp of avail){const S=SPECIES[sp],b=document.createElement('button');b.className='pk';b.dataset.sp=sp;
    b.appendChild(iconCanvas(60,60,c=>drawIcon(c,sp,0,30,30,58)));
    b.insertAdjacentHTML('beforeend',`<b>${S.name}</b><small>${ROLE_LABEL[S.role]} · <span class="c">${S.cost}</span></small>${S.unlock===L?'<span class="new">MỚI</span>':''}<span class="n" hidden></span>`);
    b.onclick=()=>{const i=prepDeck.indexOf(sp);if(i>=0)prepDeck.splice(i,1);else if(prepDeck.length<max)prepDeck.push(sp);refreshPrep();};
    pk.appendChild(b);}
  refreshPrep();
}
function refreshPrep(){
  const max=deckSize(G.L);
  document.getElementById('prepCount').textContent=`${prepDeck.length}/${max}`;
  document.querySelectorAll('#prepPick .pk').forEach(b=>{const i=prepDeck.indexOf(b.dataset.sp);b.classList.toggle('on',i>=0);const n=b.querySelector('.n');n.hidden=i<0;n.textContent=i+1;});
  const dk=document.getElementById('prepDeck');dk.innerHTML='';
  for(let i=0;i<max;i++){const s=document.createElement('div');s.className='slot';const sp=prepDeck[i];if(sp)s.appendChild(iconCanvas(44,44,c=>drawIcon(c,sp,0,22,22,43)));dk.appendChild(s);}
  document.getElementById('prepGo').disabled=!prepDeck.length;
}
document.getElementById('prepGo').onclick=()=>{
  if(!prepDeck.length)return;
  G.deck=prepDeck.slice();save.deck=[...G.deck,...save.deck.filter(s=>!G.deck.includes(s))];persist();
  prepEl.hidden=true;G.phase='play';buildCards();setBanner(`${BIOMES[G.b].short} ${G.b+1}-${G.i+1}`,2.5);
};

// ====== Thẻ ======
const cardsEl=document.getElementById('cards');let cardEls={};
function buildCards(){
  cardsEl.innerHTML='';cardEls={};
  const RC={gen:'#3a8a6a',shoot:'#8a3a4a',wall:'#4a6a3a',lob:'#9a4a2a',trap:'#6a4a2a',melee:'#3a7a4a',beam:'#2a5a9a',heal:'#4a8a5a',aura:'#7a4aa0',roar:'#a0402a'};
  const RI={gen:'✦',shoot:'➶',wall:'⛨',lob:'☄',trap:'✸',melee:'⚔',beam:'≋',heal:'✚',aura:'❋',roar:'✺'};
  G.deck.forEach((sp,idx)=>{const S=SPECIES[sp];
    const bt=document.createElement('button');bt.className='card';bt.id='card-'+sp;bt.title=`${S.name}: ${S.desc}`;bt.style.setProperty('--rc',RC[S.role]);
    const pt=document.createElement('div');pt.className='pt';
    pt.appendChild(iconCanvas(70,70,c=>drawIcon(c,sp,0,35,50,100)));
    pt.insertAdjacentHTML('beforeend',`<span class="key">${idx+1}</span><span class="role">${RI[S.role]}</span><span class="cd"></span><span class="cdt"></span>`);
    bt.appendChild(pt);bt.insertAdjacentHTML('beforeend',`<span class="cost"><i></i>${S.cost}</span><span class="nm">${S.name}</span>`);
    bt.addEventListener('click',()=>selectCard(sp));cardsEl.appendChild(bt);cardEls[sp]=bt;});
}
function selectCard(sp){if(!G||G.phase!=='play'||G.over)return;G.shovel=false;G.sel=G.sel===sp?null:sp;G.bagSel=[];renderBag();updateTools();}
function updateCards(){for(const sp in cardEls){const el=cardEls[sp],S=SPECIES[sp],cd=G.cds[sp];el.classList.toggle('poor',G.energy<S.cost);el.classList.toggle('sel',G.sel===sp);el.classList.toggle('ready',cd<=0);el.querySelector('.cd').style.setProperty('--p',(cd/S.cool).toFixed(3));const t=el.querySelector('.cdt'),v=cd>0?Math.ceil(cd):'';if(t.textContent!=String(v))t.textContent=v;}}
const energyEl=document.getElementById('energy'),energyBox=document.getElementById('energyBox');
function flashEnergy(){energyBox.classList.remove('flash');void energyBox.offsetWidth;energyBox.classList.add('flash');}

// ====== Công cụ ======
const tShovel=document.getElementById('tShovel'),tSpeed=document.getElementById('bSpeed'),bPause=document.getElementById('bPause'),tBag=document.getElementById('tBag'),bagEl=document.getElementById('bag');
function updateTools(){if(!G)return;tShovel.classList.toggle('on',G.shovel);document.getElementById('bSpeedTxt').textContent='x'+G.speed;tSpeed.classList.toggle('on',G.speed>1);bPause.classList.toggle('on',!!G.paused);bPause.innerHTML=G.paused?PLAY_SVG:PAUSE_SVG;tBag.classList.toggle('on',!bagEl.hidden);}
tShovel.onclick=()=>{if(!G||G.phase!=='play')return;G.shovel=!G.shovel;G.sel=null;updateTools();};
tSpeed.onclick=()=>{if(!G)return;G.speed=G.speed>=3?1:G.speed+1;updateTools();};
const PAUSE_SVG='<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',PLAY_SVG='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
function quickPause(){if(!G||G.over||G.phase!=='play')return;G.paused=!G.paused;updateTools();}
bPause.onclick=quickPause;
tBag.onclick=()=>{if(!G)return;bagEl.hidden=!bagEl.hidden;if(bagEl.hidden){G.bagSel=[];}renderBag();updateTools();};
document.getElementById('bagClose').onclick=()=>{bagEl.hidden=true;G.bagSel=[];renderBag();updateTools();};
const pauseOv=document.getElementById('pauseOv');
function setPause(on){if(!G||G.over)return;if(G.phase!=='play'){pauseOv.hidden=!on;if(on)document.getElementById('pauseSub').textContent=`Màn ${G.L} · ${BIOMES[G.b].name}`;return;}G.paused=on;pauseOv.hidden=!on;if(on)document.getElementById('pauseSub').textContent=`Màn ${G.L} · ${BIOMES[G.b].name}`;updateTools();}
document.getElementById('tMenu').onclick=()=>setPause(true);
function toggleFull(){const d=document,el=d.documentElement;try{if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d);}else{const r=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);if(r&&r.catch)r.catch(()=>{});}}catch(e){}}
document.getElementById('tFull').onclick=toggleFull;document.querySelectorAll('.snd-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();auCycle();});auApply();
document.addEventListener('fullscreenchange',()=>requestAnimationFrame(()=>{resize();if(typeof resizeHome==='function')resizeHome();}));
window.addEventListener('keydown',e=>{if((e.key==='f'||e.key==='F')&&!e.ctrlKey&&!e.metaKey&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName))toggleFull();});
document.getElementById('pResume').onclick=()=>setPause(false);
document.getElementById('pRestart').onclick=()=>newGame(G.L);
document.getElementById('pHome').onclick=()=>{pauseOv.hidden=true;showHome();};

// ====== Túi trang bị ======
const BAG_MAX=12;
function renderBag(){
  if(!G)return;
  const n=G.bag.length,badge=document.getElementById('bagBadge');badge.hidden=!n;badge.textContent=n;
  document.getElementById('bagCount').textContent=`${n}/${BAG_MAX}`;
  if(bagEl.hidden)return;
  const grid=document.getElementById('bagGrid');grid.innerHTML='';
  for(let i=0;i<BAG_MAX;i++){const id=G.bag[i],b=document.createElement('button');
    if(!id){b.className='it empty';b.disabled=true;grid.appendChild(b);continue;}
    b.className='it'+(G.bagSel.includes(i)?' on':'')+(IT(id).star?' star':'');b.title=IT(id).name;
    b.appendChild(iconCanvas(44,44,c=>drawItem(c,id,22,22,40)));
    b.onpointerdown=ev=>startItemDrag(ev,i);
    grid.appendChild(b);}
  const info=document.getElementById('bagInfo'),mb=document.getElementById('bagMerge'),cl=document.getElementById('bagClear');
  const sel=G.bagSel.map(i=>G.bag[i]);mb.hidden=true;cl.hidden=!sel.length;
  const desc=id=>`<b>${IT(id).name}</b>${IT(id).star?' <span style="color:var(--gold)">★</span>':''}<br><span class="st">${statLines(id).join(' · ')}</span><br><span class="fx">✦ ${fxLine(id)}</span>`;
  if(!sel.length)info.innerHTML=n?'Kéo một món thả vào nhân vật để trang bị (tối đa 3 ô). Bấm chọn 2 món thường để ghép.':'Túi trống. Hạ yêu ma để nhặt trang bị rơi ra.';
  else if(sel.length===1)info.innerHTML=desc(sel[0])+'<br>Kéo thả vào nhân vật, hoặc bấm vào nhân vật trên sân để trang bị.';
  else{const[a,b]=sel;if(!IT(a).star&&!IT(b).star){const k=comboKey(a,b);info.innerHTML=`${IT(a).name} + ${IT(b).name} <span class="arrow2">→</span> ${desc(k)}<br><small>Món chọn trước quyết định hình dáng, đổi thứ tự chọn để ra món khác.</small>`;mb.hidden=false;}
    else info.innerHTML='Chỉ ghép được 2 món thường (không có ★).';}
}
document.getElementById('bagClear').onclick=()=>{G.bagSel=[];renderBag();};
document.getElementById('bagMerge').onclick=()=>{
  const sel=G.bagSel.slice().sort((a,b)=>b-a),[ia,ib]=G.bagSel,k=comboKey(G.bag[ia],G.bag[ib]);
  for(const i of sel)G.bag.splice(i,1);G.bag.push(k);G.bagSel=[G.bag.length-1];
  addText(W-140,60,`Ghép: ${IT(k).name}`,'#ffd23f',1.6,18);renderBag();
};
function addToBag(id,x,y){if(G.bag.length>=BAG_MAX){addText(x,y,'Túi đầy','#ffb3b3');return false;}G.bag.push(id);addText(x,y,'+ '+IT(id).name,'#ffe27a',1.3);tBag.classList.remove('ping');void tBag.offsetWidth;tBag.classList.add('ping');renderBag();return true;}
function returnItems(b){for(const id of b.items)if(G.bag.length<BAG_MAX)G.bag.push(id);b.items=[];renderBag();}
const FXK=['regen','thorns','burn','bleed','poison','slow','double','doubleCh','chain','pierce','execute','freezeCh','stunCh','rage','dodge','barrier','healAura','stunBite','frostArmor','gold','lifesteal','revive','critFreeze'];
function emptyMods(){const m={dmg:0,rate:0,hp:0,crit:0,critx:2,gen:0,armor:0};for(const k of FXK)m[k]=0;return m;}
function recalc(b){
  const m=emptyMods();for(const id of b.items){for(const[k,v]of Object.entries(IT(id).st))m[k]+=v;for(const[k,v]of Object.entries(IT(id).fx))m[k]+=v;}
  b.m=m;const S=SPECIES[b.sp],T=TIERS[b.tier],mx=S.hp*T.hp*(1+m.hp);b.hp=b.maxHp?b.hp/b.maxHp*mx:mx;b.maxHp=mx;
}
function equip(b){
  const i=G.bagSel[0],id=G.bag[i];if(id===undefined)return;
  if(b.items.length>=3){addText(cellCX(b.c),rowCY(b.r)-40,'Đã đủ 3 ô','#ffb3b3');return;}
  b.items.push(id);G.bag.splice(i,1);G.bagSel=[];recalc(b);
  addText(cellCX(b.c),rowCY(b.r)-46,IT(id).name,'#ffe27a',1.4);burst(cellCX(b.c),rowCY(b.r),'#ffe27a',14,120);bagEl.hidden=true;renderBag();updateTools();
}

// ====== Đặt / ghép nhân vật ======
const beastAt=(r,c)=>G.beasts.find(b=>b.r===r&&b.c===c);
function makeBeast(sp,tier,r,c){const S=SPECIES[sp];const b={sp,tier,r,c,hp:0,maxHp:0,cd:S.role==='gen'?6:.5,t:Math.random()*5,ph:Math.random()*6,flash:0,seq:++G.seq,pop:0,items:[],aura:0,atk:0,revived:false,dbl:0};recalc(b);return b;}
function place(sp,r,c){
  const S=SPECIES[sp];
  if(G.bossLeft&&cellCX(c)>G.bossLeft-CW/2){addText(cellCX(c),rowCY(r),'Trùm đang chiếm ô này','#ffb3b3');return;}
  if(G.cds[sp]>0){addText(cellCX(c),rowCY(r),'Đang hồi','#ffb3b3');return;}
  if(G.energy<S.cost){flashEnergy();addText(cellCX(c),rowCY(r),'Thiếu Linh Khí','#ffb3b3');return;}
  G.energy-=S.cost;G.cds[sp]=S.cool;
  const b=makeBeast(sp,0,r,c);G.beasts.push(b);sfx('place');burst(cellCX(c),rowCY(r)+20,'#ffffff',10,80);
  G.sel=null;updateTools();
  if(canMerge(b))addText(cellCX(c),rowCY(r)-50,'Có thể tiến hóa!',TIERS[1].col,1.4);
}
function sameCount(nb){return G.beasts.filter(b=>b.sp===nb.sp&&b.tier===nb.tier).length;}
function canMerge(nb){return nb.tier<3&&!nb.evo&&G.beasts.filter(b=>b.sp===nb.sp&&b.tier===nb.tier&&!b.evo).length>=3;}
function removeBeast(b,died){if(died)sfx('bdie');const i=G.beasts.indexOf(b);if(died&&i>=0){const s=.95*TSC[b.tier],cx=cellCX(b.c),cy=rowCY(b.r)+6;addCorpse(girlSprite(b.sp,b.tier,'hurt'),cx-20*PS*s,cy+s*(30-46.5*PS),PS*s,DEATH_STYLE[b.sp]);}if(i>=0)G.beasts.splice(i,1);returnItems(b);if(G.inspect&&G.inspect.b===b)G.inspect=null;}
function tryMerge(nb,picks){
  if(!canMerge(nb)||!picks||picks.length!==2)return false;
  const others=picks;
  const tx=cellCX(nb.c),ty=rowCY(nb.r),nextCol=TIERS[nb.tier+1].col;
  for(const o of others){const ox=cellCX(o.c),oy=rowCY(o.r);
    G.parts.push({x:ox,y:oy,tx,ty,life:.55,max:.55,col:nextCol,type:'bolt'});
    G.parts.push({x:ox,y:oy,life:.5,max:.5,col:nextCol,type:'ring',r:8});
    for(let k=0;k<18;k++)G.parts.push({x:ox+rnd(-18,18),y:oy+rnd(-18,18),tx,ty,life:.55+k*.025,max:.55+k*.025,col:k%3===0?'#ffffff':nextCol,r:rnd(2.2,4.4),type:'home'});
    removeBeast(o);}
  nb.evo={t:0,dur:1.55,from:nb.tier};nb.tier++;nb.maxHp=0;recalc(nb);nb.hp=nb.maxHp;
  G.parts.push({x:tx,y:ty+24,life:1.55,max:1.55,col:nextCol,type:'circle',r:42});
  G.parts.push({x:tx,y:ty,life:.75,max:.75,col:nextCol,type:'ring',r:12});
  addText(tx,ty-64,'✦ ĐANG TIẾN HÓA... ✦','#ffffff',1.35,16);
  return true;
}
function startMergeSel(b){if(!canMerge(b))return;G.mergeSel={b,picks:[]};G.inspect=null;G.sel=null;G.shovel=false;G.bagSel=[];renderBag();updateTools();}
function doMerge(b){startMergeSel(b);}
function finishEvo(b){
  const T=TIERS[b.tier],tx=cellCX(b.c),ty=rowCY(b.r);b.evo=null;b.pop=1.25;
  G.shake=Math.max(G.shake,.4+b.tier*.22);
  G.flashFx={t:.28+b.tier*.08,max:.28+b.tier*.08,col:b.tier===3?'rgba(255,228,120,.38)':T.glow};
  G.parts.push({x:tx,y:ty,life:.9,max:.9,col:T.col,type:'echo',r:16,R:78+b.tier*22});
  G.parts.push({x:tx,y:ty,life:.65,max:.65,col:'#ffffff',type:'ring',r:10});
  G.parts.push({x:tx,y:ty+24,life:1.0,max:1.0,col:T.col,type:'circle',r:48});
  burst(tx,ty,T.col,36+b.tier*10,240);burst(tx,ty,'#ffffff',18,160);
  if(b.tier===3){
    for(let k=0;k<6;k++)burst(tx,ty,`hsl(${k*60},95%,65%)`,8,260);
    setBanner(`★ ${SPECIES[b.sp].name} THỨC TỈNH HUYỀN THOẠI UR! ★`,2.8);
  }
  addText(tx,ty-60,`★ TIẾN HÓA ${T.code}! ★`,T.col,2.0,23);
}

// ====== Hiệu ứng ======
function burst(x,y,col,n,sp){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=rnd(sp*.3,sp);G.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:rnd(.35,.8),max:.8,col,r:rnd(1.5,3.5),type:'spark'});}}
function addText(x,y,text,col='#fff',life=1,size=15){G.texts.push({x,y,text,col,life,max:life,size});}

// ====== Kẻ địch ======
function spawnEnemy(type,row,x){
  const E=ETYPES[type],m=type==='mini'?Math.sqrt(G.mult):G.mult;
  const e={type,row,x:x??W+30,y:rowCY(row)+8,yo:0,hp:E.hp*m,maxHp:E.hp*m,shield:(E.shield||0)*m,maxShield:(E.shield||0)*m,spd:E.spd*rnd(.92,1.08),dmg:E.dmg,sc:E.sc,
    slowT:0,slowP:0,freezeT:0,stunT:0,castT:0,skT:7,tele:null,atkPh:0,burnT:0,burnD:0,bleedT:0,bleedD:0,poisonT:0,poisonN:0,poisonD:0,jumped:false,jump:null,t:Math.random()*3,ph:Math.random()*6,flash:0,biome:G.b,summonT:7,dead:false};
  if(type==='boss')bossInit(e);
  G.enemies.push(e);return e;
}
const NOSHIELD={thorn:1,tal:1,lob:1,trap:1,burn:1,beam:1};
function damage(e,amt,src){
  if(e.dead)return;if(e.type==='boss'&&(e.inv||!e.tgt))return;if(e.armT>0)amt*=1-e.armV;
  if(e.type==='boss'&&e.vsh>0){const a=Math.min(e.vsh,amt);e.vsh-=a;amt-=a;e.flash=.08;if(e.vsh<=0)breakBubble(e);if(amt<=0)return;}
  if(e.shield>0&&!NOSHIELD[src]){const a=Math.min(e.shield,amt);e.shield-=a;amt-=a;if(e.shield<=0)burst(e.x-20,e.y-10,'#ffe2c0',12,120);}
  e.hp-=amt;if(src!=='burn'&&src!=='dot'&&src!=='trap')e.flash=.08;
  if(e.type==='boss'){if(e.phase===1&&e.hp<=e.hp2){e.hp=e.hp2;bossPhase2(e);}else if(e.hp<=0){bossDie(e);}return;}
  if(e.hp<=0){e.dead=true;sfx(e.type==='boss'?'boom':'edie',e.type);enemyCorpse(e);if(e.type==='boss')burst(e.x,e.y-10,'#ff6bd0',50,260);
    if(e.type==='splitter')for(const d of[-18,18]){const m=spawnEnemy('mini',e.row,e.x+d);m.flash=.2;}
    if(e.type==='boss'){for(let k=0;k<5;k++)spawnOrb(e.x+rnd(-40,40),e.y-20,e.y+rnd(-30,30),50,false);
      spawnDrop(e.x,e.y-20,randStar());spawnDrop(e.x-20,e.y-20,pickOne(BASE));}
    else if(Math.random()<ETYPES[e.type].drop)spawnDrop(e.x,e.y-20,pickOne(BASE));
  }
}
function spawnDrop(x,y,id){G.drops.push({x,y,y0:y,vy:-180,vx:rnd(-40,40),id,t:0,fly:false});}

// ====== Linh Khí ======
function spawnOrb(x,y,ty,val,sky){G.orbs.push({x,y,ty,val,t:0,vy:sky?40:-120,vx:sky?0:rnd(-40,40),sky,col:false});}
function collect(o){if(o.col)return;sfx('coin');o.col=true;o.ct=0;o.sx=o.x;o.sy=o.y;}

// ====== Bắn ======
function rollCrit(b,base){const m=b.m;const cr=Math.random()<m.crit;return{dmg:base*(cr?m.critx:1),crit:cr};}
function bDmg(b){return(SPECIES[b.sp].dmg||0)*TIERS[b.tier].dmg*(1+b.m.dmg);}
function fire(b,row){sfx('shoot',b.sp);
  const S=SPECIES[b.sp],x=cellCX(b.c)+22,y=rowCY(b.r)-4,{dmg,crit}=rollCrit(b,bDmg(b));
  const mCol={holy:'#ffb04a',kylan:'#ff7a2a',ech:'#9fe6ff',cu:'#fff36b',lac:'#7af0e0',phuong:'#ff5a3a'}[b.sp]||'#ffffff';
  // Hiệu ứng lóe năng lượng đầu vũ khí khi ra đòn
  G.parts.push({x,y,life:.18,max:.18,col:mCol,type:'ring',r:4+b.tier*2});
  for(let k=0;k<3+b.tier;k++)G.parts.push({x,y,vx:rnd(55,140),vy:rnd(-45,45),life:.22,max:.22,col:k===0?'#ffffff':mCol,r:rnd(1.5,2.8),type:'spark'});
  if(S.role==='lob'){
    let tg=null;for(const e of G.enemies)if(!e.dead&&inR(e,row)&&e.x>cellCX(b.c)-10&&(!tg||e.x<tg.x))tg=e;if(!tg)return;
    G.projs.push({lob:true,x,y,x0:x,tx:Math.max(x+20,tg.x-tg.spd*.8),row,t:0,dur:.8,dmg,crit,sp:b.sp,tier:b.tier,b,yo:0,hit:new Set()});return;}
  G.projs.push({x,y,row,ty:row!==b.r?rowCY(row)-4:undefined,vx:b.sp==='cu'?520:400,dmg,crit,hit:new Set(),sp:b.sp,tier:b.tier,t:0,b,
    pierce:!!S.pierce||b.m.pierce>0,aoe:b.sp==='holy'&&b.tier>=2,chain:(b.sp==='cu'&&b.tier>=2)||b.m.chain>0,chainN:b.m.chain>0?2:1,col:mCol});
}
function applySlow(e,p,t){e.slowP=Math.max(e.slowT>0?e.slowP:0,Math.min(.8,p));e.slowT=Math.max(e.slowT,t);}
function onHit(e,p){
  const b=p.b,m=b?b.m:emptyMods(),hp0=e.hp+e.shield;
  damage(e,p.dmg,p.src||(p.lob?'lob':'proj'));
  const dealt=Math.max(0,Math.min(hp0,p.dmg));
  if(p.crit){addText(e.x,e.y-50,Math.round(p.dmg)+'!','#ffd23f',.8,16);if(m.critFreeze)e.freezeT=Math.max(e.freezeT,m.critFreeze);}
  if(p.sp==='ech'){applySlow(e,.5,p.tier>=2?4:3);if(p.tier===3&&Math.random()<.25)e.freezeT=1.5;}
  if(m.slow)applySlow(e,m.slow,m.slow>=.4?3:2);
  const burn=(p.sp==='phuong'?SPECIES.phuong.fireburn*TIERS[p.tier].dmg:0)+m.burn;
  if(burn>0){e.burnT=3;e.burnD=Math.max(e.burnD,burn);}
  if(m.bleed){e.bleedT=3;e.bleedD=Math.max(e.bleedD,m.bleed);}
  if(m.poison){e.poisonN=Math.min(5,e.poisonN+1);e.poisonT=4;e.poisonD=Math.max(e.poisonD,m.poison);}
  if(m.freezeCh&&Math.random()<m.freezeCh)e.freezeT=Math.max(e.freezeT,1.2);
  if(m.stunCh&&Math.random()<m.stunCh)e.stunT=Math.max(e.stunT,1);
  if(m.execute&&!e.dead&&e.type!=='boss'&&e.hp<e.maxHp*m.execute){damage(e,e.hp+1,'tal');addText(e.x,e.y-58,'Xử trảm!','#ff6a6a',.9,15);}
  if(m.lifesteal&&b)b.hp=Math.min(b.maxHp,b.hp+dealt*m.lifesteal);
  if(m.gold&&e.dead&&!e.goldDone){e.goldDone=1;spawnOrb(e.x,e.y-20,e.y+10,m.gold,false);}
  if(p.aoe){for(const o of G.enemies)if(o!==e&&!o.dead&&Math.abs(o.row-e.row)<=1&&Math.abs(o.x-e.x)<75)damage(o,p.dmg*.45,'proj');G.parts.push({x:e.x,y:e.y-10,life:.35,max:.35,col:'#ffb04a',type:'ring',r:20});}
  if(p.chain||m.chain){const hit=new Set([e]);let from=e;for(let n=0;n<(m.chain?2:1);n++){let best=null,bd=170;for(const o of G.enemies){if(hit.has(o)||o.dead)continue;const d=Math.hypot(o.x-from.x,o.y-from.y);if(d<bd){bd=d;best=o;}}
    if(!best)break;hit.add(best);damage(best,p.dmg*.6,'proj');G.parts.push({x:from.x,y:from.y-10,tx:best.x,ty:best.y-10,life:.18,max:.18,col:'#fff36b',type:'bolt'});from=best;}}
}
const hasTarget=(b,lanes,range=9999)=>G.enemies.some(e=>!e.dead&&(lanes.includes(e.row)||(e.type==='boss'&&e.tgt))&&e.x>cellCX(b.c)-10&&e.x<Math.min(W-5,cellCX(b.c)+range));

// ====== Vòng lặp ======
function update(dt){
  G.time+=dt;
  while(G.qi<G.q.length&&G.q[G.qi].t<=G.time){const it=G.q[G.qi++];if(it.flag)setBanner(it.flag,2);else{spawnEnemy(it.type,it.row);G.spawned++;}}
  G.skyT-=dt;if(G.skyT<=0){G.skyT=rnd(8,11);spawnOrb(rnd(BX+40,BX+COLS*CW-40),-20,rnd(BY+60,H-50),25,true);}
  for(const s in G.cds)G.cds[s]=Math.max(0,G.cds[s]-dt);
  // hào quang bướm
  for(const b of G.beasts)b.aura=0;
  for(const a of G.beasts)if(a.sp==='buom'){const v=SPECIES.buom.aura[a.tier];for(const o of G.beasts)if(o!==a&&Math.abs(o.r-a.r)<=1&&Math.abs(o.c-a.c)<=1)o.aura=Math.max(o.aura,v);}
  // Thú
  for(const b of G.beasts.slice()){
    b.t+=dt;b.flash=Math.max(0,b.flash-dt);b.pop=Math.max(0,b.pop-dt*2);b.atkT=Math.max(0,(b.atkT||0)-dt);b.castT=Math.max(0,(b.castT||0)-dt);b.hurtT=Math.max(0,(b.hurtT||0)-dt);
    if(b.evo){b.evo.t+=dt;if(b.evo.t>=b.evo.dur)finishEvo(b);continue;}
    if(b.burnT>0){b.burnT-=dt;hurtBeast(b,b.burnD*dt,true);if(!G.beasts.includes(b))continue;if(Math.random()<dt*8)G.parts.push({x:cellCX(b.c)+rnd(-12,12),y:rowCY(b.r)-10,vx:0,vy:-50,life:.5,max:.5,col:pickOne(['#c86aff','#ff5af0']),r:2,type:'spark'});}
    if(b.slowT>0)b.slowT-=dt;if(b.stunT>0){b.stunT-=dt;continue;}
    if(['heal','aura'].includes(SPECIES[b.sp].role)){b.castCd=(b.castCd??rnd(1,3))-dt;if(b.castCd<=0){b.castCd=rnd(3,5);b.castT=b.castMax=.7;}}
    chargeSkill(b,dt);
    const S=SPECIES[b.sp],T=TIERS[b.tier],x=cellCX(b.c),y=rowCY(b.r),m=b.m;
    if(m.regen)b.hp=Math.min(b.maxHp,b.hp+b.maxHp*m.regen*dt);
    const rate=(S.rate||1)*T.rate/(1+m.rate+b.aura+(m.rage&&b.hp<b.maxHp/2?m.rage:0))*(b.slowT>0?1.7:1);
    if(m.barrier){b.barT=(b.barT??0)-dt;if(b.barT<=0){b.barT=8;b.barrier=b.maxHp*m.barrier;}}
    if(m.healAura)for(const o of G.beasts)if(Math.abs(o.r-b.r)<=1&&Math.abs(o.c-b.c)<=1)o.hp=Math.min(o.maxHp,o.hp+m.healAura*dt);
    switch(S.role){
      case'gen':b.cd-=dt;if(b.cd<=0){b.cd=rnd(S.every-1,S.every+1);spawnOrb(x+10,y,y+20,Math.round(T.gen*(S.genMul||1)*(1+m.gen)),false);b.castT=b.castMax=.7;
        if(S.itemCh&&Math.random()<S.itemCh*(1+b.tier*.5))spawnDrop(x,y-10,pickOne(BASE));}
        if(b.sp==='tho'&&b.tier===3)for(const o of G.beasts)if(o!==b&&Math.abs(o.r-b.r)<=1&&Math.abs(o.c-b.c)<=1)o.hp=Math.min(o.maxHp,o.hp+10*dt);break;
      case'wall':if(b.tier===3)b.hp=Math.min(b.maxHp,b.hp+b.maxHp*.02*dt);break;
      case'trap':for(const e of G.enemies)if(!e.dead&&!e.jump&&inR(e,b.r)&&Math.abs(e.x-x)<48)damage(e,S.dps*T.dmg*(1+m.dmg)*dt,'trap');break;
      case'heal':{const h=S.heal*T.dmg*(1+m.gen)*dt;for(const o of G.beasts)if(Math.abs(o.r-b.r)<=1&&Math.abs(o.c-b.c)<=1&&o.hp<o.maxHp){o.hp=Math.min(o.maxHp,o.hp+h);if(Math.random()<dt*3)G.parts.push({x:cellCX(o.c)+rnd(-15,15),y:rowCY(o.r)+10,vx:0,vy:-60,life:.6,max:.6,col:'#7af08a',r:2.5,type:'spark'});}break;}
      case'aura':break;
      case'shoot':case'lob':{b.cd-=dt;const lanes=(S.tri||(b.tier===3&&(b.sp==='holy'||b.sp==='cu')))?[b.r-1,b.r,b.r+1].filter(r=>r>=0&&r<ROWS):[b.r];
        if(b.cd<=0&&hasTarget(b,lanes)){b.cd=rate;b.atkT=b.atkMax=.36;for(const r of lanes)fire(b,r);if(m.double||(m.doubleCh&&Math.random()<m.doubleCh))b.dbl=.15;}
        if(b.dbl>0){b.dbl-=dt;if(b.dbl<=0)for(const r of lanes)fire(b,r);}break;}
      case'melee':b.cd-=dt;if(b.cd<=0&&hasTarget(b,[b.r],S.range)){b.cd=rate;b.atkT=b.atkMax=.4;sfx('melee');const{dmg,crit}=rollCrit(b,bDmg(b));
        for(const e of G.enemies)if(!e.dead&&inR(e,b.r)&&e.x>x-20&&e.x<x+S.range){onHit(e,{dmg,crit,b,sp:b.sp,tier:b.tier});}
        G.parts.push({x:x+50,y:y-5,life:.25,max:.25,col:'#c8ff9a',type:'slash',r:40});}break;
      case'beam':b.cd-=dt;if(b.cd<=0&&hasTarget(b,[b.r])){b.cd=rate;b.atkT=b.atkMax=.45;sfx('beam');const{dmg,crit}=rollCrit(b,bDmg(b));
        for(const e of G.enemies)if(!e.dead&&inR(e,b.r)&&e.x>x-10)onHit(e,{dmg,crit,b,sp:b.sp,tier:b.tier,src:'beam'});
        G.parts.push({x:x+20,y:y-8,tx:W,ty:y-8,life:.35,max:.35,col:'#8fe3ff',type:'beam',r:10+b.tier*3});}break;
      case'roar':b.cd-=dt;if(b.cd<=0&&hasTarget(b,[b.r],300)){b.cd=rate;b.atkT=b.atkMax=.5;sfx('roar');const{dmg,crit}=rollCrit(b,bDmg(b));
        for(const e of G.enemies)if(!e.dead&&inR(e,b.r)&&e.x>x-10&&e.x<x+300){onHit(e,{dmg,crit,b,sp:b.sp,tier:b.tier});if(!e.jump)e.x+=S.push*(e.type==='boss'?.3:1)*(1+b.tier*.2);}
        G.parts.push({x:x+20,y:y,life:.5,max:.5,col:'#ffd23f',type:'ring',r:20});G.parts.push({x:x+20,y:y,life:.35,max:.35,col:'#ff6b6b',type:'ring',r:10});}break;
    }
  }
  updateSkills(dt);updateBossFx(dt);
  // Đạn
  for(const p of G.projs){
    p.t+=dt;
    if(p.lob){const k=Math.min(1,p.t/p.dur);p.x=p.x0+(p.tx-p.x0)*k;p.yo=-Math.sin(Math.PI*k)*90;
      if(k>=1){p.dead=true;G.parts.push({x:p.x,y:p.y,life:.4,max:.4,col:'#ff9a2a',type:'ring',r:16});burst(p.x,p.y,'#ffb04a',14,140);
        for(const e of G.enemies)if(!e.dead&&!e.jump&&(Math.abs(e.row-p.row)<=(p.tier>=2?1:0)||(e.type==='boss'&&e.tgt))&&Math.abs(e.x-p.x)<(e.row===p.row?60:45))onHit(e,Object.assign({},p,{dmg:e.row===p.row&&Math.abs(e.x-p.x)<30?p.dmg:p.dmg*.6}));}
      continue;}
    p.x+=p.vx*dt;if(p.ty!==undefined)p.y+=(p.ty-p.y)*Math.min(1,dt*8);
    for(const e of G.enemies){
      if(e.dead||!inR(e,p.row)||p.hit.has(e)||e.jump)continue;
      if(Math.abs(e.x-p.x)<20*e.sc+6){p.hit.add(e);onHit(e,p);burst(p.x,p.y,p.col,5,90);if(!p.pierce){p.dead=true;break;}}
    }
    if(p.x>W+30)p.dead=true;
  }
  G.projs=G.projs.filter(p=>!p.dead);
  // Địch
  for(const e of G.enemies){
    if(e.dead)continue;
    e.t+=dt;e.flash=Math.max(0,e.flash-dt);e.slowT=Math.max(0,e.slowT-dt);if(e.slowT<=0)e.slowP=0;e.freezeT=Math.max(0,e.freezeT-dt);e.stunT=Math.max(0,e.stunT-dt);
    let dot=0;if(e.burnT>0){e.burnT-=dt;dot+=e.burnD;}else e.burnD=0;if(e.bleedT>0){e.bleedT-=dt;dot+=e.bleedD;}else e.bleedD=0;if(e.poisonT>0){e.poisonT-=dt;dot+=e.poisonD*e.poisonN;}else e.poisonN=0;
    if(dot){damage(e,dot*dt,'dot');if(e.dead)continue;}
    if(e.armT>0)e.armT-=dt;
    if(e.type==='boss'){bossTick(e,dt);continue;}
    const f=e.freezeT>0||e.stunT>0?0:e.slowT>0?1-e.slowP:1;
    if(e.jump){e.jump.p+=dt/.7;const k=Math.min(1,e.jump.p);e.x=e.jump.x0+(e.jump.x1-e.jump.x0)*k;e.yo=-Math.sin(Math.PI*k)*55;if(k>=1){e.jump=null;e.yo=0;}continue;}
    let blk=null,bx=-1;
    for(const b of G.beasts){if(b.r!==e.row||SPECIES[b.sp].role==='trap')continue;const cx=cellCX(b.c);if(cx<e.x+8&&e.x-cx<46*Math.max(1,e.sc*.8)&&cx>bx){bx=cx;blk=b;}}
    if(blk&&e.type==='hopper'&&!e.jumped){e.jumped=true;if(!SPECIES[blk.sp].tall){e.jump={x0:e.x,x1:bx-62,p:0};continue;}addText(e.x,e.y-40,'Chặn!','#fff');}
    if(blk){
      const raw=e.dmg*(e.atkBuff||1)*dt*f,bm=blk.m;let d=raw*(1-Math.min(.7,bm.armor))*(1-Math.min(.6,bm.dodge));if(blk.barrier>0){const a=Math.min(blk.barrier,d);blk.barrier-=a;d-=a;}blk.hp-=d;blk.hurtT=.15;e.eating=true;e.atkPh=(e.atkPh||0)+dt*1.8*f;
      if(Math.floor(e.atkPh-.45)!==e.bite){e.bite=Math.floor(e.atkPh-.45);blk.flash=.1;
        const bCol=e.biome===0?'#ffb3d0':e.biome===1?'#ff9a3d':'#7af0e0';
        G.parts.push({x:bx+18,y:rowCY(e.row)-6,life:.28,max:.28,col:'#ffffff',type:'bite',r:11*Math.min(1.6,e.sc)});
        burst(bx+16,rowCY(e.row)-4,bCol,5,110);
        if(bm.stunBite&&Math.random()<bm.stunBite){e.stunT=1;addText(e.x,e.y-50,'Choáng!','#ffd23f',.8,14);}if(bm.frostArmor)applySlow(e,bm.frostArmor,2);if(bm.dodge&&Math.random()<bm.dodge)addText(bx,rowCY(e.row)-40,'Né!','#bff2ff',.6,13);}
      const th=(blk.sp==='rua'&&blk.tier>=2?.6:0)+bm.thorns;if(th)damage(e,raw*th,'thorn');
      if(blk.hp<=0){
        if(blk.sp==='phuong'&&!blk.revived){blk.revived=true;blk.hp=blk.maxHp*.5;burst(bx,rowCY(e.row),'#ffb04a',30,200);addText(bx,rowCY(e.row)-40,'Hồi sinh!','#ffb04a',1.4,18);}
        else if(bm.revive&&!blk.itemRev){blk.itemRev=true;blk.hp=blk.maxHp*.6;burst(bx,rowCY(e.row),'#ff8ab0',30,200);addText(bx,rowCY(e.row)-40,'Tiên Dược hồi sinh!','#ff8ab0',1.4,16);}
        else{removeBeast(blk,true);burst(bx,rowCY(e.row),'#c9c2a8',14,120);}}
    } else{e.eating=false;const gm=gaitMul(e);e.x-=e.spd*f*dt*(e.castT>0?0:1)*gm;
      if(f>0){const mv=MOVE[e.biome][e.type],ph=gaitPh(e),st=mv.m==='hop'||mv.m==='stomp'?(mv.m==='hop'?ph:(ph*2)%1):e.type==='runner'?(ph*2)%1:-1;
        if(st>=0&&e.lastSt!==undefined&&st<e.lastSt){
          const stepCol=e.biome===0?'rgba(220,235,210,.7)':e.biome===1?'rgba(255,180,90,.8)':'rgba(160,245,255,.75)';
          if(e.biome===2)G.parts.push({x:e.x,y:e.y+26,life:.35,max:.35,col:'rgba(160,245,255,.55)',type:'ring',r:4});
          for(let i=0;i<(mv.m==='stomp'?6:3);i++)G.parts.push({x:e.x+rnd(-12,14),y:e.y+26,vx:rnd(12,68),vy:rnd(-45,-12),life:.42,max:.42,col:stepCol,r:rnd(1.5,3.2),type:'spark'});
          if(mv.m==='stomp'&&e.type==='brute')G.shake=Math.max(G.shake,.18);}
        e.lastSt=st;}}
    if(e.type==='boss')bossTick(e,dt);
    if(e.x<BX-20){const tl=G.tal[e.row];
      if(tl.state==='ready'){tl.state='go';sfx('warn');setBanner('Bùa Hộ Mệnh!',1.2);}
      else if(tl.state!=='go'&&e.x<BX-60){lose();return;}}
  }
  G.enemies=G.enemies.filter(e=>!e.dead);
  // Bùa
  for(const tl of G.tal){if(tl.state!=='go')continue;tl.x+=650*dt;
    for(const e of G.enemies){if(e.row!==tl.row||Math.abs(e.x-tl.x)>=40)continue;if(e.type!=='boss')damage(e,99999,'tal');else if(!e.talHit){e.talHit=true;damage(e,e.maxHp*.35,'tal');}}
    if(Math.random()<.7)G.parts.push({x:tl.x-10,y:rowCY(tl.row)+rnd(-20,20),vx:-60,vy:rnd(-20,20),life:.5,max:.5,col:'#ffd23f',r:3,type:'spark'});
    if(tl.x>W+40)tl.state='used';}
  // Linh khí
  for(const o of G.orbs){o.t+=dt;
    if(o.col){o.ct+=dt*2.2;const k=Math.min(1,o.ct);o.x=o.sx+(30-o.sx)*k*k;o.y=o.sy+(-20-o.sy)*k*k;if(k>=1){o.done=true;G.energy+=o.val;}continue;}
    if(o.sky){if(o.y<o.ty)o.y+=o.vy*dt;}else{o.vy+=320*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;if(o.y>o.ty){o.y=o.ty;o.vy=0;o.vx=0;}}
    if(o.t>9)collect(o);}
  G.orbs=G.orbs.filter(o=>!o.done);
  // Trang bị rơi
  for(const d of G.drops){d.t+=dt;
    if(!d.fly){d.vy+=420*dt;d.y+=d.vy*dt;d.x+=d.vx*dt;if(d.y>d.y0+20){d.y=d.y0+20;d.vy*=-.35;d.vx*=.5;}if(d.t>1.1){d.fly=true;d.sx=d.x;d.sy=d.y;d.ft=0;}}
    else{d.ft+=dt*2;const k=Math.min(1,d.ft);d.x=d.sx+(W-40-d.sx)*k*k;d.y=d.sy+(-30-d.sy)*k*k;if(k>=1){d.done=true;addToBag(d.id,W-150,40);}}}
  G.drops=G.drops.filter(d=>!d.done);
  // Hạt
  for(const p of G.parts){p.life-=dt;if(p.type==='spark'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;}else if(p.type==='home'){const k=1-p.life/p.max;p.x+=(p.tx-p.x)*Math.min(1,dt*6*(.5+k*2));p.y+=(p.ty-p.y)*Math.min(1,dt*6*(.5+k*2));}}
  G.parts=G.parts.filter(p=>p.life>0);
  if(G.mergeSel){const ms=G.mergeSel;ms.picks=ms.picks.filter(x=>G.beasts.includes(x));if(!G.beasts.includes(ms.b)||!canMerge(ms.b))G.mergeSel=null;}
  for(const k of G.corpses)k.t+=dt;G.corpses=G.corpses.filter(k=>k.t<k.dur);
  for(const t of G.texts){t.life-=dt;t.y-=28*dt;}G.texts=G.texts.filter(t=>t.life>0);
  if(G.banner){G.banner.t-=dt;if(G.banner.t<=0)G.banner=null;}
  if(G.inspect){G.inspect.t-=dt;if(G.inspect.t<=0&&!bagEl.hidden)G.inspect.t=.1;if(G.inspect.t<=0||!G.beasts.includes(G.inspect.b))G.inspect=null;}
  ambient(dt);
  if(G.qi>=G.q.length&&G.enemies.length===0&&!G.over){if(!G.clearT){G.clearT=0;setBanner('Đã quét sạch yêu ma!',1.8);for(const o of G.orbs)collect(o);}G.clearT+=dt;if(G.clearT>2&&!G.drops.length&&!G.corpses.length&&!G.skills.length)win();}
}
function ambient(dt){
  if(G.amb.length<40&&Math.random()<dt*14){
    if(G.b===0)G.amb.push({x:rnd(0,W),y:-10,vx:rnd(-20,-5),vy:rnd(20,40),r:rnd(2,4),a:rnd(0,6),k:0});
    else if(G.b===1)G.amb.push({x:rnd(0,W),y:-10,vx:rnd(-30,-10),vy:rnd(15,30),r:rnd(1,2.5),a:0,k:1});
    else G.amb.push({x:rnd(BX,W),y:H+10,vx:rnd(-5,5),vy:-rnd(20,45),r:rnd(1.5,4),a:rnd(0,6),k:2});}
  for(const a of G.amb){a.x+=a.vx*dt+(a.k===2?Math.sin(G.time*2+a.a)*8*dt:0);a.y+=a.vy*dt;a.a+=dt*2;}
  G.amb=G.amb.filter(a=>a.y>-20&&a.y<H+20&&a.x>-20);
}
function win(){G.over=true;sfx('win');if(G.L>save.done){save.done=G.L;persist();}bagEl.hidden=true;updateTools();
  const last=G.L>=15,next=ORDER.find(s=>SPECIES[s].unlock===G.L+1);
  showMsg(last?'Thủ thành toàn thắng!':'Giữ đền thành công!',last?'Bạn đã quét sạch yêu ma ở cả ba thế giới.':`Màn ${G.L} hoàn tất.${next?` Bạn nhận được nhân vật mới: ${SPECIES[next].name}. Thông tin đã mở khóa trong Sổ tay.`:''}`,last?'Chơi lại màn 15':'Màn tiếp',()=>newGame(last?15:G.L+1));}
function lose(){G.over=true;sfx('lose');bagEl.hidden=true;updateTools();showMsg('Đền đã thất thủ','Yêu ma lọt qua hàng đã dùng Bùa Hộ Mệnh. Thử ghép nhân vật sớm hơn và lắp trang bị cho nhân vật chủ lực.','Chơi lại',()=>newGame(G.L));}

// ====== Hoạt ảnh chết ======
const CDUR={pdust:2.4,stone:3,shatter:1.1,burn:1.4,crumble:1.5,drift:1.7,soul:1.4,sparkle:.9,melt:1.3,spin:1.1},PRE=.22;
const eo=q=>1-(1-q)**3;
function addCorpse(img,x0,y0,ps,style){
  const k={img,x0,y0,ps,style,t:-PRE,dur:CDUR[style]};
  const cx=x0+img.width*ps/2,cy=y0+img.height*ps/2;
  if(['shatter','burn','crumble','drift','pdust','stone'].includes(style))k.bl=blocksOf(img).map(b=>{const o={sx:b.sx,sy:b.sy,col:b.col,r:Math.random(),d:0,vx:0,vy:0};
    if(style==='pdust'){o.d=o.r*.9+(1-b.sy/img.height)*.3;o.vx=rnd(-40,40);o.vy=-rnd(20,90);return o;}
    if(style==='stone'){o.d=1+(b.sy/img.height)*.0+o.r*.5;o.vx=rnd(-50,50);o.vy=rnd(-60,0);o.col=['#d8c08a','#c8a870','#b8986a','#e0cc9a'][Math.floor(o.r*4)];return o;}
    if(style==='shatter'){o.vx=(b.sx-20)*6.5+rnd(-75,75);o.vy=rnd(-240,-70);}
    else if(style==='burn'){o.d=(1-b.sy/48)*.42+o.r*.1;o.vx=rnd(-18,18);o.vy=-rnd(45,115);}
    else if(style==='crumble'){o.d=o.r*.15;o.vx=rnd(-34,34);o.vy=rnd(-45,0);}
    else{o.vx=rnd(24,78);o.vy=rnd(-45,10);o.d=o.r*.3;}return o;});
  // Hiệu ứng nổ đặc trưng ngay lúc gục ngã theo từng kiểu chết
  const ringCol={burn:'#ff7a2a',shatter:'#bff2ff',soul:'#9ef6ff',crumble:'#c8b89a',melt:'#7ad6ff',sparkle:'#ffe27a',spin:'#e2e8f0',drift:'#a855f7'}[style]||'#ffffff';
  G.parts.push({x:cx,y:cy,life:.45,max:.45,col:ringCol,type:'ring',r:8});
  if(style==='burn')burst(cx,cy,'#ff8a2a',16,150);
  else if(style==='shatter')burst(cx,cy,'#e6fbff',18,190);
  else if(style==='soul')G.parts.push({x:cx,y:y0+img.height*ps*.9,life:.7,max:.7,col:'#9ef6ff',type:'circle',r:22});
  else if(style==='crumble')burst(cx,y0+img.height*ps*.8,'#b4a48a',14,120);
  else if(style==='sparkle')burst(cx,cy,'#ffe27a',26,185);
  else if(style==='melt')burst(cx,y0+img.height*ps*.85,'#7ad6ff',12,110);
  G.corpses.push(k);
}
function drawCorpses(c){
  c.imageSmoothingEnabled=false;
  for(const k of G.corpses){const ps=k.ps,W2=k.img.width*ps,H2=k.img.height*ps,cx=k.x0+W2/2,cyb=k.y0+H2*.97;
    if(k.t<0){const q=1+k.t/PRE,sh=Math.sin(q*55)*2.6*(1-q);c.drawImage(k.img,k.x0+sh,k.y0,W2,H2);c.globalAlpha=.85*Math.abs(Math.sin(q*Math.PI*3));c.drawImage(silhouette(k.img),k.x0+sh,k.y0,W2,H2);c.globalAlpha=1;continue;}
    const p=k.t/k.dur;
    if(k.style==='stone'&&k.t<1){c.drawImage(silhouette(k.img,'#7a7a84'),k.x0,k.y0,W2,H2);c.globalAlpha=Math.min(1,k.t*1.5);c.strokeStyle='#3a3a44';c.lineWidth=2;c.beginPath();for(let i=0;i<6;i++){const sx2=k.x0+W2*(.2+i*.12),sy2=k.y0+H2*(.2+(i%3)*.2);c.moveTo(sx2,sy2);c.lineTo(sx2+18*Math.sin(i*2),sy2+26);c.lineTo(sx2+4,sy2+44);}c.stroke();c.globalAlpha=1;continue;}
    if(k.bl){const bs=2*ps,ground=k.y0+(k.img.height-3)*ps;
      for(const b of k.bl){let x=k.x0+b.sx*ps,y=k.y0+b.sy*ps,a=1,col=b.col;const tt=Math.max(0,k.t-b.d);
        switch(k.style){
          case'shatter':{const e2=eo(Math.min(1,tt/k.dur));x+=b.vx*k.dur*.75*e2;y+=b.vy*k.dur*.55*e2+280*tt*tt;a=1-p*p;if(Math.sin(tt*30+b.r*12)>.65)col='#ffffff';break;}
          case'burn':if(k.t>b.d){x+=b.vx*tt+Math.sin(tt*9+b.r*9)*4;y+=b.vy*tt*eo(Math.min(1,tt*1.6));a=1-Math.min(1,tt/.75);col=a>.6?'#fff0a0':a>.3?'#ff8a2a':'#3a1a1a';}else if(k.t>b.d-.16)col='#ffe27a';break;
          case'crumble':x+=b.vx*tt*.55;y=Math.min(ground-b.r*4*ps,y+b.vy*tt+620*tt*tt);a=p>.6?1-(p-.6)/.4:1;break;
          case'pdust':if(k.t>b.d){x+=b.vx*tt+Math.sin(tt*5+b.r*9)*6;y+=b.vy*tt;a=1-Math.min(1,tt/1.2);col=b.r<.5?'#b06aff':'#6a2a9a';}break;
          case'stone':if(k.t>b.d){x+=b.vx*tt*.3;y=Math.min(ground-b.r*10,y+b.vy*tt+700*tt*tt);}a=p>.75?1-(p-.75)/.25:1;col=b.col;break;
          case'drift':x+=b.vx*tt*.85+Math.sin(tt*4.5+b.r*6)*9*Math.min(1,tt*3);y+=b.vy*tt*.65+24*tt*tt;a=1-p*p;break;}
        if(a<=0)continue;c.globalAlpha=a;c.fillStyle=col;c.fillRect(x,y,bs+.5,bs+.5);}
      c.globalAlpha=1;continue;}
    c.save();
    switch(k.style){
      case'soul':
        c.globalAlpha=Math.max(0,1-p*1.2);c.drawImage(k.img,k.x0,k.y0+p*10,W2,H2);
        c.globalAlpha=.72*(1-p);c.drawImage(silhouette(k.img,'#dff6ff'),k.x0+Math.sin(p*14)*8,k.y0-p*72,W2,H2);
        for(let i=0;i<3;i++){c.globalAlpha=(1-p)*.8;circ(c,cx+Math.sin(p*10+i*2.1)*18,cyb-p*80-i*14,3*(1-p),'#9ef6ff');}
        break;
      case'sparkle':
        c.translate(cx,k.y0+H2/2);c.rotate(p*7.5);c.scale(1-p,1-p);c.globalAlpha=1-p*.45;c.drawImage(k.img,-W2/2,-H2/2,W2,H2);
        for(let i=0;i<4;i++){const a=p*6+i*1.57;star(c,Math.cos(a)*28*p,Math.sin(a)*28*p,4*(1-p),'#ffe27a');}
        break;
      case'melt':c.translate(cx,cyb);c.scale(1+p*.8,Math.max(.05,1-p));c.globalAlpha=1-p*.55;c.drawImage(k.img,-W2/2,-H2,W2,H2);break;
      case'spin':c.translate(cx+p*36,k.y0+H2/2-Math.sin(p*Math.PI)*38+p*p*44);c.rotate(p*11);c.globalAlpha=1-p;c.drawImage(k.img,-W2/2,-H2/2,W2,H2);break;}
    c.restore();
    if(k.style==='melt'){
      c.globalAlpha=.58*(1-p*p);ell(c,cx,cyb,16*ps*(.4+p),3.4*ps*(.4+p),'#7ad6ff');
      for(let i=0;i<3;i++){const bx=cx+(i-1)*12*p,by=cyb-2-Math.abs(Math.sin(p*12+i*2))*7;c.strokeStyle='#e6fbff';c.lineWidth=1;c.beginPath();c.arc(bx,by,2.2*(1-p*.6),0,7);c.stroke();}
      c.globalAlpha=1;
    }
  }
}

// ====== Thanh tiến trình màn ======
let wbProg=0;
function buildWave(){
  wbProg=0;document.getElementById('wbWorld').textContent=BIOMES[G.b].short;document.getElementById('wbLvl').textContent=`${G.b+1}-${G.i+1}`;
  const mk=document.getElementById('wbMarks');mk.innerHTML='';let n=0;
  for(const it of G.q){if(it.type){n++;if(it.type==='boss'){const d=document.createElement('span');d.className='wb-boss';d.style.left=(n/G.total*100)+'%';d.title='Trùm';mk.appendChild(d);}}
    else if(it.flag){const d=document.createElement('span');d.className='wb-flag';d.style.left=(n/G.total*100)+'%';mk.appendChild(d);}}
  const hd=document.getElementById('wbHead');hd.innerHTML='';hd.appendChild(iconCanvas(30,30,c=>drawEnemyIcon(c,'walker',G.b,15,15,30)));
}
function updateWave(dt){const tgt=G.spawned/G.total;wbProg+=(tgt-wbProg)*Math.min(1,dt*3);const pc=(wbProg*100).toFixed(2)+'%';
  document.getElementById('wbFill').style.width=pc;document.getElementById('wbHead').style.left=pc;
  document.getElementById('wbCount').textContent=`${G.spawned}/${G.total}`;}

// ====== Kéo thả trang bị ======
function cellFromClient(x,y){const r=cv.getBoundingClientRect();if(x<r.left||x>r.right||y<r.top||y>r.bottom)return null;return cellOf({x:(x-r.left)/r.width*W,y:(y-r.top)/r.height*H});}
function startItemDrag(ev,i){
  ev.preventDefault();const sx=ev.clientX,sy=ev.clientY,id=G.bag[i];let drag=false,ghost=null;
  const move=e=>{if(!drag&&Math.hypot(e.clientX-sx,e.clientY-sy)>6){drag=true;ghost=document.createElement('div');ghost.className='dragghost';ghost.appendChild(iconCanvas(52,52,c=>drawItem(c,id,26,26,46)));document.body.appendChild(ghost);bagEl.classList.add('dragging');G.dragItem=id;}
    if(drag){ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';G.dragCell=cellFromClient(e.clientX,e.clientY);}};
  const up=e=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);
    if(drag){ghost.remove();bagEl.classList.remove('dragging');const cell=cellFromClient(e.clientX,e.clientY);G.dragCell=null;G.dragItem=null;
      const b=cell&&beastAt(cell.r,cell.c);if(b&&G.phase==='play'&&!G.over&&G.bag[i]===id){G.bagSel=[i];equip(b);}
      else{if(cell)addText(cellCX(cell.c),rowCY(cell.r),'Thả vào một nhân vật','#ffb3b3');renderBag();}}
    else{const k=G.bagSel.indexOf(i);if(k>=0)G.bagSel.splice(k,1);else{G.bagSel.push(i);if(G.bagSel.length>2)G.bagSel.shift();}G.sel=null;G.shovel=false;updateTools();renderBag();}};
  window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
}

// ====== Trùm: triệu hồi + chiêu riêng ======



function hurtBeast(b,d,quiet){d*=1-Math.min(.7,b.m.armor);if(b.barrier>0){const a=Math.min(b.barrier,d);b.barrier-=a;d-=a;}b.hp-=d;b.hurtT=.35;if(!quiet){b.flash=.12;addText(cellCX(b.c),rowCY(b.r)-30,'-'+Math.round(d),'#ff6b6b',.9,15);}
  if(b.hp<=0){const x=cellCX(b.c),y=rowCY(b.r);
    if(b.sp==='phuong'&&!b.revived){b.revived=true;b.hp=b.maxHp*.5;burst(x,y,'#ffb04a',30,200);addText(x,y-40,'Hồi sinh!','#ffb04a',1.4,18);}
    else if(b.m.revive&&!b.itemRev){b.itemRev=true;b.hp=b.maxHp*.6;burst(x,y,'#ff8ab0',30,200);addText(x,y-40,'Tiên Dược hồi sinh!','#ff8ab0',1.4,16);}
    else{removeBeast(b,true);burst(x,y,'#c9c2a8',14,120);}}}



// ====================== TRÙM ======================
// ---- Sprite pixel lớn (thiết kế gốc) ----
// ---- Bộ vẽ kiểu sprite nhân vật: viền tối từng khối + đổ bóng 3 tông ----
function ckit(g,O){
  const E=(x,y,rx,ry,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),r,0,7);g.fill();};
  const path=pts=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();};
  const L=(pts,c)=>{g.fillStyle=c;path(pts);g.fill();};
  const OE=(x,y,rx,ry,c,r=0)=>{E(x,y,rx+1.1,ry+1.1,O,r);E(x,y,rx,ry,c,r);};
  const OL=(pts,c,w=2.2)=>{path(pts);g.strokeStyle=O;g.lineWidth=w;g.lineJoin='round';g.stroke();g.fillStyle=c;g.fill();};
  const S=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.stroke();};
  const clipE=(x,y,rx,ry,fn)=>{g.save();g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.clip();fn();g.restore();};
  const P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  // chuỗi tròn liền mạch (đuôi, cổ, xúc tu): viền trước, màu sau
  const chain=(pts,fill,hi,O2)=>{for(const[x,y,r]of pts)E(x,y,r+1.1,r+1.1,O2||O);for(const[x,y,r]of pts)E(x,y,r,r,fill);if(hi)for(const[x,y,r]of pts)E(x-r*.3,y-r*.38,r*.5,r*.38,hi);};
  return{E,L,OE,OL,S,clipE,P,chain};
}
function bez(p,t){const u=1-t;return[u*u*u*p[0]+3*u*u*t*p[2]+3*u*t*t*p[4]+t*t*t*p[6],u*u*u*p[1]+3*u*u*t*p[3]+3*u*t*t*p[5]+t*t*t*p[7]];}

function artRobot(g,p){
  const{P,E,L,S}=mkG(g);g.translate(12,0);
  const dk='#16161e',ar='#34343f',ar2='#565664',hi='#8a8a9a',red='#b8202e',red2='#ff4a3a';
  for(const x of[36,64]){P(x,72,15,10,dk);P(x+1,73,13,8,ar);P(x-1,82,17,18,dk);P(x,83,15,16,ar2);P(x+2,86,11,3,red);L([x+6,83,x+8,76,x+10,83],hi);P(x-4,100,23,8,dk);P(x-3,101,21,6,ar);P(x-3,101,21,1,hi);}
  P(34,62,46,12,dk);P(35,63,44,10,ar);P(52,64,10,8,red);
  L([24,28,92,28,86,66,30,66],dk);L([26,30,90,30,84,64,32,64],ar);L([30,32,86,32,82,46,34,46],ar2);P(28,28,62,2,red);for(let i=0;i<6;i++)P(36+i*7,54,3,8,dk);
  E(58,46,12,12,dk);E(58,46,10,10,'#4a0808');E(58,46,6.5+p.pulse*1.5,6.5+p.pulse*1.5,red2);E(58,46,3.5,3.5,'#fff0e0');g.strokeStyle='#ff8a6a';g.lineWidth=1;g.beginPath();g.arc(58,46,8.5,0,7);g.stroke();
  const hy=p.roar?-3:0;P(47,12+hy,22,18,dk);P(48,13+hy,20,16,ar);L([49,13+hy,58,7+hy,67,13+hy],ar2);P(50,19+hy,16,5,'#160606');E(54,21.5+hy,2.2,1.5,red2);E(62,21.5+hy,2.2,1.5,red2);P(51,26+hy,14,3,dk);for(let i=0;i<4;i++)P(52+i*3.5,26+hy,1,3,hi);L([47,16+hy,42,4+hy,51,14+hy],hi);L([69,16+hy,74,4+hy,65,14+hy],hi);
  for(const[x,d]of[[24,-1],[92,1]]){const uy=p.roar?-6:0;E(x,34+uy,15,12,dk);E(x,33+uy,13,10,ar2);E(x-d*3,29+uy,6,4,hi);L([x-7,25+uy,x-5,12+uy,x-1,24+uy],hi);L([x+2,24+uy,x+5,11+uy,x+8,25+uy],hi);P(x-11,40+uy,22,2,red);}
  const gy=58-(p.gun?6:0)-(p.roar?14:0),rc=p.recoil?3:0;P(14,42,11,16,dk);P(15,43,9,14,ar);
  P(-8+rc,gy-7,34,15,dk);P(-7+rc,gy-6,32,13,ar2);P(18+rc,gy-5,7,11,red);P(-2+rc,gy+3,16,2,'#ff7a4a');
  for(let i=0;i<3;i++){P(-16+rc,gy-5+i*4,12,3,dk);P(-16+rc+((p.spin*12+i*4)%11),gy-5+i*4,2,3,hi);}
  if(p.recoil){E(-19,gy-1,6,7,'#ffe27a');E(-19,gy-1,3,3,'#ffffff');}
  P(92,42,11,18,dk);P(93,43,9,16,ar);P(94,56,10,9,red);
  const sx=p.saw?96:104,sy=p.saw?60:72;g.save();g.translate(sx,sy);g.rotate(p.spin*Math.PI*2);for(let i=0;i<14;i++){g.save();g.rotate(i/14*Math.PI*2);L([-2,-11,0,-16,3,-11],'#e8eef6');g.restore();}g.restore();
  E(sx,sy,12,12,dk);E(sx,sy,10.5,10.5,'#a8acb8');E(sx,sy,10.5,10.5,'rgba(255,255,255,0)');for(let i=0;i<4;i++){const an=p.spin*Math.PI*2+i*Math.PI/2;P(sx+Math.cos(an)*6-1,sy+Math.sin(an)*6-1,2,2,'#6a6e7a');}E(sx,sy,3.5,3.5,dk);
  P(74,4,6,14,dk);P(84,8,5,10,dk);
}
function artTank(g,p){
  const{P,E,L}=mkG(g);g.translate(4,0);
  const dk='#16161e',ar='#34343f',ar2='#565664',hi='#8a8a9a',red='#b8202e',red2='#ff4a3a';
  L([8,58,120,58,126,68,120,80,8,80,2,68],dk);L([10,60,118,60,122,68,118,78,10,78,6,68],'#24242c');
  for(let i=0;i<8;i++){E(16+i*14,69,5.5,5.5,'#4a4a56');E(16+i*14,69,2.4,2.4,dk);}for(let i=0;i<14;i++){const x=8+((i*8+p.tread*8)%112);P(x,58,3,2,'#62626e');P(120-((i*8+p.tread*8)%112),78,3,2,'#62626e');}
  L([6,58,122,58,116,38,14,38],dk);L([8,57,120,57,114,40,16,40],ar);P(16,44,98,3,red);for(let i=0;i<6;i++)L([22+i*16,40,25+i*16,33,28+i*16,40],hi);for(let i=0;i<7;i++)P(14+i*15,51,2,2,hi);L([6,52,-2,48,6,44],hi);
  E(66,32,27,15,dk);E(66,31,25,13,ar2);E(66,25,16,5,hi);E(72,31,7,7,'#4a0808');E(72,31,4.5+p.pulse,4.5+p.pulse,red2);E(72,31,2,2,'#fff0e0');
  const rc=p.recoil?6:0;P(2+rc,25,44,9,dk);P(3+rc,26,42,7,ar);P(3+rc,27,42,2,hi);P(-2+rc,23,8,13,dk);if(p.recoil){E(-6,29,7,7,'#ffe27a');E(-6,29,3,3,'#ffffff');}
  P(86,8,32,16,dk);P(87,9,30,14,ar2);for(let i=0;i<3;i++){E(92+i*10,16,3.5,3.5,'#121212');if(!(p.fired>i))L([89+i*10,16,92+i*10,10,95+i*10,16],red2);}
  P(110,20,6,16,dk);P(111,21,4,14,ar);
}
// ---- Bộ vẽ pixel tay: mặt nạ từng khối → đổ bóng theo pháp tuyến → ramp 5 tông + dither + viền tiếp xúc ----
const hx2=c=>{const n=parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255];};
function PXA(w,h){
  const N=w*h,cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d',{willReadFrequently:true});
  const C=new Uint8ClampedArray(N*4),id=new Int16Array(N).fill(-1),RM=[];let nid=0;
  const BAY=[0,.5,.75,.25],LX=-.52,LY=-.7,LZ=.49;
  const grab=fn=>{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.save();g.fillStyle='#fff';g.strokeStyle='#fff';fn(g);g.restore();return g.getImageData(0,0,w,h).data;};
  const put=(i,c)=>{C[i*4]=c[0];C[i*4+1]=c[1];C[i*4+2]=c[2];C[i*4+3]=255;};
  function part(fn,ramp,o={}){
    const d=grab(fn),m=new Uint8Array(N);let x0=w,x1=0,y0=h,y1=0,any=0;
    for(let i=0;i<N;i++)if(d[i*4+3]>=120){m[i]=1;any=1;const x=i%w,y=(i/w)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    if(!any)return-1;const R=ramp.map(hx2),pid=nid++;RM[pid]=R;const D=o.D??4,top=R.length-1;
    const ds=new Float32Array(N);for(let i=0;i<N;i++)ds[i]=m[i]?99:0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!m[i])continue;let v=ds[i];
      v=Math.min(v,x>0?ds[i-1]+1:1,y>0?ds[i-w]+1:1,x>0&&y>0?ds[i-w-1]+1.41:1,x<w-1&&y>0?ds[i-w+1]+1.41:1);ds[i]=v;}
    for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!m[i])continue;let v=ds[i];
      v=Math.min(v,x<w-1?ds[i+1]+1:1,y<h-1?ds[i+w]+1:1,x<w-1&&y<h-1?ds[i+w+1]+1.41:1,x>0&&y<h-1?ds[i+w-1]+1.41:1);ds[i]=v;}
    const H=new Float32Array(N);for(let i=0;i<N;i++)if(m[i]){const t=Math.min(ds[i]-.5,D)/D;H[i]=D*Math.sqrt(Math.max(0,1-(1-t)*(1-t)));}
    // đường tiếp xúc với khối phía sau
    if(o.line!==false)for(let i=0;i<N;i++){if(!m[i])continue;const x=i%w;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=N||m[j]||id[j]<0)continue;const r=RM[id[j]];put(j,r[0]);}}
    const vg=o.vg??.6,b=o.b??.9,k=o.k??3.1,di=o.dith??.55;let RC=null;
    for(let i=0;i<N;i++){if(!m[i])continue;const x=i%w,y=(i/w)|0;
      const gx=((x<w-1?H[i+1]:0)-(x>0?H[i-1]:0))/2,gy=((y<h-1?H[i+w]:0)-(y>0?H[i-w]:0))/2,nl=Math.hypot(gx,gy,1),v=(-gx*LX-gy*LY+LZ)/nl;
      let s=o.fs?o.fs(x,y):o.flat!==undefined?o.flat:b+k*v-vg*(y-y0)/Math.max(1,y1-y0);
      if(o.spec&&v>.93)s=top+.6;if(o.rim&&ds[i]<1.6&&(gx<-.2||gy<-.2)&&v<.25)s+=1;
      let L=Math.floor(s+BAY[(y&1)*2+(x&1)]*di+(1-di)*.5);if(o.tex)L=o.tex(x,y,L,ds[i]);
      L=L<0?0:L>top?top:L;put(i,R[L]);id[i]=pid;if(o.rimc&&ds[i]<1.6&&gx>.25)put(i,RC||(RC=hx2(o.rimc)));}
    return pid;}
  function det(fn,keep,only){const d=grab(fn);let pid=-2;for(let i=0;i<N;i++){if(d[i*4+3]<120||(only!==undefined&&id[i]!==only))continue;C[i*4]=d[i*4];C[i*4+1]=d[i*4+1];C[i*4+2]=d[i*4+2];C[i*4+3]=255;
      if(id[i]<0&&!keep){if(pid===-2){pid=nid++;RM[pid]=[[d[i*4]*.45|0,d[i*4+1]*.45|0,d[i*4+2]*.5|0]];}id[i]=pid;}}}
  function finish(oc){const O=oc?hx2(oc):null,src=id.slice(),ca=new Uint8Array(N);for(let i=0;i<N;i++)ca[i]=C[i*4+3];
    for(let i=0;i<N;i++){if(ca[i])continue;const x=i%w;let best=-1;for(const j of[x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){if(j<0||j>=N||src[j]<0)continue;best=src[j];break;}
      if(best<0)continue;const r=RM[best][0];put(i,O||[r[0]*.5|0,r[1]*.45|0,r[2]*.55|0]);}
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.putImageData(new ImageData(C,w,h),0,0);return cv;}
  return{part,det,finish,g,w,h};
}
const stamp=(g,pts)=>{for(let i=0;i<pts.length;i++){const[x,y,r]=pts[i];g.beginPath();g.arc(x,y,Math.max(.55,r),0,7);g.fill();if(i){const[a,b,q]=pts[i-1];for(let s=1;s<4;s++){const t=s/4;g.beginPath();g.arc(a+(x-a)*t,b+(y-b)*t,Math.max(.55,q+(r-q)*t),0,7);g.fill();}}}};
const bzP=(cp,n,r0,r1,f)=>{const a=[];for(let i=0;i<=n;i++){const t=i/n;let[x,y]=bez(cp,t);if(f){const d=f(t);x+=d[0];y+=d[1];}a.push([x,y,r0+(r1-r0)*Math.pow(t,.9)]);}return a;};
function curl(pts,side,n=11,st=1.8){let[x,y,r]=pts[pts.length-1];const[px,py]=pts[pts.length-2];let a=Math.atan2(y-py,x-px);for(let j=1;j<=n;j++){a+=side*.44;const s=st*(1-j/(n+4));x+=Math.cos(a)*s;y+=Math.sin(a)*s;r=Math.max(.6,r*.9);pts.push([x,y,r]);}return pts;}
const pPo=(g,pts)=>{g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill();};
const pEl=(g,x,y,rx,ry,r=0)=>{g.beginPath();g.ellipse(x,y,Math.max(.3,rx),Math.max(.3,ry),r,0,7);g.fill();};
const nrm=(pts,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[-dy/l,dx/l];};
// gai dọc một đường: hướng ra xa tâm (cx,cy)
function spikesAlong(A,pts,from,to,step,len,ramp,cx,cy,o={}){for(let i=from;i<to;i+=step){const[x,y,r]=pts[i];let[nx,ny]=nrm(pts,i);if(nx*(x-cx)+ny*(y-cy)<0){nx=-nx;ny=-ny;}const L=len*(o.taper?1-i/pts.length*.6:1),bw=Math.max(1.4,r*.55);const tx=-ny,ty=nx;
  A.part(g=>pPo(g,[x+nx*r*.4+tx*bw,y+ny*r*.4+ty*bw,x+nx*(r+L)+tx*bw*.6,y+ny*(r+L)+ty*bw*.6,x+nx*r*.4-tx*bw,y+ny*r*.4-ty*bw]),ramp,{D:1.5,vg:0});}}

const DRP={bd:['#07050c','#110c1a','#1d1529','#2b203c','#3f2e58','#5c4282'],bdF:['#050309','#0b0812','#140f1e','#1e172c','#2c2140'],
  bl:['#0e0a16','#1c1428','#2e2240','#46325e','#664884'],mb:['#12041e','#260838','#3e0e5c','#5c1888','#8228b8','#b452ec'],mbF:['#0c0316','#1a0628','#2c0a44','#421266','#5c1e8c'],
  bn:['#120c18','#251a30','#3a2c48','#5a4468','#86689a'],sp:['#0c0812','#1c1428','#32244a','#4e3a72','#7a58b0'],mo:['#12020c','#34061e','#5e0c3a','#9a1a66','#d84aa8','#ffb0f0'],
  rim:'#9a48ff',rim2:'#c88aff',ey:'#e070ff'};
function artDragon(p){
  const A=PXA(132,126),{part,det}=A,K=DRP;
  const fl=Math.sin(p.flap*Math.PI*2),mo=.2+p.mouth*.8,by=Math.round(fl*-1.5);
  // cánh: xương cánh tay → khuỷu → cổ tay → ngón xòe, màng sáng dần ra mép
  const wing=(S,E,Wr,F,mr,br,dark)=>{
    const tr=[...F.slice(1),[S[0]+8,S[1]+30]];
    part(g=>{g.beginPath();g.moveTo(...S);g.lineTo(...E);g.lineTo(...Wr);g.lineTo(...F[0]);
      for(let i=0;i<tr.length;i++){const a=i?tr[i-1]:F[0],b=tr[i],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;g.quadraticCurveTo(mx+(Wr[0]-mx)*.32,my+(Wr[1]-my)*.32,b[0],b[1]);}
      g.lineTo(S[0]-2,S[1]+22);g.closePath();g.fill();},mr,{D:2,fs:(x,y)=>{const d=Math.hypot(x-Wr[0],y-Wr[1])/48;return(dark?.6:1)+3.4*Math.min(1,d)**.85;},dith:.7});
    det(g=>{g.strokeStyle=mr[1];g.lineWidth=1;for(let i=0;i<tr.length-1;i++){const a=F[i],b=tr[i],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;g.beginPath();g.moveTo(Wr[0],Wr[1]);g.lineTo(mx+(Wr[0]-mx)*.36,my+(Wr[1]-my)*.36);g.stroke();}},1);
    for(let i=0;i<F.length;i++)part(g=>stamp(g,bzP([...Wr,Wr[0]+(F[i][0]-Wr[0])*.33,Wr[1]+(F[i][1]-Wr[1])*.3,Wr[0]+(F[i][0]-Wr[0])*.7,Wr[1]+(F[i][1]-Wr[1])*.72,...F[i]],18,1.7-i*.15,.6)),br,{D:1.5,vg:0,rimc:K.rim});
    part(g=>stamp(g,bzP([...S,S[0]+(E[0]-S[0])*.4,S[1]+(E[1]-S[1])*.4,...E,...E],10,4.2,3)),br,{D:3,vg:0,rimc:K.rim});
    part(g=>stamp(g,bzP([...E,E[0]+(Wr[0]-E[0])*.4,E[1]+(Wr[1]-E[1])*.4,...Wr,...Wr],10,3,2.2)),br,{D:2.4,vg:0,rimc:K.rim});
    part(g=>pPo(g,[Wr[0]-2,Wr[1]+1,Wr[0]-5,Wr[1]-6,Wr[0]+1,Wr[1]-1]),K.sp,{D:1,vg:0});
    for(const f of F)part(g=>pPo(g,[f[0]-1.2,f[1]+.8,f[0]+(f[0]-Wr[0])*.06,f[1]+(f[1]-Wr[1])*.06-1,f[0]+1.2,f[1]-.8]),K.sp,{D:1,vg:0});
  };
  const L=fl*9,L2=fl*5;
  // cánh xa (xòe trái-trên)
  wing([62,50+by],[56,28+by-L2*.6],[44,16+by-L2],[[22,10-L],[12,25-L*.8],[16,37-L*.5],[30,44-L*.3]],K.mbF,K.bdF,1);
  // đuôi
  const tp=bzP([82,96+by,102,116,128,110,126,84],44,8.5,2.6);curl(tp,-1,10,2);
  spikesAlong(A,tp,3,46,4,4,K.sp,112,96,{taper:1});
  part(g=>stamp(g,tp),K.bd,{D:5,vg:.2,b:1,rimc:K.rim,tex:(x,y,Lv,d)=>d>1.5&&Lv>=1&&y%3===0&&(x+(y/3|0)*2)%5===0?Lv+1:Lv});
  const[tx,ty]=tp[tp.length-1];
  // chân xa + tay xa
  const leg=(x,y,R,o=0)=>{part(g=>pEl(g,x,y,8,10,-.3),R,{D:6,vg:.4,rimc:o?K.rim:null});
    part(g=>stamp(g,bzP([x+1,y+6,x+2,y+11,x-1,y+15,x-3,y+19],10,4,2.8)),R,{D:3,vg:.2,rimc:o?K.rim:null});
    part(g=>stamp(g,bzP([x-3,y+20,x-5,y+21,x-7,y+22,x-9,y+22.5],8,2.8,2)),R,{D:2,vg:0});
    for(let i=0;i<3;i++)part(g=>pPo(g,[x-10+i*3.2,y+21,x-12+i*3.2,y+25.5,x-7.5+i*3.2,y+23]),K.sp,{D:1,vg:0,b:1.6});};
  leg(66,97+by,K.bdF);
  part(g=>stamp(g,bzP([66,74+by,62,82+by,58,88+by,52,90+by],12,4,2.6)),K.bdF,{D:3});
  for(let i=0;i<3;i++)part(g=>pPo(g,[52,88+by+i*2,47,88+by+i*3,51,91+by+i*2]),K.sp,{D:1,vg:0,b:1.4});
  // gai lưng
  for(let i=0;i<7;i++){const x=64+i*4.5,yy=58+by+i*5.2;part(g=>pPo(g,[x-1,yy+3,x+4,yy-5-(i%2)*2,x+5,yy+5]),K.sp,{D:1.5,vg:.2,b:1.3});}
  // thân
  const body=g=>{pEl(g,62,70+by,13,15,.2);pEl(g,70,86+by,13,13);pEl(g,78,96+by,11,9)};
  part(body,K.bd,{D:11,vg:.7,b:.95,rimc:K.rim,tex:(x,y,Lv,d)=>{const o=((y/3|0)%2)*2;return d>2&&Lv>=1&&Lv<=3&&y%3===0&&(x+o)%4===0?Lv+1:Lv;}});
  const bp=part(g=>{body(g);g.globalCompositeOperation='source-in';pEl(g,56,76+by,8,15,.3);pEl(g,63,92+by,8,11,.3);},K.bl,{D:4,vg:.3,b:1.2});
  det(g=>{for(let i=0;i<8;i++){const y=64+by+i*4;g.fillStyle=K.bl[0];g.fillRect(44,y,30,1);g.fillStyle=K.rim;g.fillRect(48+i*1.4,y+1,2,1);}},1,bp);
  // cổ
  const hx=28,hy=52+by-Math.round(p.neck*3);
  const np=bzP([62,62+by,58,44+by,46,36+by,hx+10,hy-4],30,9,6);
  spikesAlong(A,np,2,28,3,4.5,K.sp,50,62+by);
  part(g=>stamp(g,np),K.bd,{D:6,vg:.2,rimc:K.rim,tex:(x,y,Lv,d)=>d>1.5&&Lv>=1&&y%3===1&&(x+(y/3|0)*2)%4===0?Lv+1:Lv});
  part(g=>{stamp(g,np);g.globalCompositeOperation='source-in';stamp(g,np.map(([x,y,r])=>[x-3,y+3.5,r*.55]));},K.bl,{D:2,vg:0,b:1.2});
  // tay + chân gần
  part(g=>stamp(g,bzP([60,76+by,54,84+by,48,86+by,42,82+by],12,4.6,3)),K.bd,{D:3.5,rimc:K.rim});
  for(let i=0;i<3;i++)part(g=>pPo(g,[42,79+by+i*2.4,36,80+by+i*3.2,41,83+by+i*2.4]),K.sp,{D:1,vg:0,b:1.6});
  leg(76,98+by,K.bd,1);
  // cánh gần (xòe phải-trên)
  wing([70,54+by],[86,30+by-L2*.6],[100,15+by-L2],[[124,10-L],[128,32-L*.8],[120,54-L*.5],[100,68-L*.3]],K.mb,K.bd,0);
  // đầu: sừng → hàm dưới → miệng → sọ
  for(const[a,b2,c2,d2,r]of[[[hx+6,hy-9],[hx+14,hy-18],[hx+22,hy-22],[hx+30,hy-21],3.2],[[hx+2,hy-10],[hx+6,hy-20],[hx+10,hy-27],[hx+18,hy-31],2.6],[[hx+10,hy-4],[hx+18,hy-8],[hx+24,hy-8],[hx+30,hy-4],2.2]])
    part(g=>stamp(g,bzP([...a,...b2,...c2,...d2],18,r,.5)),K.bn,{D:2,vg:0,b:1.2,rimc:K.rim});
  for(let i=0;i<4;i++)part(g=>pPo(g,[hx+4+i*3,hy+4,hx+8+i*3.5,hy+10+i,hx+8+i*3,hy+3]),K.sp,{D:1,vg:0,b:1.3});
  const jaw=g=>{g.translate(hx+6,hy+3);g.rotate(-mo*.55);};
  part(g=>pEl(g,hx-6,hy+5+mo*3,13,1.5+mo*5),K.mo,{D:2,vg:-.8,b:1+p.mouth*2});
  part(g=>{jaw(g);pPo(g,[3,-1,-24,1,-23,4,-16,6,-2,7,4,4]);},K.bd,{D:2.5,vg:.4,rimc:K.rim});
  det(g=>{jaw(g);g.fillStyle='#e8dcf0';for(let i=0;i<5;i++)pPo(g,[-21+i*4.2,1.2,-20+i*4.2,-2.6,-19+i*4.2,1.2]);});
  part(g=>pPo(g,[hx+13,hy-4,hx+8,hy-10,hx-2,hy-11,hx-10,hy-7,hx-17,hy-3,hx-22,hy,hx-22,hy+3,hx-18,hy+4,hx-4,hy+4,hx+8,hy+5]),K.bd,{D:4,vg:.5,b:1.05,rimc:K.rim});
  part(g=>pPo(g,[hx-9,hy-8,hx+3,hy-12,hx+6,hy-9,hx-7,hy-5]),K.bd,{D:1.4,vg:0,b:1.4});
  for(let i=0;i<3;i++)part(g=>pPo(g,[hx-14+i*5,hy-4-i,hx-12+i*5,hy-8-i*1.5,hx-10+i*5,hy-4-i]),K.sp,{D:1,vg:0,b:1.4});
  det(g=>{g.fillStyle='#e8dcf0';for(let i=0;i<5;i++)pPo(g,[hx-20+i*3.6,hy+3.5,hx-19+i*3.6,hy+7.5,hx-18+i*3.6,hy+3.5]);
    g.fillStyle='#05030a';g.fillRect(hx-21,hy-1,2,1);g.fillRect(hx-7,hy-6,7,4);
    g.fillStyle='#a020d0';g.fillRect(hx-6,hy-5,5,2);g.fillStyle=K.ey;g.fillRect(hx-6,hy-5,4,1);g.fillStyle='#ffffff';g.fillRect(hx-5,hy-5,1,1);});
  if(p.mouth>.3)det(g=>{const r=5.5*p.mouth,cx=hx-21,cy=hy+6+mo*2;g.fillStyle='#8a18c8';pEl(g,cx,cy,r+2,r+1.5);g.fillStyle='#d860ff';pEl(g,cx,cy,r,r-.5);g.fillStyle='#ffe0ff';pEl(g,cx,cy,r*.45,r*.4);});
  return A.finish('#040208');
}

const KRP={sk:['#0e0c2e','#1c1a58','#2c2a8a','#4240b8','#6462de','#9a98ff'],skF:['#090820','#14123e','#201e62','#302e8a','#4644ae'],
  su:['#4a1e4e','#8a427e','#c87aaa','#f0b4d4','#fff0f8'],bn:['#3e3238','#6e6066','#a8988e','#ddd0bc','#fff8e8'],
  wt:['#08203e','#0e3a64','#185a8c','#2a82b8','#5ab4e0','#bdf0ff'],gd:['#4a2c06','#8a5a0c','#c8901a','#eec040','#fff0a0'],mo:['#14040e','#320a20','#5a1238','#8e2456','#c84a80']};
function artKraken(p){
  const A=PXA(136,116),{part,det}=A,K=KRP;
  const w=p.wave*Math.PI*2,rs=p.raise?1:0;
  const tent=(cp,r0,r1,side,ph,R,sk=1)=>{const pts=bzP(cp,40,r0,r1,t=>[Math.sin(ph+t*5)*t*2.4,Math.cos(ph+t*4)*t*1.2]);curl(pts,side,12,2);
    part(g=>stamp(g,pts),R,{D:Math.max(3,r0*.8),vg:.25,b:1});
    if(sk)det(g=>{for(let i=4;i<pts.length-8;i+=4){const[x,y,r]=pts[i];let[nx,ny]=nrm(pts,i);if(ny*side<0){nx=-nx;ny=-ny;}const q=r*.62,sr=Math.max(1,r*.34);
      g.fillStyle=K.su[1];pEl(g,x+nx*q,y+ny*q+.4,sr+.6,sr+.3);g.fillStyle=K.su[3];pEl(g,x+nx*q,y+ny*q,sr,sr*.85);if(sr>1.5){g.fillStyle=K.su[1];pEl(g,x+nx*q,y+ny*q+.3,sr*.42,sr*.38);}}},1);
    return pts;};
  // xúc tu sau giơ lên
  tent([42,66,20,52-rs*10,2,32,14,10-rs*6],7.4,2,1,w,K.skF);
  tent([94,66,116,52-rs*10,134,32,122,10-rs*6],7.4,2,-1,w+1,K.skF);
  // gai trên vòm (sau đầu)
  for(let i=0;i<9;i++){const an=Math.PI*(1.06+i*.11),x=68+Math.cos(an)*30,y=40+Math.sin(an)*33,s=4+(i%2)*2.5,tx=-Math.sin(an),ty=Math.cos(an);
    part(g=>pPo(g,[x+tx*2.2,y+ty*2.2,x+Math.cos(an)*s,y+Math.sin(an)*s,x-tx*2.2,y-ty*2.2]),K.bn,{D:1.5,vg:0,b:1.1});}
  // râu nhỏ dưới mặt
  for(let i=0;i<3;i++)tent([60+i*8,76,58+i*8+(i-1)*3,84,60+i*8+(i-1)*6,90,62+i*8+(i-1)*9,94],3.4,1.2,i<1?1:-1,w+i,K.sk,0);
  // đầu
  const head=g=>{pEl(g,68,38,31,33);pEl(g,68,60,27,17);};
  part(head,K.sk,{D:20,vg:.7,b:.95,k:3.4,spec:1});
  det(g=>{g.save();g.beginPath();g.ellipse(68,38,31,33,0,0,7);g.ellipse(68,60,27,17,0,0,7);g.clip();for(const[x,y,r]of[[80,18,4],[90,32,3],[73,10,2.6],[88,46,2.6],[48,30,2.4],[58,14,2]]){g.fillStyle=K.sk[2];pEl(g,x,y,r+.8,r*.85+.8);g.fillStyle=K.sk[1];pEl(g,x,y+.4,r,r*.8);g.fillStyle=K.sk[3];g.fillRect(Math.round(x-r*.5),Math.round(y-r*.6),2,1);}g.restore();},1);
  // nước
  det(g=>{for(let x=0;x<136;x++){const yy=Math.round(98+Math.sin(x*.13+w)*2.2+Math.sin(x*.31-w*2)*.8);for(let y=yy;y<116;y++){const dd=y-yy;g.fillStyle=dd<1?K.wt[5]:dd<2?K.wt[4]:dd<4?K.wt[3]:((x+y)%2===0&&dd<6)?K.wt[3]:dd<9?K.wt[2]:((x+y)%2===0&&dd<11)?K.wt[2]:K.wt[1];g.fillRect(x,y,1,1);}}
    g.fillStyle=K.wt[4];for(let x=3;x<136;x+=13){const xx=(x+Math.round(p.wave*13))%136;g.fillRect(xx,106+(x%3)*2,4,1);}
    g.fillStyle=K.wt[5];for(let x=0;x<136;x+=17){const xx=(x+Math.round(p.wave*17))%136;g.fillRect(xx,95+Math.round(Math.sin(xx*.13+w)*2),2,1);g.fillRect(xx+1,94+Math.round(Math.sin(xx*.13+w)*2),1,1);}},1);
  // xúc tu trước
  tent([48,80,30,94,14,100,6,92+Math.sin(w+2)*3],8.2,2.2,1,w+2,K.sk);
  tent([88,80,106,94,122,100,130,92+Math.sin(w+3)*3],8.2,2.2,-1,w+3,K.sk);
  tent([58,86,52,100,40,110,28,104+Math.sin(w+4)*2],7.6,2,1,w+4,K.sk);
  tent([78,86,84,100,96,110,108,104+Math.sin(w+5)*2],7.6,2,-1,w+5,K.sk);
  // hốc mắt + mắt
  for(const x of[54,82])part(g=>pEl(g,x,58,9.5,8.2),K.skF,{D:3,vg:-.4,b:1.3});
  det(g=>{for(const[x,s]of[[54,1],[82,-1]]){g.fillStyle='#d88a10';pEl(g,x,58,7,6.2);g.fillStyle='#ffd23f';pEl(g,x,57,6.6,5.2);g.fillStyle='#fff2a0';pEl(g,x-s*2,55,2.8,1.6);
    g.fillStyle='#1a0a00';g.fillRect(x-1,52,2,12);g.fillRect(x-2,55,4,6);g.fillStyle='#ffffff';g.fillRect(x-s*4-1,54,2,2);}});
  // lông mày giận
  part(g=>pPo(g,[40,45,63,51,63,55,41,49.5]),K.sk,{D:2,vg:0,b:1.4});part(g=>pPo(g,[96,45,73,51,73,55,95,49.5]),K.sk,{D:2,vg:0,b:1.4});
  // miệng
  if(p.mouth>.25){part(g=>pEl(g,68,73,9.5,2.4+p.mouth*5),K.mo,{D:2.5,vg:-.6,b:.3});
    det(g=>{g.fillStyle=K.bn[4];for(let i=0;i<5;i++){pPo(g,[61+i*3.2,70.5,62.6+i*3.2,74.5,64.2+i*3.2,70.5]);pPo(g,[61+i*3.2,75.5+p.mouth*5,62.6+i*3.2,71.5+p.mouth*5,64.2+i*3.2,75.5+p.mouth*5]);}});}
  else det(g=>{g.fillStyle='#0a0618';for(let x=57;x<80;x++)g.fillRect(x,Math.round(72+Math.abs(x-68)*.12),1,2);g.fillStyle=K.bn[4];pPo(g,[60,73,61.5,77,63,73]);pPo(g,[73,73,74.5,77,76,73]);});
  if(p.trident){
    part(g=>stamp(g,bzP([13,112,17,80,21,48,25,16],50,1.9,1.7)),K.gd,{D:1.6,vg:0,b:1});
    part(g=>{pPo(g,[21,17,25,-1,29,17]);pPo(g,[12,22,12,4,18,18]);pPo(g,[30,18,36,4,36,22]);pPo(g,[12,17,36,17,35,22,13,22]);},K.gd,{D:2,vg:.4,b:1.2});
    det(g=>{g.fillStyle='#2ad8ff';pEl(g,24,14,2.2,2.2);g.fillStyle='#e0ffff';g.fillRect(23,13,1,1);});
    tent([34,76,24,70,16,62,18,48],5,2.4,1,w,K.sk);}
  return A.finish('#08061a');
}


// ---- Lõi Hủy Diệt: cơ giáp ghép từ bộ phận, biến hình xe tăng ⇄ người máy ----
const MCP={st:['#0b0d12','#1a1e27','#2c323e','#454d5c','#677184','#959fb2','#cdd6e4'],dk:['#06070a','#10121a','#1c2029','#2b303b','#3f4552'],
  rd:['#1c0406','#3a080c','#620e14','#941820','#c42830','#ee5a4c'],yl:['#3a2a04','#6e4e08','#b08010','#e8b828','#fff088']};
const easeIO=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,lrp=(a,b,t)=>a+(b-a)*t;
const MECH=[ // [tên, cửa sổ biến hình, dáng xe tăng (x,y,r,s), dáng người máy, độ vồng]
 ['ex',[.55,.95],[116,72,0,1],[88,26,0,1],-6],
 ['mp',[.4,.85],[104,68,0,1],[106,16,-.25,1],-12],
 ['hd',[.55,.92],[64,86,0,.3],[70,14,0,1.05],0],
 ['ftA',[.35,.7],[36,106,0,.8],[52,113,0,1],0],['ftB',[.35,.7],[92,106,0,.8],[88,113,0,1],0],
 ['trB',[.05,.55],[92,106,0,1],[86,87,Math.PI/2,1],-8],['trA',[.05,.55],[36,106,0,1],[54,87,-Math.PI/2,1],-8],
 ['uaL',[.3,.75],[100,94,-Math.PI/2,1],[101,40,-.25,1],-6],['sw',[.3,.78],[120,95,0,1],[110,66,0,1],-10],
 ['wa',[.2,.6],[64,90,0,.3],[70,56,0,1],0],
 ['hr',[.15,.6],[88,88,0,1],[70,44,0,1.18],-10],['hf',[.12,.55],[38,88,0,1],[70,66,0,.85],-4],
 ['tu',[.3,.7],[64,73,0,1],[70,44,0,.75],-14],
 ['uaR',[.35,.78],[56,74,-Math.PI/2,.8],[40,40,.15,1],-6],['cn',[.4,.85],[52,72,0,1],[46,62,0,1],-10],
 ['spL',[.5,.9],[106,87,0,.8],[102,31,.1,1],-10],['spR',[.5,.9],[22,90,-.3,.8],[38,31,-.1,1],-10]];
function artMech(p){
  const A=PXA(140,120),{part,det}=A,K=MCP,m=p.m,TAU=Math.PI*2;
  const pose=c=>{const[,[a,b],T,R,arc]=c,t=easeIO(Math.min(1,Math.max(0,(m-a)/(b-a))));return{t,x:lrp(T[0],R[0],t),y:lrp(T[1],R[1],t)+arc*Math.sin(Math.PI*t),r:lrp(T[2],R[2],t),s:lrp(T[3],R[3],t)};};
  const P={};for(const c of MECH)P[c[0]]=pose(c);
  const rob=m>.98,tank=m<.02;
  // biến thể dáng
  if(rob&&p.roar){P.hd.y-=3;P.spL.y-=4;P.spR.y-=4;P.uaL.r-=.35;P.uaR.r+=.35;P.cn.y-=6;P.cn.x-=2;P.sw.x+=6;P.sw.y-=8;}
  if(rob&&p.gun){P.cn.y-=4;P.uaR.r+=.12;if(p.recoil)P.cn.x+=3;}
  if(rob&&p.saw){P.uaL.r=-.95;P.sw.x=101+Math.sin(.95)*28;P.sw.y=40+Math.cos(.95)*28;}
  if(tank&&p.recoil)P.cn.x+=5;
  const T=(g,q)=>{g.translate(q.x,q.y);g.rotate(q.r);g.scale(q.s,q.s);};
  const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill();};
  const rivets=(g,pts)=>{for(const[x,y]of pts){g.fillStyle=K.st[0];g.fillRect(x,y+1,2,1);g.fillStyle=K.st[5];g.fillRect(x,y,2,1);}};
  const metal={D:2.4,vg:.6,b:1.7,spec:1},plate={D:2,vg:.7,b:1.8,spec:1};
  // ---- bộ phận ----
  const ex=q=>{part(g=>{T(g,q);rr(g,-7,-12,5,22,1);rr(g,0,-9,5,19,1);},K.dk,{D:1.6,vg:.3,b:1.3});part(g=>{T(g,q);g.fillRect(-8,-14,7,3);g.fillRect(-1,-11,7,3);},K.st,metal);
    det(g=>{T(g,q);g.fillStyle='#ff7a3a';g.fillRect(-6,-13,3,1);g.fillRect(1,-10,3,1);},1);};
  const mp=q=>{part(g=>{T(g,q);rr(g,-17,-9,34,18,2);},K.st,metal);part(g=>{T(g,q);g.fillRect(-17,5,34,4);},K.yl,{D:1,vg:0,b:1.4});
    det(g=>{T(g,q);g.fillStyle=K.dk[0];for(let i=0;i<5;i++)g.fillRect(-15+i*7,5,3,4);for(let i=0;i<3;i++){g.fillStyle=K.dk[0];pEl(g,-10+i*10,-1,4,4);if(i>=(p.fired||0)){g.fillStyle=K.rd[4];pPo(g,[-13+i*10,-1,-10+i*10,-4.5,-7+i*10,-1,-10+i*10,2.5]);g.fillStyle=K.rd[5];g.fillRect(-11+i*10,-3,1,1);}}},1);};
  const hd=q=>{part(g=>{T(g,q);g.fillRect(-5,6,10,9);},K.dk,{D:1.5,vg:0});
    part(g=>{T(g,q);pPo(g,[-10,-9,-15,-21,-6,-12]);pPo(g,[10,-9,15,-21,6,-12]);},K.rd,plate);
    part(g=>{T(g,q);pPo(g,[-10,-12,10,-12,12,-2,9,10,-9,10,-12,-2]);},K.st,{D:3,vg:.6,b:1.7,spec:1});
    part(g=>{T(g,q);g.fillRect(-7,4,14,6);},K.dk,{D:1.4,vg:0,b:1.4});
    det(g=>{T(g,q);g.fillStyle='#050406';g.fillRect(-10,-5,20,6);g.fillStyle='#ff3a2a';g.fillRect(-8,-3,6,2);g.fillRect(2,-3,6,2);g.fillStyle='#ffd0b0';g.fillRect(-7,-3,2,1);g.fillRect(3,-3,2,1);
      g.fillStyle=K.st[4];for(let i=0;i<4;i++)g.fillRect(-6+i*3.5,5,2,4);g.fillStyle=K.st[2];g.fillRect(8,-21,2,9);g.fillStyle='#ff3a2a';g.fillRect(8,-23,2,2);g.fillStyle=K.st[5];g.fillRect(-8,-11,16,1);},1);};
  const ft=q=>{part(g=>{T(g,q);pPo(g,[-10,-4,9,-4,13,3,-13,3]);},K.st,metal);det(g=>{T(g,q);g.fillStyle=K.rd[4];g.fillRect(-12,1,6,2);rivets(g,[[-3,-2],[4,-2]]);},1);};
  const tr=(q,ph)=>{part(g=>{T(g,q);rr(g,-28,-8,56,16,7.5);},K.dk,{D:3,vg:.3,b:1.1});
    for(let i=0;i<4;i++)part(g=>{T(g,q);pEl(g,-18+i*12,0,5,5);},K.st,{D:3,vg:.2,b:1.5,spec:1});
    det(g=>{T(g,q);for(let i=0;i<4;i++){g.fillStyle=K.dk[0];pEl(g,-18+i*12,0,2,2);g.fillStyle=K.st[5];g.fillRect(-18+i*12+(i+Math.round(ph*4))%2*1-1,-3,1,1);}
      const o=Math.round(ph*6)%6;g.fillStyle=K.st[3];for(let x=-24+o;x<24;x+=6){g.fillRect(x,-8,3,1);g.fillRect(x,7,3,1);}},1);
    part(g=>{T(g,q);pPo(g,[-29,-8,-26,-12,26,-12,29,-8]);},K.rd,{D:1.6,vg:0,b:1.2});
    det(g=>{T(g,q);g.fillStyle=K.yl[3];for(let x=-22;x<22;x+=8)pPo(g,[x,-8,x+3,-12,x+6,-12,x+3,-8]);},1);};
  const ua=q=>{part(g=>{T(g,q);rr(g,-5,0,10,24,3);},K.st,metal);part(g=>{T(g,q);g.fillRect(-2,5,4,15);},K.dk,{D:1,vg:0,b:1.3});part(g=>{T(g,q);pEl(g,0,24,5,5);},K.dk,{D:2,vg:.2,b:1.2});
    det(g=>{T(g,q);g.fillStyle=K.st[5];g.fillRect(-1,6,1,13);},1);};
  const sw=q=>{const sp=p.spin*TAU*(p.saw?2:1);part(g=>{T(g,q);g.rotate(sp);for(let i=0;i<14;i++){const a=i/14*TAU;pPo(g,[Math.cos(a-.2)*11,Math.sin(a-.2)*11,Math.cos(a+.05)*16.5,Math.sin(a+.05)*16.5,Math.cos(a+.22)*11,Math.sin(a+.22)*11]);}},K.st,{D:1.5,vg:0,b:1.5});
    part(g=>{T(g,q);pEl(g,0,0,12.5,12.5);},K.st,{D:5,vg:.3,b:1.6,spec:1});
    det(g=>{T(g,q);g.rotate(sp);g.fillStyle=K.st[2];for(let i=0;i<4;i++){const a=i/4*TAU;pEl(g,Math.cos(a)*7,Math.sin(a)*7,1.8,1.8);}g.fillStyle=K.dk[0];pEl(g,0,0,3.5,3.5);g.fillStyle=K.rd[4];pEl(g,0,0,1.8,1.8);},1);};
  const wa=q=>{part(g=>{T(g,q);rr(g,-11,-7,22,14,3);},K.dk,{D:2,vg:.2,b:1.2});det(g=>{T(g,q);g.fillStyle=K.st[3];for(let i=0;i<4;i++)g.fillRect(-9,-5+i*3,18,1);},1);};
  const hull=(q,back)=>{part(g=>{T(g,q);pPo(g,[-24,-10,22,-10,26,-2,22,10,-24,10,-26,0]);},K.st,plate);
    part(g=>{T(g,q);g.fillRect(-24,-3,48,5);},K.rd,{D:1.5,vg:0,b:1.2});
    det(g=>{T(g,q);g.fillStyle=K.st[1];g.fillRect(-8,-9,1,6);g.fillRect(9,-9,1,6);g.fillRect(-8,3,1,6);g.fillRect(9,3,1,6);
      rivets(g,[[-21,-8],[18,-8],[-21,5],[18,5]]);g.fillStyle=K.dk[0];for(let i=0;i<3;i++)g.fillRect(back?12:-20,4+i*2,7,1);g.fillStyle=K.rd[5];g.fillRect(-24,-3,48,1);},1);};
  const tu=q=>{part(g=>{T(g,q);pEl(g,0,0,20,11);g.fillRect(-20,0,40,7);},K.st,{D:6,vg:.6,b:1.6,spec:1});
    det(g=>{T(g,q);const pr=4.2+(p.pulse||0)*1.2;g.fillStyle=K.dk[0];pEl(g,4,2,7.5,7.5);g.fillStyle='#4a0606';pEl(g,4,2,6.5,6.5);g.fillStyle='#ff3a2a';pEl(g,4,2,pr,pr);g.fillStyle='#ffb090';pEl(g,4,2,pr*.55,pr*.55);g.fillStyle='#fff0e0';g.fillRect(3,1,2,2);
      g.fillStyle=K.st[1];g.fillRect(-16,-4,8,1);g.fillRect(-16,-1,8,1);rivets(g,[[-17,3],[13,-6]]);},1);};
  const cn=q=>{const gat=Math.min(1,P.cn.t*1.6);
    if(gat>0)for(const s of[-1,1])part(g=>{T(g,q);g.fillRect(-44,s*3.6*gat-1.6,32,3.2);},K.dk,{D:1,vg:0,b:1.4});
    part(g=>{T(g,q);g.fillRect(-46,-3,34,6);},K.st,{D:2,vg:.2,b:1.6,spec:1});
    part(g=>{T(g,q);g.fillRect(-51,-4.5,8,9);},K.dk,{D:1.5,vg:0,b:1.3});
    part(g=>{T(g,q);rr(g,-15,-8,18,16,2);},K.st,plate);
    det(g=>{T(g,q);g.fillStyle=K.rd[4];g.fillRect(-14,2,16,3);g.fillStyle=K.dk[0];g.fillRect(-50,-1,2,2);rivets(g,[[-12,-6],[-2,-6]]);
      if(gat>.5){g.fillStyle=K.st[5];const o=Math.round((p.spin||0)*12)%4;for(let x=-40+o;x<-14;x+=4)g.fillRect(x,-3,1,6);}},1);
    if(p.recoil)det(g=>{T(g,q);g.fillStyle='#ffb020';pEl(g,-55,0,6,5);g.fillStyle='#fff0a0';pEl(g,-54,0,3,2.5);});};
  const spd=(q,s)=>{part(g=>{T(g,q);pPo(g,[-8,-7,-5,-17,-2,-8]);pPo(g,[3,-8,7,-18,9,-7]);},K.st,{D:1.2,vg:0,b:1.4});
    part(g=>{T(g,q);pPo(g,[-14,-6,12,-8,16,4,8,10,-14,8]);},K.rd,plate);
    det(g=>{T(g,q);g.fillStyle=K.yl[3];for(let x=-12;x<10;x+=6)pPo(g,[x,5,x+3,1,x+5,1,x+2,5]);rivets(g,[[-10,-3],[8,-4]]);},1);};
  // ---- thứ tự vẽ (sau → trước) ----
  ex(P.ex);mp(P.mp);hd(P.hd);ft(P.ftA);ft(P.ftB);
  tr(P.trB,tank?p.tread||0:0);tr(P.trA,tank?p.tread||0:0);
  ua(P.uaL);sw(P.sw);wa(P.wa);hull(P.hr,1);hull(P.hf,0);tu(P.tu);ua(P.uaR);cn(P.cn);spd(P.spL);spd(P.spR);
  return A.finish('#030305');
}

const BOSS_SZ=[[132,126],[140,120],[136,116]],BFC={};
function bossFrame(kind,pose,k){
  const key=kind+pose+k;if(BFC[key])return BFC[key];
  let w,h,fn,p;const f=k/8;
  if(kind===0){[w,h]=BOSS_SZ[0];fn=artDragon;p={fly:{flap:f,mouth:0,neck:0,fly:1},idle:{flap:.22+Math.sin(f*Math.PI*2)*.06,mouth:.05,neck:.1},roar:{flap:.25+Math.sin(f*Math.PI*2)*.1,mouth:1,neck:1},cast:{flap:.2+Math.sin(f*Math.PI*2)*.08,mouth:.85,neck:.25},stomp:{flap:.3,mouth:.4,neck:.6}}[pose];}
  else if(kind===1){[w,h]=BOSS_SZ[1];fn=artMech;const pu=Math.sin(f*Math.PI*2);
    p=pose==='morph'?{m:k/23,pulse:0}:pose.startsWith('tank')?{m:0,tread:f,pulse:pu,recoil:pose==='tankfire'&&k%2===0,fired:pose==='tankmis'?k%4:0}:{m:1,spin:f,pulse:pu,gun:pose==='rgun',recoil:pose==='rgun'&&k%2===0,saw:pose==='rsaw',roar:pose==='roar'};}
  else{[w,h]=BOSS_SZ[2];fn=artKraken;const tri=pose.endsWith('T');const ps=pose.replace('T','');p={wave:f,mouth:ps==='roar'?1:ps==='cast'?.6:.15,raise:ps==='cast'||ps==='roar',trident:tri};}
  return BFC[key]=fn(p);
  const o=document.createElement('canvas');o.width=w*RES;o.height=h*RES;const g=o.getContext('2d');g.scale(RES,RES);fn(g,p);g.setTransform(1,0,0,1,0,0);w*=RES;h*=RES;
  if(kind!==1)return BFC[key]=pixelize(o,'#120a1e');
  g.globalCompositeOperation='source-atop';const sg=g.createLinearGradient(0,0,w*.7,h);sg.addColorStop(0,'rgba(255,255,255,.12)');sg.addColorStop(.5,'rgba(255,255,255,0)');sg.addColorStop(1,'rgba(10,4,24,.4)');g.fillStyle=sg;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';
  return BFC[key]=bevel(pixelize(o));
}
const BOSS_FY=[H-4,H-6,H-2],RES=1,BPS=3.6;
const bossW=e=>bossImg(e).width*BPS,bossH=e=>bossImg(e).height*BPS;
const bossHome=e=>W+(e.biome===1?24:4)-(e.biome===1?136:BOSS_SZ[e.biome][0])*BPS*RES/2;
const bossLeft=e=>e.x-bossW(e)/2+50;
function bossPt(e,lx,ly){const img=bossImg(e);return{x:e.x+(lx*RES-img.width/2)*BPS*(e.face<0?-1:1),y:e.fy-(img.height-4*RES-ly*RES)*BPS};}
const MOUTH=[[8,58],[70,20],[66,72]];
const mouthPt=e=>e.biome===1&&e.form==='tank'?bossPt(e,4,72):bossPt(e,...MOUTH[e.biome]);
const freeCol=e=>clamp(Math.floor((bossLeft(e)-BX)/CW)-1,0,COLS-1);
function bossImg(e){
  if(e.biome===1&&e.bs&&e.bs.morph>0){const m=e.form==='tank'?e.bs.morph:1-e.bs.morph;return bossFrame(1,'morph',Math.round(easeIO(m)*23));}
  const a=e.anim;let pose=e.pose,k=Math.floor(a*(pose==='fly'||pose==='swim'?10:6))%8;
  if(e.biome===1){if(e.form==='tank')pose=e.pose==='tankfire'||e.pose==='tankmis'?e.pose:'tank';else if(!['rgun','rsaw','roar'].includes(pose))pose='robot';if(pose==='tank'&&!e.moving)k=0;}
  if(e.biome===2){pose=(pose==='swim'?'idle':pose);if(!['idle','roar','cast'].includes(pose))pose='idle';if(e.phase===2)pose+='T';}
  if(e.biome===0&&!['fly','idle','roar','cast','stomp'].includes(pose))pose='idle';
  return bossFrame(e.biome,pose,k);
}
// ---- Khởi tạo & vòng đời ----
function bossInit(e){Object.assign(e,{sc:3,tgt:false,inv:true,phase:1,hp2:e.maxHp*.5,face:1,fy:BOSS_FY[e.biome],x:W+260,row:2,y:rowCY(2)+8,anim:0,pose:e.biome===1?'tank':'fly',form:'tank',alpha:1,moving:false,
  bs:{st:'enter',t:0,cd:3,idx:0,sumT:7,metT:18,chT:14},vsh:0,vshMax:0,bubT:0,bubMax:0,stun:0});}
const BD=()=>55*G.mult;
function roarFx(e,col='#ff6bd0',big=1){sfx('bossroar');G.shake=Math.max(G.shake,1.1*big);const mp=mouthPt(e),mx=mp.x,my=mp.y;
  for(let i=0;i<5;i++)G.parts.push({x:mx,y:my,life:1.1+i*.12,max:1.1+i*.12,col:i%2?col:'#ffffff',type:'echo',r:10+i*18,R:520});G.flashFx={col:'rgba(40,10,60,.35)',t:.5,max:.5};}
function summonMinions(e,n=3){e.pose='cast';e.poseT=.8;const rows=[0,1,2,3,4].sort(()=>Math.random()-.5).slice(0,n);
  for(const r of rows){const m=spawnEnemy(pickOne(['walker','runner','splitter','shield']),r,bossLeft(e)-30);m.flash=.3;G.parts.push({x:bossLeft(e)-30,y:rowCY(r)+34,life:.8,max:.8,col:'#ff6bd0',type:'circle',r:30});}
  addText(bossLeft(e)+60,BY+40,'Triệu hồi quân!','#ff6bd0',1.2,16);}
const rowsWithBeasts=()=>{const r=[...new Set(G.beasts.map(b=>b.r))];return r.length?r:[rint(0,4)];};
function bossTick(e,dt){
  const bs=e.bs;e.anim+=dt;bs.t+=dt;if(e.poseT>0){e.poseT-=dt;if(e.poseT<=0)e.pose=e.biome===1?(e.form==='tank'?'tank':'robot'):'idle';}
  const home=bossHome(e),K=e.biome;
  if(K===1){if((e.wk||0)<24){bossFrame(1,'morph',e.wk||0);e.wk=(e.wk||0)+1;}
    if(bs.morph>0&&Math.random()<dt*26){const bw=bossW(e)*.4;G.parts.push({x:e.x+rnd(-bw,bw),y:e.fy-rnd(30,220),vx:rnd(-120,120),vy:rnd(-200,-40),life:rnd(.3,.6),max:.6,col:pickOne(['#ffd27a','#ff8a3a','#ffffff']),r:rnd(1.5,3),type:'spark'});}}
  if(bs.st==='enter'){const t=bs.t;
    if(K===1){if(!bs.r){e.form='tank';e.pose='tank';}e.x=home;
      if(t<.7){e.fy=BOSS_FY[1]-700*(1-(t/.7)**2);}
      else if(!bs.landed){bs.landed=1;e.fy=BOSS_FY[1];G.shake=1.4;for(let i=0;i<30;i++)G.parts.push({x:home+rnd(-120,120),y:e.fy-rnd(0,20),vx:rnd(-160,160),vy:rnd(-220,-60),life:rnd(.5,1),max:1,col:pickOne(['#8a7a6a','#5a5048','#c8b8a0']),r:rnd(2,4),type:'spark'});G.parts.push({x:home,y:e.fy,life:.6,max:.6,col:'#e8d8c0',type:'echo',r:20,R:260});}
      if(t>1.2&&t<2.6){bs.morph=(t-1.2)/1.4;}if(t>=2.6&&!bs.r){bs.r=1;bs.morph=0;e.form='robot';e.pose='roar';e.poseT=1.2;roarFx(e,'#ff4a3a');setBanner(BIOMES[1].en.boss,1.6);}
      if(t>=3.8){bs.st='fight';e.tgt=true;e.inv=false;}return;}
    const swim=K===2;e.pose=swim?'swim':'fly';e.alpha=swim?.6:1;
    if(t<1.8){const k=t/1.8;e.face=1;e.x=W+200-(W+400)*k;e.fy=(swim?BY+300:BY+150)+Math.sin(t*5)*14;}
    else if(t<3.6){const k=(t-1.8)/1.8;e.face=-1;e.x=-200+(W+400)*k;e.fy=(swim?BY+420:BY+290)+Math.sin(t*5)*14;}
    else if(t<4.8){const k=(t-3.6)/1.2,ek=1-(1-k)**3;e.face=1;e.x=W+220-(W+220-home)*ek;e.fy=(swim?BY+520:BY+80)+(BOSS_FY[K]-(swim?BY+520:BY+80))*ek;e.alpha=swim?.6+.4*k:1;}
    else{e.x=home;e.fy=BOSS_FY[K];e.alpha=1;if(!bs.r){bs.r=1;e.pose='roar';e.poseT=1.4;roarFx(e,K===0?'#c86aff':'#7fd4f0');setBanner(BIOMES[K].en.boss,1.6);}if(t>=6.2){bs.st='fight';e.tgt=true;e.inv=false;e.pose='idle';}}
    if(swim&&Math.random()<dt*30)G.parts.push({x:e.x+rnd(-80,80),y:e.fy-rnd(0,180),vx:rnd(-10,10),vy:-rnd(40,90),life:.8,max:.8,col:'#bff2ff',r:rnd(1.5,3),type:'spark'});
    return;}
  if(bs.st==='trans'){const t=bs.t;
    if(K===1){if(t<1.2&&Math.random()<dt*14){burst(e.x+rnd(-90,90),e.fy-rnd(40,200),pickOne(['#ffb04a','#ff5a2a','#ffe27a']),16,200);G.shake=Math.max(G.shake,.9);}
      if(t>1.2&&t<2.6)bs.morph=(t-1.2)/1.4;if(t>=2.6&&!bs.r){bs.r=1;bs.morph=0;e.form='tank';e.pose='tank';roarFx(e,'#ff4a3a',1.3);}}
    else{if(!bs.r){bs.r=1;e.pose='roar';e.poseT=1.8;roarFx(e,K===0?'#c86aff':'#7fd4f0',1.5);setTimeout0(()=>roarFx(e,K===0?'#c86aff':'#7fd4f0',1.2),.6);}}
    if(t>=(K===1?3:2)){bs.st='fight';bs.cd=1.2;e.phase=2;e.inv=false;e.tgt=true;setBanner('Giai đoạn 2!',1.4);
      if(K===0){bs.metT=0;}if(K===2){bossSkill(e,'trident');}}return;}
  if(bs.st==='fight'||bs.st==='trans'){const bl=bossLeft(e);G.bossLeft=bl;if(!bs.crushed){bs.crushed=1;for(const b of G.beasts.slice())if(cellCX(b.c)>bl-CW/2){addText(cellCX(b.c),rowCY(b.r)-30,'Bị đè nát!','#ff6b6b',1.2,15);burst(cellCX(b.c),rowCY(b.r),'#c9c2a8',16,160);removeBeast(b,true);}G.shake=Math.max(G.shake,1);}}
  e.sc=Math.max(3,(bossW(e)/2-60)/20);
  if(bs.st==='dead')return;
  // ---- chiến đấu ----
  if(e.stun>0){e.stun-=dt;return;}
  if(K===2&&e.bubT>0){e.bubT-=dt;if(Math.random()<dt*20){const an=Math.random()*7;G.parts.push({x:e.x+Math.cos(an)*300,y:e.fy-220+Math.sin(an)*200,tx:e.x,ty:e.fy-220,life:.9,max:.9,col:'#bff2ff',r:3,type:'home'});}
    if(e.bubT<=0){bubbleBlast(e);}return;}
  bs.sumT-=dt;if(bs.sumT<=0){bs.sumT=11;summonMinions(e,e.phase===2?3:2);return;}
  if(K===0&&e.phase===2){bs.metT-=dt;if(bs.metT<=0){bs.metT=18;bossSkill(e,'meteor');bs.cd=Math.max(bs.cd,3);return;}}
  if(K===2&&e.phase===2){bs.chT-=dt;if(bs.chT<=0){bs.chT=22;bossSkill(e,'charge');return;}}
  bs.cd-=dt;if(bs.cd>0)return;
  const list=K===0?['fireballs','spikes']:K===1?(e.phase===1?['gun','saw']:['shell','missile']):(e.phase===1?['bubble','tent']:['tent3','bubble']);
  bossSkill(e,list[bs.idx++%list.length]);bs.cd=e.phase===1?5.2:4.2;
}
const TQ=[];function setTimeout0(fn,d){TQ.push({fn,t:d});}
function bossSkill(e,sk){
  const D=BD(),mp=mouthPt(e),mx=mp.x,my=mp.y;
  switch(sk){
    case'fireballs':{e.pose='cast';e.poseT=1.1;const rows=rowsWithBeasts().sort(()=>Math.random()-.5).slice(0,2);rows.forEach((r,i)=>G.bfx.push({kind:'pfire',row:r,x:mx,y:my,y0:my,t:-i*.35,dmg:D*1.1,hit:false,tcells:[{row:r}],wait:0}));break;}
    case'spikes':{e.pose='stomp';e.poseT=.8;G.shake=Math.max(G.shake,.6);const rows=rowsWithBeasts().sort(()=>Math.random()-.5).slice(0,2);for(const r of rows)G.bfx.push({kind:'spike',row:r,col:freeCol(e),next:.35,t:0,sp:[],dmg:D,tcells:[{row:r}],wait:0});break;}
    case'meteor':{e.pose='roar';e.poseT=1.2;setBanner('Hắc Viêm Diệt Thế!',1.4);G.bfx.push({kind:'meteor',t:0,x0:mx,y0:my,dmg:D*.9});break;}
    case'gun':{e.pose='rgun';e.poseT=1.9;const tb=pickOne(G.beasts)||{r:2,c:3},cells=[];for(let r=tb.r-1;r<=tb.r+1;r++)for(let c=tb.c-1;c<=tb.c+1;c++)if(r>=0&&r<ROWS&&c>=0&&c<COLS)cells.push({r,c});G.bfx.push({kind:'gun',cells,t:0,wait:1,fire:.8,dmg:D,done:false,gx:bossPt(e,-2,58).x,gy:bossPt(e,-2,58).y});break;}
    case'saw':{e.pose='rsaw';e.poseT=1.6;const r=pickOne(rowsWithBeasts());G.bfx.push({kind:'saw',row:r,x:bossLeft(e),t:0,wait:.7,dmg:D*1.2,hit:new Set(),tcells:[{row:r}]});break;}
    case'shell':{e.pose='tankfire';e.poseT=1;const r0=rint(0,ROWS-4),c0=rint(0,COLS-4),cells=[];for(let r=r0;r<r0+4;r++)for(let c=c0;c<c0+4;c++)cells.push({r,c});G.bfx.push({kind:'shell',cells,t:0,wait:1.3,dmg:D*1.1,done:false,sx:mouthPt(e).x,sy:mouthPt(e).y});break;}
    case'missile':{e.pose='tankmis';e.poseT=1.4;const tb=pickOne(G.beasts)||{r:2,c:4},cells=[];for(let c=0;c<COLS;c++)cells.push({r:tb.r,c});for(let r=0;r<ROWS;r++)if(r!==tb.r)cells.push({r,c:tb.c});
      G.bfx.push({kind:'missile',cells,t:0,wait:1.3,dmg:D*.8,vol:0,sx:bossPt(e,104,60).x,sy:bossPt(e,104,60).y});break;}
    case'bubble':{e.pose='cast';e.poseT=1;const tb=pickOne(G.beasts)||{r:2,c:3},cells=[];for(let r=tb.r-1;r<=tb.r+1;r++)for(let c=tb.c-1;c<=tb.c+1;c++)if(r>=0&&r<ROWS&&c>=0&&c<COLS)cells.push({r,c});G.bfx.push({kind:'bubble',cells,r:tb.r,c:tb.c,t:0,wait:1,dmg:D,sx:mouthPt(e).x,sy:mouthPt(e).y,done:false});break;}
    case'tent':case'tent3':{e.pose='cast';e.poseT=1.2;let rows;if(sk==='tent')rows=[pickOne(rowsWithBeasts())];else{const r=clamp(pickOne(rowsWithBeasts()),1,3);rows=[r-1,r,r+1];}for(const r of rows)G.bfx.push({kind:'tent',row:r,col:freeCol(e),next:.5,t:0,sl:[],dmg:D*1.1,tcells:[{row:r}]});break;}
    case'trident':{e.pose='roar';e.poseT=1.2;setBanner('Hải Thần Tam Xoa!',1.4);G.bfx.push({kind:'trident',t:0,dmg:D*.9,done:false});break;}
    case'charge':{e.pose='cast';e.poseT=99;e.vshMax=e.vsh=e.maxHp*.12;e.bubMax=e.bubT=11;setBanner('Phá giáp bong bóng trước khi nổ!',2);break;}
  }
}
function bubbleBlast(e){e.pose='roar';e.poseT=1;G.shake=2;G.flashFx={col:'rgba(190,240,255,.8)',t:.8,max:.8};setBanner('Bong bóng phát nổ!',1.6);
  for(const b of G.beasts.slice()){burst(cellCX(b.c),rowCY(b.r),'#bff2ff',12,160);removeBeast(b,true);}e.vsh=0;e.bubT=0;}
function breakBubble(e){e.vsh=0;e.bubT=0;e.stun=3;e.pose='roar';e.poseT=.8;burst(e.x,e.fy-220,'#bff2ff',60,360);G.shake=.8;setBanner('Phá giáp thành công!',1.4);addText(e.x,e.fy-240,'Trùm bị choáng!','#ffd23f',1.4,18);}
function hitCells(cells,dmg,fx){for(const cl of cells){const b=beastAt(cl.r,cl.c);if(b){if(fx)fx(b);hurtBeast(b,dmg);}}}
function bossPhase2(e){e.inv=true;e.tgt=false;e.bs.st='trans';e.bs.t=0;e.bs.r=0;e.pose='roar';e.vsh=0;e.bubT=0;}
function bossDie(e){
  sfx('boom');setTimeout(()=>sfx('boom'),450);
  e.dead=true;e.bs.st='dead';const img=bossImg(e),x0=e.x-img.width*BPS/2,y0=e.fy-(img.height-4*RES)*BPS;G.bossLeft=null;
  for(let k=0;k<6;k++)spawnOrb(e.x+rnd(-80,40),e.fy-120,e.fy-rnd(20,90),60,false);spawnDrop(e.x-40,e.fy-120,randStar());spawnDrop(e.x-80,e.fy-120,randStar());spawnDrop(e.x,e.fy-120,pickOne(BASE));
  if(e.biome===0){addCorpse(img,x0,y0,BPS,'pdust');setBanner('Hắc Long Hồn tan biến!',1.8);}
  else if(e.biome===1){addCorpse(img,x0,y0,BPS,'shatter');G.shake=2;for(let i=0;i<5;i++)burst(e.x+rnd(-100,100),e.fy-rnd(30,200),pickOne(['#ffb04a','#ff5a2a','#ffe27a']),24,260);
    for(let i=0;i<34;i++)G.bfx.push({kind:'debris',x:e.x+rnd(-80,80),y:e.fy-rnd(40,200),vx:rnd(-260,200),vy:rnd(-420,-120),rot:0,vr:rnd(-10,10),shape:pickOne(['gear','plate','bolt','plate','gear','pipe']),col:pickOne(['#565664','#34343f','#8a8a9a','#b8202e']),t:0,gy:BY+rnd(60,480),sz:rnd(5,12)});setBanner('Lõi Hủy Diệt phát nổ!',1.8);}
  else{addCorpse(img,x0,y0,BPS,'stone');setBanner('Kraken hóa đá!',1.8);}
}
// ---- Hiệu ứng chiêu ----
function updateBossFx(dt){
  for(let i=TQ.length-1;i>=0;i--){TQ[i].t-=dt;if(TQ[i].t<=0){TQ[i].fn();TQ.splice(i,1);}}
  if(G.shake>0)G.shake=Math.max(0,G.shake-dt*1.6);if(G.flashFx){G.flashFx.t-=dt;if(G.flashFx.t<=0)G.flashFx=null;}
  for(const f of G.bfx){f.t+=dt;
    switch(f.kind){
      case'pfire':if(f.t<0)break;{const k=Math.min(1,f.t/.35);f.y=f.y0+(rowCY(f.row)-f.y0)*k;f.x-=420*dt;
        if(Math.random()<dt*40)G.parts.push({x:f.x+12,y:f.y+rnd(-8,8),vx:rnd(30,90),vy:rnd(-30,30),life:.4,max:.4,col:pickOne(['#c86aff','#ff5af0','#5a1a8a']),r:rnd(2,4),type:'spark'});
        const tb=G.beasts.filter(b=>b.r===f.row&&Math.abs(cellCX(b.c)-f.x)<30)[0];
        if(tb&&k>=1){hurtBeast(tb,f.dmg);tb.burnT=3;tb.burnD=6*G.mult;burst(f.x,f.y,'#c86aff',22,180);G.parts.push({x:f.x,y:f.y,life:.45,max:.45,col:'#ff5af0',type:'ring',r:14});f.dead=true;}
        if(f.x<BX-40)f.dead=true;break;}
      case'spike':f.next-=dt;if(f.next<=0&&f.col>=0){f.next=.22;f.sp.push({c:f.col,t:0});const b=beastAt(f.row,f.col);if(b)hurtBeast(b,f.dmg);burst(cellCX(f.col),rowCY(f.row)+28,'#7a3ab8',6,100);f.col--;}
        for(const s of f.sp)s.t+=dt;if(f.col<0&&f.sp.every(s=>s.t>.9))f.dead=true;break;
      case'meteor':if(!f.hit&&f.t>=.9){f.hit=1;G.shake=1.6;G.flashFx={col:'rgba(160,40,220,.55)',t:.7,max:.7};
          for(const b of G.beasts.slice()){b.burnT=6;b.burnD=7*G.mult;hurtBeast(b,f.dmg);}
          for(const e of G.enemies)if(!e.dead&&e.type!=='boss'){e.hp=Math.min(e.maxHp*1.3,e.hp+e.maxHp*.3);e.maxHp*=1.3;e.atkBuff=1.4;e.buffT=99;}
          addText(W/2,BY+40,'Yêu ma cuồng nộ: +máu, +tấn công!','#ff6bd0',1.8,18);for(let i=0;i<40;i++)G.parts.push({x:rnd(BX,BX+COLS*CW),y:rnd(BY,H),vx:rnd(-40,40),vy:-rnd(40,140),life:rnd(.6,1.2),max:1.2,col:pickOne(['#c86aff','#ff5af0','#7a2ac8']),r:rnd(2,5),type:'spark'});}
        if(f.t>1.6)f.dead=true;break;
      case'gun':if(f.t>f.wait&&f.t<f.wait+f.fire&&Math.random()<dt*40){const cl=pickOne(f.cells);G.parts.push({x:f.gx,y:f.gy,tx:cellCX(cl.c)+rnd(-30,30),ty:rowCY(cl.r)+rnd(-30,30),life:.08,max:.08,col:'#ffe27a',type:'tracer'});burst(cellCX(cl.c)+rnd(-30,30),rowCY(cl.r)+rnd(-20,30),'#ffb04a',3,80);}
        if(!f.done&&f.t>=f.wait+f.fire){f.done=1;hitCells(f.cells,f.dmg);}if(f.t>f.wait+f.fire+.2)f.dead=true;break;
      case'saw':if(f.t>f.wait){f.x-=360*dt;for(const b of G.beasts.slice())if(b.r===f.row&&!f.hit.has(b)&&Math.abs(cellCX(b.c)-f.x)<34){f.hit.add(b);hurtBeast(b,f.dmg);burst(cellCX(b.c),rowCY(b.r),'#e8eef6',10,160);}
        if(Math.random()<dt*50)G.parts.push({x:f.x,y:rowCY(f.row)+30,vx:rnd(40,160),vy:rnd(-200,-60),life:.4,max:.4,col:'#ffe27a',r:2,type:'spark'});if(f.x<BX-60)f.dead=true;}break;
      case'shell':if(!f.done&&f.t>=f.wait){f.done=1;G.shake=1.2;hitCells(f.cells,f.dmg);const cx=f.cells.reduce((s,c)=>s+cellCX(c.c),0)/f.cells.length,cy=f.cells.reduce((s,c)=>s+rowCY(c.r),0)/f.cells.length;for(let i=0;i<6;i++)burst(cx+rnd(-140,140),cy+rnd(-120,120),pickOne(['#ffb04a','#ff5a2a','#ffe27a']),18,220);G.parts.push({x:cx,y:cy,life:.6,max:.6,col:'#ffb04a',type:'echo',r:20,R:220});}if(f.t>f.wait+.4)f.dead=true;break;
      case'missile':{const times=[f.wait,f.wait+.65];while(f.vol<2&&f.t>=times[f.vol]){f.vol++;G.shake=Math.max(G.shake,.9);hitCells(f.cells,f.dmg);for(const cl of f.cells)burst(cellCX(cl.c),rowCY(cl.r),pickOne(['#ffb04a','#ff5a2a']),8,160);
          if(f.vol===1){for(const e of G.enemies)if(!e.dead&&e.type!=='boss'){e.armT=10;e.armV=.35;}addText(W/2,BY+40,'Yêu ma được gia cố giáp!','#8fd3ff',1.8,18);}}
        if(f.t>f.wait+1.1)f.dead=true;break;}
      case'bubble':if(!f.done&&f.t>=f.wait){f.done=1;hitCells(f.cells,f.dmg,b=>{b.slowT=2;});const x=cellCX(f.c),y=rowCY(f.r);burst(x,y,'#bff2ff',30,240);G.parts.push({x,y,life:.6,max:.6,col:'#7fd4f0',type:'echo',r:20,R:160});}if(f.t>f.wait+.3)f.dead=true;break;
      case'tent':f.next-=dt;if(f.next<=0&&f.col>=0){f.next=.24;f.sl.push({c:f.col,t:0});f.col--;}
        for(const s of f.sl){s.t+=dt;if(!s.hit&&s.t>=.25){s.hit=1;const b=beastAt(f.row,s.c);if(b)hurtBeast(b,f.dmg);burst(cellCX(s.c),rowCY(f.row)+30,'#7fd4f0',6,120);}}
        if(f.col<0&&f.sl.every(s=>s.t>.7))f.dead=true;break;
      case'trident':if(!f.done&&f.t>=.7){f.done=1;G.shake=1.8;G.flashFx={col:'rgba(120,220,255,.5)',t:.6,max:.6};for(const b of G.beasts.slice())hurtBeast(b,f.dmg);for(let i=0;i<3;i++)G.parts.push({x:BX+COLS*CW/2,y:rowCY(2)+30,life:.9+i*.2,max:.9+i*.2,col:'#bff2ff',type:'echo',r:20+i*30,R:600});}if(f.t>1.4)f.dead=true;break;
      case'debris':f.vy+=900*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.rot+=f.vr*dt;if(f.y>f.gy){f.y=f.gy;f.vy*=-.35;f.vx*=.6;f.vr*=.6;}if(f.t>3.2)f.dead=true;break;
    }}
  G.bfx=G.bfx.filter(f=>!f.dead);
}
function pxCircle(c,x,y,r,col){c.fillStyle=col;for(let yy=-r;yy<=r;yy+=2){const w=Math.sqrt(Math.max(0,r*r-yy*yy));c.fillRect(Math.round((x-w)/2)*2,Math.round((y+yy)/2)*2,Math.round(w),2);c.fillRect(Math.round(x/2)*2,Math.round((y+yy)/2)*2,Math.round(w),2);}}
function drawBossFx(c){
  for(const f of G.bfx){
    const tel=(f.wait!==undefined&&f.t<f.wait)||(f.kind==='pfire'&&f.t<0)||(f.kind==='spike'&&f.t<.4)||(f.kind==='tent'&&f.t<.5);const a=.25+.22*Math.sin(G.time*18);
    if(f.cells&&f.t<f.wait){for(const cl of f.cells){c.fillStyle=`rgba(255,40,60,${a})`;c.fillRect(BX+cl.c*CW+3,BY+cl.r*CH+3,CW-6,CH-6);c.strokeStyle='rgba(255,90,90,.9)';c.lineWidth=2;c.strokeRect(BX+cl.c*CW+3,BY+cl.r*CH+3,CW-6,CH-6);}}
    if(f.tcells&&tel)for(const t of f.tcells){c.fillStyle=`rgba(200,40,255,${a*.8})`;c.fillRect(BX,BY+t.row*CH+8,COLS*CW,CH-16);}
    switch(f.kind){
      case'pfire':if(f.t<0)break;for(let i=0;i<5;i++)pxCircle(c,f.x+i*8,f.y,10-i*1.6,i%2?'#7a2ac8':'#c86aff');pxCircle(c,f.x,f.y,7,'#ff5af0');pxCircle(c,f.x-1,f.y-1,3,'#ffe6ff');break;
      case'spike':for(const s of f.sp){const h=s.t<.15?s.t/.15:s.t<.6?1:Math.max(0,1-(s.t-.6)/.3),x=cellCX(s.c),y=rowCY(f.row)+40;for(let i=-2;i<=2;i++){const hh=(36-Math.abs(i)*8)*h;c.fillStyle='#2a1040';c.fillRect(x+i*12-5,y-hh,10,hh);c.fillStyle=i%2?'#7a3ab8':'#a65fe6';c.fillRect(x+i*12-3,y-hh,6,hh);c.fillStyle='#e6c8ff';c.fillRect(x+i*12-1,y-hh,2,4);}}
        if(f.col>=0){const x=cellCX(f.col);c.fillStyle='rgba(60,10,80,.6)';for(let i=0;i<5;i++)c.fillRect(x-30+i*14,rowCY(f.row)+36+(i%2)*3,10,3);}break;
      case'meteor':if(f.t<.9){const k=f.t/.9,x=f.x0+(BX+COLS*CW/2-f.x0)*k,y=f.y0+(rowCY(2)-f.y0)*k*k;for(let i=0;i<6;i++)pxCircle(c,x+i*10,y-i*10,24-i*3,i%2?'#7a2ac8':'#c86aff');pxCircle(c,x,y,18,'#ff5af0');pxCircle(c,x-2,y-2,9,'#ffe6ff');}
        else{const k=(f.t-.9)/.7;c.globalAlpha=Math.max(0,1-k);for(let r=0;r<ROWS;r++)for(let i=0;i<14;i++){const x=BX+i*66+((r*23)%40),h=30+((i*7+r*5)%20);c.fillStyle=i%2?'#c86aff':'#7a2ac8';c.fillRect(x,rowCY(r)+40-h*(1-k*.5),12,h*(1-k*.5));}c.globalAlpha=1;}break;
      case'saw':if(f.t>f.wait){const x=f.x,y=rowCY(f.row)+20;c.save();c.translate(x,y);c.rotate(-f.t*30);for(let i=0;i<14;i++){c.rotate(Math.PI*2/14);c.fillStyle='#e8eef6';c.fillRect(-3,-30,6,10);}c.restore();pxCircle(c,x,y,22,'#a8acb8');pxCircle(c,x,y,8,'#34343f');}break;
      case'shell':if(f.t<f.wait){const k=f.t/f.wait,cx=f.cells.reduce((s,c2)=>s+cellCX(c2.c),0)/f.cells.length,cy=f.cells.reduce((s,c2)=>s+rowCY(c2.r),0)/f.cells.length,x=f.sx+(cx-f.sx)*k,y=f.sy+(cy-f.sy)*k-Math.sin(k*Math.PI)*220;pxCircle(c,x,y,9,'#34343f');pxCircle(c,x-2,y-2,4,'#8a8a9a');}break;
      case'missile':if(f.t>f.wait-.5&&f.vol<2){const k=Math.min(1,(f.t-(f.wait-.5)-(f.vol?.65:0))/.5);if(k>0)for(const cl of f.cells){const x=cellCX(cl.c),y=rowCY(cl.r)-(1-k)*400;c.fillStyle='#34343f';c.fillRect(x-4,y-18,8,16);c.fillStyle='#ff4a3a';c.fillRect(x-4,y-2,8,4);c.fillStyle='#ffb04a';c.fillRect(x-3,y-26,6,8);}}break;
      case'bubble':if(f.t<f.wait){const k=f.t/f.wait,x=f.sx+(cellCX(f.c)-f.sx)*k,y=f.sy+(rowCY(f.r)-f.sy)*k-Math.sin(k*Math.PI)*160,r=14+k*10;c.globalAlpha=.75;pxCircle(c,x,y,r,'#7fd4f0');c.globalAlpha=1;pxCircle(c,x-r*.35,y-r*.35,r*.3,'#ffffff');}break;
      case'tent':for(const s of f.sl){const x=cellCX(s.c),gy=rowCY(f.row)+44,k=s.t<.25?s.t/.25:s.t<.45?1:Math.max(0,1-(s.t-.45)/.3),hgt=95*k;for(let i=0;i<hgt;i+=4){const w2=Math.max(5,15-i/9),xx=x+Math.sin(i*.07+s.t*6)*7;c.fillStyle=i%8?'#36368a':'#5048b0';c.fillRect(Math.round((xx-w2/2)/2)*2,Math.round((gy-i)/2)*2,w2,4);if(i%16===8){c.fillStyle='#c8a8ec';c.fillRect(Math.round((xx-w2/2)/2)*2,Math.round((gy-i)/2)*2,3,3);}}
          if(s.t<.5){c.globalAlpha=.6;c.fillStyle='#7fd4f0';c.fillRect(x-26,gy-2,52,4);c.globalAlpha=1;}}break;
      case'trident':{const k=Math.min(1,f.t/.7),x=BX+COLS*CW/2,y=-160+(rowCY(2)+40+160)*k*k;c.fillStyle='#8a6a20';c.fillRect(x-3,y-220,6,220);c.fillStyle='#ffd23f';c.fillRect(x-4,y-40,8,40);c.fillRect(x-22,y-36,6,30);c.fillRect(x+16,y-36,6,30);c.fillRect(x-22,y-12,44,6);if(f.done){c.globalAlpha=Math.max(0,1-(f.t-.7)/.7);c.fillStyle='#bff2ff';for(let i=0;i<12;i++)c.fillRect(x+Math.cos(i)*120*(f.t-.6)*3,rowCY(2)+30+Math.sin(i)*40*(f.t-.6)*3,6,6);c.globalAlpha=1;}break;}
      case'debris':{c.save();c.translate(f.x,f.y);c.rotate(f.rot);c.globalAlpha=Math.min(1,(3.2-f.t)/.6);c.fillStyle=f.col;const s=f.sz;
        if(f.shape==='gear'){pxCircle(c,0,0,s,f.col);c.fillStyle='#16161e';c.fillRect(-2,-2,4,4);for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);c.fillStyle=f.col;c.fillRect(-2,-s-3,4,4);c.restore();}}
        else if(f.shape==='plate'){c.fillRect(-s,-s*.6,s*2,s*1.2);c.fillStyle='#16161e';c.fillRect(-s+2,-s*.6+2,2,2);}else if(f.shape==='pipe'){c.fillRect(-s,-2,s*2,4);}else{c.fillRect(-2,-4,4,8);}
        c.restore();c.globalAlpha=1;break;}
    }}
}
function drawBoss(c,e){
  if(e.dead)return;const img=bossImg(e),w=img.width*BPS,h=img.height*BPS,K=e.biome,t=G.time;
  const acol=K===0?'#d946ef':K===1?'#ff4050':'#38bdf8';
  if(e.fy>=BOSS_FY[K]-30){
    c.globalAlpha=.38;ell(c,e.x,BOSS_FY[K]-6,w*.44,15,'#000');c.globalAlpha=1;
    // Vòng năng lượng cổ ngữ xoay dưới chân Trùm
    c.save();c.translate(e.x,BOSS_FY[K]-6);c.scale(1,.3);c.rotate(t*(e.phase===2?2.2:1.1));
    c.strokeStyle=acol;c.lineWidth=e.phase===2?3.5:2.2;c.globalAlpha=e.phase===2?.65:.4;
    c.beginPath();c.arc(0,0,w*.46,0,7);c.stroke();
    c.setLineDash([12,8]);c.beginPath();c.arc(0,0,w*.34,0,7);c.stroke();c.setLineDash([]);
    c.restore();c.globalAlpha=1;
  }
  const gcol=K===0?'rgba(200,90,255,.38)':K===1?'rgba(255,70,50,.34)':'rgba(120,220,255,.34)';const gg=c.createRadialGradient(e.x,e.fy-h*.45,10,e.x,e.fy-h*.45,w*.75);gg.addColorStop(0,e.phase===2?gcol.replace(/[\d.]+\)$/,'.62)'):gcol);gg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gg;c.beginPath();c.arc(e.x,e.fy-h*.45,w*.75,0,7);c.fill();
  // Hạt năng lượng bốc lên quanh Trùm
  const pCount=e.phase===2?10:5;
  for(let i=0;i<pCount;i++){const ph=((t*.65+i/pCount)%1),px=e.x+Math.sin(t*2.4+i*1.7)*w*.35,py=e.fy-12-ph*h*.85;c.globalAlpha=(1-ph)*(e.phase===2?.85:.5);circ(c,px,py,e.phase===2?3.2:2.2,i%2?'#ffffff':acol);}
  c.globalAlpha=1;
  c.save();c.translate(e.x,e.fy);if(e.face<0)c.scale(-1,1);c.globalAlpha=e.alpha??1;c.imageSmoothingEnabled=false;
  const bob=e.bs.st==='fight'&&K!==1?Math.sin(e.anim*2.4)*4:Math.sin(e.anim*1.8)*1.5;
  const casting=e.castT>0||(e.bs.st&&e.bs.st!=='fight'&&e.bs.st!=='enter');
  const breath=1+Math.sin(e.anim*(casting?7:2.2))*(casting?.035:.018);
  c.scale(breath,1/breath);
  c.drawImage(img,-w/2,-(img.height-4*RES)*BPS+bob,w,h);
  if(casting){
    c.globalAlpha=.28+.22*Math.sin(t*18);c.drawImage(silhouette(img,acol),-w/2,-(img.height-4*RES)*BPS+bob,w,h);
    c.globalAlpha=.75;const cr=w*.55*(1-(t*1.8)%1)+14;c.strokeStyle=acol;c.lineWidth=3;c.beginPath();c.arc(0,-h*.45+bob,cr,0,7);c.stroke();
    c.globalAlpha=e.alpha??1;
  }
  if(e.flash>.05){c.globalAlpha=.35;c.drawImage(silhouette(img),-w/2,-(img.height-4*RES)*BPS+bob,w,h);c.globalAlpha=e.alpha??1;}
  if(e.stun>0){for(let i=0;i<3;i++){const an=e.anim*6+i*2.1;star(c,Math.cos(an)*40,-h*.8+Math.sin(an)*8,6,'#ffd23f');}}
  c.restore();c.globalAlpha=1;
  if(e.bubT>0){const r=Math.max(w,h)*.55,cy=e.fy-h*.45,k=1-e.bubT/e.bubMax;c.globalAlpha=.25+.1*Math.sin(G.time*6);c.fillStyle='#7fd4f0';c.beginPath();c.arc(e.x,cy,r,0,7);c.fill();c.globalAlpha=.9;c.strokeStyle='#e6fbff';c.lineWidth=3;c.beginPath();c.arc(e.x,cy,r,0,7);c.stroke();
    c.strokeStyle='#ff5a5a';c.lineWidth=6;c.beginPath();c.arc(e.x,cy,r+10,-Math.PI/2,-Math.PI/2+Math.PI*2*k);c.stroke();c.globalAlpha=1;
    c.font='900 16px Phudu,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(10,6,20,.9)';const tx=`Nổ sau ${Math.ceil(e.bubT)}s · giáp ${Math.ceil(e.vsh)}`;c.strokeText(tx,e.x-40,cy-r-18);c.fillStyle='#bff2ff';c.fillText(tx,e.x-40,cy-r-18);}
}
// ---- Thanh máu trùm (pixel vẽ tay) ----
const BBF={},BTH=[
 {c:'#c64cff',hi:'#f2c4ff',d:'#6a18b0',bg:'#1a0c2a',fr:['#0e0718','#1e1232','#33224e','#4e3a72','#7660a0','#a690cc'],or:DRP.sp,ac:DRP.bn},
 {c:'#ff4050',hi:'#ffc0c0',d:'#9a1020',bg:'#1a0c0e',fr:['#0c0d11','#1a1d24','#2e333e','#4a5262','#727c90','#a6b0c2'],or:['#3a0a0e','#6a1018','#a01c26','#d83a3a','#ff7a6a'],ac:['#3a2a08','#7a5410','#c08a1c','#f0c040','#fff0a0']},
 {c:'#40d4ff',hi:'#d0f6ff',d:'#1470b0',bg:'#081a28',fr:['#05121e','#0b2236','#143a54','#225a78','#3a84a2','#6ab4cc'],or:KRP.sk,ac:KRP.su}];
const BARG={x:42,y:17,w:162,h:10};
function barFrame(K){
  if(BBF[K])return BBF[K];const A=PXA(236,44),{part,det}=A,t=BTH[K],F=t.fr;
  // đỉnh trang trí
  for(let x=46;x<206;x+=9){if(x>82&&x<160)continue;part(g=>pPo(g,[x-2.5,14,x+.5,K===1?9:7,x+2.5,14]),K===1?F:t.or,{D:1.3,vg:0,b:1.1});}
  // thân thanh
  part(g=>{g.beginPath();g.roundRect(32,12,186,22,6);g.fill();},F,{D:5,vg:.9,b:1.1});
  // bảng tên
  part(g=>pPo(g,[84,15,90,2,156,2,162,15]),F,{D:3,vg:.6,b:1.25});
  det(g=>{g.fillStyle='#07050c';g.fillRect(92,5,62,9);g.fillStyle=F[4];g.fillRect(92,14,62,1);});
  // ô thanh máu
  det(g=>{g.fillStyle='#05040a';g.fillRect(BARG.x-1,BARG.y-1,BARG.w+2,BARG.h+2);g.fillStyle=t.bg;g.fillRect(BARG.x,BARG.y,BARG.w,BARG.h);g.fillStyle=F[4];g.fillRect(BARG.x-1,BARG.y+BARG.h+1,BARG.w+2,1);});
  // ổ ngọc giai đoạn
  det(g=>{for(const x of[170,182]){g.fillStyle='#05040a';pPo(g,[x,4,x+5,9,x,14,x-5,9]);g.fillStyle=F[3];pPo(g,[x,5,x+4,9,x,13,x-4,9]);g.fillStyle='#05040a';pPo(g,[x,6.5,x+2.6,9,x,11.5,x-2.6,9]);}});
  // trang trí dưới
  if(K===0)for(let x=50;x<206;x+=11)part(g=>pPo(g,[x-2.2,33,x,39,x+2.2,33]),t.ac,{D:1,vg:0,b:1.2});
  if(K===1)det(g=>{for(let x=40;x<212;x+=14){g.fillStyle='#05040a';g.fillRect(x,30,3,3);g.fillStyle=F[4];g.fillRect(x,30,2,2);}for(let x=96;x<152;x+=6){g.fillStyle=F[1];g.fillRect(x,31,4,1);}});
  if(K===2)for(let x=50;x<206;x+=10)part(g=>pEl(g,x,33.5,2.6,2.2),KRP.su,{D:1.6,vg:.3,b:1.3});
  // đầu mút phải
  if(K===0){part(g=>pPo(g,[212,14,226,4,224,13,234,15,226,20,234,28,224,27,226,36,212,32]),DRP.mb,{D:2.5,vg:.8,b:1.2});
    det(g=>{g.fillStyle=DRP.bn[3];g.fillRect(226,4,1,2);g.fillRect(233,15,1,1);g.fillRect(233,28,1,1);g.fillRect(226,35,1,1);});}
  if(K===1){part(g=>{pEl(g,224,23,10,10);for(let i=0;i<10;i++){const a=i/10*Math.PI*2;g.fillRect(224+Math.cos(a)*10-2.2,23+Math.sin(a)*10-2.2,4.4,4.4);}},F,{D:4,vg:.4,b:1.1});
    det(g=>{g.fillStyle='#05040a';pEl(g,224,23,4.5,4.5);g.fillStyle=t.c;pEl(g,224,23,3,3);g.fillStyle='#ffe0d0';g.fillRect(223,22,1,1);});}
  if(K===2){const pts=curl(bzP([212,30,222,32,230,24,228,14],14,4,2),-1,12,1.8);part(g=>stamp(g,pts),KRP.sk,{D:3,vg:.2,b:1.1});
    det(g=>{for(let i=3;i<pts.length-6;i+=3){const[x,y,r]=pts[i];g.fillStyle=KRP.su[3];pEl(g,x+.5,y+r*.5,1.2,1);}},1);}
  // biểu tượng trái
  if(K===0){const R=DRP;
    for(const sd of[-1,1])part(g=>stamp(g,bzP([19+sd*6,13,19+sd*10,7,19+sd*14,4,19+sd*18,0],14,2.6,.6)),R.bn,{D:2,vg:0,b:1.1});
    for(const sd of[-1,1])part(g=>pPo(g,[19+sd*10,22,19+sd*19,27,19+sd*10,28]),R.sp,{D:1.5,vg:0});
    part(g=>pPo(g,[19,5,28,10,31,18,27,28,23,38,19,40,15,38,11,28,7,18,10,10]),R.bd,{D:7,vg:.8,b:1});
    for(const sd of[-1,1])part(g=>pPo(g,[19+sd*1.5,20,19+sd*10.5,16,19+sd*11,19,19+sd*2,23]),R.bd,{D:1.4,vg:0,b:1.3});
    det(g=>{for(const sd of[-1,1]){const x=sd<0?11:23;g.fillStyle='#090410';g.fillRect(x,20,5,3);g.fillStyle='#ff5af0';g.fillRect(x+(sd<0?1:0),21,4,1);g.fillStyle='#ffffff';g.fillRect(x+(sd<0?3:1),21,1,1);}
      g.fillStyle='#090410';g.fillRect(16,34,2,1);g.fillRect(21,34,2,1);g.fillStyle=R.bn[4];g.fillRect(14,38,1,2);g.fillRect(24,38,1,2);});}
  if(K===1){part(g=>{pPo(g,[8,14,4,2,12,10]);pPo(g,[30,14,34,2,26,10]);},t.ac,{D:1.5,vg:0});
    part(g=>{g.beginPath();g.roundRect(6,8,26,30,4);g.fill();},F,{D:4,vg:.8,b:1.15});
    part(g=>{pEl(g,6,24,4,5);pEl(g,32,24,4,5);},F,{D:2.5,vg:.3});
    det(g=>{g.fillStyle='#05040a';g.fillRect(9,16,20,7);g.fillStyle=t.c;g.fillRect(11,18,6,3);g.fillRect(21,18,6,3);g.fillStyle='#ffd0c0';g.fillRect(11,18,2,1);g.fillRect(21,18,2,1);
      g.fillStyle='#05040a';g.fillRect(10,28,18,7);g.fillStyle=F[4];for(let i=0;i<5;i++)g.fillRect(11+i*3.6,29,2,5);g.fillStyle=F[1];g.fillRect(18,2,2,7);g.fillStyle=t.c;g.fillRect(18,1,2,2);});}
  if(K===2){const R=KRP;
    for(let i=0;i<4;i++)part(g=>stamp(g,curl(bzP([12+i*5,28,10+i*5,34,13+i*5,38,11+i*5,42],10,2.6,1.2),i<2?1:-1,6,1.3)),R.sk,{D:2,vg:.2});
    for(let i=0;i<5;i++){const an=Math.PI*(1.15+i*.17),x=19+Math.cos(an)*14,y=18+Math.sin(an)*14;part(g=>pPo(g,[x-1.6,y+1,x+Math.cos(an)*4,y+Math.sin(an)*4,x+1.6,y+1]),R.bn,{D:1,vg:0});}
    part(g=>{pEl(g,19,18,14,14);pEl(g,19,26,12,6);},R.sk,{D:9,vg:.6,spec:1,k:3.4});
    det(g=>{for(const x of[13,25]){g.fillStyle='#d88a10';pEl(g,x,24,3.6,3);g.fillStyle='#ffd23f';pEl(g,x,23.6,3.2,2.4);g.fillStyle='#1a0a00';g.fillRect(x-.5,21,1,6);}
      g.fillStyle=R.sk[1];pPo(g,[8,19,17,21,17,22,8,20.5]);pPo(g,[30,19,21,21,21,22,30,20.5]);});}
  return BBF[K]=A.finish('#04030a');
}
function drawBossBar(c){
  const e=G.enemies.find(x=>x.type==='boss'&&!x.dead);if(!e||e.bs.st==='enter'&&e.bs.t<4.5)return;
  const K=e.biome,t=BTH[K],fr=barFrame(K),s=2,x0=Math.round(W/2-fr.width*s/2),y0=4,X=v=>x0+v*s,Y=v=>y0+v*s;
  const cur=Math.max(0,e.phase===1?(e.hp-e.hp2)/(e.maxHp-e.hp2):e.hp/e.hp2);
  e.barLag=e.barLag===undefined?cur:Math.max(cur,e.barLag+(cur-e.barLag)*.035);
  c.save();c.imageSmoothingEnabled=false;c.drawImage(fr,x0,y0,fr.width*s,fr.height*s);
  const bx=X(BARG.x),by=Y(BARG.y),bw=BARG.w*s,bh=BARG.h*s,f=Math.round(BARG.w*cur)*s,lg=Math.round(BARG.w*e.barLag)*s,col=e.phase===1?t:{c:t.d,hi:t.c,d:t.bg};
  c.fillStyle='#fff4f0';c.fillRect(bx,by,lg,bh);
  c.fillStyle=col.d;c.fillRect(bx,by,f,bh);c.fillStyle=col.c;c.fillRect(bx,by,f,bh-3*s);c.fillStyle=col.hi;c.fillRect(bx,by+s,f,s);c.fillRect(bx,by+s,Math.min(f,s),bh-4*s);
  // dither giữa hai tông
  c.fillStyle=col.d;for(let x=0;x<f;x+=2*s)c.fillRect(bx+x,by+bh-4*s,s,s);
  const sh=Math.round(((G.time*70)%(bw+80))/s)*s-40;c.fillStyle=col.hi;for(let i=0;i<3;i++){const xx=sh+i*s*2;if(xx>=0&&xx<f-s)c.fillRect(bx+xx,by+2*s,s,bh-5*s);}
  if(cur<.25&&Math.sin(G.time*10)>0){c.fillStyle='rgba(255,255,255,.25)';c.fillRect(bx,by,f,bh);}
  c.fillStyle='rgba(5,3,10,.6)';for(let i=1;i<8;i++)c.fillRect(bx+Math.round(BARG.w*i/8)*s,by,s,bh);
  if(e.vsh>0){const vw=Math.round(BARG.w*e.vsh/e.vshMax)*s;c.fillStyle='#bff2ff';c.fillRect(bx,by,vw,2*s);c.fillStyle='#ffffff';c.fillRect(bx,by,vw,s);}
  for(let i=0;i<2;i++){const cx=X(170+i*12),cy=Y(9),on=e.phase===1||i===1;if(!on)continue;c.fillStyle=t.c;c.beginPath();c.moveTo(cx,cy-2.6*s);c.lineTo(cx+2.6*s,cy);c.lineTo(cx,cy+2.6*s);c.lineTo(cx-2.6*s,cy);c.fill();c.fillStyle=t.hi;c.fillRect(cx-s,cy-s,s,s);}
  c.textBaseline='middle';c.lineJoin='round';c.textAlign='center';c.font='900 14px Phudu,sans-serif';c.lineWidth=4;c.strokeStyle='#05030a';
  const nm=BIOMES[K].en.boss;c.strokeText(nm,X(123),Y(9.6));c.fillStyle='#ffffff';c.fillText(nm,X(123),Y(9.6));
  c.font='900 11px Phudu,sans-serif';c.textAlign='right';const pc=Math.ceil(cur*100)+'%';c.lineWidth=3;c.strokeText(pc,X(BARG.x+BARG.w-2),Y(BARG.y+5.4));c.fillStyle='#ffffff';c.fillText(pc,X(BARG.x+BARG.w-2),Y(BARG.y+5.4));
  c.restore();
}
// ====== Chiêu thức (tự tích nộ, đầy thì thi triển) ======
const SKILLS={
  tho:{name:'Nguyệt Quang Chúc Phúc',type:'moon',ch:18,heal:.3,gold:60},
  holy:{name:'Hỏa Hồ Xung Kích',type:'dash',art:'fox',ch:14,mul:4,speed:520,fx:'burn'},
  rua:{name:'Huyền Giáp Chấn Ba',type:'shock',ch:16,dmg:60,push:120},
  ech:{name:'Bão Tuyết Xoáy',type:'tornado',art:'ice',ch:16,dps:35,speed:130,fx:'freeze'},
  cu:{name:'Lôi Điểu Giáng Thế',type:'strike',ch:15,mul:3},
  kylan:{name:'Hỏa Lưu Tinh',type:'meteor',ch:16,mul:2.5,n:6},
  nhim:{name:'Thảm Gai Địa Ngục',type:'spikes',ch:14,dps:70,len:4,dur:4.5},
  gau:{name:'Trúc Côn Loạn Vũ',type:'spin',art:'bamboo',ch:14,dmg:46,dur:2.2,rows:3},
  lac:{name:'Lạc Vũ Vạn Tiễn',type:'volley',rows:3,ch:15,mul:1.5,n:5},
  meo:{name:'Kim Tiền Vũ',type:'rain',ch:18,n:12,dmg:40,gold:10},
  rong:{name:'Long Tuyền Phún Thủy',type:'geyser',rows:3,ch:17,mul:2.8,fx:'slow'},
  huou:{name:'Sinh Mệnh Hoa Khai',type:'bloom',ch:18,heal:.35},
  tete:{name:'Thiết Giáp Địa Chấn',type:'quake',rows:5,ch:18,dmg:110,push:40},
  buom:{name:'Mộng Điệp Hồn Miên',type:'dream',rows:5,ch:18,dmg:35,sleep:3},
  sutu:{name:'Sư Vương Chấn Hống',type:'roar',art:'lion',rows:3,ch:16,mul:2.4,push:150,fx:'stun'},
  phuong:{name:'Phượng Hoàng Niết Bàn',type:'wave',art:'phoenix',rows:5,ch:20,mul:3,speed:380,fx:'burn'},
};
function skDmg(b,K){return K.mul?bDmg(b)*K.mul:(K.dmg||0)*TIERS[b.tier].dmg*(1+b.m.dmg);}
function skRows(b,K){const n=K.rows||1;if(n>=5)return[0,1,2,3,4];if(n===3)return[b.r-1,b.r,b.r+1].filter(r=>r>=0&&r<ROWS);return[b.r];}
function chargeSkill(b,dt){
  const K=SKILLS[b.sp];if(!K)return;
  if(b.skCast>0){b.skCast-=dt;if(b.skCast<=0)launchSkill(b);return;}
  b.sk=Math.min(1,(b.sk||0)+dt/(K.ch*(1-b.tier*.1)));
  if(b.sk<1||!G.enemies.length)return;
  const sup=K.type==='moon'||K.type==='bloom'||K.type==='rain'||K.type==='dream'||K.type==='quake';
  if(!sup&&!hasTarget(b,skRows(b,K)))return;
  b.sk=0;b.skCast=.55;b.castT=b.castMax=.9;
  G.parts.push({x:cellCX(b.c),y:rowCY(b.r)+34,life:.9,max:.9,col:TIERS[b.tier].col==='#c9ced6'?'#ffd23f':TIERS[b.tier].col,type:'circle',r:34});
  G.skillName={text:K.name,t:1.6,x:cellCX(b.c),y:rowCY(b.r)-70,col:TIERS[Math.max(1,b.tier)].col};
}
function launchSkill(b){sfx('cast',SKILLS[b.sp].type);
  const K=SKILLS[b.sp],x=cellCX(b.c),y=rowCY(b.r),dmg=skDmg(b,K),rows=skRows(b,K);
  const s={sp:b.sp,K,b,x:x+20,y,row:b.r,rows,t:0,dmg,hit:new Set(),tier:b.tier};
  switch(K.type){
    case'dash':case'wave':s.vx=K.speed;break;
    case'tornado':s.vx=K.speed;break;
    case'strike':s.step=0;break;
    case'meteor':case'rain':{const n=K.n+b.tier*2,tg=G.enemies.filter(e=>!e.dead);s.drops=[];for(let i=0;i<n;i++){const e=tg.length?pickOne(tg):null;s.drops.push({x:e?e.x-e.spd*.4+rnd(-20,20):rnd(BX+300,W-60),y:e?e.y:rowCY(rint(0,ROWS-1)),d:i*(K.type==='rain'?.09:.16),hit:false});}break;}
    case'moon':case'bloom':s.dur=1.8;break;
    case'shock':case'quake':case'roar':s.r0=0;s.bx=x;break;
    case'spikes':s.c0=Math.min(COLS-1,b.c+1);s.tick=0;break;
    case'spin':s.tick=0;s.bx=x;break;
    case'volley':s.darts=[];for(const r of rows)for(let i=0;i<K.n+b.tier;i++)s.darts.push({x:x-i*34-Math.random()*10,r,hit:new Set()});break;
    case'geyser':{const tg=G.enemies.filter(e=>!e.dead&&rows.some(r=>inR(e,r))).sort((a,c)=>a.x-c.x).slice(0,8+b.tier*2);s.spouts=tg.map((e,i)=>({x:e.x,r:e.type==='boss'?b.r:e.row,d:i*.13,on:false}));
      if(!s.spouts.length)for(let i=0;i<4;i++)s.spouts.push({x:cellCX(Math.min(COLS-1,b.c+1+i)),r:b.r,d:i*.13,on:false});break;}
    case'dream':s.dur=3.2;break;
  }
  G.skills.push(s);
}
function skHit(s,e,d){
  if(s.hit.has(e))return;s.hit.add(e);const K=s.K,b=s.b;
  if(G.beasts.includes(b))onHit(e,{dmg:d??s.dmg,crit:false,b,sp:s.sp,tier:s.tier,src:'beam'});else damage(e,d??s.dmg,'beam');
  if(K.fx==='burn'){e.burnT=3;e.burnD=Math.max(e.burnD,8*TIERS[s.tier].dmg);}
  if(K.fx==='slow')applySlow(e,.5,3);if(K.fx==='stun')e.stunT=Math.max(e.stunT,1.4);if(K.fx==='freeze')e.freezeT=Math.max(e.freezeT,1.5);
  if(K.push&&!e.jump)e.x+=K.push*(e.type==='boss'?.3:1);
}
function updateSkills(dt){
  if(G.skillName){G.skillName.t-=dt;if(G.skillName.t<=0)G.skillName=null;}
  for(const s of G.skills){s.t+=dt;const K=s.K;
    switch(K.type){
      case'dash':case'wave':s.x+=s.vx*Math.min(1,.3+s.t*2.2)*dt;s.tr=s.tr||[];s.tr.unshift(s.x);if(s.tr.length>6)s.tr.pop();for(const e of G.enemies)if(!e.dead&&(s.rows.includes(e.row)||(e.type==='boss'&&e.tgt))&&Math.abs(e.x-s.x)<38)skHit(s,e);
        if(Math.random()<dt*40)for(const r of s.rows)G.parts.push({x:s.x-20+rnd(-10,10),y:rowCY(r)+rnd(-20,15),vx:-80,vy:rnd(-30,10),life:.5,max:.5,col:{fox:'#ffb04a',spike:'#c08a5a',ball:'#c9a070',lion:'#ffd23f',bird:'#7af0e0',dragon:'#bff2ff',butterfly:'#e6c8ff',phoenix:'#ff7a2a'}[K.art],r:rnd(1.5,3.5),type:'spark'});
        if(s.x>W+90)s.done=true;break;
      case'tornado':s.x+=s.vx*Math.min(1,.4+s.t*1.5)*dt;for(const e of G.enemies)if(!e.dead&&inR(e,s.row)&&Math.abs(e.x-s.x)<42){damage(e,K.dps*TIERS[s.tier].dmg*dt,'beam');applySlow(e,.6,1);if(K.fx==='freeze'&&!s.hit.has(e)&&Math.random()<.5){s.hit.add(e);e.freezeT=1.5;}if(!e.jump)e.x+=20*dt;}
        if(s.x>W+60)s.done=true;break;
      case'strike':{const n=Math.floor(s.t/.07);while(s.step<n){const bx=s.x+40+s.step*65;s.step++;if(bx>W+20){s.done=true;break;}
        G.parts.push({x:bx,y:-10,tx:bx+rnd(-6,6),ty:s.y+10,life:.25,max:.25,col:'#fff36b',type:'bolt'});G.parts.push({x:bx,y:s.y+12,life:.3,max:.3,col:'#fff36b',type:'ring',r:6});
        for(const e of G.enemies)if(!e.dead&&inR(e,s.row)&&Math.abs(e.x-bx)<40)skHit(s,e);}break;}
      case'meteor':case'rain':{let left=0;for(const d of s.drops){if(d.hit)continue;left++;if(s.t>=d.d+.5){d.hit=true;
        if(K.type==='meteor'){burst(d.x,d.y,'#ffb04a',18,180);G.parts.push({x:d.x,y:d.y+10,life:.45,max:.45,col:'#ff7a2a',type:'ring',r:14});for(const e of G.enemies)if(!e.dead&&Math.hypot(e.x-d.x,(e.y-d.y)*.8)<60){s.hit.delete(e);skHit(s,e);}}
        else{burst(d.x,d.y,'#ffe27a',8,100);for(const e of G.enemies)if(!e.dead&&Math.hypot(e.x-d.x,e.y-d.y)<40){s.hit.delete(e);skHit(s,e);}spawnOrb(d.x,d.y-10,d.y+15,K.gold,false);}}}
        if(!left)s.done=true;break;}
      case'moon':if(!s.healed&&s.t>.8){s.healed=true;for(const o of G.beasts){o.hp=Math.min(o.maxHp,o.hp+o.maxHp*K.heal*(1+s.tier*.2));burst(cellCX(o.c),rowCY(o.r),'#e6fbff',6,80);}for(let i=0;i<3;i++)spawnOrb(s.x+rnd(-30,30),s.y-40,s.y+rnd(0,30),Math.round(K.gold/3*TIERS[s.tier].dmg),false);}
        if(s.t>s.dur)s.done=true;break;
      case'bloom':{for(const o of G.beasts)if(Math.abs(o.r-s.row)<=1)o.hp=Math.min(o.maxHp,o.hp+o.maxHp*K.heal/s.dur*dt);
        for(const e of G.enemies)if(!e.dead&&inR(e,s.row)&&e.x>s.x)applySlow(e,.7,.5);if(s.t>s.dur)s.done=true;break;}
      case'spikes':{const xa=cellCX(s.c0)-50,xb=cellCX(Math.min(COLS-1,s.c0+K.len-1))+50;s.tick-=dt;if(s.tick<=0){s.tick=.25;for(const e of G.enemies)if(!e.dead&&!e.jump&&inR(e,s.row)&&e.x>xa&&e.x<xb){damage(e,K.dps*.25*TIERS[s.tier].dmg,'beam');applySlow(e,.55,.6);if(Math.random()<.3)burst(e.x,e.y+20,'#c8a070',4,80);}}
        if(s.t>K.dur)s.done=true;break;}
      case'spin':{s.tick-=dt;if(s.tick<=0){s.tick=.22;for(const e of G.enemies)if(!e.dead&&[s.row-1,s.row,s.row+1].some(r=>inR(e,r))&&e.x>s.bx-50&&e.x<s.bx+190){damage(e,s.dmg*.3,'beam');if(!e.jump&&e.type!=='boss')e.x+=14;}}
        if(Math.random()<dt*30)G.parts.push({x:s.bx+rnd(-60,140),y:s.y+rnd(-80,60),vx:rnd(60,180),vy:rnd(-60,60),life:.5,max:.5,col:pickOne(['#6bbf4a','#c8ff9a','#3e8a2a']),r:rnd(2,3.5),type:'spark'});
        if(s.t>K.dur)s.done=true;break;}
      case'volley':{let alive=0;for(const d of s.darts){d.x+=760*dt;if(d.x>W+40)continue;alive++;for(const e of G.enemies)if(!e.dead&&inR(e,d.r)&&!d.hit.has(e)&&Math.abs(e.x-d.x)<26){d.hit.add(e);s.hit.delete(e);skHit(s,e,s.dmg/3);}}
        if(!alive)s.done=true;break;}
      case'geyser':{let last=0;for(const p of s.spouts){last=Math.max(last,p.d);if(!p.on&&s.t>=p.d){p.on=true;burst(p.x,rowCY(p.r)+30,'#bff2ff',12,160);for(const e of G.enemies)if(!e.dead&&inR(e,p.r)&&Math.abs(e.x-p.x)<50){s.hit.delete(e);skHit(s,e);e.stunT=Math.max(e.stunT,.7);}}}
        if(s.t>last+.8)s.done=true;break;}
      case'quake':s.r0+=380*dt;G.shake=Math.max(G.shake,.5);for(const e of G.enemies)if(!e.dead&&!e.jump&&e.x>s.bx-20&&e.x<s.bx+s.r0&&!s.hit.has(e)){skHit(s,e);e.stunT=Math.max(e.stunT,1);}
        if(Math.random()<dt*40)G.parts.push({x:s.bx+s.r0*Math.random(),y:rowCY(rint(0,ROWS-1))+30,vx:rnd(-40,40),vy:rnd(-180,-60),life:.6,max:.6,col:pickOne(['#8a7a6a','#5a5048','#c8b8a0']),r:rnd(2,4),type:'spark'});
        if(s.r0>380)s.done=true;break;
      case'dream':if(!s.slept&&s.t>.6){s.slept=true;s.tg=G.enemies.filter(e=>!e.dead);for(const e of s.tg){e.stunT=Math.max(e.stunT,e.type==='boss'?1:K.sleep);skHit(s,e);}}
        if(s.t>s.dur)s.done=true;break;
      case'roar':s.r0+=470*dt;for(const e of G.enemies)if(!e.dead&&s.rows.some(r=>inR(e,r))&&e.x>s.bx-20&&e.x<s.bx+s.r0)skHit(s,e);if(s.r0>360)s.done=true;break;
      case'shock':s.r0+=420*dt;for(const e of G.enemies)if(!e.dead&&inR(e,s.row)&&e.x>s.x-20&&e.x<s.x+s.r0)skHit(s,e);if(s.r0>320)s.done=true;break;
    }}
  G.skills=G.skills.filter(s=>!s.done);
}
function drawSpirit(c,art,x,y,t,sc=1,noGlow=false){
  c.save();c.translate(x,y);c.scale(sc,sc);const prev=SHADE;SHADE=false;
  const glow=(r,col)=>{if(noGlow)return;const g=c.createRadialGradient(0,0,2,0,0,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();};
  switch(art){
    case'fox':glow(60,'rgba(255,140,40,.5)');for(let i=0;i<5;i++){c.globalAlpha=.7-i*.12;ell(c,-30-i*14,-4+Math.sin(t*12+i)*4,16-i*2,8-i,i%2?'#ffd36b':'#ff7a2a');}c.globalAlpha=1;
      ell(c,0,0,26,14,'#ff8a2a');ell(c,22,-8,13,11,'#ffb04a');poly(c,[16,-16,18,-32,25,-18],'#ff7a2a');poly(c,[24,-17,30,-31,32,-15],'#ff7a2a');ell(c,32,-5,7,4.5,'#fff3d0');circ(c,25,-10,2.2,'#7a1a00');
      for(const k of[-1,1]){c.save();c.translate(k*10,10);c.rotate(Math.sin(t*20)*k*.6);rr(c,-3,0,6,12,3,'#ff7a2a');c.restore();}break;
    case'spike':c.rotate(t*12);for(let i=0;i<14;i++){c.save();c.rotate(i/14*Math.PI*2);poly(c,[-4,-18,0,-32,4,-18],'#6e4228');c.restore();}circ(c,0,0,20,'#8a5a36');circ(c,6,-6,5,'#c08a5a');break;
    case'ball':c.rotate(t*8);circ(c,0,0,26,'#b8865a');c.strokeStyle='#6a4228';c.lineWidth=2;for(let i=0;i<8;i++){c.beginPath();c.arc(0,0,26,i*.8,i*.8+.5);c.stroke();c.beginPath();c.arc(0,0,14,i*.8+.4,i*.8+.9);c.stroke();}circ(c,8,-8,5,'#e0b88a');break;
    case'lion':glow(70,'rgba(255,210,63,.4)');for(let i=0;i<14;i++){const a=i/14*Math.PI*2;ell(c,Math.cos(a)*30,Math.sin(a)*30,10,10,i%2?'#ffd23f':'#ff9a3d');}
      rr(c,-26,-26,52,50,20,'#e2483d');circ(c,-10,-8,8,'#ffffff');circ(c,10,-8,8,'#ffffff');circ(c,-8,-8,4,'#1a1020');circ(c,12,-8,4,'#1a1020');
      rr(c,-16,6,32,10+Math.abs(Math.sin(t*14))*8,5,'#7a1020');for(let i=-12;i<=10;i+=6)poly(c,[i,6,i+3,11,i+6,6],'#ffffff');poly(c,[-3,-26,0,-40,3,-26],'#ffd23f');break;
    case'ice':case'bamboo':{const cols=art==='ice'?['#e6fbff','#9fe6ff','#5cb8d8']:['#c8ff9a','#6bbf4a','#3e8a2a'];glow(60,art==='ice'?'rgba(160,230,255,.4)':'rgba(140,230,100,.35)');
      for(let i=0;i<7;i++){const yy=24-i*9,w=10+i*5;c.globalAlpha=.85;c.strokeStyle=cols[i%3];c.lineWidth=4;c.beginPath();c.ellipse(Math.sin(t*10+i)*4,yy,w,3+i*.6,0,t*8+i,t*8+i+4.5);c.stroke();}c.globalAlpha=1;
      for(let i=0;i<6;i++){const a=t*9+i;const px=Math.cos(a)*(14+i*4),py=10-i*8;if(art==='ice')poly(c,[px,py-3,px+3,py,px,py+3,px-3,py],'#ffffff');else ell(c,px,py,4,1.6,'#6bbf4a',a);}break;}
    case'bird':for(let k=-1;k<=1;k++){const ox=k*22,oy=k*8+Math.sin(t*8+k)*4,f=Math.sin(t*18+k);ell(c,ox,oy,12,5,'#c99a4a');poly(c,[ox-4,oy,ox-10,oy-14*f-2,ox+4,oy-2],'#2f9f96');poly(c,[ox+10,oy-2,ox+20,oy,ox+10,oy+2],'#e8b84a');poly(c,[ox-12,oy,ox-24,oy-4,ox-24,oy+4],'#2f9f96');}break;
    case'dragon':glow(60,'rgba(120,200,255,.4)');for(let i=8;i>=0;i--){const px=-i*12,py=Math.sin(t*8-i*.7)*12;circ(c,px,py,11-i*.6,i%2?'#4aa0f0':'#2f78c8');if(i%2===0)poly(c,[px-3,py-9,px,py-17,px+3,py-9],'#7af0e0');}
      ell(c,12,0,16,11,'#4aa0f0');ell(c,24,4,9,6,'#6ab4f4');poly(c,[6,-9,0,-24,10,-10],'#fff0b8');poly(c,[12,-10,12,-25,17,-10],'#fff0b8');circ(c,16,-3,2.5,'#ffffff');circ(c,16.5,-3,1.2,'#0a2040');break;
    case'butterfly':for(let i=0;i<4;i++){const ox=Math.sin(t*3+i*2)*20,oy=Math.cos(t*4+i)*14,f=.4+Math.abs(Math.sin(t*16+i))*.6;c.save();c.translate(ox,oy);c.scale(f,1);ell(c,-6,-3,7,6,i%2?'#e6c8ff':'#7ad6ff',-.4);ell(c,6,-3,7,6,i%2?'#e6c8ff':'#7ad6ff',.4);c.restore();ell(c,ox,oy,1.5,5,'#3b2a5a');}break;
    case'meteor':{const f=Math.sin(t*30);for(let i=0;i<5;i++){c.globalAlpha=1;ell(c,10+i*7,-10-i*7,9-i*1.4,6-i,i%2?'#ffb04a':'#ff7a2a',-.8);}ell(c,22,-22+f,5,3,'#ffe27a',-.8);circ(c,0,0,11,'#ff7a2a');circ(c,-1,1,8,'#ffb04a');circ(c,-2,2,5,'#ffe27a');circ(c,3,-3,2,'#7a2a10');circ(c,-4,4,1.6,'#7a2a10');break;}
    case'coin':{const k=Math.abs(Math.cos(t*14))*.9+.1;c.scale(k,1);circ(c,0,0,9,'#ffd23f');circ(c,0,0,6.5,'#ffe27a');rr(c,-2.5,-2.5,5,5,0,'#a87a10');c.fillStyle='#ffffff';c.fillRect(-6,-5,2,2);break;}
    case'moon':{c.save();circ(c,0,0,24,'#fffbe8');c.globalCompositeOperation='destination-out';circ(c,11,-7,20,'#000');c.restore();circ(c,-12,4,3,'#ffd6e0');c.strokeStyle='#8a7a5a';c.lineWidth=2;c.beginPath();c.arc(-9,-2,3,.2,Math.PI-.2);c.stroke();
      for(let i=0;i<4;i++){const a=t*4+i*1.6;poly(c,[18+Math.cos(a)*14,-14+Math.sin(a)*10-4,18+Math.cos(a)*14+2,-14+Math.sin(a)*10,18+Math.cos(a)*14,-14+Math.sin(a)*10+4,18+Math.cos(a)*14-2,-14+Math.sin(a)*10],'#fff6c4');}break;}
    case'flower':{for(let p=0;p<5;p++){const an=p/5*Math.PI*2+t;ell(c,Math.cos(an)*7,Math.sin(an)*7,6,4,p%2?'#ff8ab0':'#ffb3d0',an);}circ(c,0,0,4,'#ffe27a');ell(c,0,14,2,6,'#5aa86a');ell(c,5,12,4,2,'#6bbf4a',-.5);break;}
    case'phoenix':glow(80,'rgba(255,120,40,.5)');for(let i=0;i<6;i++){c.save();c.rotate(Math.PI+(i-2.5)*.12);ell(c,46,0,40,5,i%2?'#ff5a3a':'#ffb43a');c.restore();}
      const f=Math.sin(t*14);for(const k of[-1,1])poly(c,[-6,0,-20,k*(36+f*12),12,k*(30+f*10),10,k*4],k<0?'#ff7a2a':'#ffb43a');ell(c,0,0,18,10,'#ff6a3a');circ(c,18,-6,8,'#ff7a3a');poly(c,[24,-8,36,-5,24,-2],'#ffe27a');circ(c,20,-8,2,'#3a0a10');
      for(let i=0;i<3;i++)poly(c,[14,-12,8-i*5,-28+i*3,18-i*2,-13],'#ffd23f');break;
  }
  SHADE=prev;c.restore();
}
function drawSkills(c){
  const bobArt={bird:1,dragon:1,butterfly:1,phoenix:1};
  for(const s of G.skills){const K=s.K;
    switch(K.type){
      case'dash':case'wave':{const big=K.art==='phoenix',rows=big?[2]:s.rows,sc=big?1.8:K.art==='lion'?.95:K.art==='dragon'?.9:1;
        for(const r of rows){const yy=(big?rowCY(2):(K.type==='dash'?s.y:rowCY(r)))+(K.art==='spike'||K.art==='ball'?14:0),bob=bobArt[K.art]?Math.sin(s.t*7+r)*5:0;
          if(s.tr)for(let i=s.tr.length-1;i>=1;i-=2)drawPix(c,K.art,s.tr[i]-i*6,yy+bob,s.t-i*.03,sc,.12+.05*(6-i));
          drawPix(c,K.art,s.x,yy+bob,s.t+r*.1,sc);}
        if(big)for(const r of s.rows){c.globalAlpha=.5;for(let k=0;k<8;k++){c.fillStyle=k%2?'#ffb43a':'#ff5a2a';c.fillRect(Math.round((s.x-30-k*22)/2)*2,rowCY(r)-4+((k*7+r*3)%9)-4,8-k*.6,6);}c.globalAlpha=1;}
        break;}
      case'tornado':drawPix(c,K.art,s.x,s.y+Math.sin(s.t*9)*2,s.t,1.1);break;
      case'meteor':case'rain':for(const d of s.drops){if(d.hit||s.t<d.d)continue;const k=Math.min(1,(s.t-d.d)/.5),e2=k*k,yy=d.y-(1-e2)*420,xx=d.x-(1-e2)*(K.type==='meteor'?120:0);
        if(K.type==='meteor'){drawPix(c,'meteor',xx,yy,s.t+d.d,1);c.globalAlpha=.3*(1-k);c.fillStyle='#000';c.fillRect(d.x-12,d.y+22,24,4);c.globalAlpha=1;}
        else drawPix(c,'coin',d.x,yy,s.t+d.d*3,.9);}break;
      case'moon':{const k=Math.min(1,s.t/.8),ee=1-(1-k)**3,my=s.y-40-ee*90,a=s.t>s.dur-.4?(s.dur-s.t)/.4:1;drawPix(c,'moon',s.x,my,s.t,1,Math.max(0,a));
        if(s.t>.8){c.globalAlpha=.22*Math.max(0,a);for(const o of G.beasts){c.fillStyle='#e6fbff';for(let yy=BY+o.r*CH;yy<BY+(o.r+1)*CH;yy+=4)c.fillRect(cellCX(o.c)-10+((yy/4)%2)*2,yy,20,2);}c.globalAlpha=1;}break;}
      case'bloom':{const k=Math.min(1,s.t/.6),a=s.t>s.dur-.4?(s.dur-s.t)/.4:1;for(let r=s.row-1;r<=s.row+1;r++){if(r<0||r>=ROWS)continue;for(let i=0;i<9;i++){const delay=i*.05;if(s.t<delay)continue;drawPix(c,'flower',BX+30+i*100,rowCY(r)+26-Math.min(1,(s.t-delay)*3)*6,s.t+i,.55,Math.max(0,a));}}
        c.globalAlpha=Math.max(0,a);for(let i=0;i<7;i++)pixRing(c,s.x+60+i*120,s.y+34,26,10*k,Math.PI,Math.PI*2,'#5aa86a',3);c.globalAlpha=1;break;}
      case'spikes':{const up=Math.min(1,s.t*6)*Math.min(1,(K.dur-s.t)*4),y0=rowCY(s.row)+40;
        for(let k=0;k<K.len;k++){const cc=s.c0+k;if(cc>=COLS)break;const cx=cellCX(cc);for(let i=0;i<6;i++){const sx=cx-42+i*16+((k+i)%2)*4,h=Math.round((14+((i*7+k*3)%3)*5)*up/2)*2;if(h<=0)continue;
          for(let yy=0;yy<h;yy+=2){const w=Math.max(2,Math.round((1-yy/h)*8/2)*2);c.fillStyle=yy<2?'#3a2414':yy>h-4?'#f2e0c0':'#c8a070';c.fillRect(Math.round(sx/2)*2-w/2,y0-yy,w,2);}c.fillStyle='#5a3a20';c.fillRect(Math.round(sx/2)*2-5,y0,10,2);}}break;}
      case'spin':drawPix(c,'bamboo',s.bx+60,s.y+6+Math.sin(s.t*12)*3,s.t,2.1,Math.min(1,(K.dur-s.t)*3));break;
      case'volley':for(const d of s.darts){if(d.x<BX-20||d.x>W+30)continue;const xx=Math.round(d.x/2)*2,yy=Math.round((rowCY(d.r)+((d.x/30|0)%3)*2-2)/2)*2;
        c.globalAlpha=.35;c.fillStyle='#7af0e0';c.fillRect(xx-30,yy,24,2);c.globalAlpha=1;c.fillStyle='#2f9f96';c.fillRect(xx-14,yy-2,12,6);c.fillStyle='#7af0e0';c.fillRect(xx-14,yy-2,12,2);c.fillStyle='#c99a4a';c.fillRect(xx-2,yy,8,2);c.fillStyle='#ffe27a';c.fillRect(xx+6,yy,4,2);}break;
      case'geyser':for(const p of s.spouts){if(!p.on)continue;const k=(s.t-p.d)/.8;if(k>1)continue;const h=Math.round(130*Math.sin(Math.PI*Math.min(1,k*1.2))/2)*2,gx=Math.round(p.x/2)*2,gy=rowCY(p.r)+40;
        c.fillStyle='rgba(60,150,220,.8)';c.fillRect(gx-14,gy-h,28,h);c.fillStyle='rgba(150,220,255,.9)';c.fillRect(gx-8,gy-h,10,h);c.fillStyle='#ffffff';c.fillRect(gx-16,gy-h-4,32,6);c.fillRect(gx-4,gy-h-10,8,6);
        for(let i=0;i<5;i++){c.fillStyle=i%2?'#e6fbff':'#7fd4f0';c.fillRect(gx-18+((i*13+Math.floor(s.t*30))%36),gy-h+((i*17)%Math.max(2,h)),4,4);}c.fillStyle='rgba(120,200,255,.5)';c.fillRect(gx-22,gy-2,44,4);}break;
      case'quake':{c.globalAlpha=Math.max(0,1-s.r0/400);for(let r=0;r<ROWS;r++){let yy=rowCY(r)+36;c.fillStyle='#2a1a10';for(let x=s.bx;x<s.bx+s.r0;x+=6){yy+=((x*7+r*13)%5)-2;yy=Math.min(rowCY(r)+44,Math.max(rowCY(r)+28,yy));c.fillRect(Math.round(x/2)*2,Math.round(yy/2)*2,6,4);if((x/6|0)%5===0)c.fillRect(Math.round(x/2)*2,Math.round(yy/2)*2-6,2,6);}}
        pixRing(c,s.bx,s.y+30,s.r0,s.r0*.35,-1.4,1.4,'#c8b8a0',4);c.globalAlpha=1;break;}
      case'dream':{const a=Math.min(1,s.t*3,(s.dur-s.t)*3);if(s.t<.7)drawPix(c,'butterfly',s.x+s.t*300,s.y-40-s.t*60,s.t,1.4,a);
        if(s.tg)for(const e of s.tg){if(e.dead)continue;drawPix(c,'butterfly',e.x+Math.sin(s.t*3+e.ph)*14,e.y-70+Math.cos(s.t*4+e.ph)*6,s.t+e.ph,.55,a);
          c.globalAlpha=a*.9;c.font='900 15px Phudu,sans-serif';c.fillStyle='#e6c8ff';c.textAlign='center';for(let i=0;i<2;i++){const k=(s.t*.8+i*.5)%1;c.fillText('z',e.x+18+k*14,e.y-50-k*30);}c.globalAlpha=1;}break;}
      case'roar':{const a=Math.max(0,1-s.r0/360);if(s.t<.7)drawPix(c,'lion',s.bx+30,s.y-6,s.t,1.05,Math.min(1,(.7-s.t)*4));c.globalAlpha=a;for(const r of s.rows){pixRing(c,s.bx,rowCY(r)+10,s.r0,44,-1,1,'#ffd23f',4);pixRing(c,s.bx,rowCY(r)+10,s.r0*.82,36,-.9,.9,'#ff9a3d',3);}c.globalAlpha=1;break;}
      case'shock':c.globalAlpha=Math.max(0,1-s.r0/320);pixRing(c,s.x,s.y+10,s.r0,40,-1.2,1.2,'#7ae0b0',4);pixRing(c,s.x,s.y+10,s.r0*.8,32,-1.1,1.1,'#ffffff',3);c.globalAlpha=1;break;
    }}
  if(G.skillName){const n=G.skillName,a=Math.min(1,n.t*2,(1.6-n.t)*6);c.globalAlpha=Math.max(0,a);c.font='900 18px Phudu,sans-serif';c.textAlign='center';c.lineWidth=5;c.strokeStyle='rgba(10,6,20,.9)';const yy=n.y-(1.6-n.t)*10;c.strokeText(n.text,clamp(n.x,120,W-120),yy);c.fillStyle=n.col;c.fillText(n.text,clamp(n.x,120,W-120),yy);c.globalAlpha=1;}
}

// ====== Sprite pixel cho chiêu thức ======
const SPF={},SPGLOW={fox:'rgba(255,140,40,.45)',lion:'rgba(255,210,63,.4)',ice:'rgba(160,230,255,.4)',bamboo:'rgba(140,230,100,.35)',dragon:'rgba(120,200,255,.4)',phoenix:'rgba(255,120,40,.5)',meteor:'rgba(255,150,60,.5)',moon:'rgba(230,250,255,.6)',bird:'rgba(120,240,224,.3)',butterfly:'rgba(220,190,255,.35)',coin:'rgba(255,220,100,.4)'};
function spiritFrames(art,sc){const key=art+sc;if(SPF[key])return SPF[key];const R=Math.ceil(110*sc),fr=[];
  for(let i=0;i<10;i++){const o=document.createElement('canvas');o.width=R;o.height=R;const g=o.getContext('2d');g.translate(R/2,R/2);g.scale(.5,.5);drawSpirit(g,art,0,0,i*.052,sc,true);fr.push(pixelize(o));}
  return SPF[key]=fr;}
function drawPix(c,art,x,y,t,sc=1,alpha=1){const fr=spiritFrames(art,sc),img=fr[((Math.floor(t*19)%fr.length)+fr.length)%fr.length],w=img.width*2;
  if(alpha>.9&&SPGLOW[art]){const g=c.createRadialGradient(x,y,2,x,y,46*sc);g.addColorStop(0,SPGLOW[art]);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,46*sc,0,7);c.fill();}
  c.imageSmoothingEnabled=false;c.globalAlpha=alpha;c.drawImage(img,Math.round(x-w/2),Math.round(y-w/2),w,w);c.globalAlpha=1;}
function pixRing(c,x,y,rx,ry,a0,a1,col,sz=3){c.fillStyle=col;const n=Math.max(8,Math.ceil(rx*(a1-a0)/4));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;c.fillRect(Math.round((x+Math.cos(a)*rx)/2)*2,Math.round((y+Math.sin(a)*ry)/2)*2,sz,sz);}}

// ====== Hoạt ảnh thú ======
function beastAnim(b){
  const sway=Math.sin(b.t*2.1+b.ph)*.024;
  const o={pose:null,dx:0,dy:Math.sin(b.t*2.8+b.ph)*1.5,sx:Math.sin(b.t*2.8+b.ph)*.012,sy:Math.sin(b.t*2.8+b.ph+1.2)*.022,rot:sway};
  if(b.evo)return o;
  if(b.hurtT>0){o.pose='hurt';o.dx=Math.sin(G.time*70)*1.8;o.sx=.04;o.sy=-.04;o.rot=-.06;}
  else if(b.atkT>0){const p=1-b.atkT/(b.atkMax||.36);
    if(p<.22){const q=p/.22,e=q*q;o.dx=-4*e;o.sy=-.09*e;o.sx=.07*e;o.rot=-.08*e;o.pose='idle0';}
    else if(p<.5){const q=(p-.22)/.28,e=Math.sin(q*Math.PI/2);o.dx=-4+11*e;o.sy=.08*(1-q);o.sx=-.06*(1-q);o.rot=.09*e;o.pose='atk';}
    else{const q=(p-.5)/.5,e=1-(1-q)**3;o.dx=7*(1-e);o.rot=.09*(1-e);o.pose=q<.55?'atk':null;}}
  else if(b.castT>0){const p=1-b.castT/(b.castMax||.7),s=Math.sin(p*Math.PI);o.dy=-6.5*s;o.sy=.06*s;o.sx=-.04*s;o.rot=Math.sin(p*Math.PI*2)*.04;o.pose='cast';}
  return o;
}

// ====== Hiệu ứng môi trường động theo từng Thế Giới ======
function drawBiomeAmbient(c,b,t){
  c.save();
  if(b===0){
    // Tiên Cảnh Phương Đông: Làn sương bình minh + Đèn lồng trời trôi + Đom đóm ngọc
    const mist=c.createLinearGradient(0,BY-10,0,BY+90);
    mist.addColorStop(0,'rgba(255,236,240,.14)');mist.addColorStop(1,'rgba(255,236,240,0)');
    c.fillStyle=mist;c.fillRect(0,BY-10,W,100);
    for(let i=0;i<5;i++){
      const lx=((i*235+t*(10+i*2.2))%(W+120))-60,ly=28+Math.sin(t*1.1+i*1.7)*14+i*18;
      const lg=c.createRadialGradient(lx,ly,2,lx,ly,26);lg.addColorStop(0,'rgba(255,220,120,.45)');lg.addColorStop(1,'rgba(255,150,60,0)');
      c.fillStyle=lg;c.beginPath();c.arc(lx,ly,26,0,7);c.fill();
      c.fillStyle='rgba(255,190,90,.82)';c.fillRect(lx-4,ly-6,8,11);
      c.fillStyle='rgba(255,248,200,.95)';c.fillRect(lx-2,ly-3,4,5);
    }
    for(let i=0;i<14;i++){
      const fx=((i*89+Math.sin(t*.7+i)*36+t*14)%W+W)%W,fy=BY+20+((i*53+Math.cos(t*.9+i)*22)%(H-BY-30));
      c.globalAlpha=.25+.45*Math.abs(Math.sin(t*2.4+i));
      circ(c,fx,fy,2.1,i%2?'#7dffcc':'#ffe9a8');
    }
  }else if(b===1){
    // Phế Tích Hậu Tận Thế: Đèn cảnh báo chớp đỏ mờ + Tia sét tĩnh điện rìa phải + Bụi phóng xạ
    const alarm=.05+.05*Math.sin(t*3.2);
    const ag=c.createRadialGradient(W-40,H/2,20,W-40,H/2,320);
    ag.addColorStop(0,`rgba(255,70,50,${alarm*2.2})`);ag.addColorStop(1,'rgba(255,70,50,0)');
    c.fillStyle=ag;c.fillRect(W-360,0,360,H);
    if(Math.sin(t*11.3)>.92){
      c.strokeStyle='rgba(160,220,255,.75)';c.lineWidth=2;c.beginPath();
      let sx=W-24,sy=BY+((t*173)%(ROWS*CH-60));c.moveTo(sx,sy);
      for(let k=1;k<=5;k++)c.lineTo(sx-k*14+Math.sin(t*40+k)*8,sy+k*12-Math.cos(t*35+k)*10);
      c.stroke();
    }
    for(let i=0;i<14;i++){
      const ex=((W-((t*(26+i*3)+i*97)%W))+W)%W,ey=BY+((i*47+Math.sin(t*2+i)*16)%(H-BY-20));
      c.globalAlpha=.35+.35*Math.sin(t*5+i);
      circ(c,ex,ey,1.8,i%3===0?'#ff9a3d':'#94a3b8');
    }
  }else{
    // Đảo Hoang & Biển Sâu: Luồng ánh sáng xuyên mặt biển (God Rays) + Phù du phát quang
    for(let i=0;i<5;i++){
      const rx=150+i*210+Math.sin(t*.6+i*1.3)*28;
      const rg=c.createLinearGradient(rx,0,rx+80,H);
      rg.addColorStop(0,'rgba(160,250,255,.11)');rg.addColorStop(.65,'rgba(80,220,245,.04)');rg.addColorStop(1,'rgba(80,220,245,0)');
      c.fillStyle=rg;c.beginPath();c.moveTo(rx-35,0);c.lineTo(rx+35,0);c.lineTo(rx+125,H);c.lineTo(rx+25,H);c.closePath();c.fill();
    }
    for(let i=0;i<16;i++){
      const px=((i*79+Math.sin(t*.8+i)*24)%W+W)%W,py=H-((t*(14+i%5*4)+i*61)%H);
      c.globalAlpha=.25+.4*Math.sin(t*2.8+i);
      circ(c,px,py,1.9,i%2?'#7af0e0':'#c084fc');
    }
  }
  c.restore();
}

// ====== Vẽ khung ======
function render(){
  const c=ctx;c.setTransform(K,0,0,K,0,0);SHADE=false;if(G.shake>0)c.translate(rnd(-1,1)*G.shake*9,rnd(-1,1)*G.shake*7);
  c.drawImage(getBg(G.b),0,0,W,H);
  const hv=G.hover;
  if(hv&&G.phase==='play'&&(G.sel||G.shovel||G.bagSel.length===1)){const x=BX+hv.c*CW,y=BY+hv.r*CH,occ=beastAt(hv.r,hv.c);
    const col=G.bagSel.length===1?(occ?'rgba(255,210,63,.25)':'rgba(255,255,255,.05)'):G.shovel?(occ?'rgba(255,90,90,.25)':'rgba(255,255,255,.06)'):(occ?'rgba(255,90,90,.2)':'rgba(255,255,255,.18)');
    rr(c,x+3,y+3,CW-6,CH-6,10,col);
    if(G.sel&&!occ){c.globalAlpha=.5;drawBeast(c,G.sel,0,cellCX(hv.c),rowCY(hv.r)+6,.95,G.time,{noStars:true});c.globalAlpha=1;
      if(G.beasts.filter(b=>b.sp===G.sel&&b.tier===0).length>=2){c.font='700 13px Phudu,sans-serif';c.textAlign='center';c.fillStyle=TIERS[1].col;c.fillText('Đủ 3 → ghép được',cellCX(hv.c),y+16);}}}
  if(G.dragCell){const d=G.dragCell,o=beastAt(d.r,d.c),x=BX+d.c*CW,y=BY+d.r*CH;c.save();c.lineWidth=3;c.setLineDash(o?[]:[6,5]);c.strokeStyle=o?(o.items.length<3?'#ffd23f':'#ff6b6b'):'rgba(255,255,255,.4)';rr(c,x+4,y+4,CW-8,CH-8,12,o?'rgba(255,210,63,.18)':null);c.stroke();c.restore();
    if(o){c.font='700 12px "Be Vietnam Pro",sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(10,6,20,.9)';const t=o.items.length<3?'Thả để trang bị':'Đã đủ 3 ô';c.strokeText(t,x+CW/2,y+16);c.fillStyle=o.items.length<3?'#ffe27a':'#ffb3b3';c.fillText(t,x+CW/2,y+16);}}
  // bùa
  for(const tl of G.tal){if(tl.state==='used')continue;const y=rowCY(tl.row)+Math.sin(G.time*2+tl.row)*3;
    c.save();c.translate(tl.x,y);if(tl.state==='go'){const g=c.createLinearGradient(-60,0,0,0);g.addColorStop(0,'rgba(255,210,63,0)');g.addColorStop(1,'rgba(255,210,63,.6)');c.fillStyle=g;c.fillRect(-80,-30,80,60);}
    const g2=c.createLinearGradient(0,-28,0,28);g2.addColorStop(0,'#fde58a');g2.addColorStop(1,'#e8b84a');rr(c,-11,-28,22,56,3,g2);c.strokeStyle='#c4332f';c.lineWidth=2;c.strokeRect(-8,-24,16,48);c.fillStyle='#c4332f';c.font='900 15px Phudu,serif';c.textAlign='center';c.textBaseline='middle';c.fillText('符',0,-6);c.fillText('護',0,12);c.textBaseline='alphabetic';c.restore();}
  // theo hàng
  for(let r=0;r<ROWS;r++){
    for(const b of G.beasts){if(b.r!==r)continue;const cx=cellCX(b.c),cy=rowCY(b.r);
      if(b.sp==='buom'||b.sp==='huou'){c.globalAlpha=.10+Math.sin(G.time*2)*.04;rr(c,BX+(b.c-1)*CW+4,BY+(b.r-1)*CH+4,CW*3-8,CH*3-8,16,b.sp==='buom'?'#c9a2ff':'#7af08a');c.globalAlpha=1;}
      const s=1+b.pop*.3*Math.sin(b.pop*Math.PI),A=beastAnim(b);drawBeast(c,b.sp,b.tier,cx,cy+6,.95*s,b.t,Object.assign({ph:b.ph,flash:b.flash,evo:b.evo},A));
      if(G.mergeSel){const ms=G.mergeSel,el=b!==ms.b&&b.sp===ms.b.sp&&b.tier===ms.b.tier&&!b.evo,pk=ms.picks.indexOf(b);
        if(b===ms.b){c.strokeStyle='#ffffff';c.lineWidth=3;rr(c,BX+b.c*CW+4,BY+b.r*CH+4,CW-8,CH-8,10);c.stroke();c.font='900 12px Phudu,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(10,6,20,.9)';c.strokeText('GIỮ LẠI',cx,BY+b.r*CH+16);c.fillStyle='#fff';c.fillText('GIỮ LẠI',cx,BY+b.r*CH+16);}
        else if(pk>=0){c.strokeStyle='#ffd23f';c.lineWidth=3;rr(c,BX+b.c*CW+4,BY+b.r*CH+4,CW-8,CH-8,10);c.stroke();circ(c,BX+b.c*CW+CW-14,BY+b.r*CH+14,10,'#ffd23f');c.fillStyle='#2a1600';c.font='900 13px Phudu,sans-serif';c.textAlign='center';c.fillText(pk+1,BX+b.c*CW+CW-14,BY+b.r*CH+19);}
        else if(el){c.strokeStyle=TIERS[b.tier+1].col;c.globalAlpha=.55+.45*Math.sin(G.time*6);c.lineWidth=2.5;c.setLineDash([7,5]);c.lineDashOffset=-G.time*20;rr(c,BX+b.c*CW+4,BY+b.r*CH+4,CW-8,CH-8,10);c.stroke();c.setLineDash([]);c.globalAlpha=1;}}
      if(b.hp<b.maxHp){rr(c,cx-22,cy+40,44,4,2,'rgba(0,0,0,.5)');rr(c,cx-22,cy+40,44*b.hp/b.maxHp,4,2,'#6bff9a');}
      if(b.stunT>0)for(let i=0;i<3;i++){const an=G.time*6+i*2.1;star(c,cx+Math.cos(an)*16,cy-46+Math.sin(an)*4,3.5,'#ffd23f');}
      if(b.slowT>0){c.globalAlpha=.3;ell(c,cx,cy,26,34,'#3a0a3a');c.globalAlpha=1;}
      if(SKILLS[b.sp]&&!b.evo){const f=b.sk||0,full=f>=1;rr(c,cx-22,cy+45,44,3,1.5,'rgba(0,0,0,.5)');rr(c,cx-22,cy+45,44*f,3,1.5,full?`hsl(${G.time*300%360},90%,65%)`:'#b26bff');}
      if(b.items.length)b.items.forEach((id,k)=>drawItem(c,id,cx-13+k*13,cy+33,12));
      if(canMerge(b)){const x=cx+34,y=cy-30+Math.sin(G.time*5)*3,col=TIERS[b.tier+1].col;circ(c,x,y,10,'rgba(20,16,34,.85)');poly(c,[x,y-7,x+6,y,x+2.5,y,x+2.5,y+6,x-2.5,y+6,x-2.5,y,x-6,y],col);}
      if(G.inspect&&G.inspect.b===b){c.strokeStyle=TIERS[b.tier].col;c.lineWidth=2;c.setLineDash([6,5]);rr(c,BX+b.c*CW+4,BY+b.r*CH+4,CW-8,CH-8,10);c.stroke();c.setLineDash([]);}}
    for(const e of G.enemies)if(e.row===r&&e.type!=='boss')drawEnemy(c,e);
  }
  if(G.bossLeft){const x=G.bossLeft-CW/2;c.fillStyle='rgba(10,4,20,.28)';c.fillRect(x,BY,BX+COLS*CW-x,ROWS*CH);}
  for(const e of G.enemies)if(e.type==='boss')drawBoss(c,e);
  drawCorpses(c);
  drawSkills(c);drawBossFx(c);
  // đạn
  for(const p of G.projs){const big=p.crit?1.4:1;
    if(p.lob){c.globalAlpha=.3;ell(c,p.x,p.y+18,8,3,'#000');c.globalAlpha=1;const y=p.y+p.yo,r=8*big;const g=c.createRadialGradient(p.x,y,1,p.x,y,r*2);g.addColorStop(0,'#fff6c8');g.addColorStop(.4,'#ff7a2a');g.addColorStop(1,'rgba(255,60,0,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,y,r*2,0,7);c.fill();continue;}
    if(p.sp==='holy'||p.sp==='phuong'){const r=(6+p.tier*1.5)*big;const g=c.createRadialGradient(p.x,p.y,1,p.x,p.y,r*2);g.addColorStop(0,'#fff6c8');g.addColorStop(.4,p.sp==='phuong'?'#ff4a2a':'#ff9a2a');g.addColorStop(1,'rgba(255,80,0,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,r*2,0,7);c.fill();}
    else if(p.sp==='ech'){c.save();c.translate(p.x,p.y);c.rotate(p.t*8);c.scale(big,big);poly(c,[0,-7,5,0,0,7,-5,0],'#e6fbff');c.strokeStyle='#5cc8f0';c.lineWidth=1.2;c.stroke();c.restore();}
    else if(p.sp==='lac'){c.save();c.translate(p.x,p.y);c.scale(big,big);ell(c,0,0,12,3,'#7af0e0');poly(c,[10,-4,17,0,10,4],'#e8b84a');c.restore();}
    else{c.save();c.translate(p.x,p.y);c.scale(big,big);ell(c,0,0,13,3,'#fff36b');ell(c,-4,0,8,1.5,'#fff');c.restore();}}
  // linh khí
  for(const o of G.orbs){const r=o.val>=200?17:o.val>=80?14:11;drawOrb(c,o.x,o.y+(o.col?0:Math.sin(o.t*3)*2),r,o.t);
    if(o.val>25&&!o.col){c.font='700 11px Phudu,sans-serif';c.textAlign='center';c.fillStyle='#eafff6';c.fillText('+'+o.val,o.x,o.y+r+12);}}
  // đồ rơi
  for(const d of G.drops){const g=c.createRadialGradient(d.x,d.y,2,d.x,d.y,30);g.addColorStop(0,'rgba(255,230,140,.6)');g.addColorStop(1,'rgba(255,230,140,0)');c.fillStyle=g;c.beginPath();c.arc(d.x,d.y,30,0,7);c.fill();drawItem(c,d.id,d.x,d.y,d.fly?22:28);}
  // hạt
  for(const p of G.parts){const a=Math.max(0,p.life/p.max);c.globalAlpha=a;
    if(p.type==='ring'){c.strokeStyle=p.col;c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,p.r+(1-a)*50,0,Math.PI*2);c.stroke();}
    else if(p.type==='bolt'){p.pts=p.pts||Array.from({length:6},(_,i)=>[p.x+(p.tx-p.x)*i/5+(i&&i<5?rnd(-9,9):0),p.y+(p.ty-p.y)*i/5]);for(let i=0;i<5;i++){const[x0,y0]=p.pts[i],[x1,y1]=p.pts[i+1],n=Math.ceil(Math.hypot(x1-x0,y1-y0)/3);for(let j=0;j<n;j++){const xx=Math.round((x0+(x1-x0)*j/n)/2)*2,yy=Math.round((y0+(y1-y0)*j/n)/2)*2;c.fillStyle='#ffffff';c.fillRect(xx,yy,3,3);c.fillStyle=p.col;c.fillRect(xx-2,yy,2,3);c.fillRect(xx+3,yy,2,3);}}}
    else if(p.type==='beam'){const g=c.createLinearGradient(0,p.y-p.r,0,p.y+p.r);g.addColorStop(0,'rgba(140,220,255,0)');g.addColorStop(.5,'rgba(220,250,255,.95)');g.addColorStop(1,'rgba(140,220,255,0)');c.fillStyle=g;c.fillRect(p.x,p.y-p.r*a,p.tx-p.x,p.r*2*a);}
    else if(p.type==='bite'){c.strokeStyle=p.col;c.lineWidth=3;const o=(1-a)*p.r*.7;c.beginPath();c.arc(p.x,p.y-p.r+o,p.r*.8,.3,Math.PI-.3);c.stroke();c.beginPath();c.arc(p.x,p.y+p.r-o,p.r*.8,Math.PI+.3,-.3);c.stroke();}
    else if(p.type==='circle'){c.save();c.translate(p.x,p.y);c.scale(1,.35);c.rotate(G.time*3);c.strokeStyle=p.col;c.lineWidth=3;c.globalAlpha=a;c.beginPath();c.arc(0,0,p.r*(1.3-a*.3),0,7);c.stroke();c.beginPath();c.arc(0,0,p.r*.7,0,7);c.stroke();for(let i=0;i<6;i++){const an=i/6*Math.PI*2;c.beginPath();c.moveTo(Math.cos(an)*p.r*.7,Math.sin(an)*p.r*.7);c.lineTo(Math.cos(an+2.1)*p.r*.7,Math.sin(an+2.1)*p.r*.7);c.stroke();}c.restore();}
    else if(p.type==='echo'){c.strokeStyle=p.col;c.lineWidth=Math.max(1,6*a);c.beginPath();c.arc(p.x,p.y,p.r+(1-a)*p.R,0,7);c.stroke();}
    else if(p.type==='tracer'){c.strokeStyle=p.col;c.lineWidth=2;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.tx,p.ty);c.stroke();}
    else if(p.type==='slash'){c.strokeStyle=p.col;c.lineWidth=5*a;c.beginPath();c.arc(p.x-30,p.y,p.r,-1.1,1.1);c.stroke();}
    else{c.fillStyle=p.col;const z=Math.max(2,Math.round(p.r*1.6));c.fillRect(Math.round(p.x),Math.round(p.y),z,z);}}
  c.globalAlpha=1;
  drawBiomeAmbient(c,G.b,G.time);
  for(const a of G.amb){if(a.k===0){c.save();c.translate(a.x,a.y);c.rotate(a.a);ell(c,0,0,a.r*1.4,a.r*.7,'rgba(255,190,215,.8)');c.restore();}
    else if(a.k===1)circ(c,a.x,a.y,a.r,Math.sin(a.x)>.6?'rgba(255,140,60,.8)':'rgba(200,190,180,.55)');
    else{c.strokeStyle='rgba(220,245,255,.6)';c.lineWidth=1;c.beginPath();c.arc(a.x,a.y,a.r,0,Math.PI*2);c.stroke();}}
  for(const t of G.texts){c.globalAlpha=Math.min(1,t.life/t.max*2);c.font=`900 ${t.size}px Phudu,sans-serif`;c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(10,6,20,.8)';c.strokeText(t.text,t.x,t.y);c.fillStyle=t.col;c.fillText(t.text,t.x,t.y);}
  c.globalAlpha=1;
  drawInspect(c);
  if(G.mergeSel){const ms=G.mergeSel,txt=`Chọn 2 ${SPECIES[ms.b.sp].name} ${TIERS[ms.b.tier].code} để ghép vào con GIỮ LẠI · ${ms.picks.length}/2 · chuột phải/Esc để hủy`;c.font='700 14px "Be Vietnam Pro",sans-serif';const w=c.measureText(txt).width+32;rr(c,W/2-w/2,30,w,30,15,'rgba(20,16,34,.92)');c.strokeStyle=TIERS[ms.b.tier+1].col;c.lineWidth=1.5;c.stroke();c.fillStyle='#fff';c.textAlign='center';c.fillText(txt,W/2,50);}
  drawBossBar(c);
  if(G.flashFx){c.globalAlpha=G.flashFx.t/G.flashFx.max;c.fillStyle=G.flashFx.col;c.fillRect(-20,-20,W+40,H+40);c.globalAlpha=1;}
  if(G.paused&&pauseOv.hidden){c.fillStyle='rgba(10,6,20,.4)';c.fillRect(0,0,W,H);c.font='900 40px Phudu,sans-serif';c.textAlign='center';c.lineWidth=7;c.strokeStyle='rgba(10,6,20,.85)';c.strokeText('Tạm dừng',W/2,H/2);c.fillStyle='#fff';c.fillText('Tạm dừng',W/2,H/2);}
  if(G.banner){const a=Math.min(1,G.banner.t*2,(G.banner.max-G.banner.t)*4);c.globalAlpha=a;c.font='900 46px Phudu,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=8;c.strokeStyle='rgba(20,10,30,.85)';c.strokeText(G.banner.text,W/2,H/2-10);c.fillStyle='#ffd23f';c.fillText(G.banner.text,W/2,H/2-10);c.textBaseline='alphabetic';c.globalAlpha=1;}
}
function statLine(b){const S=SPECIES[b.sp],T=TIERS[b.tier],m=b.m,rate=((S.rate||1)*T.rate/(1+m.rate+b.aura)).toFixed(2);
  switch(S.role){case'gen':return`+${Math.round(T.gen*(S.genMul||1)*(1+m.gen))} Linh Khí / ~${S.every}s`;case'wall':return`Máu ${Math.ceil(b.hp)}/${Math.ceil(b.maxHp)}`;
    case'trap':return`Gai ${Math.round(S.dps*T.dmg*(1+m.dmg))}/giây`;case'heal':return`Hồi ${Math.round(S.heal*T.dmg)} máu/giây (3×3)`;case'aura':return`Tốc đánh 3×3 +${Math.round(S.aura[b.tier]*100)}%`;
    default:return`Sát thương ${Math.round(bDmg(b))} · ${rate}s${m.crit?` · CM ${Math.round(m.crit*100)}%`:''}`;}}
function drawInspect(c){
  G.ui=[];if(!G.inspect)return;
  const b=G.inspect.b,S=SPECIES[b.sp],T=TIERS[b.tier],ok=canMerge(b),bh=b.tier<3?150:112,bw=236;
  let x=cellCX(b.c)+44,y=rowCY(b.r)-70;if(x+bw>W)x=cellCX(b.c)-44-bw;y=clamp(y,BY,H-bh-10);
  c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=18;c.shadowOffsetY=6;rr(c,x,y,bw,bh,14,'rgba(22,17,38,.97)');c.restore();
  c.save();rr(c,x,y,bw,bh,14);c.clip();const hg=c.createLinearGradient(x,y,x+bw,y);hg.addColorStop(0,T.col+'55');hg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=hg;c.fillRect(x,y,bw,28);c.restore();
  rr(c,x,y,bw,bh,14);c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1;c.stroke();
  c.textAlign='left';c.fillStyle=T.col;c.font='900 15px Phudu,sans-serif';c.fillText(`${S.name} · ${T.code}`,x+12,y+21);
  c.fillStyle='#d8d0f0';c.font='12px "Be Vietnam Pro",sans-serif';c.fillText(statLine(b),x+12,y+40);
  c.fillStyle='#a69ec6';c.font='11px "Be Vietnam Pro",sans-serif';c.fillText(`Máu ${Math.ceil(b.hp)}/${Math.ceil(b.maxHp)}${b.aura?` · Hào quang +${Math.round(b.aura*100)}%`:''}`,x+12,y+56);
  c.fillText('Trang bị',x+12,y+76);
  for(let k=0;k<3;k++){const sx=x+70+k*36,sy=y+62;rr(c,sx,sy,30,30,7,'rgba(255,255,255,.06)');c.strokeStyle='rgba(255,255,255,.18)';c.lineWidth=1;c.setLineDash(b.items[k]?[]:[3,3]);c.stroke();c.setLineDash([]);
    if(b.items[k]){drawItem(c,b.items[k],sx+15,sy+15,28);G.ui.push({x:sx,y:sy,w:30,h:30,act:()=>{const id=b.items.splice(k,1)[0];if(G.bag.length<BAG_MAX)G.bag.push(id);recalc(b);renderBag();addText(sx+15,sy-4,'Đã tháo','#fff');}});}}
  if(b.items.length){c.fillStyle='#6f6890';c.font='10px "Be Vietnam Pro",sans-serif';c.fillText('bấm để tháo',x+12,y+88);}
  if(b.tier<3){c.fillStyle='#a69ec6';c.font='11px "Be Vietnam Pro",sans-serif';c.fillText(`Trên sân: ${sameCount(b)}/3 con ${T.code}`,x+12,y+108);
    const bx=x+12,by=y+114,w=bw-24,h=28,nc=TIERS[b.tier+1].col;rr(c,bx,by,w,h,8,ok?nc:'rgba(255,255,255,.08)');
    c.fillStyle=ok?'#14111f':'#6f6890';c.font='900 14px Phudu,sans-serif';c.textAlign='center';c.fillText(ok?`Chọn 2 con để ghép → ${TIERS[b.tier+1].code}  (G)`:'Cần đủ 3 con để tiến hóa',bx+w/2,by+19);
    if(ok)G.ui.push({x:bx,y:by,w,h,act:()=>startMergeSel(b)});}
  else{c.fillStyle='#ffd23f';c.font='11px "Be Vietnam Pro",sans-serif';c.fillText('Bậc tối đa',x+12,y+104);}
  G.ui.push({x,y,w:bw,h:bh,act:()=>{}});
}

// ====== Nhập liệu ======
function toL(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
function cellOf(p){const c=Math.floor((p.x-BX)/CW),r=Math.floor((p.y-BY)/CH);return(c>=0&&c<COLS&&r>=0&&r<ROWS)?{r,c}:null;}
cv.addEventListener('pointermove',e=>{if(G)G.hover=cellOf(toL(e));});
cv.addEventListener('pointerleave',()=>{if(G)G.hover=null;});
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(G){G.mergeSel=null;G.sel=null;G.shovel=false;G.bagSel=[];renderBag();updateTools();}});
cv.addEventListener('pointerdown',e=>{
  if(!G||G.over||G.paused||G.phase!=='play')return;const p=toL(e);
  for(const u of G.ui)if(p.x>=u.x&&p.x<=u.x+u.w&&p.y>=u.y&&p.y<=u.y+u.h){u.act();return;}
  if(G.mergeSel){const ms=G.mergeSel,cl=cellOf(p),o=cl&&beastAt(cl.r,cl.c);
    if(o&&o!==ms.b&&o.sp===ms.b.sp&&o.tier===ms.b.tier&&!o.evo){const i=ms.picks.indexOf(o);if(i>=0)ms.picks.splice(i,1);else ms.picks.push(o);
      if(ms.picks.length===2){tryMerge(ms.b,ms.picks);G.mergeSel=null;}}
    else if(o!==ms.b)addText(p.x,p.y,'Chọn nhân vật cùng loại, cùng bậc','#ffb3b3');return;}
  for(const o of G.orbs)if(!o.col&&Math.hypot(o.x-p.x,o.y-p.y)<30){collect(o);return;}
  const cell=cellOf(p);if(!cell){G.inspect=null;return;}G.hover=cell;const occ=beastAt(cell.r,cell.c);
  if(G.bagSel.length===1){if(occ)equip(occ);else addText(cellCX(cell.c),rowCY(cell.r),'Bấm vào nhân vật','#ffb3b3');return;}
  if(G.shovel){if(occ){const refund=Math.round(SPECIES[occ.sp].cost*Math.pow(3,occ.tier)*.3);G.energy+=refund;addText(cellCX(cell.c),rowCY(cell.r),'+'+refund,'#6bffb8');removeBeast(occ);burst(cellCX(cell.c),rowCY(cell.r),'#ddd',10,100);}G.shovel=false;updateTools();return;}
  if(G.sel){if(!occ)place(G.sel,cell.r,cell.c);else addText(cellCX(cell.c),rowCY(cell.r),'Ô đã có nhân vật','#ffb3b3');return;}
  G.inspect=occ?(G.inspect&&G.inspect.b===occ?null:{b:occ,t:6}):null;
});
window.addEventListener('keydown',e=>{
  if(!homeEl.hidden){if(e.key==='Escape')openPanel(null);return;}
  if(!G||G.phase!=='play')return;
  if(e.key===' '){e.preventDefault();if(!G.over&&pauseOv.hidden)quickPause();return;}
  if(G.paused||G.over)return;
  const n=parseInt(e.key,10);if(n>=1&&n<=9&&G.deck[n-1])selectCard(G.deck[n-1]);
  else if(e.key==='s'||e.key==='S')tShovel.click();
  else if(e.key==='e'||e.key==='E')tBag.click();
  else if((e.key==='g'||e.key==='G')&&G.inspect)startMergeSel(G.inspect.b);
  else if(e.key==='Escape'&&G.mergeSel)G.mergeSel=null;
  else if(e.key==='Escape'){G.sel=null;G.shovel=false;G.inspect=null;G.bagSel=[];renderBag();updateTools();}
});

// ====== Màn hình ======
const msgEl=document.getElementById('msg'),homeEl=document.getElementById('home'),gameEl=document.getElementById('game');
function showScreen(s){homeEl.hidden=s!=='home';gameEl.hidden=s!=='game';requestAnimationFrame(()=>{resize();resizeHome();});}
let bookBuilt=false;const sheetEl=document.getElementById('sheet');
function showHome(panel=null){
  G=null;showScreen('home');
  const hp=document.getElementById('hPlay');hp.querySelector('span').textContent=save.done===0?'Bắt đầu':'Chơi tiếp';
  hp.onclick=()=>newGame(Math.min(15,save.done+1));
  document.getElementById('hRestart').hidden=!(save.done||save.seen);restartBox.hidden=true;
  openPanel(panel);
}
const restartBox=document.getElementById('restartBox');let resetArmed=false;
document.getElementById('hRestart').onclick=()=>{restartBox.hidden=!restartBox.hidden;resetArmed=false;const L=Math.max(1,Math.min(15,save.done));
  document.getElementById('restartText').textContent=`Chơi lại màn ${L} (giữ tiến độ), hoặc bắt đầu lại từ màn 1 và xóa toàn bộ tiến độ.`;
  const rl=document.getElementById('rLevel');rl.textContent=`Chơi lại màn ${L}`;rl.onclick=()=>newGame(L);
  const rs=document.getElementById('rReset');rs.textContent='Từ màn 1';rs.classList.remove('warn');};
document.getElementById('rReset').onclick=()=>{const rs=document.getElementById('rReset');
  if(!resetArmed){resetArmed=true;rs.textContent='Xác nhận xóa tiến độ';rs.classList.add('warn');document.getElementById('restartText').textContent='Toàn bộ màn đã qua và nhân vật đã nhận sẽ bị xóa. Bấm lần nữa để xác nhận.';return;}
  save={done:0,seen:0,deck:[]};persist();bookBuilt=false;newGame(1);};
document.getElementById('rCancel').onclick=()=>{restartBox.hidden=true;resetArmed=false;};
const WCOL=['#3fae6e','#9a7a5a','#2a8ac8'];
function buildLevels(){const g=document.getElementById('lvGrid'),top=Math.min(15,save.done+1);g.innerHTML='';
  document.getElementById('lvNote').textContent=`Đã qua ${save.done}/15 màn. Chọn màn đã mở để chơi lại — tiến độ và nhân vật đã nhận được giữ nguyên.`;
  for(let b=0;b<3;b++){const w=document.createElement('div');w.className='lv-world';w.style.setProperty('--wc',WCOL[b]);w.innerHTML=`<h4><i></i>${BIOMES[b].name}</h4><div class="lv-row"></div>`;const row=w.querySelector('.lv-row');
    for(let i=0;i<5;i++){const L=b*5+i+1,bt=document.createElement('button');bt.className='lv'+(L<=save.done?' done':'')+(L===top&&L>save.done?' next':'')+(i===4?' boss':'');bt.disabled=L>top;
      bt.innerHTML=`<b>${b+1}-${i+1}</b><small>${i===4?'Trùm':'Màn '+L}</small>`;bt.title=i===4?BIOMES[b].en.boss:`Màn ${L}`;bt.onclick=()=>newGame(L);row.appendChild(bt);}
    g.appendChild(w);}}
document.querySelectorAll('.btab').forEach(t=>t.onclick=()=>{document.querySelectorAll('.btab').forEach(x=>{x.classList.toggle('on',x===t);x.setAttribute('aria-selected',x===t);});document.querySelectorAll('.bpane').forEach(p=>p.hidden=p.id!==t.dataset.bt);sheetEl.querySelector('.sheet-b').scrollTop=0;});
function openPanel(panel){
  sheetEl.hidden=!panel;
  for(const k of['book','how','levels']){document.getElementById('p-'+k).hidden=k!==panel;document.querySelector(`[data-panel="${k}"]`).classList.toggle('on',k===panel);}
  if(panel){document.getElementById('sheetTitle').textContent={book:'Sổ tay',how:'Cách chơi',levels:'Chọn màn'}[panel];sheetEl.querySelector('.sheet-b').scrollTop=0;}
  if(panel==='book')buildBook();
  if(panel==='levels')buildLevels();
}
document.querySelectorAll('[data-panel]').forEach(bt=>bt.onclick=()=>openPanel(sheetEl.hidden||!bt.classList.contains('on')?bt.dataset.panel:null));
document.getElementById('sheetClose').onclick=()=>openPanel(null);
function buildBook(){
  bookBuilt=true;const bb=document.getElementById('bookBeasts');bb.innerHTML='';
  const owned=ORDER.filter(sp=>SPECIES[sp].unlock===1||save.done>=SPECIES[sp].unlock-1).length;document.getElementById('bookOwned').textContent=`Đã sở hữu ${owned}/${ORDER.length}`;
  for(const sp of ORDER){const S=SPECIES[sp],d=document.createElement('div');d.className='bcard';
    const known=S.unlock===1||save.done>=S.unlock-1;
    const cvs=iconCanvas(240,60,c=>{if(!known){c.globalAlpha=.25;c.filter='brightness(0)';}for(let t=0;t<4;t++){if(t&&known){const g=c.createRadialGradient(30+t*60,32,2,30+t*60,32,28);g.addColorStop(0,TIERS[t].glow);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(t*60,0,60,60);}drawIcon(c,sp,t,30+t*60,30,58);}});
    d.appendChild(cvs);d.insertAdjacentHTML('beforeend',known?`<h4>${S.name}</h4><p class="meta">${ROLE_LABEL[S.role]} · ${S.cost} Linh Khí</p><p>${S.desc}</p>`:`<h4>🔒 Chưa sở hữu</h4><p class="meta">Hoàn thành màn ${S.unlock-1} để nhận</p><p>Thông tin và hình ảnh nhân vật sẽ mở khóa khi bạn nhận được nhân vật này.</p>`);
    bb.appendChild(d);}
  const ib=document.getElementById('bookItems');ib.innerHTML='';
  const sec=(title,ids,note)=>{const h=document.createElement('p');h.className='meta';h.style.cssText='margin:4px 0 0;color:var(--muted)';h.textContent=title+' · '+note;ib.appendChild(h);
    const g=document.createElement('div');g.className='igrid';for(const id of ids){const it=IT(id),d=document.createElement('button');d.className='ig';d.title=`${it.name}\n${statLines(id).join(' · ')}\n✦ ${fxLine(id)}`;
      d.appendChild(iconCanvas(32,32,c=>drawItem(c,id,16,16,30)));d.onclick=()=>{info.innerHTML=`<b>${it.name}</b>${it.star?' ★':''}<br><span class="st">${statLines(id).join(' · ')}</span><br><span class="fx">✦ ${fxLine(id)}</span>`;};g.appendChild(d);}ib.appendChild(g);};
  const info=document.createElement('div');info.className='bag-info';info.innerHTML='Bấm vào một vật phẩm để xem chỉ số và hiệu ứng.';ib.appendChild(info);
  sec('150 vật phẩm thường',BASE,'rơi ra khi hạ yêu ma');sec('150 vật phẩm ★',STARS,'ghép 2 món thường; món chọn trước quyết định hình dáng');
  const be=document.getElementById('bookEnemies');be.innerHTML='';
  BIOMES.forEach((B,b)=>{const wrap=document.createElement('div');wrap.className='panel';wrap.innerHTML=`<div class="legend"><span class="chip">${B.name}</span></div><div class="elist"></div>`;
    const el=wrap.querySelector('.elist');
    for(const ty of['walker','runner','brute','shield','splitter','hopper','boss']){const d=document.createElement('div');d.className='ecard';
      d.appendChild(iconCanvas(72,72,c=>drawEnemyIcon(c,ty,b,36,36,68)));
      d.insertAdjacentHTML('beforeend',`${B.en[ty]}<span>${ETYPES[ty].label}</span>`);el.appendChild(d);}
    be.appendChild(wrap);});
}
function showMsg(title,sub,main,fn){document.getElementById('msgTitle').textContent=title;document.getElementById('msgSub').textContent=sub;const m=document.getElementById('msgMain');m.textContent=main;m.onclick=fn;document.getElementById('msgAlt').onclick=()=>showHome();msgEl.hidden=false;}

// ====== Cảnh menu chính ======
const hcv=document.getElementById('homeCv'),hctx=hcv.getContext('2d');let HK=1;
function resizeHome(){const r=hcv.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,window.devicePixelRatio||1);hcv.width=Math.max(1,Math.round(r.width*d));hcv.height=Math.max(1,Math.round(r.height*d));HK=Math.max(hcv.width/W,hcv.height/H);}
window.addEventListener('resize',resizeHome);
function renderHome(ts){
  const c=hctx,per=9,b=Math.floor(ts/per)%3,ph=ts%per,fade=Math.min(1,ph/1.2);
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#000';c.fillRect(0,0,hcv.width,hcv.height);
  const vw=hcv.width/HK,vh=hcv.height/HK,ox=(vw-W)/2,oy=(vh-H)/2;c.setTransform(HK,0,0,HK,ox*HK,oy*HK);
  if(fade<1)c.drawImage(getBg((b+2)%3),0,0,W,H);
  c.globalAlpha=fade;c.drawImage(getBg(b),0,0,W,H);c.globalAlpha=1;
  const x0=-ox,narrow=hcv.width<hcv.height*1.1,sx=narrow?x0+vw*.08:x0+vw*.5,span=narrow?vw*.84:vw*.48;
  const beasts=[['tete',0,3,.02],['meo',1,1,.16],['lac',2,3,.2],['phuong',3,2,.32],['buom',1,2,.06]];
  for(const[sp,t,r,f]of beasts){if(sp==='phuong'){const fx=sx+span*f+30,fy=rowCY(r)-4;for(let k=0;k<3;k++){const p=((ts*.9+k/3)%1),px=fx+p*span*.5;const g=c.createRadialGradient(px,fy,1,px,fy,16);g.addColorStop(0,'#fff6c8');g.addColorStop(.4,'#ff5a2a');g.addColorStop(1,'rgba(255,80,0,0)');c.fillStyle=g;c.fillRect(px-16,fy-16,32,32);}}
    const ph=(ts*.9+t*.37)%2;drawBeast(c,sp,t,sx+span*f,rowCY(r)+6,1.15,ts+t*1.7,{ph:t,pose:sp==='phuong'&&((ts*.9)%(1/3))<.08?'atk':ph<.25?'cast':null});}
  const foes=[['walker',1,.62],['shield',2,.8],['brute',3,.7],['hopper',1,.9],['runner',3,.96]];
  for(let k=0;k<foes.length;k++){const[ty,r,f]=foes[k];drawEnemyTo(c,fakeE(ty,b,sx+span*f+Math.sin(ts*1.3+k)*5,rowCY(r)+8,1.1,ts+k));}
  c.globalCompositeOperation='lighter';
  for(let i=0;i<28;i++){const s=i*97.13,x=((s*13.7+ts*(8+i%5*3))%vw)+x0,y=((s*7.3-ts*(10+i%7*2))%H+H)%H,a=.25+.25*Math.sin(ts*2+i);c.fillStyle=`rgba(255,${200+i%3*20},${150+i%4*25},${a})`;c.beginPath();c.arc(x,y,1.2+i%3*.6,0,7);c.fill();}
  c.globalCompositeOperation='source-over';
}

// ====== Khởi động ======
const oi=document.getElementById('orbIcon').getContext('2d');
let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;const ts=now/1000;
  try{
    if(G&&!gameEl.hidden){gameEl.classList.toggle('noplay',G.phase!=='play');
      if(G.phase==='play'&&!G.paused&&!G.over){for(let k=0;k<G.speed;k++)update(dt);}
      if(G)render();if(G){updateCards();updateWave(dt);energyEl.textContent=Math.floor(G.energy);}
      oi.setTransform(1,0,0,1,0,0);oi.clearRect(0,0,80,80);drawOrb(oi,40,40,20,ts);
      if(!unlockEl.hidden)renderUnlock(ts);
    } else if(!homeEl.hidden)renderHome(ts);
  }catch(err){console.error(err);}
  requestAnimationFrame(frame);
}
showHome();resize();resizeHome();
requestAnimationFrame(frame);
window.__LT={newGame,get G(){return G},place,spawnEnemy,tryMerge,addToBag,equip};
})();
