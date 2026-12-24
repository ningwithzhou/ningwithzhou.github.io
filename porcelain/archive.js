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
  const representativeYears={
    0:1200,1:1050,2:1320,3:1390,4:1465,5:1590,6:1100,7:1150,8:1250,9:1200,10:1080,11:1250,
    12:1080,13:1650,14:1250,15:1350,16:1550,17:1700,18:1430,19:1700,20:1690,21:1750,22:1750,
    23:1750,24:1400,25:1600,26:1600,27:1415,28:1740,29:1750,30:1800,31:1780,32:1600,33:1800,
    34:900,35:1600,36:1750,37:1600,38:1800,39:1750,40:1750,41:1750
  };
  reels.forEach((item,slot)=>{item.artworkSlot=slot;item.year=representativeYears[item.index]||1500});
  reels.sort((a,b)=>a.year-b.year||a.index-b.index);
  const timelineStart=618,timelineEnd=1912;
  const timelinePosition=year=>Math.max(0,Math.min(1,(year-timelineStart)/(timelineEnd-timelineStart)));
  const timelineMarks=[
    {year:618,label:'唐 618'},
    {year:960,label:'宋 960'},
    {year:1271,label:'元 1271'},
    {year:1368,label:'明 1368'},
    {year:1644,label:'清 1644'},
    {year:1912,label:'近代 1912'}
  ];
  const root=$('archive'), shelf=$('reel-shelf'), stage=$('reel-stage'), play=$('reel-play');
  const ruler=$('reel-time'), pointer=$('reel-pointer');
  const visibleOpen=$('reel-open-visible');
  const menu=$('reel-menu'), links=$('reel-links');
  const N=reels.length, P=1400, mod=(x,n)=>((x%n)+n)%n;
  const relative=(x,n)=>mod(x+n/2,n)-n/2, smooth=x=>x*x*(3-2*x);
  const ease='cubic-bezier(.2,.8,.2,1)';
  const tapes=Array.from({length:N},(_,v)=>{
    const el=document.createElement('div'), i=v;
    el.className='reel-tape';
    el.dataset.slot=v;
    el.setAttribute('role','button');
    el.tabIndex=0;
    el.setAttribute('aria-label',`第 ${String(v+1).padStart(2,'0')} 卷，${reels[v].name}，按回车打开介绍`);
    el.innerHTML='<div class="reel-sp"></div><div class="reel-cv"></div>';
    const [sp,cv]=el.children;
    const artworkSlot=reels[i].artworkSlot;
    sp.style.backgroundPosition=artworkSlot/(N-1)*100+'% 0';
    cv.style.backgroundPosition=artworkSlot%6/5*100+'% '+Math.floor(artworkSlot/6)/6*100+'%';
    stage.append(el);
    return {el,sp,cv,lift:0};
  });
  const number=i=>String(i+1).padStart(2,'0');
  const pickers=document.querySelectorAll('.reel-picker select');
  const counter=$('reel-number'),footer=root.querySelector('footer span');
  const dot=ruler.querySelector('i');
  ruler.setAttribute('aria-valuemin',timelineStart);
  ruler.setAttribute('aria-valuemax',timelineEnd);
  reels.forEach((item)=>{
    const tick=document.createElement('b');
    tick.className='item-tick';
    tick.style.left=timelinePosition(item.year)*100+'%';
    tick.title=item.name+' · 约'+item.year+'年';
    ruler.append(tick);
  });
  timelineMarks.forEach((mark,index)=>{
    const tick=document.createElement('b');tick.className='major period-tick';
    tick.style.left=timelinePosition(mark.year)*100+'%';tick.title=mark.label;ruler.append(tick);
    const label=document.createElement('span');label.className='era-mark';label.textContent=mark.label;
    label.style.left=timelinePosition(mark.year)*100+'%';
    if(index===0)label.classList.add('at-start');
    if(index===timelineMarks.length-1)label.classList.add('at-end');
    ruler.append(label);
  });
  reels.forEach((item,i)=>{
    for(const select of pickers)select.add(new Option(number(i)+'　'+item.name,i));
  });
  for(const select of pickers)select.onchange=()=>{
    seek(Number(select.value));
    toggleMenu(false);
    play.focus({preventScroll:true});
  };
  let s=5,target=s,active=-1,drag=null,wheelTimer,scrub=null,pendingOpen=false;
  let H,ws,d,gap,U,XS,W,cy,frameId,last=0,hover=-1,rx=0,ry=0,mx,my,cx,cyPointer;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  function wake(){ if(!frameId) frameId=requestAnimationFrame(frame) }
  function measure(){
    if(!root.offsetWidth)return;
    W=root.offsetWidth; H=shelf.offsetHeight-100; cy=shelf.offsetTop;
    ws=0; d=H*474/900; gap=W*.84/(N-1); U=H*(W<768?1.05:1.3);
    wake();
  }
  function caption(i,dir){
    const item=reels[i];
    const context=item.era.replaceAll(item.kind,'').replace(/[　\s·—/]+$/,'').trim();
    const labels=[item.kind,item.latin+'　/　'+item.name,context];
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
    root.querySelector('.reel-caption h1').setAttribute('aria-label',item.name+'，按回车打开介绍');
    ruler.setAttribute('aria-valuenow',item.year);
    ruler.setAttribute('aria-valuetext',item.era+'，约'+item.year+'年，'+item.name);
    counter.textContent=footer.dataset.count=number(i)+' / '+N;
    for(const select of pickers)select.value=i;
    active=i;
    window.dispatchEvent(new CustomEvent('porcelain-reel-change',{detail:{index:reels[i].index,slot:i,item:reels[i]}}));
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
    if(pendingOpen&&!drag&&Math.abs(target-s)<.02){
      pendingOpen=false;
      open();
      return;
    }
    const delta=Math.abs(target-s);
      const onCover=hover===i&&delta<.3&&!drag;
    const dx=(mx??W/2)-W/2,dy=(my??cy)-cy;
    rx=damp(rx,onCover&&!reduce.matches?-dy/(H*.5)*5:0,7);
    ry=damp(ry,reduce.matches?0:onCover?dx/(.55*d)*8:dx/W*4,7);
    // Spread all cover faces as a hand of cards along a shallow fan.
    tapes.forEach((t,v)=>{
      const r=relative(v-s,N), abs=Math.abs(r);
      const f=Math.max(-1,Math.min(1,r/(N/2)));
      const o=smooth(Math.max(0,1-abs));
      const x=f*W*.42;
      t.el.hidden=false;
      t.lift=damp(t.lift,hover===v?1:0,12);
      const y=H*(.07+Math.pow(Math.abs(f),1.2)*.26)-o*H*.1-t.lift*H*.045;
      const angle=f*52+(o?ry*.05:0);
      const scale=1-Math.abs(f)*.1+o*.045;
      t.el.style.transform='translate3d('+x+'px,'+y+'px,'+(o*8)+'px) rotateZ('+angle+'deg) scale('+scale+')';
      t.el.style.zIndex=String(1000-Math.round(abs*10));
      t.el.setAttribute('aria-pressed',String(v===i));
      t.sp.style.setProperty('--shade','0');
      t.cv.style.setProperty('--shade',(1-o)*.38);
    });
    dot.style.left=timelinePosition(reels[i].year)*100+'%';
    play.style.transform='scale('+smooth(Math.max(0,1-delta*3))+')';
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
    return !cover.hidden&&current<0&&!entering;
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
  root.querySelector('.reel-caption').addEventListener('click',e=>{
    if(e.target.closest('.reel-arrow'))return;
    open();
  });
  root.querySelector('.reel-caption h1').addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}
  });
  function seek(i){jump(s+relative(i-s,N))}
  function slide(e){
    if(scrub!==e.pointerId)return;
    const {left,width}=ruler.getBoundingClientRect();
    const fraction=Math.max(0,Math.min(1,(e.clientX-left)/width));
    const year=timelineStart+fraction*(timelineEnd-timelineStart);
    let i=0;for(let n=1;n<N;n++)if(Math.abs(reels[n].year-year)<Math.abs(reels[i].year-year))i=n;
    seek(i);
  }
  ruler.onpointerdown=e=>{
    if(!canBrowse()||!e.isPrimary||e.button!==0)return;
    scrub=e.pointerId;ruler.setPointerCapture(scrub);slide(e);
  };
  ruler.onpointermove=slide;
  ruler.onlostpointercapture=()=>{scrub=null};
  ruler.addEventListener('keydown',e=>{
    if(!canBrowse())return;
    if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();step(-1)}
    else if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();step(1)}
    else if(e.key==='Home'){e.preventDefault();jump(s+relative(0-s,N))}
    else if(e.key==='End'){e.preventDefault();jump(s+relative(N-1-s,N))}
  });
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
    if(moved||slot==null||e.type!=='pointerup'){pendingOpen=false;jump(target);return}
    const r=relative(Number(slot)-s,N);
    if(Math.abs(r)<.5){pendingOpen=false;jump(s);open()}
    else {pendingOpen=true;jump(s+r)}
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])shelf.addEventListener(type,release);
  shelf.addEventListener('keydown',e=>{
    const card=e.target.closest('.reel-tape');
    if(!card||!canBrowse())return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();const r=relative(Number(card.dataset.slot)-s,N);if(Math.abs(r)<.5)open();else{pendingOpen=true;jump(s+r)}}
  });
  root.addEventListener('wheel',e=>{
    if(!canBrowse()||drag||e.ctrlKey||window.scrollY>3)return;
    const overReel=e.target.closest('#reel-shelf .reel-tape, #reel-play, .reel-caption, #reel-time');
    // Over the actual reel controls, vertical wheel input turns the volumes.
    if(!overReel){
      // The archive fills the viewport and the workshop is hidden at this point,
      // so native page scrolling has no destination. Route downward wheel input
      // from the open stage to the workshop explicitly.
      if(e.deltaY>0){
        e.preventDefault();
        if(typeof setStudioVisible==='function')setStudioVisible(true);
      }
      return;
    }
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
  function open(){
    if(!canBrowse()||active<0||Math.abs(target-s)>.5)return;
    jump(s);stopCursor();
    choosePorcelain(reels[active].index);
  }
  window.porcelainArchiveFocus=index=>{
    const slot=reels.findIndex(item=>item.index===index);
    if(slot<0)return false;
    pendingOpen=false;
    jump(s+relative(slot-s,N));
    root.dataset.selecting='true';
    $('reel-make-label').textContent='请选择一件瓷器，再从介绍页带入制作区';
    root.querySelector('.reel-caption h1').focus({preventScroll:true});
    return true;
  };
  play.onclick=open;
  visibleOpen.onclick=open;
  new ResizeObserver(measure).observe(root);
  window.addEventListener('resize',measure);
  measure();
})();
