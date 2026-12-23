// Gallery studies. Profile pairs are depth from lip and radius, both in % of height.
// Mouth and foot ratios for documented examples follow the museum measurements.
// Intermediate radii, decoration and sculptural details are illustrative.
const galleryModels=(()=>{
const records=Object.fromEntries(Object.entries({
  1:[227122,'汝窑天青釉圆洗'],3:[226733,'哥窑青釉鱼耳炉'],7:[226760,'定窑白釉孩儿枕'],
  8:[226838,'德化窑白釉观音坐像'],9:[226960,'景德镇窑青白釉刻花注壶、温碗'],
  12:[226751,'郎窑红釉观音瓶'],13:[227635,'鲜红釉盘（宣德）'],18:[227989,'仿钧窑变釉石榴尊'],
  21:[227706,'蛋黄釉盘'],23:[227048,'粉彩九桃瓶'],25:[227350,'广彩花鸟纹盘'],
  29:[227103,'巩义窑绞胎枕'],35:[227050,'天蓝地开光镂空粉彩转心瓶'],36:[226759,'各种釉彩大瓶']
}).map(([k,v])=>['extra-'+k,v]));
const contours={
  1:[[0,197],[4,197],[32,190],[65,172],[81,154],[85,136],[100,135]],
  2:[[0,81],[3,82],[7,81],[10,74],[36,71],[68,63],[90,52],[94,50],[100,50]],
  3:[[0,65.6],[4,65],[22,62],[39,67],[61,75],[73,73],[88,55],[91,52],[100,53.3]],
  4:[[0,235],[6,235],[19,226],[43,213],[68,187],[81,156],[85,131],[100,130]],
  5:[[0,105],[4,105],[30,92],[68,67],[83,49],[91,36],[100,36]],
  9:[[0,8.15],[2,9],[4,8],[19,8],[23,10],[30,23],[44,29],[65,28],[89,20],[95,20],[100,21]],
  10:[[0,15],[1,15.4],[5,12],[14,9.4],[28,9],[33,11],[38,16],[45,17.6],[68,15],[87,11],[91,11],[99,14],[100,14]],
  11:[[0,264],[4,264],[13,210],[17,198],[58,175],[79,138],[84,119],[100,119]],
  12:[[0,14],[1,14],[5,12],[18,11.4],[23,13],[27,20],[33,23],[47,22],[68,15],[82,12.8],[91,13],[99,15.8],[100,15.8]],
  13:[[0,238],[4,237],[28,222],[65,194],[78,174],[84,149],[100,149]],
  14:[[0,13],[1,13],[7,9],[21,7.6],[34,9],[48,15],[60,16],[81,12],[97,7],[100,7]],
  15:[[0,10],[2,10.2],[34,10.4],[39,11.5],[46,23],[55,30],[68,33],[82,30],[94,22],[99,14],[100,14]],
  16:[[0,14],[1,14],[4,10],[15,10],[19,11],[23,19],[25,20],[33,19.8],[88,18],[96,16],[100,16]],
  17:[[0,10],[1,10],[46,10.5],[51,12],[58,24],[67,39],[76,42],[86,40],[96,28],[100,28]],
  18:[[0,27.6],[3,27.6],[6,19],[11,17],[25,17],[31,20],[40,32],[55,38],[74,34],[92,24],[100,23.7]],
  19:[[0,112],[4,112],[16,108],[48,87],[77,57],[91,34],[100,34]],
  20:[[0,10],[3,10],[5,7],[10,7],[15,18],[21,24],[31,25],[53,21],[81,14],[92,14],[100,15]],
  21:[[0,237.5],[4,237],[26,218],[50,201],[70,177],[83,145],[100,143]],
  22:[[0,102],[5,101],[23,94],[63,78],[82,60],[89,49],[100,49]],
  23:[[0,17.15],[2,17],[18,12],[34,11],[40,13],[46,21],[54,31],[66,36],[77,35],[90,27],[97,16],[100,15.8]],
  24:[[0,114],[4,114],[23,107],[48,93],[74,73],[90,45],[100,45]],
  25:[[0,307],[6,306],[22,270],[54,240],[78,211],[83,183],[100,183]],
  27:[[0,121],[3,121],[14,116],[42,97],[79,64],[90,45],[100,44]],
  28:[[0,126],[2,126],[25,120],[55,104],[77,81],[92,42],[100,41]],
  30:[[0,3],[3,8],[7,9],[12,6],[16,17],[26,34],[39,44],[42,48],[45,48],[47,44],[50,47],[61,49],[78,43],[87,30],[92,26],[100,32]],
  33:[[0,4],[2,10],[7,12],[10,11],[12,14],[15,14],[17,12],[23,12],[28,20],[39,32],[53,35],[77,31],[91,20],[96,16],[100,17]],
  34:[[0,13],[2,13],[8,11],[23,10],[29,12],[37,22],[44,26],[55,27],[74,23],[91,16],[97,16],[100,17]],
  35:[[0,21.23],[1,21.2],[3,17],[7,14.6],[15,13.3],[32,13.4],[34,15.5],[36,15],[39,22],[42,25],[49,27.5],[61,28],[71,26],[82,21.5],[84,22],[89,19],[92,16.7],[98,19.2],[100,19.2]],
  36:[[0,15.85],[1.2,16.1],[3,15],[6,11.4],[8,11],[10,12],[11,10.2],[28,10.2],[31,12],[32,11.8],[38,15],[41,17],[46,22],[50,24],[60,24.8],[74,24.5],[80,23],[84,18],[91,15],[96,18],[99,19.1],[100,19.1]]
};
const colors={1:[156,191,201],3:[202,197,173],12:[161,19,30],13:[165,55,48],15:[33,62,126],17:[116,114,62],18:[142,35,39],20:[17,151,135],21:[250,202,65],35:[126,164,214],36:[123,195,181]};
function shape(item,detail){
  const id=Number(item.id.slice(6)), sculpture=!contours[id];
  const profile=contours[id]||[[0,25],[100,25]];
  const bowl=profile[0][1]>60,wall=id===28?.65:bowl?3.1:id===10?.9:1.25;
  // Keep the cavity above the foot and give shallow forms a nearly level well.
  const floor=bowl?80:92;
  const inner=profile.filter(([d])=>d<floor-3).map(([d,r])=>[d||wall*.42,r-wall]);
  inner.push([floor,Math.min(inner.at(-1)[1]-wall,profile.at(-1)[1]*.91)],[floor+.6,0]);
  return {id,gallery:true,record:records[item.id],era:detail.era,title:item.name,caption:item.intro,
    pitch:sculpture?.12:bowl?(profile[0][1]>140?.59:.39):.095,
    base:colors[id]||detail.color,gloss:detail.gloss,wall,occlusion:bowl?.11:.32,profile,inner,
    wide:!!detail.wide,flower:id===4||id===2,paintInside:bowl,sculpture,
    ornament:[3,9,10,35,36].includes(id),handles:id===30};
}
function attach(p,sweep,buffer){
  const scale=2/Math.max(100,...p.profile.map(([,r])=>r*2));
  function tube(path,side=1,gold=false,hollow=false){
    const start=buffer().length;
    sweep(path.map(([r,d,w])=>[side*r*scale,(50-d)*scale,w*scale]),hollow);
    if(gold)for(let i=start;i<buffer().length;i+=10)buffer()[i+8]=3.5;
  }
  if(p.id===9){
    tube([[24,55,6],[32,47,5],[37,32,4],[45,21,3],[54,18,2.8]],-1,false,true);
    tube([[7,10,2.5],[17,4,2.4],[26,6,2.5],[30,13,2.4],[28,29,2.3],[25,42,2.7]]);
  }else for(const side of [-1,1]){
    if(p.id===3)tube([[61,17,4],[71,23,5],[81,40,6],[80,53,4],[72,61,4],[80,69,5],[84,74,1]],side);
    if(p.id===10)tube([[9,16,2],[14,17,2.5],[16,22,1.6],[15,29,1],[13,32,.65],[12,30,.4]],side);
    if(p.id>=35){
      const r=p.id===35?13.4:10.3;
      tube([[r-.5,12,1],[r+2,9,1],[r+4.6,11,1],[r+3.3,14,.8],[r+1.8,13,.45]],side,true);
      tube([[r,15,1],[r+4,15,1],[r+6,20,1.3],[r+4.2,24,1.2],[r+1.8,22,1],[r+3,19,.55]],side,true);
      tube([[r,27,1],[r+2,28,.8],[r+4,24,1]],side,true);
    }
  }
}
// Original painted studies. Texture coordinates cover one complete revolution.
function paint(p){
  const c=document.createElement('canvas'),g=c.getContext('2d'),id=p.id;
  c.width=c.height=[10,23,25,34,35,36].includes(id)?1024:512;
  g.scale(c.width/1024,c.height/1024);
  let seed=id;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const blue='#214784',gold='#d7a959',white='#f5f0dc',red='#bd4f50',jade='#247b65',ink='#52473b';
  function band(y,h,col){g.fillStyle=col;g.fillRect(0,y,1024,h)}
  function oval(x,y,w,h,color,angle=0,line=null,lw=2){
    g.beginPath();g.ellipse(x,y,w,h,angle,0,Math.PI*2);
    if(color){g.fillStyle=color;g.fill()}
    if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}
  }
  function line(points,col,w=2){
    g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
    g.lineCap='round';g.lineWidth=w;g.strokeStyle=col;g.stroke();
  }
  function flower(x,y,r,color,edge,heart=gold){
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4;
      oval(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.51,r*.28,color,a,edge,1.6);
    }
    oval(x,y,r*.23,r*.23,heart,0,edge,1);
  }
  function scroll(y,h,n,col,light){
    const w=1024/n;
    for(let i=0;i<n;i++){
      g.save();g.translate((i+.5)*w,y);g.scale(w/100,h/100);
      g.strokeStyle=col;g.lineWidth=3.5;g.beginPath();
      g.moveTo(-50,0);g.bezierCurveTo(-12,-80,12,80,50,0);
      g.moveTo(-46,-6);g.bezierCurveTo(-29,-60,28,-42,6,-14);g.bezierCurveTo(-8,0,-25,-26,-4,-25);
      g.moveTo(46,6);g.bezierCurveTo(29,60,-28,42,-6,14);g.bezierCurveTo(8,0,25,26,4,25);g.stroke();
      oval(-35,4,11,4,col,-.9);oval(35,-4,11,4,col,-.9);flower(0,0,10,col,col,light);g.restore();
    }
  }
  function landscape(x,y,w,h,mono=false){
    g.save();g.translate(x,y);g.scale(w/200,h/200);
    for(let j=0;j<3;j++){
      const pts=[[0,185]];
      for(let k=0;k<=40;k++)pts.push([k*5,68+36*j+22*Math.sin(k/6+j*4)+13*Math.cos(k/3+j)+rand()*7]);
      pts.push([200,185]);g.fillStyle=(mono?['#b9b8ac','#939689','#67716a']:['#95b9bf','#769899','#567e67'])[j];
      line(pts,mono?ink:'#3b6759',1);g.fill();
    }
    for(let j=0;j<9;j++){
      const a=rand()*168+16,b=rand()*50+111;line([[a,b],[a+2,b-47]],ink,2);
      for(let k=0;k<6;k++)oval(a+rand()*16-8,b-47+rand()*23,7,4,mono?'#353e38':'#305546');
    }
    g.fillStyle=white;g.fillRect(100,116,33,21);line([[94,116],[116,103],[139,116],[94,116]],mono?ink:red,5);
    line([[114,137],[114,126]],ink,6);oval(151,32,11,11,mono?'#928d82':red);g.restore();
  }
  band(0,1024,'rgb('+p.base.join(',')+')');
  if([1,3,4].includes(id)){
    // Staggered, irregular cells with shared corners.
    const n=id===3?45:31,m=id===3?18:9;
    const grid=Array.from({length:m+2},(_,j)=>Array.from({length:n+2},(_,i)=>[(i-.5+rand()*.55)*1024/n,(j-.65+rand()*.65)*1024/m]));
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      line([grid[j][i+1],grid[j][i],grid[j+1][i]],id===3?'#67442590':'#4c695d49',id===3?1.7:1.2);
    }
    if(id===3)band(0,16,'#967c54');
  }
  if([2,14,16,17,18,19,31].includes(id)){
    const [count,size,dye]=({2:[18,130,'#872a6f'],14:[290,17,'#728154'],16:[8500,5,'#dce8f1'],17:[17000,3,'#eec75c'],18:[160,22,'#453e82'],19:[308,25,'#e79538'],31:[2400,4,'#b2671a']})[id];
    for(let i=0;i<count;i++){
      const r=rand()*size+1;
      g.globalAlpha=.14+rand()*.53;
      oval(1024*rand(),1024*rand(),r,id===18?r*10:r*(.5+rand()),i%4?dye:'#ffffff',id===18?.03:rand()*3);
    }
    g.globalAlpha=1;
  }
  if([12,13,18].includes(id)){
    const wash=g.createLinearGradient(0,0,0,1024);
    wash.addColorStop(0,'#fffce6');wash.addColorStop(id===12?.10:.023,'#ffffdc00');
    wash.addColorStop(.72,'#55031812');wash.addColorStop(.985,'#34021977');wash.addColorStop(1,white);
    band(0,1024,wash);
  }
  if([5,9,22].includes(id)){
    const edge=id===5?'#52754c':id===9?'#85aeb3':'#dcd6c9';
    for(const y of [270,690])scroll(y,440,7,edge,white);
    for(let i=0;i<6;i++)flower((i+.5)*1024/6,470,69,'#ffffff29',edge,white);
  }
  if(id===10||id===11||id===25){
    const tone=id===25?jade:blue;
    for(const y of [12,49,293,321,787,818,956,980])band(y,7,tone);
    scroll(172,245,id===10?6:14,tone,white);
    for(let i=0;i<12;i++){
      const x=i*1024/12;line([[x,330],[x,782]],tone,4);
      oval(x+42,546,36,194,null,0,id===25?gold:blue,3);
      flower(x+42,553,29,id===25?red:blue,tone,white);
      for(const d of [-1,1])oval(x+42,550+100*d,12,54,tone,d*.23);
    }
    scroll(895,140,12,tone,gold);
    if(id===10){band(355,393,'#ecede5');scroll(550,378,4,blue,white);scroll(714,76,20,blue,white)}
  }
  if(id===23){
    for(let i=0;i<3;i++){
      const x=165+i*342;
      const branch=[[x-80,930],[x+81,720],[x-18,494],[x+68,183]];
      line(branch,ink,9);line(branch,'#967659',4);
      for(let j=0;j<24;j++){
        const y=225+rand()*618,dx=rand()*200-100;
        line([[x+35,y+40],[x+dx,y]],'#64472c',2);
        oval(x+dx,y,32,9,j%2?jade:'#8da655',rand()*2-1.6,ink,1);
        if(j%3===0)flower(x+dx,y-19,11,'#f1cfcb',red);
      }
      for(const [dx,y] of [[-58,584],[50,640],[-6,770]]){
        const col=g.createLinearGradient(0,y-64,0,y+75);
        col.addColorStop(0,'#ce476c');col.addColorStop(.6,'#f5c7ac');col.addColorStop(1,'#e0d888');
        oval(x+dx,y,41,65,col,.16,'#be695e');oval(x+dx-13,y-12,4,26,'#ffefdf99',.24);
      }
    }
  }
  if([24,26,33].includes(id)){
    if(id===26)landscape(0,0,1024,1024,true);
    else{for(let i=0;i<3;i++)landscape((i+.02)*1024/3,234,326,648);band(190,9,gold);band(855,9,gold)}
    if(id===33){band(0,109,'#9d2b33');band(109,32,gold)}
  }
  if(id===27||id===30){
    const edge=id===27?blue:'#644228';
    for(const y of [27,168,792,932])band(y,7,edge);
    for(const y of [95,860])scroll(y,132,16,edge,white);
    for(let j=0;j<5;j++)for(let i=0;i<32;i++){
      oval(32*i+8+(j%2)*16,238+120*j,8,34,id===27?'#c6dfd9':'#624225',.18,edge);
    }
  }
  if(id===29)for(let j=0;j<100;j++){
    const pts=[];for(let x=0;x<=1024;x+=6)pts.push([x,j*12-70+39*Math.sin(x/55+j*.2)+18*Math.sin(x/24+j*.06)]);
    line(pts,j%3?'#643a24':'#e2b971',4);
  }
  if(id===6){for(let i=0;i<4;i++)scroll(128+i*256,222,6,'#3e3027',white)}
  if(id===34){
    band(0,1024,'#486342');
    for(let j=0;j<20;j++)for(let i=0;i<17;i++)flower(i*64+(j%2)*32,j*55,31+rand()*22,[white,'#e79cb1',red,'#baa2d9',gold,'#80b4d3'][Math.floor(rand()*6)],ink);
  }
  if(id===35){
    for(const y of [11,344,368,840,936,993])band(y,12,gold);
    for(const [y,h,n] of [[93,144,5],[255,179,5],[442,132,13],[575,157,16],[717,140,16],[806,75,16],[890,76,14],[962,63,10]])scroll(y,h,n,blue,white);
    for(let i=0;i<=4;i++){
      const x=i*256;
      g.save();g.beginPath();g.roundRect(x-64,494,128,264,42);g.clip();
      band(484,290,white);landscape(x-60,514,120,230);
      for(const d of [-1,1]){
        g.fillStyle=red;g.fillRect(x+d*31-4,505,8,240);
        line([[x+d*51,523],[x+d*51,720]],gold,10);
      }
      for(const y of [531,716])line([[x-63,y],[x+63,y]],red,9);
      flower(x,544,14,'#df8c97',gold);g.restore();
      g.beginPath();g.roundRect(x-64,494,128,264,42);g.strokeStyle=blue;g.lineWidth=14;g.stroke();g.strokeStyle=gold;g.lineWidth=7;g.stroke();
    }
  }
  if(id===36){
    const bands=[0,42,79,105,288,316,346,408,463,508,829,862,899,947,988,1024];
    const fills=[red,jade,gold,white,jade,gold,'#8f2249',white,'#b3c8bb','#1e3465','#a3af9f',blue,'#89bbb2',white,ink];
    fills.forEach((col,j)=>{
      const a=bands[j],b=bands[j+1];band(a,b-a,col);band(a,5,gold);
      if([0,1,3,7,8,11,12].includes(j))scroll((a+b)/2,b-a-4,j===3?6:15,col===white?blue:gold,white);
    });
    for(let i=0;i<12;i++){
      const x=(i+.5)*1024/12;
      g.save();g.beginPath();g.roundRect(x-37,523,74,288,27);g.clip();
      band(520,300,i%2?white:'#eac5c2');
      if(i%2)landscape(x-37,544,74,260);
      else for(let j=0;j<5;j++)flower(x,567+j*51,23,j%2?red:jade,ink);
      g.restore();g.beginPath();g.roundRect(x-37,523,74,288,27);g.lineWidth=5;g.strokeStyle=gold;g.stroke();
    }
  }
  return c;
}
// Closed forms use separate meshes instead of the hollow vessel profile.
function sculpt(p){
  const verts=[],idx=[],rings=[];
  let extent=0;
  function part(x,y,z,a,b,c,rotate=0,power=1,paint=false,kind=0){
    const rows=24,cols=48,start=verts.length/10,C=Math.cos(rotate),S=Math.sin(rotate);
    // Fractional powers amplify trig roundoff at the poles and seam.
    const signed=v=>Math.abs(v)<1e-12?0:Math.sign(v)*Math.pow(Math.abs(v),power);
    for(let j=0;j<=rows;j++){
      const t=Math.PI*j/rows;
      for(let i=0;i<=cols;i++){
        const angle=Math.PI*2*(i/cols-.5),xx=signed(Math.sin(t)*Math.sin(angle)),yy=signed(Math.cos(t)),zz=signed(Math.sin(t)*Math.cos(angle));
        const wave=p.id===31&&paint?1+.06*Math.cos(angle*10):1;
        const X=xx*a*wave,Y=yy*b,Z=zz*c*wave;
        const px=x+X*C-Y*S,py=y+X*S+Y*C,pz=z+Z;
        const norm=(v,r)=>Math.sign(v)*Math.abs(v)**(2/power-1)/r;
        const nx=norm(xx,a),ny=norm(yy,b),nz=norm(zz,c),l=Math.hypot(nx,ny,nz)||1;
        const radius=Math.hypot(px,pz);
        extent=Math.max(extent,radius);
        if(i%4===0)rings.push([radius,py]);
        const n=verts.length/10;
        verts.push(px,py,pz,(nx*C-ny*S)/l,(nx*S+ny*C)/l,nz/l,
          p.id===26?(xx+1)/2:i/cols,p.id===26?(1-yy)/2:Math.min(1,Math.max(0,.5-py/2)),paint?1:kind,0);
        if(i&&j)idx.push(n-cols-2,n-1,n-cols-1,n-cols-1,n-1,n);
      }
    }
  }
  const id=p.id;
  if(id===26)part(0,0,0,.99,.67,.035,0,.18,true);
  if(id===29)part(0,0,0,.89,.57,.626,0,.22,true);
  if(id===31){
    part(0,-.06,0,.87,.72,.87,0,1,true);
    part(.035,.71,0,.08,.17,.07,-.45,1,false,3.5);
  }
  if(id===6||id===7){
    part(0,-.29,0,.84,.175,.45,0,.36,id===6);
    part(.04,.05,0,.65,.18,.31,0,.82,id===6);
    part(-.67,.245,0,.25,.25,.26,-.36);
    part(-.52,.035,.24,.29,.095,.11,-.13);
    part(-.53,.045,-.24,.27,.09,.12);
    for(const side of [-1,1]){
      part(.57,.085,side*.15,.22,.135,.14,.23);
      part(.75,.21,side*.15,.085,.165,.09,.76);
      part(-.68+.095*side,.245,.236,.033,.009,.013,-.27);
    }
    part(-.63,.19,.254,.028,.04,.023);
    part(-.64,.14,.24,.038,.012,.018,-.27);
    part(-.85,.19,.158,.052,.065,.058);
  }
  if(id===8||id===32){
    const guan=id===8;
    part(0,-.88,0,.51,.115,.41,0,.6);
    part(0,-.59,0,.47,.32,.39);
    part(0,-.15,-.04,.29,.59,.24,0,.79);
    part(0,.51,0,.184,.241,.187);
    part(0,.745,-.012,guan?.163:.194,guan?.18:.09,.176,0,.79);
    if(guan){
      part(0,.85,.02,.088,.126,.091);
      part(0,.72,.153,.069,.099,.027);
    }else part(0,.301,.13,.118,.15,.058);
    for(const side of [-1,1]){
      part(side*.17,.486,0,.034,.078,.048);
      part(side*.064,.519,.172,.037,.009,.01,side*.08);
      part(side*.256,-.044,0,.127,.364,.196,side*.26);
      part(side*.176,-.258,.216,.248,.114,.128,side*-.42);
      part(side*.055,-.18,.305,.084,.051,.064);
      part(side*.215,-.532,.206,.24,.21,.209,side*.19);
      if(guan)part(side*.181,.399,-.091,.062,.347,.154,side*.19);
    }
    part(0,.47,.186,.021,.047,.022);
    part(0,.408,.165,.041,.011,.018);
    for(let j=0;j<4;j++)part(0,-.34-j*.09,.198,.24+j*.049,.09,.127,0,.85);
  }
  if(verts.length/10>65535)throw Error('Gallery mesh exceeds WebGL1 index range');
  return {vertices:new Float32Array(verts),indices:new Uint16Array(idx),rings,width:2*extent};
}
// Render a small orthographic projection of the same geometry for the fallback.
function preview(p,texture){
  const c=document.createElement('canvas');c.width=c.height=256;
  const g=c.getContext('2d');
  if(p.sculpture){
    const {vertices:v,indices:ix}=sculpt(p);
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(let i=0;i<v.length;i+=10){minX=Math.min(minX,v[i]);maxX=Math.max(maxX,v[i]);minY=Math.min(minY,v[i+1]);maxY=Math.max(maxY,v[i+1]);}
    const scale=Math.min(220/Math.max(1,maxX-minX),220/Math.max(1,maxY-minY));
    const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2;
    const tris=[];
    for(let i=0;i<ix.length;i+=3){
      const a=ix[i]*10,b=ix[i+1]*10,d=ix[i+2]*10;
      if(v[a+5]+v[b+5]+v[d+5]>0)tris.push([a,b,d,v[a+2]+v[b+2]+v[d+2]]);
    }
    for(const [a,b,d] of tris.sort((a,b)=>a[3]-b[3])){
      const f=.79+.2*v[a+5]+.13*v[a+4]-.08*v[a+3];
      g.beginPath();for(const n of [a,b,d])g.lineTo(128+scale*(v[n]-centerX),128-scale*(v[n+1]-centerY));g.closePath();
      g.strokeStyle=g.fillStyle='rgb('+p.base.map(n=>Math.round(n*f)).join(',')+')';g.lineWidth=1;g.stroke();g.fill();
    }
  }else{
    const top=p.profile[0][0],bottom=p.profile.at(-1)[0],span=Math.max(1,bottom-top);
    const maxRadius=Math.max(...p.profile.map(q=>q[1]));
    const scale=Math.min(220/span,220/Math.max(1,2*maxRadius)),h=Math.round(scale*span),y0=(256-h)>>1;
    for(let y=0;y<h;y++){
      const depth=top+y/scale;
      let i=p.profile.findIndex(([profileDepth])=>profileDepth>depth);
      if(i<1)i=p.profile.length-1;
      const [d0,r0]=p.profile[i-1],[d1,r1]=p.profile[i];
      const r=scale*(r0+(r1-r0)*(depth-d0)/Math.max(1,d1-d0));
      g.drawImage(texture,texture.width*.25,texture.height*y/h,texture.width*.5,texture.height/h,128-r,y0+y,2*r,1);
    }
    const grad=g.createLinearGradient(22,0,234,0);
    grad.addColorStop(0,'#1f202955');grad.addColorStop(.4,'#ffffff21');grad.addColorStop(1,'#23190769');
    g.globalCompositeOperation='source-atop';g.fillStyle=grad;g.fillRect(0,0,256,256);
  }
  return c.toDataURL();
}
return {records,shape,paint,attach,sculpt,preview};
})();
