// Pixel Farm pictures: smooth canvas 2D in a fixed 2.5D view. Everything is painted once into a small canvas (sprite)
// or into the ground picture (scene); the frame loop in app.js only copies them.
(function (root) {
'use strict';
const OX = 490, OY = 92; // the screen point of farm tile (0, 0); one tile = 64 x 32
const P = (x, y, z = 0) => [OX + (x - y) * 32, OY + (x + y) * 16 - z];
const ell=(g,x,y,a,b,c,r=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b||a,r,0,7);g.fill()};
const poly=(g,c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fill()};
const path=(g,d,f,s,w)=>{const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w||2;g.lineCap=g.lineJoin='round';g.stroke(p)}};
const rr=(g,x,y,w,h,r,c)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
const box=(g,x,y,w,d,z,h,t,l,r)=>{poly(g,l,P(x,y+d,z),P(x+w,y+d,z),P(x+w,y+d,z+h),P(x,y+d,z+h));poly(g,r,P(x+w,y+d,z),P(x+w,y,z),P(x+w,y,z+h),P(x+w,y+d,z+h));poly(g,t,P(x,y,z+h),P(x+w,y,z+h),P(x+w,y+d,z+h),P(x,y+d,z+h))};
const diaR=(g,x,y,w,d,z,c,k=.16)=>{ // a tile with round corners
 const a=P(x,y,z),b=P(x+w,y,z),e=P(x+w,y+d,z),f=P(x,y+d,z),q=[a,b,e,f],m=(p,s,t)=>[p[0]+(s[0]-p[0])*t,p[1]+(s[1]-p[1])*t];
 g.fillStyle=c;g.beginPath();q.forEach((p,i)=>{const n=q[(i+1)%4],o=q[(i+3)%4],s=m(p,o,k),t=m(p,n,k);i?g.lineTo(...s):g.moveTo(...s);g.quadraticCurveTo(...p,...t)});g.closePath();g.fill()};
const face=(g,p,right,fn)=>{g.save();g.transform(1,right?-.5:.5,0,1,...p);fn(g);g.restore()};
const house=(g,x,y,w,d,h,r,c,det)=>{const o=.18;
 const s=[P(x,y+d),P(x+w,y+d),P(x+w,y)];poly(g,'rgba(40,80,30,.22)',P(x-.1,y+d+.5),P(x+w+.5,y+d+.5),P(x+w+.5,y),P(x,y));
 box(g,x,y,w,d,0,h,c[0],c[0],c[1]);poly(g,c[1],P(x+w,y+d,h),P(x+w,y,h),P(x+w,y+d/2,h+r));
 face(g,P(x,y+d),0,g=>det(g,0));face(g,P(x+w,y+d),1,g=>det(g,1));
 poly(g,c[3],P(x-o,y-o,h-6),P(x+w+o,y-o,h-6),P(x+w+o,y+d/2,h+r+3),P(x-o,y+d/2,h+r+3));
 poly(g,c[2],P(x-o,y+d+o,h-8),P(x+w+o,y+d+o,h-8),P(x+w+o,y+d/2,h+r+4),P(x-o,y+d/2,h+r+4));
 g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=2;for(let i=1;i<4;i++){const t=i/4,yy=y+d+o-(d/2+o)*t,zz=h-8+(r+12)*t;g.beginPath();g.moveTo(...P(x-o,yy,zz));g.lineTo(...P(x+w+o,yy,zz));g.stroke()}
 g.strokeStyle=c[4];g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(...P(x+w+o,y+d+o,h-8));g.lineTo(...P(x+w+o,y+d/2,h+r+4));g.lineTo(...P(x+w+o,y-o,h-6));g.stroke()};
const win=(g,x,y,w,h)=>{rr(g,x-2,y-2,w+4,h+4,4,'#fff6df');rr(g,x,y,w,h,3,'#9fdcf2');g.fillStyle='#fff6df';g.fillRect(x+w/2-1,y,2,h);g.fillRect(x,y+h/2-1,w,2)};
const sh=(g,a,b)=>ell(g,2,0,a,b||a*.45,'rgba(50,60,20,.25)');
// ---- crops, drawn with their foot at 0,0
const leaf=(g,x,y,l,w,r,c)=>{g.save();g.translate(x,y);g.rotate(r);path(g,`M0 0Q${-w} ${-l*.5} 0 ${-l}Q${w} ${-l*.5} 0 0Z`,c);path(g,`M0 -2L0 ${-l*.8}`,0,'rgba(255,255,255,.3)',1);g.restore()};
const C={
 sprout(g){leaf(g,0,0,12,5,-.6,'#7ccf4f');leaf(g,0,0,12,5,.6,'#94df62')},
 carrot(g){ell(g,0,-3,7,6,'#ff9138');ell(g,-2,-5,2.4,1.6,'#ffc080');for(const r of[-.7,.7,-.3,.3,0])leaf(g,0,-7,19,4,r,r?'#52b043':'#74cd55')},
 cabbage(g){for(const[x,y,a]of[[-9,-3,8],[9,-3,8],[0,1,10]])ell(g,x,y-2,a,a*.7,'#58b24c');ell(g,0,-8,11,10,'#a5e07c');path(g,'M0 1Q-2 -8 1 -17M0 -5L-7 -11M0 -5L7 -11',0,'#d8f6b6',1.6)},
 corn(g){path(g,'M0 0L0 -42',0,'#4d9e3a',4);for(const[y,r]of[[-6,-1],[-10,1],[-20,-.8],[-24,.8],[-36,-.3],[-36,.35]])leaf(g,0,y,21,4.5,r,'#62b848');for(const s of[-1,1]){ell(g,s*6,-22,4.4,9,'#ffd23f',s*.3);ell(g,s*5,-24,1.4,5,'#fff0a0',s*.3);leaf(g,s*5,-12,11,4,s*.3,'#4d9e3a')}},
 tomato(g){path(g,'M0 2L0 -32',0,'#b98349',3);ell(g,0,-17,12,14,'#4da844');ell(g,-3,-22,8,8,'#6cc357');for(const[x,y]of[[-7,-12],[7,-15],[1,-24],[1,-7]]){ell(g,x,y,5,4.8,'#ef4b3f');ell(g,x-1.5,y-1.6,1.5,1.2,'#ffb3a5')}},
 berry(g){for(const r of[-1.3,1.3,-.8,.8,-.2,.3])leaf(g,0,-2,14,6,r,'#57b24a');for(const[x,y]of[[-8,-1],[7,0],[0,3]]){path(g,`M${x-5} ${y-4}Q${x} ${y-8} ${x+5} ${y-4}Q${x+4} ${y+3} ${x} ${y+5}Q${x-4} ${y+3} ${x-5} ${y-4}Z`,'#f0405a');ell(g,x-1.5,y-2,.8,.8,'#ffe08a');ell(g,x+1.5,y,.8,.8,'#ffe08a')}},
 pumpkin(g){leaf(g,-8,-4,14,7,-1.1,'#57b24a');leaf(g,9,-5,13,7,1,'#57b24a');for(const[x,a]of[[-8,8],[8,8],[-4,8],[4,8],[0,7]])ell(g,x,-8,a,10,x?'#f58a2c':'#ffa548');path(g,'M0 -17Q0 -22 4 -23',0,'#5c8f36',4)},
 wheat(g){for(const[x,r]of[[-9,-.18],[-4,-.06],[1,.04],[6,.12],[10,.22]]){g.save();g.translate(x,0);g.rotate(r);path(g,'M0 0L0 -22',0,'#d9a93c',2);for(let i=0;i<4;i++){ell(g,-2.2,-20-i*4,2,3.2,'#f4c542',-.5);ell(g,2.2,-20-i*4,2,3.2,'#ffd96a',.5)}g.restore()}},
 sun(g){path(g,'M0 0L0 -36',0,'#4d9e3a',3.5);leaf(g,0,-10,15,5,-1,'#62b848');leaf(g,0,-14,15,5,1,'#62b848');for(let i=0;i<12;i++){const a=i*Math.PI/6;ell(g,Math.cos(a)*10,-40+Math.sin(a)*10,5.5,3,'#ffcf33',a)}ell(g,0,-40,7,7,'#8a5327')},
};
const tree=fr=>g=>{sh(g,26,11);path(g,'M-5 1Q-3 -14 -4 -26L5 -26Q3 -14 7 1Z','#a06a3c');for(const[x,y,r,c]of[[-13,-37,16,'#4a9f43'],[14,-37,16,'#4a9f43'],[0,-31,16,'#4a9f43'],[0,-50,20,'#63b953'],[-9,-43,14,'#63b953'],[-5,-56,11,'#86d169']])ell(g,x,y,r,r*.93,c);if(fr)for(const[x,y]of[[-16,-34],[-5,-28],[9,-32],[17,-42],[2,-45],[-12,-50],[10,-56]]){ell(g,x,y,4.4,4.4,fr);ell(g,x-1.2,y-1.4,1.3,1.1,'rgba(255,255,255,.7)')}};
// ---- animals
const eyes=(g,x,y,d,r=2)=>{for(const s of[-1,1]){ell(g,x+s*d,y,r,r*1.2,'#3a2430');ell(g,x+s*d+.6,y-.8,r*.38,r*.38,'#fff')}};
const blush=(g,x,y,d)=>{ell(g,x-d,y,2.6,1.6,'rgba(255,110,120,.5)');ell(g,x+d,y,2.6,1.6,'rgba(255,110,120,.5)')};
const A={
 cow(g){sh(g,25,9);for(const x of[-13,-5,8,15])rr(g,x-3,-11,7,12,3,'#efe3d6');ell(g,2,-20,21,14,'#fffaf2');ell(g,10,-25,8,6,'#5a4038',.3);ell(g,3,-12,6,4,'#5a4038');path(g,'M22 -24Q29 -20 26 -10',0,'#efe3d6',3);ell(g,-26,-32,6,3.4,'#5a4038',.4);ell(g,-4,-32,6,3.4,'#fffaf2',-.4);path(g,'M-21 -40L-23 -46M-10 -40L-8 -46',0,'#e8c987',4);ell(g,-15,-30,12,12,'#fffaf2');ell(g,-20,-34,5,5.5,'#5a4038');ell(g,-15,-23,10,6.5,'#ffb9b5');ell(g,-18,-23,1.2,1.6,'#c0706f');ell(g,-12,-23,1.2,1.6,'#c0706f');eyes(g,-15,-32,5.4);ell(g,-6,-15,3.4,3.6,'#ffcf3f')},
 pig(g){sh(g,20,8);for(const x of[-9,-2,7,12])rr(g,x-3,-8,6,9,3,'#f08fa3');ell(g,2,-15,17,12,'#ffb3c1');path(g,'M18 -18Q24 -22 22 -16Q20 -13 25 -14',0,'#f08fa3',2.4);path(g,'M-21 -27L-20 -36L-12 -30Z','#f08fa3');path(g,'M-3 -29L-3 -37L-10 -31Z','#f08fa3');ell(g,-11,-21,11.5,10.5,'#ffc2ce');ell(g,-12,-18,5.4,4,'#f08fa3');ell(g,-14,-18,1.1,1.6,'#b8536b');ell(g,-10,-18,1.1,1.6,'#b8536b');eyes(g,-12,-24,5.2,1.8);blush(g,-12,-20,9)},
 sheep(g){sh(g,21,8);for(const x of[-9,-1,7,13])rr(g,x-2,-9,5,10,2,'#5c4a4a');for(const[x,y,r]of[[-9,-17,9],[13,-17,9],[2,-14,12],[-4,-25,9],[8,-25,9],[2,-20,12]])ell(g,x,y,r,r,'#fff7ea');ell(g,-7,-27,5,5,'#fff');ell(g,-20,-22,5,2.6,'#5c4a4a',-.4);ell(g,-4,-22,5,2.6,'#5c4a4a',.4);ell(g,-12,-20,8,9,'#6d5858');ell(g,-12,-28,8,5,'#fff7ea');for(const s of[-1,1]){ell(g,-12+s*3.4,-21,2.1,2.5,'#fff');ell(g,-12+s*3.4,-21,1.2,1.6,'#2c1c24')}},
 hen(g){sh(g,11,5);path(g,'M-2 0L-2 -5M4 0L4 -5',0,'#f0a030',2);ell(g,10,-15,5,7,'#f2e6d5',.6);ell(g,1,-11,11,9,'#fffdf6');ell(g,-5,-19,7,7.5,'#fffdf6');for(const x of[-8,-5,-2])ell(g,x,-26,2.4,3,'#ee4b4b');path(g,'M-14 -18L-9 -20L-9 -16Z','#f7a62e');ell(g,-9,-14,1.8,2.6,'#ee4b4b');ell(g,-7,-20,1.4,1.8,'#3a2430');ell(g,4,-11,6,4.5,'#efe1cc',.2)},
 chick(g){sh(g,6,3);ell(g,0,-6,6,5.6,'#ffdd55');ell(g,-3,-11,4.6,4.6,'#ffe678');path(g,'M-9 -11L-6 -12L-6 -9Z','#f58a2c');ell(g,-4.4,-12,1,1.3,'#3a2430')},
 duck(g){ell(g,0,1,15,4,'rgba(255,255,255,.45)');ell(g,2,-5,12,7.5,'#fff');path(g,'M10 -8L18 -13L13 -3Z','#fff');ell(g,-7,-14,6.4,6.4,'#fff');ell(g,-14,-12,4,2,'#f7a62e');ell(g,-9,-15,1.2,1.6,'#3a2430');ell(g,4,-6,6,4,'#e6eef2',.2)},
};
// ---- more animals
Object.assign(A,{
 goose(g){sh(g,14,6);path(g,'M-1 0L-1 -7M6 0L6 -7',0,'#f0932b',2.6);ell(g,4,-14,15,9.5,'#fff');path(g,'M14 -18L24 -23L17 -9Z','#fff');path(g,'M-7 -16Q-13 -26 -9 -36',0,'#fff',8);ell(g,-10,-38,7,6.4,'#fff');path(g,'M-15 -40L-24 -36L-15 -34Z','#f0932b');ell(g,-11,-39,1.4,1.8,'#3a2430');ell(g,7,-15,9,5.4,'#e3eaee',.15)},
 rabbit(g){sh(g,13,5);ell(g,5,-9,12,9.5,'#d9b08c');ell(g,17,-11,4.4,4.4,'#fff');ell(g,-10,-33,3.6,10,'#d9b08c',-.15);ell(g,-3,-33,3.6,10,'#d9b08c',.2);ell(g,-10,-33,1.7,7,'#ffc0c4',-.15);ell(g,-3,-33,1.7,7,'#ffc0c4',.2);ell(g,-6,-18,10,9.4,'#e6c3a2');ell(g,-7,-14,5,3.6,'#fff6ec');ell(g,-7,-16,1.7,1.2,'#e77b86');eyes(g,-7,-20,4.8,1.8);blush(g,-7,-15.5,7.6);ell(g,-4,-2,5,2.8,'#e6c3a2');ell(g,10,-2,6,3,'#e6c3a2')},
 goat(g){sh(g,19,7);for(const x of[-8,-1,8,14])rr(g,x-2.4,-12,5,13,2,'#c9b39a');ell(g,4,-19,16,10.5,'#f7ecdc');path(g,'M19 -24L24 -30L21 -19Z','#f7ecdc');ell(g,6,-24,10,5,'#dcc6aa');path(g,'M-14 -40Q-13 -50 -5 -51M-8 -40Q-5 -48 2 -47',0,'#a88a68',3.6);ell(g,-22,-33,6,2.8,'#dcc6aa',-.3);ell(g,-3,-33,6,2.8,'#dcc6aa',.3);path(g,'M-16 -21L-13 -11L-9 -21Z','#dcc6aa');ell(g,-12,-31,9,11,'#f7ecdc');ell(g,-13,-24,6,4.4,'#ffe3d3');ell(g,-13,-26,2,1.3,'#b8736b');eyes(g,-13,-33,4.6,1.8);blush(g,-13,-27,7.6)},
 buffalo(g){sh(g,28,10);for(const x of[-13,-4,10,18])rr(g,x-3.6,-12,8,13,3,'#4a4654');ell(g,4,-22,24,15,'#6d6878');ell(g,5,-29,16,7,'#7d788a');path(g,'M27 -26Q34 -20 31 -10',0,'#4a4654',3);path(g,'M-24 -39Q-38 -42 -34 -54M-9 -39Q5 -42 1 -54',0,'#d9cdb8',5.4);ell(g,-30,-33,6,3.2,'#5a5564',.2);ell(g,-3,-33,6,3.2,'#5a5564',-.2);ell(g,-17,-30,13,12.5,'#6d6878');ell(g,-17,-22,10.5,6.6,'#a59cac');ell(g,-20,-22,1.3,1.8,'#4a4654');ell(g,-13,-22,1.3,1.8,'#4a4654');eyes(g,-17,-32,6,2.1);blush(g,-17,-27,10)},
 horse(g){sh(g,24,8);for(const x of[-9,-2,11,17]){rr(g,x-2.6,-17,6,18,2.5,'#b8733c');rr(g,x-2.6,-4,6,5,2,'#fff1df')}path(g,'M23 -28Q35 -24 30 -8Q25 -12 22 -20Z','#6b3f22');ell(g,5,-25,20,11.5,'#cf8a4c');path(g,'M-13 -22Q-20 -36 -14 -50L-2 -46Q0 -32 6 -26Z','#cf8a4c');path(g,'M-8 -57Q6 -52 6 -30Q-1 -34 -3 -46Z','#6b3f22');path(g,'M-15 -56L-14 -65L-8 -57Z','#cf8a4c');ell(g,-15,-49,10,9.5,'#cf8a4c');ell(g,-21,-42,8,6.4,'#fff1df');ell(g,-24,-43,1.2,1.6,'#a86a4a');path(g,'M-12 -58Q-19 -58 -17 -49Q-11 -51 -8 -57Z','#6b3f22');ell(g,-14,-48,2,2.6,'#3a2430');ell(g,-13.4,-49,.8,.8,'#fff');ell(g,-13,-42,2.6,1.6,'rgba(255,110,120,.5)')},
 hive(g){sh(g,18,7);rr(g,-13,-8,4,9,2,'#a06a3c');rr(g,9,-8,4,9,2,'#a06a3c');rr(g,-17,-11,34,5,2,'#b98349');for(const[y,w]of[[-14,15],[-22,16],[-30,13],[-37,8]])rr(g,-w,y-5,w*2,10,5,y%4?'#f7bd3e':'#ffce5c');ell(g,0,-16,5,5.6,'#6b3f22');for(const[x,y]of[[-24,-34],[22,-42],[25,-20]]){ell(g,x-1,y-5,3,4,'rgba(255,255,255,.85)',-.4);ell(g,x+3,y-5,3,4,'rgba(255,255,255,.85)',.4);ell(g,x,y,5.4,4,'#ffd23f');path(g,`M${x-1} ${y-3.4}V${y+3.4}M${x+2} ${y-3}V${y+3}`,0,'#4a3020',1.7);ell(g,x-3.4,y-.6,.9,1.1,'#3a2430')}},
 dog(g){sh(g,16,6);for(const x of[-7,-1,8,12])rr(g,x-2.4,-9,5,10,2,'#d99a4e');ell(g,3,-14,13,8.6,'#eeb162');path(g,'M14 -18Q24 -22 20 -31',0,'#eeb162',5);ell(g,-1,-10,7,4.6,'#fff3df');path(g,'M-19 -29L-20 -41L-11 -35Z','#d99a4e');path(g,'M-2 -30L1 -41L-8 -36Z','#d99a4e');ell(g,-9,-26,11,10,'#eeb162');ell(g,-10,-21,6.4,5,'#fff3df');ell(g,-10,-24,2.2,1.6,'#3a2430');path(g,'M-13 -20Q-10 -17 -7 -20',0,'#8a4a3a',1.5);eyes(g,-10,-28,4.8,1.8);blush(g,-10,-22.5,8.4);path(g,'M-15 -15Q-8 -12 -1 -16',0,'#e2574c',3.4)},
});
// ---- more crops
C.spinach = g => { for (const [x, r] of [[-9, -0.35], [-4, -0.15], [1, 0.05], [6, 0.2], [11, 0.4]]) { g.save(); g.translate(x, 1); g.rotate(r); path(g, 'M0 0L0 -20', 0, '#8ccf6a', 2.4); g.restore(); } for (const [x, y, r] of [[-15, -12, -1.1], [-9, -15, -0.5], [-3, -17, -0.15], [4, -17, 0.2], [10, -14, 0.6], [15, -10, 1.1], [0, -8, 0.9], [-5, -7, -0.9]]) leaf(g, x, y, 14, 5, r, x & 1 ? '#3f9d46' : '#57b24a'); };
C.tea = g => { ell(g, 0, -10, 17, 12, '#2f7f3f'); ell(g, -4, -14, 12, 9, '#3f9a49'); for (const [x, y] of [[-12, -15], [-5, -21], [3, -22], [11, -16], [-1, -13], [7, -9], [-9, -7]]) for (const r of [-0.6, 0.6, 0]) leaf(g, x, y, r ? 8 : 10, 3, r, r ? '#7ccf4f' : '#b9ec84'); };
const palmL=(g,x,y,r,l)=>{g.save();g.translate(x,y);g.rotate(r);path(g,`M0 0Q${l*.5} -13 ${l} 3Q${l*.5} 5 0 0Z`,'#5fb84d');path(g,`M0 0Q${l*.5} -5 ${l*.9} 2`,0,'#9bdc74',1.4);g.restore()};
Object.assign(C,{
 chili(g){path(g,'M0 2L0 -20',0,'#5a9a3c',3);ell(g,0,-20,13,11,'#4da844');ell(g,-3,-25,8,6,'#6cc357');for(const[x,y,r]of[[-9,-13,.3],[-2,-9,0],[6,-13,-.3],[10,-21,-.4]]){g.save();g.translate(x,y);g.rotate(r);path(g,'M-2.6 -3Q0 -5 2.6 -3Q2.6 5 -1 10Q-1.6 4 -2.6 -3Z','#ee3b35');path(g,'M0 -4L0 -7',0,'#2f7d32',2);g.restore()}},
 eggplant(g){path(g,'M0 2L0 -24',0,'#5a9a3c',3);for(const[x,y,r]of[[0,-24,-1],[0,-24,1],[0,-22,0]])leaf(g,x,y,17,7,r,'#57b24a');for(const[x,y]of[[-8,-10],[8,-12]]){ell(g,x,y,5.4,9,'#7a4bb0');ell(g,x-1.8,y-1,1.4,4,'#b78fe0');path(g,`M${x-5} ${y-6}Q${x} ${y-13} ${x+5} ${y-6}L${x} ${y-4}Z`,'#4d9e3a')}},
 melon(g){leaf(g,-12,-3,14,7,-1.2,'#57b24a');leaf(g,13,-4,13,7,1.1,'#57b24a');ell(g,0,-10,15,12.5,'#3f9d46');path(g,'M-9 -19Q-13 -10 -8 -1M-2 -22Q-4 -10 -2 2M6 -21Q8 -10 5 1M11 -17Q14 -10 11 -3',0,'#256b34',2.6);ell(g,-5,-16,4,2.4,'rgba(255,255,255,.35)',-.5)},
 pine(g){for(const r of[-1.3,1.3,-.9,.9])leaf(g,0,0,19,4.4,r,'#57a85a');ell(g,0,-13,8.6,12,'#f7b32f');path(g,'M-7 -20L6 -6M-8 -13L2 -3M-2 -24L8 -13M7 -20L-6 -6M8 -13L-2 -3M2 -24L-8 -13',0,'#d08a1e',1.3);for(const r of[-.7,.7,-.35,.35,0])leaf(g,0,-23,16,3.4,r,'#6cc357')},
 potato(g){for(const r of[-.9,.9,-.4,.4,0])leaf(g,0,-8,17,6,r,'#5cb04a');for(const[x,y]of[[-3,-25],[4,-22]]){ell(g,x,y,3,3,'#fff');ell(g,x,y,1.1,1.1,'#ffd23f')}for(const[x,y,a]of[[-9,-2,6.4],[8,-2,6.4],[0,1,7]]){ell(g,x,y,a,a*.75,'#d9a566');ell(g,x-2,y-1,.9,.7,'#a87440');ell(g,x+2,y+1,.9,.7,'#a87440')}},
 banana(g){sh(g,20,8);path(g,'M-4 1Q-2 -20 -3 -44L4 -44Q4 -20 6 1Z','#a9b35a');path(g,'M-3 -10H5M-2 -22H4M-2 -33H4',0,'#8a9445',1.5);for(const[r,l]of[[-2.75,30],[-.35,30],[-2.2,30],[-.95,30],[-1.6,27]])palmL(g,0,-44,r,l);for(let i=0;i<4;i++)path(g,`M${5+i*3} -40Q${8+i*3.4} -31 ${4+i*3} -25`,0,i&1?'#ffd23f':'#ffe066',3.6)},
});

// ---- people. o = { shirt, hair, band, pose: 0 stand | 1, 2 walking | 3 watering | 4 asleep | 5 sneaking }
function person(g, o) {
  const p = o.pose || 0;
  if (p === 4) {
    // asleep on a bed of straw
    ell(g, 0, 0, 34, 12, 'rgba(50,60,20,.22)');
    ell(g, 0, -4, 33, 11, '#e2b04a'); ell(g, 0, -7, 31, 9.5, '#f6cf6c');
    for (let i = -3; i < 4; i++) path(g, `M${i * 9} -2l${i % 2 ? 6 : -6} 5`, 0, '#d29f3c', 1.6);
    ell(g, 10, -13, 21, 10, o.shirt); ell(g, 12, -15, 18, 7, 'rgba(255,255,255,.2)');
    for (const x of [2, 12, 22]) path(g, `M${x} -21q3 8 0 15`, 0, 'rgba(255,255,255,.35)', 2);
    ell(g, -17, -17, 14, 13, o.hair); ell(g, -16, -15, 12.4, 11, '#ffe0c2');
    path(g, 'M-29 -20Q-22 -31 -12 -27Q-6 -26 -4 -19Q-14 -25 -29 -20Z', o.hair);
    path(g, 'M-23 -15q3 3 6 0M-13 -15q3 3 6 0', 0, '#3a2430', 1.8);
    blush(g, -15, -10.5, 8); ell(g, -15, -9, 1.6, 1.8, '#b05a4a');
    return;
  }
  sh(g, 14, 6);
  const a = p === 1 ? 3 : p === 2 ? -3 : 0;
  rr(g, -7, -9 - Math.max(0, a), 6, 10, 3, '#6b4630'); rr(g, 2, -9 - Math.max(0, -a), 6, 10, 3, '#6b4630');
  rr(g, -10, -27, 21, 20, 8, o.shirt); rr(g, -7, -19, 15, 13, 5, '#4f79c4');
  path(g, 'M-5 -18L-6 -26M6 -18L7 -26', 0, '#4f79c4', 3);
  path(g, `M-9 -22L-15 ${-15 - a}`, 0, o.shirt, 6); ell(g, -16, -14 - a, 3, 3, '#ffd9b8');
  path(g, `M10 -22L15 ${-16 + a}`, 0, o.shirt, 6); ell(g, 16, -15 + a, 3, 3, '#ffd9b8');
  ell(g, 0, -39, 14.5, 13.5, o.hair); ell(g, 0, -36, 13, 11.5, '#ffe0c2');
  path(g, 'M-13 -39Q-6 -48 0 -42Q8 -48 13 -39Q9 -51 0 -51Q-9 -51 -13 -39Z', o.hair);
  eyes(g, -1, -35, 5.4, 2.2); blush(g, -1, -30.5, 9);
  path(g, 'M-3 -30Q-1 -28 1 -30', 0, '#b05a4a', 1.6);
  if (p === 5) { path(g, 'M-12 -36Q-1 -41 11 -36L11 -33Q-1 -29 -12 -33Z', '#3a3346'); for (const s of [-1, 1]) ell(g, -1 + s * 5.4, -35, 2.2, 2.2, '#fff'); }
  ell(g, 0, -45, 21, 7, '#e8b850'); ell(g, 0, -46, 20, 5.4, '#f8d57a');
  path(g, 'M-11 -46Q-10 -60 0 -60Q10 -60 11 -46Q0 -42 -11 -46Z', '#f8d57a'); path(g, 'M-11 -47Q0 -42 11 -47', 0, o.band, 3.4);
  if (p === 3) {
    rr(g, -31, -18, 14, 12, 3, '#69b7d8'); path(g, 'M-30 -11L-38 -17M-28 -18Q-24 -25 -19 -18', 0, '#4b98ba', 3);
    for (const [x, y] of [[-40, -12], [-43, -6], [-38, -4], [-45, 1], [-40, 4]]) ell(g, x, y, 1.5, 2.4, '#8fdcff');
  }
}
Object.assign(C, {
  seeds(g) { for (const [x, y] of [[-13, 0], [0, -4], [12, 1], [-1, 5]]) ell(g, x, y, 3, 2.1, '#f0d9a0'); },
  mid(g) { path(g, 'M0 0L0 -22', 0, '#4d9e3a', 3.2); for (const [y, r] of [[-4, -1.05], [-7, 1.05], [-14, -0.7], [-15, 0.7], [-20, 0]]) leaf(g, 0, y, 16, 4.2, r, '#62b848'); },
  lemon: tree('#ffe34d'), apple: tree('#f0483e'), orange: tree('#ff9a2e'), treebare: tree(0),
});
const palm = C.banana;
C.palmbare = g => { sh(g, 20, 8); path(g, 'M-4 1Q-2 -20 -3 -44L4 -44Q4 -20 6 1Z', '#a9b35a'); path(g, 'M-3 -10H5M-2 -22H4M-2 -33H4', 0, '#8a9445', 1.5); for (const [r, l] of [[-2.75, 30], [-0.35, 30], [-2.2, 30], [-0.95, 30], [-1.6, 27]]) palmL(g, 0, -44, r, l); };
C.banana = palm;
// trees around the farm follow the season
const LEAF = [['#e58fb4', '#f7b3cf', '#ffd3e3'], ['#4a9f43', '#63b953', '#86d169'], ['#c8692a', '#e68a35', '#f7b053'], ['#8fb0ba', '#d5e6ec', '#ffffff']];
const deco = (s, v) => g => {
  const c = v % 3 && s !== 3 ? (s === 2 ? ['#b5862c', '#d9a93c', '#f0c95a'] : LEAF[1]) : LEAF[s];
  sh(g, 26, 11); path(g, 'M-5 1Q-3 -14 -4 -26L5 -26Q3 -14 7 1Z', '#a06a3c');
  for (const [x, y, r, k] of [[-13, -37, 16, 0], [14, -37, 16, 0], [0, -31, 16, 0], [0, -50, 20, 1], [-9, -43, 14, 1], [-5, -56, 11, 2]]) ell(g, x, y, r, r * 0.93, c[k]);
};
// ---- things the animals give, about 24 px around 0,0
const I = {
  egg(g) { ell(g, 0, 1, 8, 10, '#f3dcc0'); ell(g, -2.5, -3, 2.4, 3.4, 'rgba(255,255,255,.7)', 0.4); },
  duckegg(g) { ell(g, 0, 1, 8, 10, '#a9d6dc'); ell(g, -2.5, -3, 2.4, 3.4, 'rgba(255,255,255,.7)', 0.4); for (const [x, y] of [[3, 2], [-3, 5], [1, -4]]) ell(g, x, y, 1, 1, '#7ab0b8'); },
  fur(g) { for (let i = 0; i < 8; i++) ell(g, Math.cos(i * 0.785) * 5.5, Math.sin(i * 0.785) * 5.5, 5, 5, '#d9b08c'); ell(g, -1, -1, 7, 7, '#ecd0b2'); },
  mushroom(g) { rr(g, -4, -1, 8, 11, 4, '#fff1dc'); path(g, 'M-11 1Q-10 -11 0 -11Q10 -11 11 1Q0 5 -11 1Z', '#d8574a'); for (const [x, y, r] of [[-5, -4, 2], [3, -7, 1.8], [5, -1, 1.7]]) ell(g, x, y, r, r, '#fff'); },
  feather(g) { path(g, 'M-8 10Q-9 -6 9 -11Q8 5 -5 7Z', '#fff'); path(g, 'M-9 11Q-3 0 7 -9', 0, '#b9c6cf', 1.6); path(g, 'M-3 3l6 0M0 -1l6 -1', 0, '#d4dde3', 1.4); },
  wool(g) { ell(g, 0, 0, 10, 10, '#fff3dd'); path(g, 'M-9 -3Q0 -9 9 -2M-10 2Q0 -4 9 4M-6 8Q2 2 8 7M-4 -9Q3 0 -2 10', 0, '#dcc6a0', 1.6); path(g, 'M8 6Q13 10 9 12', 0, '#fff3dd', 2.4); },
  goatmilk(g) { rr(g, -6, -6, 12, 16, 4, '#eef4f6'); rr(g, -6, 0, 12, 10, 4, '#fffaf0'); rr(g, -4, -11, 8, 6, 2, '#8bbf6a'); rr(g, -6, 1, 12, 5, 0, '#8bbf6a'); },
  milk(g) { rr(g, -6, -6, 12, 16, 4, '#eef4f6'); rr(g, -6, 0, 12, 10, 4, '#fff'); rr(g, -4, -11, 8, 6, 2, '#5b9bd0'); rr(g, -6, 1, 12, 5, 0, '#5b9bd0'); },
  honey(g) { rr(g, -8, -6, 16, 16, 5, '#f7a928'); rr(g, -8, -1, 16, 5, 0, '#ffe08a'); rr(g, -7, -11, 14, 6, 2, '#b5733f'); ell(g, -4, 7, 2, 1.4, 'rgba(255,255,255,.6)'); },
  coin(g) { ell(g, 0, 0, 10, 10, '#e2912a'); ell(g, 0, -0.8, 9, 8.8, '#ffcf4d'); ell(g, 0, -0.8, 6, 5.8, '#f5b32f'); rr(g, -1.4, -4.6, 2.8, 7.6, 1.2, '#fff2b8'); },
  fert(g) { path(g, 'M-9 -5Q-11 10 -7 10L7 10Q11 10 9 -5Z', '#d9b27a'); path(g, 'M-8 -6Q0 -2 8 -6L6 -10Q0 -8 -6 -10Z', '#b98344'); leaf(g, 0, 6, 9, 4, -0.5, '#52b043'); leaf(g, 0, 6, 9, 4, 0.5, '#74cd55'); },
};
const poop = g => { ell(g, 0, 1, 11, 4, 'rgba(50,60,20,.22)'); ell(g, 0, -2, 9, 4.6, '#7a5236'); ell(g, 0, -6, 6.4, 3.8, '#8f6344'); ell(g, 0, -9.4, 3.6, 2.8, '#a57753'); };
const shovel = g => { g.rotate(0.6); rr(g, -2, -14, 4, 18, 2, '#b98349'); rr(g, -6, -17, 12, 4, 2, '#8a5a34'); path(g, 'M-6 3L6 3L6 10Q4 16 0 18Q-4 16 -6 10Z', '#9fb0ba'); path(g, 'M0 4L0 14', 0, '#dfe8ec', 1.6); };
const grub = g => { for (let i = 0; i < 4; i++) ell(g, 10 - i * 5, -3 - (i % 2) * 2.4, 4.4, 4.4, '#b6e05a'); ell(g, -9, -6, 5.2, 5.2, '#cdf07a'); eyes(g, -10, -7, 2, 1.1); };
const soil = wet => g => {
  // sharp corners, a hair wider than the tile: neighbours must join without a gap
  const d = (w, h, y, c) => poly(g, c, [-w, y], [0, y - h], [w, y], [0, y + h]);
  d(38.7, 19.4, 5, wet ? '#6b3f22' : '#8f5f3a'); d(38.7, 19.4, 0, wet ? '#8e5a36' : '#bd875a');
  const s = wet ? '#774726' : '#a5714a';
  for (const v of [-0.33, 0, 0.33]) path(g, `M${(-0.42 - v) * 32} ${(-0.42 + v) * 16}L${(0.42 - v) * 32} ${(0.42 + v) * 16}`, 0, s, 2.6);
};
const plus = ok => g => { g.globalAlpha = 0.9; g.setLineDash([6, 5]); g.strokeStyle = ok ? '#fff8e6' : 'rgba(255,255,255,.55)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -17); g.lineTo(34, 0); g.lineTo(0, 17); g.lineTo(-34, 0); g.closePath(); g.stroke(); g.setLineDash([]); ell(g, 0, 0, 10, 8, ok ? '#fff8e6' : 'rgba(255,255,255,.55)'); path(g, 'M-4.5 0H4.5M0 -4V4', 0, '#8a6844', 2.6); };
// ---- the ground: everything that never moves
const FENCE = { x0: 6.1, y0: -0.8, x1: 12.9, y1: 4.4 };
const BED = { x: 5.9, y: 6.7, s: 1.2, n: 6 };
const post = (g, x, y) => { const p = P(x, y); rr(g, p[0] - 3, p[1] - 19, 6, 21, 3, '#fff4dc'); rr(g, p[0] + 1, p[1] - 18, 2, 19, 1, '#e0c79c'); };
const rail = (g, a, b, c, d) => { for (const z of [7, 14]) path(g, `M${P(a, b, z)}L${P(c, d, z)}`, 0, z > 9 ? '#fff4dc' : '#eed9b2', 3.4); };
function fence(g, front) {
  const f = FENCE;
  if (front) {
    rail(g, f.x0, f.y1, f.x1, f.y1); rail(g, f.x1, f.y0, f.x1, f.y1);
    for (let i = 0; i <= 8; i++) post(g, f.x0 + i * 0.85, f.y1);
    for (let i = 0; i < 6; i++) post(g, f.x1, f.y0 + i * 0.866);
  } else {
    rail(g, f.x0, f.y0, f.x1, f.y0); rail(g, f.x0, f.y0, f.x0, f.y1);
    for (let i = 0; i <= 8; i++) post(g, f.x0 + i * 0.85, f.y0);
    for (let i = 1; i <= 6; i++) post(g, f.x0, f.y0 + i * 0.866);
  }
}
const LAND = [['#b4e27e', '#83c95b', '#cdeb90'], ['#a3d96c', '#74be4f', '#c4e683'], ['#dcd47e', '#b9b355', '#e8e09a'], ['#eef6f8', '#d3e6ec', '#f7fbfc']];
// g is already in farm units; b = { x, y, w, h } is the part to paint
// every farmer has a roof colour of their own (the houses are in decor-art.js)
const ROOFS = [['#5b9bd0', '#4a84b6'], ['#ef6f7f', '#d65466'], ['#63ad54', '#4d9341'], ['#9a78c9', '#8062ad'], ['#f09a3e', '#d5812a'], ['#3fb0a6', '#2f948b']];
function scene(g, b, season) {
  let sd = 7;
  const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const L = LAND[season], snow = season === 3;
  const s = g.createLinearGradient(0, 0, 0, 660);
  s.addColorStop(0, L[0]); s.addColorStop(1, L[1]);
  g.fillStyle = s; g.fillRect(b.x, b.y, b.w, b.h);
  g.fillStyle = snow ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.08)';
  g.beginPath();
  for (let x = -30; x < 50; x++) for (let y = -30; y < 50; y++) if ((x + y) & 1) { const p = P(x, y); if (p[0] < b.x - 32 || p[0] > b.x + b.w + 32 || p[1] < b.y - 32 || p[1] > b.y + b.h) continue; g.moveTo(p[0], p[1]); g.lineTo(p[0] + 32, p[1] + 16); g.lineTo(p[0], p[1] + 32); g.lineTo(p[0] - 32, p[1] + 16); }
  g.fill();
  // tufts and flowers sit on a fixed 1900 x 1300 field, so every frame shape shows the same meadow
  const spot = () => [-450 + R() * 1900, -300 + R() * 1300];
  let d = '';
  for (let i = 0; i < 900; i++) { const [x, y] = spot(); d += `M${(x - 3).toFixed(1)} ${(y - 4).toFixed(1)}l3 4l2 -6`; }
  path(g, d, 0, snow ? 'rgba(140,175,190,.4)' : season === 2 ? 'rgba(150,130,40,.4)' : 'rgba(70,140,50,.38)', 1.6);
  const fl = [['#fff', '#ffe06b', '#ffb3cf'], ['#fff', '#ffe06b', '#ff9a7a'], ['#e68a35', '#d8574a', '#f0c95a'], ['#fff', '#fff', '#e4f2f7']][season];
  for (let i = 0; i < 250; i++) { const [x, y] = spot(), c = fl[i % 3]; if (season > 1) { ell(g, x, y, 3, 1.8, c, i); continue; } for (let a = 0; a < 5; a++) ell(g, x + Math.cos(a * 1.257) * 2.4, y + Math.sin(a * 1.257) * 2, 1.6, 1.4, c); ell(g, x, y, 1.2, 1, '#f5a623'); }
  const way = [[4.1, -30, 1.3, 80], [-30, 5, 80, 1.2]];
  for (const a of way) diaR(g, a[0] - 0.1, a[1] - 0.1, a[2] + 0.2, a[3] + 0.2, 0, snow ? '#c3ab8c' : '#d2a566', 0.002);
  for (const a of way) diaR(g, ...a, 0, snow ? '#e3d2ba' : '#ecca8d', 0.002);
  for (let i = 0; i < 150; i++) { const p = i & 1 ? P(4.3 + R() * 0.9, R() * 46 - 16) : P(R() * 46 - 16, 5.2 + R() * 0.8); ell(g, ...p, 3 + R() * 3, 2, 'rgba(190,140,85,.4)'); }
  // pond
  diaR(g, 14, 6.9, 4.2, 4.2, 0, snow ? '#f4fafc' : '#e0c58c', 0.3); diaR(g, 14.2, 7.1, 3.8, 3.8, -3, '#4fb3d6', 0.3); diaR(g, 14.35, 7.4, 3.5, 3.4, -5, snow ? '#a5dcec' : '#79d3ea', 0.32);
  for (const [x, y] of [[15.1, 8.4], [16.7, 9.3], [15.9, 10.1]]) { const p = P(x, y); path(g, `M${p[0] - 12} ${p[1]}q6 -3 12 0t12 0`, 0, 'rgba(255,255,255,.65)', 2); }
  if (!snow) for (const [x, y] of [[15, 10], [17.3, 8.2]]) { const p = P(x, y); ell(g, ...p, 10, 5, '#58b24c'); ell(g, p[0] + 3, p[1] - 3, 4, 3, '#ffb3cf'); }
  diaR(g, FENCE.x0, FENCE.y0, 6.8, 5.2, 0, L[2], 0.05);
}
// the barn is a thing of its own, so that whatever stands behind it stays behind it
function barn(g, snow) {
  const roof = snow ? ['#f4fafc', '#dcebf1'] : null;
  house(g, 0.4, 0.6, 3.1, 2.6, 50, 44, ['#e2574c', '#c23f3a', roof ? roof[0] : '#8f5a45', roof ? roof[1] : '#7a4a3a', '#fff4dc'], (g, r) => {
    g.fillStyle = 'rgba(120,20,20,.18)'; for (let i = 9; i < (r ? 83 : 99); i += 10) g.fillRect(i, -50, 1.6, 50);
    if (r) { rr(g, 24, -42, 36, 42, 2, '#fff4dc'); rr(g, 27, -39, 30, 39, 1, '#a8342f'); path(g, 'M27 -39L57 0M57 -39L27 0', 0, '#fff4dc', 3); ell(g, 42, -62, 8, 8, '#fff4dc'); ell(g, 42, -62, 5.5, 5.5, '#7a2a26'); }
    else { win(g, 16, -36, 17, 16); win(g, 62, -36, 17, 16); }
  });
}
// ---- sprites: 124 x 104 units, foot at (62, 86)
const SW = 124, SH = 104, SX = 62, SY = 86;
const kept = new Map();
let keptK = 0;
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function make(k, fn) { const c = mk(SW * k, SH * k), g = c.getContext('2d'); g.scale(k, k); g.translate(SX, SY); fn(g); return c; }
const FN = {
  crop: id => C[id], beast: id => A[id], item: id => g => { g.translate(0, -12); I[id](g); },
  soil: w => soil(w === '1'), plus: w => plus(w === '1'), deco: id => deco(+id[0], +id[1]), poop: () => poop, grub: () => grub,
};
function sprite(kind, id, k) {
  if (k !== keptK) { kept.clear(); keptK = k; }
  const key = kind + ':' + id;
  let s = kept.get(key);
  if (!s) kept.set(key, (s = make(k, FN[kind](id))));
  return s;
}
function man(o, k) {
  if (k !== keptK) { kept.clear(); keptK = k; }
  const key = `man:${o.shirt}${o.hair}${o.band}${o.pose || 0}`;
  let s = kept.get(key);
  if (!s) kept.set(key, (s = make(k, g => person(g, o))));
  return s;
}
// a speech bubble with a picture or a short text in it, pointing at 0,0
function bubble(id, k, paint, w = 30) {
  if (k !== keptK) { kept.clear(); keptK = k; }
  const key = 'bub:' + id;
  let s = kept.get(key);
  if (!s) kept.set(key, (s = make(k, g => { rr(g, -w / 2 - 1.5, -39.5, w + 3, 33, 16, '#d9a866'); poly(g, '#d9a866', [-6, -9], [6, -9], [0, 1.5]); rr(g, -w / 2, -38, w, 30, 15, '#fffdf4'); poly(g, '#fffdf4', [-4.4, -9.5], [4.4, -9.5], [0, -1.5]); g.translate(0, -23); paint(g); })));
  return s;
}
const drop = g => { path(g, 'M0 -10Q8 0 7 4A7 7 0 0 1 -7 4Q-8 0 0 -10Z', '#4fb3ea'); ell(g, -2.6, 3, 1.8, 2.8, 'rgba(255,255,255,.7)', 0.3); };
const heart = g => path(g, 'M0 9C-14 -1 -9 -11 -3 -9Q0 -8 0 -5Q0 -8 3 -9C9 -11 14 -1 0 9Z', '#f0566e');
// an icon for the DOM: a data URL, painted once
const urls = {};
const SIZE = { treebare: 0.62, lemon: 0.62, palmbare: 0.7, corn: 0.74, sun: 0.72, wheat: 0.95, apple: 0.62, orange: 0.62, banana: 0.7, eggplant: 0.95, hen: 1.25, duck: 1.3, rabbit: 1.05, goose: 0.95, dog: 1.05, cow: 0.86, buffalo: 0.72, horse: 0.72, hive: 0.86, goat: 0.88, pig: 1, sheep: 1 };
function icon(id) {
  if (urls[id]) return urls[id];
  const c = mk(112, 112), g = c.getContext('2d');
  g.scale(2, 2);
  if (I[id]) { g.translate(28, 28); g.scale(2, 2); I[id](g); }
  else if (id === 'shovel') { g.translate(28, 28); g.scale(1.45, 1.45); shovel(g); }
  else if (id === 'drop' || id === 'heart') { g.translate(28, 28); g.scale(2, 2); (id === 'drop' ? drop : heart)(g); }
  else { const z = SIZE[id] || 1.35; g.translate(28, 49); g.scale(z, z); (C[id] || A[id] || (id === 'grub' ? grub : poop))(g); }
  return (urls[id] = c.toDataURL());
}
const api = { ROOFS, box, win, face, sh, leaf, tree, person, C, B: A, OX, OY, P, SW, SH, SX, SY, FENCE, BED, mk, scene, barn, fence, sprite, man, bubble, icon, I, drop, heart, ell, rr, poly, path };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
else root.FMArt = api;
})(typeof window === 'undefined' ? globalThis : window);
