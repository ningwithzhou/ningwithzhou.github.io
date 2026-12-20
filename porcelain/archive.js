(() => {
  // Each row is a printed volume, in the same order as the cover and spine artwork.
  const reels = [
    [1, "Ivory White", "Ding", "白瓷"],
    [6, "Sky After Rain", "Ru", "汝窑"],
    [7, "Purple Clouds", "Jun", "钧窑"],
    [9, "Imperial Glaze", "Guan", "官窑"],
    [0, "Longquan Celadon", "Longquan", "青瓷"],
    [2, "Blue & White", "Jingdezhen", "青花"],
    [3, "Copper Red", "Youlihong", "釉里红"],
    [4, "The Chicken Cup", "Doucai", "斗彩"],
    [5, "Five Colours", "Wucai", "五彩"],
    [17, "Oxblood", "Langyaohong", "郎红"],
    [20, "Deep Cobalt", "Jilan", "霁蓝"],
    [28, "Nine Peaches", "Fencai", "粉彩"],
    [8, "Crackled Glaze", "Ge", "哥窑"],
    [10, "Carved Peony", "Yaozhou", "耀州窑"],
    [11, "Black on Ivory", "Cizhou", "磁州窑"],
    [12, "Sleeping Child", "Ding", "定窑"],
    [13, "Blanc de Chine", "Dehua", "德化"],
    [14, "Misty Blue", "Qingbai", "影青"],
    [15, "David Vases", "Yuan Qinghua", "元青花"],
    [16, "Kraak Ware", "Kelake", "克拉克瓷"],
    [18, "Ruby Red", "Jihong", "祭红"],
    [19, "Peach Bloom", "Jiangdouhong", "豇豆红"],
    [21, "Powder Blue", "Salan", "洒蓝"],
    [22, "Tea Dust", "Chayemo", "茶叶末"],
    [23, "Flambé Glaze", "Yaobian", "窑变"],
    [24, "Tortoise Shell", "Daimao", "玳瑁釉"],
    [25, "Peacock Green", "Kongquelü", "孔雀绿"],
    [26, "Imperial Yellow", "Huangyou", "黄釉"],
    [27, "Sweet White", "Tianbai", "甜白"],
    [29, "Painted Enamel", "Falangcai", "珐琅彩"],
    [30, "Canton Rose", "Guangcai", "广彩"],
    [31, "Ink Landscape", "Mocai", "墨彩"],
    [32, "Rice Grain", "Linglong", "玲珑"],
    [33, "Eggshell Ware", "Botai", "薄胎"],
    [34, "Marbled Clay", "Jiaotai", "绞胎"],
    [35, "Openwork Censer", "Loudiao", "镂雕"],
    [36, "Lifelike Fruit", "Xiangsheng", "象生瓷"],
    [37, "Porcelain Figure", "Cisu", "瓷塑"],
    [38, "Snuff Bottle", "Biyanhu", "鼻烟壶"],
    [39, "Thousand Flowers", "Baihua", "百花"],
    [40, "Revolving Vase", "Zhuanxin", "转心瓶"],
    [41, "Many Glazes", "Cimu", "瓷母"]
  ].map(([index,title,latin,kind])=>{
    const model=models[index];
    const name=[null,null,'青花缠枝莲纹罐','釉里红松竹梅纹玉壶春瓶','斗彩鸡缸杯','五彩荷塘鸳鸯纹蒜头瓶'][index] || model.title;
    const era=model.era.replace(/类型$/,'');
    return {index,title,latin,name,era,kind};
  });
  const root=$('archive'), shelf=$('reel-shelf'), stage=$('reel-stage'), play=$('reel-play');
  const sheet=$('reel-sheet'), ruler=$('reel-time'), pointer=$('reel-pointer');
  const menu=$('reel-menu'), links=$('reel-links');
  const N=reels.length, P=1400, mod=(x,n)=>((x%n)+n)%n;
  const relative=(x,n)=>mod(x+n/2,n)-n/2, smooth=x=>x*x*(3-2*x);
  const ease='cubic-bezier(.2,.8,.2,1)', clipEase='cubic-bezier(.76,0,.18,1)';
  const tapes=Array.from({length:N},(_,v)=>{
    const el=document.createElement('div'), i=v;
    el.className='reel-tape';
    el.dataset.slot=v;
    el.innerHTML='<div class="reel-sp"></div><div class="reel-cv"></div>';
    const [sp,cv]=el.children;
    sp.style.backgroundPosition=i/(N-1)*100+'% 0';
    cv.style.backgroundPosition=i%6/5*100+'% '+Math.floor(i/6)/6*100+'%';
    stage.append(el);
    return {el,sp,cv,lift:0};
  });
  const number=i=>String(i+1).padStart(2,'0');
  const pickers=document.querySelectorAll('.reel-picker select');
  const counter=$('reel-number'),footer=root.querySelector('footer span');
  const dot=ruler.querySelector('i');
  ruler.setAttribute('aria-valuemax',N);
  reels.forEach((item,i)=>{
    const tick=document.createElement('b');
    tick.style.left=i/(N-1)*100+'%';
    ruler.append(tick);
    if(i===0||i===N-1||((i+1)%5===0 && i<N-3)){
      tick.className='major';
      const label=document.createElement('span');
      if(i && i<N-1 && (i+1)%10)label.className='minor-label';
      label.textContent=number(i);
      label.style.left=tick.style.left;
      ruler.append(label);
    }
    for(const select of pickers)select.add(new Option(number(i)+'　'+item.name,i));
  });
  for(const select of pickers)select.onchange=()=>{
    seek(Number(select.value));
    toggleMenu(false);
    play.focus({preventScroll:true});
  };
  let s=5,target=s,active=-1,drag=null,wheelTimer,scrub=null;
  let H,ws,d,gap,U,XS,W,cy,frameId,last=0,hover=-1,rx=0,ry=0,mx,my,cx,cyPointer;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  function wake(){ if(!frameId) frameId=requestAnimationFrame(frame) }
  function measure(){
    if(!root.offsetWidth)return;
    W=root.offsetWidth; H=shelf.offsetHeight-100; cy=shelf.offsetTop;
    ws=H*142/840; d=H*474/900; gap=H*.035; U=H*(W<768?1.05:1.3);
    XS=[0];
    for(let u=2;u<3*U;u+=2) XS.push(XS.at(-1)+2/(1+(u/U)**1.6));
    wake();
  }
  function caption(i,dir){
    const item=reels[i];
    const labels=[item.title,item.latin+'　/　'+item.name,item.era+'　—　'+item.kind];
    root.querySelectorAll('.reel-mask').forEach((mask,j)=>{
      const line=document.createElement('span');
      line.textContent=labels[j];
      const old=mask.lastElementChild;
      if(!old||reduce.matches){mask.replaceChildren(line);return}
      for(const child of mask.children){
        if(child===old)continue;
        child.remove();
      }
      old.setAttribute('aria-hidden','true');
      const opts={duration:650,easing:ease,fill:'both'};
      const start=getComputedStyle(old).transform;
      old.getAnimations().forEach(a=>a.cancel());
      old.animate([{transform:start},{transform:'translateY('+(-dir*105)+'%)'}],opts).onfinish=()=>old.remove();
      mask.append(line);
      line.animate([{transform:'translateY('+(dir*105)+'%)'},{transform:'translateY(0)'}],opts);
    });
    play.setAttribute('aria-label','打开'+item.name+'封面');
    ruler.setAttribute('aria-valuenow',i+1);
    ruler.setAttribute('aria-valuetext',item.era+' '+item.name);
    counter.textContent=footer.dataset.count=number(i)+' / '+N;
    for(const select of pickers)select.value=i;
    active=i;
  }
  function frame(now){
    frameId=0;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    let moving=false;
    function damp(a,b,k,eps=.001){
      if(reduce.matches||Math.abs(a-b)<eps)return b;
      moving=true;
      return a+(b-a)*(1-Math.exp(-k*dt));
    }
    const prev=s;
    s=damp(s,target,drag?18:5.2,.0002);
    if(Math.abs(s)>4*N&&!drag){
      const shift=Math.trunc(s/N)*N;
      s-=shift;target-=shift;
    }
    const i=mod(Math.round(s),N);
    if(i!==active)caption(i,Math.sign(s-prev)||1);
    const delta=Math.abs(target-s);
    const onCover=hover===i&&delta<.3&&!sheet.open&&!drag;
    const dx=(mx??W/2)-W/2,dy=(my??cy)-cy;
    rx=damp(rx,onCover&&!reduce.matches?-dy/(H*.5)*5:0,7);
    ry=damp(ry,reduce.matches?0:onCover?dx/(.55*d)*8:dx/W*4,7);
    // Integrate projected distance along the arc. Interpolation keeps movement subpixel smooth.
    tapes.forEach((t,v)=>{
      const r=relative(v-s,N), abs=Math.abs(r);
      const B=abs<1?(r+Math.sin(Math.PI*r)/Math.PI)/2:Math.sign(r)*.5;
      const u=r*(ws+gap)+(d-ws+1.4*gap)*B, a=Math.abs(u)/U;
      t.el.hidden=a>1.95;
      if(t.el.hidden){t.lift=0;return}
      const o=smooth(Math.max(0,1-abs)), k=1+a**1.6, sc=1/k;
      const j=Math.abs(u)/2, lo=Math.floor(j);
      const x=Math.sign(u)*(XS[lo]+(XS[lo+1]-XS[lo])*(j-lo))*k;
      const z=P*(1-k)+o*H*.1;
      t.lift=damp(t.lift,hover===v&&abs>.5&&!drag?1:0,12);
      const y=(H*.21*(1-sc)+o*H*.012-t.lift*H*.05)*k;
      const angle=Math.sign(u)*Math.min(1,a)*26*(1-o)+(ry-90)*o;
      t.el.style.transform='translate3d('+x+'px,'+y+'px,'+z+'px) rotateX('+rx*o+'deg) rotateY('+angle+'deg)';
      t.el.style.zIndex=Math.round(3000+z);
      t.sp.style.setProperty('--shade',Math.min(.6,o*.55+(1-sc)*.32));
      t.cv.style.setProperty('--shade',(1-o)*.82);
    });
    const position=Math.max(0,Math.min(N-1,i+s-Math.round(s)));
    dot.style.left=position/(N-1)*100+'%';
    play.style.transform='scale('+(sheet.open?0:smooth(Math.max(0,1-delta*3)))+')';
    if(mx!=null){
      cx=damp(cx,mx,16,.1);cyPointer=damp(cyPointer,my,16,.1);
      pointer.style.transform='translate3d('+cx+'px,'+cyPointer+'px,0)';
      pointer.className=onCover?'open':hover>=0?'spine':pointer.dataset.mode;
    }
    if(moving)wake();
  }
  function stopCursor(){
    document.body.classList.remove('reel-tracking');
    hover=-1;mx=my=null;wake();
  }
  function canBrowse(){
    return !cover.hidden&&!sheet.open&&current<0&&!entering&&$('craft-market').hidden&&$('workshop').hidden;
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||W<768||!canBrowse()||!e.target.closest('#archive,.reel-bar')){
      if(mx!=null)stopCursor();
      return;
    }
    if(mx==null){cx=e.clientX;cyPointer=e.clientY}
    mx=e.clientX;my=e.clientY;
    document.body.classList.add('reel-tracking');
    hover=Number(e.target.closest('.reel-tape')?.dataset.slot??-1);
    pointer.dataset.mode=e.target.closest('a,button,select,#reel-time')?'btn':'';
    wake();
  });
  document.addEventListener('pointerleave',stopCursor);
  window.addEventListener('blur',stopCursor);
  window.addEventListener('scroll',stopCursor,{passive:true});
  function jump(n){
    clearTimeout(wheelTimer);
    target=Math.round(n);hover=-1;wake();
  }
  function step(dir){jump(target+dir)}
  root.querySelectorAll('.reel-arrow').forEach((btn,j)=>btn.onclick=()=>step(j?1:-1));
  function seek(i){jump(s+relative(i-s,N))}
  function slide(e){
    if(scrub!==e.pointerId)return;
    const {left,width}=ruler.getBoundingClientRect();
    const i=Math.round(Math.max(0,Math.min(1,(e.clientX-left)/width))*(N-1));
    seek(i);
  }
  ruler.onpointerdown=e=>{
    if(!canBrowse()||!e.isPrimary||e.button!==0)return;
    scrub=e.pointerId;ruler.setPointerCapture(scrub);slide(e);
  };
  ruler.onpointermove=slide;
  ruler.onlostpointercapture=()=>{scrub=null};
  shelf.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||!canBrowse())return;
    clearTimeout(wheelTimer);
    drag={id:e.pointerId,x:e.clientX,start:target,slot:e.target.closest('.reel-tape')?.dataset.slot};
    shelf.setPointerCapture(e.pointerId);
  });
  shelf.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(Math.abs(dx)>5)drag.moved=true;
    if(drag.moved){target=drag.start-dx/(ws+gap);hover=-1;wake()}
  });
  function release(e){
    if(drag?.id!==e.pointerId)return;
    const {moved,slot}=drag;drag=null;
    if(moved||slot==null||e.type!=='pointerup'){jump(target);return}
    const r=relative(Number(slot)-s,N);
    if(Math.abs(r)<.5){jump(s);open()}else jump(s+r);
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])shelf.addEventListener(type,release);
  root.addEventListener('wheel',e=>{
    if(!canBrowse()||drag||e.ctrlKey||window.scrollY>3)return;
    e.preventDefault();
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    target+=delta*(e.deltaMode===1?16:e.deltaMode===2?H:1)*.5/(ws+gap);
    clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>jump(target),160);wake();
  },{passive:false});
  function toggleMenu(show){
    links.hidden=!show;
    menu.setAttribute('aria-expanded',String(show));
  }
  menu.onclick=()=>toggleMenu(links.hidden);
  $('reel-market').onclick=()=>$('market-open').click();
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)&&!e.target.closest('.reel-picker'))toggleMenu(false);
    if(!canBrowse())stopCursor();
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('select')||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||!canBrowse())return;
    if(e.key==='Escape'&&!links.hidden){toggleMenu(false);menu.focus();return}
    if(!links.hidden||root.getBoundingClientRect().bottom<innerHeight*.55)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
    }else if(e.key==='Enter'&&!e.target.closest('button,a,input,select,textarea')){
      e.preventDefault();open();
    }else if(e.target===ruler&&['Home','End'].includes(e.key)){
      e.preventDefault();jump(s+relative((e.key==='Home'?0:N-1)-s,N));
    }
  });
  const drops=[[150,330,0],[340,600,120],[250,120,220],[90,760,300],[400,250,360],[260,860,420],[230,470,180]].map(([x,y,delay])=>{
    const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
    circle.setAttribute('cx',x);circle.setAttribute('cy',y);
    sheet.querySelector('mask g').append(circle);
    return {circle,delay};
  });
  const poster=sheet.querySelector('image'), mask=poster.parentElement;
  let closing=false;
  function clip(){
    const rect=tapes[mod(Math.round(s),N)].cv.getBoundingClientRect();
    return 'inset('+rect.top+'px '+(innerWidth-rect.right)+'px '+(innerHeight-rect.bottom)+'px '+rect.left+'px round 3px)';
  }
  function open(){
    if(!canBrowse()||closing||active<0||Math.abs(target-s)>.5)return;
    jump(s);stopCursor();
    const item=reels[active];
    $('reel-no').textContent='Vol. '+String(active+1).padStart(2,'0')+'　/　'+item.latin+'　/　'+item.name;
    $('reel-title').textContent=item.title;
    $('reel-meta').textContent=item.era+'　/　'+item.kind;
    const record=porcelain[item.index];
    $('reel-story').textContent=item.index<6?record.pattern[0]:record.tagline;
    $('reel-credit').textContent='中国瓷色　·　'+item.name;
    poster.setAttribute('x',-(active%6)*474);poster.setAttribute('y',-Math.floor(active/6)*900);
    const start=clip();
    sheet.showModal();sheet.scrollTop=0;
    if(reduce.matches){mask.removeAttribute('mask');return}
    sheet.animate([{clipPath:start},{clipPath:'inset(0 round 0px)'}],{duration:1050,easing:clipEase});
    sheet.querySelectorAll('article>div>*').forEach((el,i)=>{
      el.animate([{transform:'translateY(110%)'},{transform:'translateY(0)'}],{duration:900,delay:620+i*75,easing:ease,fill:'both'});
    });
    mask.setAttribute('mask','url(#reel-bleed)');
    drops.forEach(({circle,delay},i)=>{
      const a=circle.animate([{r:'0px'},{r:'720px'}],{duration:1250,delay:520+delay,easing:'cubic-bezier(.215,.61,.355,1)',fill:'both'});
      if(i===5)a.onfinish=()=>mask.removeAttribute('mask');
    });
  }
  function finish(){
    sheet.getAnimations({subtree:true}).forEach(a=>a.cancel());
    sheet.close();closing=false;wake();play.focus({preventScroll:true});
  }
  function close(){
    if(closing)return;
    closing=true;
    if(reduce.matches){finish();return}
    const start=getComputedStyle(sheet).clipPath;
    sheet.animate([{clipPath:start==='none'?'inset(0 round 0px)':start},{clipPath:clip()}],{duration:850,easing:clipEase,fill:'both'}).onfinish=finish;
  }
  play.onclick=open;
  $('reel-close').onclick=close;
  sheet.oncancel=e=>{e.preventDefault();close()};
  $('reel-view').onclick=()=>{
    if(closing)return;
    finish();choosePorcelain(reels[active].index);
  };
  new ResizeObserver(measure).observe(root);
  window.addEventListener('resize',measure);
  measure();
})();
