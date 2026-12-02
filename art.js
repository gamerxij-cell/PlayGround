/* Legends of the Fallen Kingdom - procedural pixel art
   All characters are drawn on an integer pixel grid so they stay crisp at any size. */
const Art=(()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const hex=c=>{c=String(c||'#888').replace('#','');if(c.length===3)c=c.split('').map(x=>x+x).join('');return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]};
  const rgb=a=>'#'+a.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,t)=>rgb(hex(a).map((v,i)=>v+(hex(b)[i]-v)*t));
  const shade=(a,t)=>mix(a,t>=0?'#ffffff':'#000000',Math.abs(t));
  const alpha=(c,a)=>{const [r,g,b]=hex(c);return `rgba(${r},${g},${b},${a})`};

  const CLASS={
    Warrior:{hair:'#8a4c2a',hair2:'#5f3119',skin:'#e9b98d',cloth:'#575d50',metal:'#98a2ad',metal2:'#4f5865',trim:'#d8ad55',eye:'#63b7a6'},
    Mage:{hair:'#8a68b0',hair2:'#5c427c',skin:'#efc6a0',cloth:'#48446e',metal:'#8f83ba',metal2:'#342f56',trim:'#c9a8e7',eye:'#a98fe8'},
    Archer:{hair:'#a76a37',hair2:'#6d3f1d',skin:'#e6b487',cloth:'#4d5c42',metal:'#7e8b6b',metal2:'#37422e',trim:'#d9c184',eye:'#9fcf7a'},
    Cleric:{hair:'#e4d5ab',hair2:'#b3a276',skin:'#f3cca7',cloth:'#8d87a6',metal:'#d3ccdf',metal2:'#69637f',trim:'#f5e0a2',eye:'#8fd6d0'}
  };
  const EPITHET={Warrior:'Flameblade duelist',Mage:'Storm arcanist',Archer:'Wildwood ranger',Cleric:'Dawnkeeper'};

  const RICH={Warrior:'#8f3f33',Mage:'#503a7d',Archer:'#45603a',Cleric:'#6f6390'};
  function palette(h,stage){
    const c=CLASS[h.cls]||CLASS.Warrior, g=h.color||c.trim, rich=RICH[h.cls]||RICH.Warrior;
    const tiers=[
      /* 1 beginner: patched cloth and rope */
      {a:mix(c.cloth,'#6b5a42',.25),b:shade(c.cloth,-.32),t:c.trim,m:c.metal2,g:null},
      /* 2 advanced: leather over mail */
      {a:mix(c.cloth,'#8a5a32',.55),b:shade(c.cloth,-.4),t:c.trim,m:c.metal,g:null},
      /* 3 elite: polished steel and engraved trim */
      {a:c.metal,b:c.metal2,t:c.trim,m:'#d3dae3',g:c.trim},
      /* 4 master: oxblood plate with gold filigree */
      {a:rich,b:shade(rich,-.42),t:'#f0cf7a',m:'#d9b45f',g:g},
      /* 5 legendary: warm ivory and gold over deep royal cloth */
      {a:'#e8d6ab',b:shade(rich,-.3),t:'#ffd98a',m:'#c9a24a',g:g}
    ];
    return Object.assign({},c,tiers[clamp(stage,0,4)]);
  }

  /* one painter per sprite, coordinates in sprite pixels, origin = feet centre */
  function painter(ctx,ox,oy,s){
    return (x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(ox+x*s),Math.round(oy+y*s),Math.ceil(w*s),Math.ceil(h*s))};
  }

  function shadow(ctx,cx,baseY,s,wide=6){
    ctx.fillStyle='rgba(8,10,14,.34)';
    ctx.beginPath();ctx.ellipse(cx,baseY+s*.4,s*wide,s*1.7,0,0,7);ctx.fill();
  }

  function aura(ctx,cx,cy,r,color,strength){
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,alpha(color,strength));
    g.addColorStop(.55,alpha(color,strength*.35));
    g.addColorStop(1,alpha(color,0));
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.fill();
  }

  function drawHero(ctx,cx,baseY,s,hero,opt={}){
    const stage=clamp(hero.stage||0,0,4);
    const P=palette(hero,stage);
    const t=opt.time||0, idx=opt.index||0;
    const action=opt.action||'idle', at=clamp(opt.actionT||0,0,1);
    const bob=Math.sin(t*2.5+idx*1.7)*(stage>=4?1.3:.85);
    const lunge=action==='attack'?Math.sin(at*Math.PI)*3.2:0;
    const hop=action==='victory'?Math.abs(Math.sin(at*Math.PI*2))*3.4:0;
    const ox=Math.round(cx+lunge*s),oy=Math.round(baseY-bob*s-hop*s);
    const p=painter(ctx,ox,oy,s);
    const g=P.g;

    if(stage>=4)aura(ctx,ox,oy-s*15,s*17,g,.20);
    else if(stage>=3)aura(ctx,ox,oy-s*14,s*12,g,.13);

    /* legendary phoenix wings behind the body */
    if(stage>=4){
      for(const side of [-1,1]){
        const wc=side<0?g:'#f4d27a';
        for(let i=0;i<5;i++){
          const yy=-17-i*1.9;
          const inner=4+i*.75, outer=7+i*1.35;
          const x1=side*inner, w=side*(outer-inner);
          p(x1,yy,w,1.5,alpha(i<2?wc:'#ffcf6e',.30+i*.06));
          p(x1+w*.55,yy-.9,w*.45,.9,alpha('#fff3c4',.34));
          if(i>0)p(x1+w*.72,yy+1.2,side*1.1,1.1,alpha('#2a1a22',.26));
        }
        p(side*11.6,-26.2,side*1.6,1.1,alpha('#fff3c4',.55));
      }
      aura(ctx,ox,oy-s*15,s*20,'#ffb257',.10);
    }

    /* cape / mantle */
    if(stage>=2){
      const sway=Math.sin(t*2.2+idx)*.7;
      p(-5.6,-17,11.2,2.6,P.b);
      p(-6.4-sway,-15,12.8+sway,4,P.b);
      p(-7-sway,-11.5,14+sway*1.6,5,P.b);
      p(-6.6-sway,-7,13.2+sway*1.8,2.4,shade(P.b,-.15));
      p(-6.6-sway,-7.4,13.2+sway*1.8,.8,P.t);
      if(stage>=4){p(-7.8-sway,-5.4,3,2,alpha(g,.7));p(4.8+sway,-5.4,3,2,alpha('#ffd98a',.7))}
    }

    /* legs or robe */
    if(hero.cls==='Mage'||hero.cls==='Cleric'){
      p(-4.8,-8.4,9.6,6.2,P.a);
      p(-5.8,-4.4,11.6,3.6,P.a);
      p(-5.8,-4.4,11.6,.9,P.t);
      p(-6,-1.2,12,1.4,shade(P.a,-.2));
      p(-4,-6.4,8,.7,alpha(P.t,.45));
      p(-3.4,-1,2.8,1.1,'#3b2b22');p(.6,-1,2.8,1.1,'#3b2b22');
      if(stage>=2){p(-5.6,-3.6,11.2,.6,alpha(g,.5))}
    }else{
      p(-3.6,-7,2.8,5.2,P.b);p(.8,-7,2.8,5.2,P.b);
      p(-3.8,-2.4,3.2,2.4,'#3b2b22');p(.6,-2.4,3.2,2.4,'#3b2b22');
      p(-3.8,-.8,3.4,.8,'#2a1e19');p(.4,-.8,3.4,.8,'#2a1e19');
      if(stage>=2){p(-3.5,-5.2,2.6,2.2,P.m);p(.9,-5.2,2.6,2.2,P.m);p(-3.5,-5.2,2.6,.6,shade(P.m,.3));p(.9,-5.2,2.6,.6,shade(P.m,.3))}
    }

    /* torso (dark silhouette first for contrast) */
    p(-4.5,-16.3,9,10.1,shade(P.a,-.62));
    p(-4,-16,8,9.6,P.a);
    p(1.8,-16,2.2,9.6,P.b);
    p(-4,-16,1.2,9.6,shade(P.a,.2));
    p(-4,-8.2,8,1.6,'#392a21');
    p(-.9,-8.5,1.8,1.8,P.t);
    if(stage>=3){p(-4.2,-14.8,8.4,1.2,alpha(P.b,.95));p(-4.2,-14.8,8.4,.4,alpha(P.t,.5));p(2.2,-14.8,2,1.2,P.t)}
    if(stage>=1){p(-1.1,-13.4,2.2,2.2,P.t);p(-.5,-12.8,1,.9,shade(P.t,.45))}
    if(stage>=3){p(-3,-15.4,6,.7,P.t);p(-3,-9.6,6,.5,alpha(g,.8))}

    /* arms */
    p(-6.2,-15.6,2.2,6.8,P.a);p(4,-15.6,2.2,6.8,P.a);
    p(-6.2,-9.4,2.2,2.2,P.m);p(4,-9.4,2.2,2.2,P.m);
    if(stage>=1){
      p(-6.8,-16.8,3.2,2.6,P.m);p(3.6,-16.8,3.2,2.6,P.m);
      p(-6.8,-16.8,3.2,.7,shade(P.m,.35));p(3.6,-16.8,3.2,.7,shade(P.m,.35));
      p(-6.8,-14.6,3.2,.6,P.t);p(3.6,-14.6,3.2,.6,P.t);
    }
    if(stage>=4){p(-7.4,-15.4,1,2.6,g);p(6.4,-15.4,1,2.6,'#ffd98a')}

    /* neck + head */
    p(-1.2,-17.4,2.4,1.4,shade(P.skin,-.16));
    p(-4.5,-25.7,9,8.7,shade(P.skin,-.55));
    p(-4,-25.2,8,8.2,P.skin);
    p(-4,-18.6,8,1.6,shade(P.skin,-.13));
    p(-4.2,-24.6,1,2.2,P.skin);p(3.2,-24.6,1,2.2,P.skin);

    /* face */
    p(-3,-22.1,1.2,1.6,'#2c2028');p(1.8,-22.1,1.2,1.6,'#2c2028');
    p(-3,-21.7,1.2,.7,P.eye);p(1.8,-21.7,1.2,.7,P.eye);
    p(-2.8,-22,.5,.5,'#fff');p(2,-22,.5,.5,'#fff');
    p(-3.6,-23.3,2,.6,P.hair2);p(1.6,-23.3,2,.6,P.hair2);
    p(-.6,-20.2,1.2,.5,shade(P.skin,-.3));
    p(-4,-20.8,1.1,.8,alpha('#e8897f',.35));p(2.9,-20.8,1.1,.8,alpha('#e8897f',.35));

    /* hair */
    p(-5,-27.2,10,3.6,P.hair);
    p(-5,-25.4,1.8,3,P.hair);p(3.2,-25.4,1.8,3,P.hair);
    if(hero.cls==='Mage'){
      p(-6.2,-25,2,7.4,P.hair);p(4.2,-25,2,7.4,P.hair);
      p(-6.6,-20,1.6,4,P.hair2);p(5,-20,1.6,4,P.hair2);
      p(-5,-27.8,2,1,P.hair2);p(1.4,-28.2,2.4,1,P.hair2);
    }else if(hero.cls==='Archer'){
      p(-6.8,-26,2,4,P.hair);
      p(-7.4,-24,2.2,5.4,P.hair);p(-7.8,-19.6,1.8,3,P.hair2);
      p(-5,-28,2.2,1.2,P.hair2);p(-1.4,-28.6,2.6,1.2,P.hair2);
    }else if(hero.cls==='Cleric'){
      p(-6,-25,1.8,6.4,P.hair);p(4.2,-25,1.8,6.4,P.hair);
      p(-6.4,-19.4,1.6,3,P.hair2);p(4.8,-19.4,1.6,3,P.hair2);
    }else{
      p(-5,-28,2.4,1.2,P.hair2);p(-1.4,-28.8,2.8,1.4,P.hair2);p(2.4,-28,2.2,1.2,P.hair2);
      p(-5.4,-25,1.4,2.4,P.hair2);p(4,-25,1.4,2.4,P.hair2);
    }

    /* headgear */
    if(hero.cls==='Warrior'){
      if(stage===0){
        p(-5,-25.8,10,1.1,'#8d3f2c');p(2.4,-26.4,1.2,1.4,'#8d3f2c');
      }else{
        p(-5,-27.6,10,3,P.m);p(-5,-25.6,10,1,P.t);
        p(-.9,-25.4,1.8,3,P.m);p(-.4,-25,1,.8,shade(P.m,.4));
        if(stage>=3){p(-.8,-30.4,1.6,3.2,P.t);p(-1.6,-31.2,3.2,1.2,P.t);p(-2.2,-30.4,1,2,P.b);p(1.2,-30.4,1,2,P.b)}
        if(stage>=4){p(-.5,-32.4,1,1.2,'#fff3c4');aura(ctx,ox,oy-s*30,s*5,g,.5)}
      }
    }else if(hero.cls==='Mage'){
      p(-7.4,-26.2,14.8,1.4,P.a);p(-7.4,-26.2,14.8,.5,P.t);
      p(-5.4,-28.2,10.8,2.2,P.a);p(-3.6,-30.2,7.2,2.2,P.a);p(-2,-32,4,2,P.a);p(-1,-33.4,2,1.6,P.a);
      p(-5.4,-27.4,10.8,.8,P.t);p(-3.4,-29.4,6.8,.6,shade(P.t,.2));
      if(stage>=3){p(-.9,-34.6,1.8,1.8,g);aura(ctx,ox,oy-s*34,s*4,g,.55)}
    }else if(hero.cls==='Archer'){
      p(-5.6,-27.4,11.2,2.8,P.a);
      p(-6.4,-26,2.2,4,P.a);p(4.2,-26,2.2,4,P.a);
      p(-5.6,-27.4,11.2,.7,shade(P.a,.18));
      if(stage>=2){p(5.4,-30.6,1.2,3.4,P.t);p(6.2,-30,1,2.4,shade(P.t,.2));p(4.6,-30.8,1,1,P.b)}
      if(stage>=4){p(-.8,-28.2,1.6,1.2,g);aura(ctx,ox,oy-s*28,s*4,g,.45)}
    }else{
      p(-5,-25.9,10,1.1,P.t);p(-1,-26.8,2,1.8,'#8fd6d0');p(-.5,-26.3,1,.9,'#e9ffff');
      if(stage>=2){
        ctx.strokeStyle=alpha(P.t,.85);ctx.lineWidth=Math.max(1,s*.8);
        ctx.beginPath();ctx.ellipse(ox,oy-s*29.4,s*4.6,s*1.5,0,0,7);ctx.stroke();
        if(stage>=4){ctx.strokeStyle=alpha('#fff3c4',.5);ctx.lineWidth=Math.max(1,s*.5);ctx.beginPath();ctx.ellipse(ox,oy-s*29.4,s*6,s*2,0,0,7);ctx.stroke()}
      }
    }

    /* shield for warriors */
    if(hero.cls==='Warrior'){
      p(-9.2,-14.8,4.6,5.8,P.m);
      p(-9.2,-14.8,4.6,.7,shade(P.m,.35));
      p(-9.2,-9.8,4.6,.8,P.t);
      p(-7.4,-13,1.1,3.2,P.t);p(-8.6,-12,3.4,1.1,P.t);
    }

    /* weapon in the right hand, rotated for swings */
    const hx=6.1,hy=-9.1;
    let angle=-.12+Math.sin(t*1.8+idx)*.03;
    if(action==='attack')angle=-1.55+at*2.35;
    if(action==='victory')angle=-.55+Math.sin(at*Math.PI)*.16;
    ctx.save();
    ctx.translate(ox+hx*s,oy+hy*s);
    ctx.rotate(angle);
    const q=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x*s),Math.round(y*s),Math.ceil(w*s),Math.ceil(h*s))};
    if(hero.cls==='Warrior'){
      q(-1,-14.4,2,10.8,'#e6ecf2');q(-1,-14.4,.8,10.8,'#ffffff');q(.6,-14.4,.6,10.8,'#93a1af');
      q(-.5,-15.6,1,1.4,'#ffffff');
      q(-2.9,-3.6,5.8,1.1,P.t);q(-2.9,-3.6,5.8,.4,shade(P.t,.45));
      q(-.8,-2.6,1.6,2.4,'#5a3b26');q(-.8,-1.9,1.6,.5,'#7d5636');
      q(-1.4,-.5,2.8,1.3,P.t);
      if(stage>=2){q(-1,-14.4,2,.9,alpha(g,.9));q(-2,-12.6,4,.4,alpha(g,.4))}
      if(stage>=4){q(-1.3,-13.8,2.6,.5,'#fff1b8');aura(ctx,0,-7*s,s*7,g,.20)}
    }else if(hero.cls==='Mage'){
      q(-.8,-12,1.6,13.4,'#6b4a2e');q(-.8,-12,.6,13.4,'#8a643f');
      q(-2.4,-17,4.8,4.6,'#3b2f52');
      q(-1.7,-16.4,3.4,3.4,g);q(-1.1,-15.8,2.2,2.2,shade(g,.55));
      q(-3,-15.2,1.6,1.6,P.t);q(1.4,-15.2,1.6,1.6,P.t);
      q(-1.2,-17.6,2.4,.6,shade(g,.6));
      if(stage>=3){q(-4,-17.4,1.4,1.4,alpha(g,.85));q(2.6,-18,1.4,1.4,alpha(g,.6));q(-2.4,-19,1.2,1.2,alpha(g,.4))}
      if(stage>=4)aura(ctx,0,-15*s,s*6,g,.28);
    }else if(hero.cls==='Archer'){
      for(let i=0;i<5;i++){const bx=Math.sin(i/4*Math.PI)*2.9;q(bx-.9,-14.8+i*3.15,1.8,3.5,i%2?'#a97a45':'#c08c50')}
      q(-1.1,-7.6,2.2,1.8,P.t);
      ctx.strokeStyle='rgba(240,236,220,.85)';ctx.lineWidth=Math.max(1,s*.45);
      ctx.beginPath();ctx.moveTo(2.9*s,-14.6*s);ctx.lineTo(2.9*s,-.4*s);ctx.stroke();
      q(2.2,-8.4,1.4,1.4,'#d9c184');
      if(stage>=4){q(-2,-15,1.2,1.2,g);q(2,-15,1.2,1.2,g);aura(ctx,0,-8*s,s*5,g,.16)}
    }else{
      q(-.8,-11.6,1.6,12.8,'#6b4a2e');q(-.8,-11.6,.6,12.8,'#8a643f');
      q(-2.8,-17,5.6,5,P.m);q(-2.8,-17,5.6,.8,shade(P.m,.45));
      q(-2.8,-13.2,5.6,1,P.t);
      q(-1,-16.4,2,4.2,P.t);q(-2.1,-15.2,4.2,1.6,P.t);
      q(-3.4,-16.4,1,2.2,P.m);q(2.4,-16.4,1,2.2,P.m);
      if(stage>=2){q(-3.2,-17.6,1.2,1.2,g);q(2,-17.6,1.2,1.2,g)}
      if(stage>=4)aura(ctx,0,-14*s,s*6,'#ffe7a8',.24);
    }
    ctx.restore();

    /* floating runes / embers */
    if(stage>=2){
      const n=stage>=4?5:stage>=3?4:2;
      for(let i=0;i<n;i++){
        const a=t*1.1+i*Math.PI*2/n, rr=7+Math.sin(t*1.4+i)*1.2;
        const rx=Math.cos(a)*rr, ry=-14+Math.sin(a)*rr*.55;
        const col=i%2?P.t:g;
        p(rx-.5,ry-.5,1,1,alpha(col,.75));
      }
    }
    if(stage>=4){
      for(let i=0;i<4;i++){
        const fy=((t*9+i*7)%24);
        p(-9+((i*5.3+t*2)%18),-fy,.9,.9,alpha(i%2?'#ffcf6e':g,.55));
      }
    }
  }

  /* ---------------------------------------------------------------- enemies */
  const ENEMY_PAL=[
    {body:'#6f8a4e',dark:'#455c33',light:'#9cb46a',eye:'#f6e48a',glow:'#b6d97a'},
    {body:'#79b3c6',dark:'#3d6d84',light:'#c4e9f0',eye:'#fbf4c8',glow:'#8fe0f2'},
    {body:'#8a6b45',dark:'#59422a',light:'#b8905f',eye:'#e8c15a',glow:'#e8c15a'},
    {body:'#8f95a8',dark:'#4a5064',light:'#c8cedb',eye:'#a7e6d6',glow:'#a7e6d6'},
    {body:'#93aab8',dark:'#4e6574',light:'#d5e6ec',eye:'#7fe3ff',glow:'#9fe8ff'},
    {body:'#a4563f',dark:'#6b2f24',light:'#d68a58',eye:'#ffd166',glow:'#ff8a4d'},
    {body:'#8a4a5c',dark:'#4f2634',light:'#c4737f',eye:'#ff7a5c',glow:'#ff6b6b'},
    {body:'#6a6f8a',dark:'#383c52',light:'#aab0c8',eye:'#ffcf6b',glow:'#ffcf6b'}
  ];

  function drawEnemy(ctx,cx,baseY,s,region,boss,time,hit,variant){
    const kind=variant==null?region:variant;
    const E=ENEMY_PAL[clamp(kind,0,7)];
    const bob=Math.sin(time*(boss?1.5:2.1)+region)*(boss?1.1:.8);
    const shake=hit?Math.sin(time*70)*1.4:0;
    const ox=Math.round(cx+shake*s),oy=Math.round(baseY-bob*s);
    const p=painter(ctx,ox,oy,s);
    shadow(ctx,ox,baseY,s,boss?11:8);
    if(boss)aura(ctx,ox,oy-s*13,s*16,E.glow,.16);
    else aura(ctx,ox,oy-s*8,s*9,E.glow,.07);

    const body=E.body,dark=E.dark,light=E.light,eye=E.eye;

    if(kind===0&&boss){ /* the old treant */
      p(-8,-1.6,4,1.6,dark);p(3.6,-1.4,4.4,1.4,dark);
      p(-10,-2.4,3,1.2,dark);p(7,-2.4,3,1.2,dark);
      p(-5,-14,10,14,'#6b4a2e');p(-5,-14,2.4,14,'#8a643f');p(3,-14,2,14,'#4e3520');
      p(-2,-12,1.4,8,alpha('#3a2718',.5));
      p(-9,-13,4,2,'#6b4a2e');p(5,-13,4,2,'#6b4a2e');
      p(-11,-16,2,3,'#6b4a2e');p(9,-16,2,3,'#6b4a2e');
      p(-8,-22,16,8,'#4e6b3a');p(-6,-25,12,5,'#5c7d44');p(-3,-27.5,6,4,'#6b8f4e');
      p(-8,-22,16,1.6,'#6b8f4e');p(-6,-25,12,1.2,'#7da05a');
      p(-6,-20,2,2,'#3f5a2e');p(3,-21,2,2,'#3f5a2e');p(-2,-18,2,1.6,'#3f5a2e');
      p(-3,-11.4,2.4,2.4,eye);p(.6,-11.4,2.4,2.4,eye);
      p(-2.4,-10.8,1.2,1.2,'#2a1a18');p(1.2,-10.8,1.2,1.2,'#2a1a18');
      p(-2,-7.6,4,.9,'#3a2718');p(-1,-6.6,2,.8,'#3a2718');
      p(-5,-5,2,1.6,'#7da05a');p(3,-8,1.6,1.4,'#8fb06a');
      p(-6,-3,1.4,1.6,'#c9b48a');p(-6,-3.8,2.2,.9,'#d8c8a0');
      p(-2.6,-29,5.2,1.6,'#ffcf6b');p(-3.2,-28,1,1.6,'#ffcf6b');p(2.2,-28,1,1.6,'#ffcf6b');p(-.7,-30.4,1.4,1.6,'#ffcf6b');
      aura(ctx,ox,oy-s*14,s*14,eye,.10);
    }else if(kind===0){ /* mossling */
      p(-7,-9,14,9,body);p(-8,-7,16,6,body);
      p(-6,-12,12,4,body);p(-4,-14,8,3,body);
      p(-7,-9,2,9,dark);p(6,-8,2,8,dark);
      p(-6,-12,7,2,light);p(-4,-14,4,1.4,light);
      p(-7,-6,2,1.6,'#7f9a54');p(-2,-5,1.6,1.2,'#8fae62');p(3,-7,1.6,1,'#6f8a4e');
      p(-4.4,-9,2.6,3,'#f4f1dc');p(1.8,-9,2.6,3,'#f4f1dc');
      p(-3.6,-8.2,1.4,1.8,'#2b2b26');p(2.2,-8.2,1.4,1.8,'#2b2b26');
      p(-3.3,-7.9,.6,.6,'#fff');p(2.5,-7.9,.6,.6,'#fff');
      p(-1.2,-5.4,2.4,.7,'#3c4a2c');
      p(-6,-1.8,3,1.8,dark);p(3,-1.8,3,1.8,dark);
      p(-4,-15,1.4,2,'#b9c98b');p(-4,-15.8,2.2,.9,'#d4e0a8');
      p(1.6,-14.6,1.2,1.6,'#a8bb7d');p(1.6,-15.3,2,.8,'#c8d89b');
    }else if(kind===1){ /* wisp */
      aura(ctx,ox,oy-s*11,s*14,eye,.26);
      p(-4,-15,8,8,light);p(-5,-13,10,4,body);p(-3,-16,6,2,light);
      p(-2.6,-13.6,5.2,5.2,eye);p(-1.6,-12.6,3.2,3.2,'#f8ffe8');
      p(-1,-13,1.8,1.8,'#203a42');p(-.5,-12.5,.8,.8,'#fff');
      p(-1.4,-8.4,2.8,2.4,alpha(body,.8));p(.8,-6.4,2,2,alpha(body,.55));p(-2.2,-4.6,1.4,1.8,alpha(body,.35));
      for(let i=0;i<4;i++){const a=time*1.6+i*1.9;p(Math.cos(a)*7,-12+Math.sin(a)*3.6,1,1,alpha(eye,.75))}
      p(-6,-16,.9,.9,alpha(eye,.5));p(5,-9,.9,.9,alpha(eye,.45));
    }else if(kind===2){ /* goblin */
      p(-3,-6,2.4,6,dark);p(1,-6,2.4,6,dark);
      p(-3.4,-1.4,3,1.4,'#2f241a');p(.8,-1.4,3,1.4,'#2f241a');
      p(-5,-14,10,9,body);p(-5,-14,10,2,light);p(3,-13,2,8,dark);
      p(-4,-8,8,1.4,'#5c4028');
      p(-6.4,-15,3,2.6,body);p(-6.8,-16,2,2.4,light);
      p(-5.4,-21,10.8,7,body);p(-5.4,-21,10.8,1.6,light);
      p(-8,-19.4,2.4,2.2,body);p(5.6,-19.4,2.4,2.2,body);
      p(-8.4,-19.6,1.2,1.4,light);p(7.2,-19.6,1.2,1.4,light);
      p(-3.4,-18.4,2.2,2,'#f4ecd2');p(1.2,-18.4,2.2,2,'#f4ecd2');
      p(-2.7,-17.7,1.1,1.3,'#b43b32');p(1.8,-17.7,1.1,1.3,'#b43b32');
      p(-1,-16.2,2,1,'#4a3020');p(-.6,-15.4,1.2,1.2,'#e8e2c4');
      p(-4.8,-17.6,9.6,1.8,'#8d3f2c');p(-4.8,-17.6,9.6,.5,'#b0563c');p(-5.4,-17.8,1,2,'#8d3f2c');p(4.6,-17.8,1,2,'#8d3f2c');
      p(5.6,-13,1.4,8,'#7a5a36');p(4.6,-14.6,3.4,3,'#8a6b45');p(4.6,-14.6,3.4,.8,'#a9855a');
      if(boss){p(-2,-23.4,4,1.6,'#d8b45a');p(-2.6,-22.4,1,1.6,'#d8b45a');p(1.6,-22.4,1,1.6,'#d8b45a')}
    }else if(kind===3){ /* grave warden */
      p(-7,-19,14,17,dark);
      p(-7,-19,14,2.4,light);
      p(-5,-24,10,7,shade(dark,-.22));
      p(-4.2,-22.8,8.4,6,'#cfc9b4');
      p(-4.2,-22.8,8.4,1.2,'#efeada');
      p(-3.2,-20.6,2.2,2.4,'#1d202b');p(1,-20.6,2.2,2.4,'#1d202b');
      p(-2.7,-20.1,1.2,1.2,eye);p(1.5,-20.1,1.2,1.2,eye);
      p(-.8,-18.4,1.6,1.4,'#4a4b55');
      p(-2.4,-17.2,4.8,1,'#b8b3a0');
      p(-3.6,-15.6,7.2,1,'#cfc9b4');p(-3.6,-13.6,7.2,1,'#cfc9b4');p(-2.6,-11.8,5.2,1,'#cfc9b4');
      p(-.8,-15.6,.8,4.8,'#a8a390');
      p(-6,-6,2,3,alpha(dark,.9));p(-2,-5,2,2.4,alpha(dark,.85));p(2,-6,2,3,alpha(dark,.9));p(4.6,-4.4,1.6,2,alpha(dark,.8));
      p(-7.6,-15,1.8,7,light);p(5.8,-15,1.8,7,light);
      p(6.6,-21,1.8,13,'#c8cfdd');p(6.6,-21,.7,13,'#ffffff');
      p(5.2,-8.6,4.4,1.2,'#8f95a8');p(6.4,-7.4,1.8,2.4,'#5b4a36');
      if(boss){p(-3,-26,6,1.4,'#9fe0d0');p(-3.6,-25,1,1.4,'#9fe0d0');p(2.6,-25,1,1.4,'#9fe0d0');aura(ctx,ox,oy-s*16,s*12,eye,.10)}
    }else if(kind===4){ /* ice troll */
      p(-6,-8,3,8,dark);p(3,-8,3,8,dark);
      p(-6.4,-1.6,3.4,1.6,'#3a4a52');p(3,-1.6,3.4,1.6,'#3a4a52');
      p(-8,-19,16,13,body);p(-8,-19,16,3,light);p(5,-18,3,12,dark);
      p(-5,-12,10,4,'#c4d6dc');p(-5,-12,10,1,'#e0eef2');
      p(-8,-16,2,10,dark);p(6,-16,2,10,dark);
      p(-9.4,-18,3,7,body);p(6.4,-18,3,7,body);
      p(-9.6,-11.4,3.2,3.2,light);p(6.4,-11.4,3.2,3.2,light);
      p(-4.6,-26.4,9.2,7,body);p(-4.6,-26.4,9.2,1.6,light);
      p(-5.6,-25,1.4,2.4,body);p(4.2,-25,1.4,2.4,body);
      p(-3,-23.6,2.2,2,'#eaf6f8');p(1,-23.6,2.2,2,'#eaf6f8');
      p(-2.4,-23,1.2,1.2,'#2b4652');p(1.6,-23,1.2,1.2,'#2b4652');
      p(-1.2,-21.4,2.4,.8,'#3a4a52');
      p(-3,-20.2,1.2,2.4,'#eef8fa');p(2,-20.2,1.2,2.4,'#eef8fa');
      p(7,-21,1.8,14,'#6f8794');p(5.4,-24,5,5,'#9fb6c0');p(5.4,-24,5,1.2,'#d5e6ec');
      p(-5.4,-27,2,1.6,'#e8f4f6');p(3.4,-27,2,1.6,'#e8f4f6');
      if(boss){p(-3,-30,6,1.6,'#bfe6ee');p(-3.6,-29,1,1.6,'#bfe6ee');p(2.6,-29,1,1.6,'#bfe6ee');aura(ctx,ox,oy-s*16,s*13,eye,.10)}
    }else if(kind===5){ /* drake */
      p(-10,-8,4,2,body);p(-12,-6.4,3,1.6,dark);p(-8.4,-9.4,3,2,body);
      p(-7,-13,14,9,body);p(-7,-13,14,2,light);p(4,-12,3,7,dark);
      p(-5,-9,9,3,'#d8b090');
      p(-5,-5,3,5,dark);p(2.4,-5,3,5,dark);
      p(-5.4,-.8,3.6,1,'#4a2a1e');p(2,-.8,3.6,1,'#4a2a1e');
      for(let i=0;i<4;i++){p(-6-i*1.6,-18-i*1.4,5.4,2,alpha(light,.30+i*.05));p(-6.6-i*1.6,-18.6-i*1.4,3,1.2,alpha('#ffffff',.18))}
      p(4.4,-20,3.4,8,body);p(5.6,-23,3.4,5,body);
      p(6.4,-24.6,4.4,3.2,body);p(6.4,-24.6,4.4,1,light);
      p(10.4,-23.6,2.4,1.6,body);
      p(9.4,-25.4,1.4,1.6,'#2a1a18');p(11.4,-23.4,.9,.9,eye);
      p(6.2,-26.6,1.8,2.4,'#6b2f24');p(8.6,-26.8,1.8,2.4,'#6b2f24');
      p(-3,-15,1.6,2.4,light);p(0,-16,1.6,2.4,light);p(3,-15,1.4,2.2,light);
      if(boss){p(-2,-28,4,1.6,'#ffcf6b');p(-2.6,-27,1,1.6,'#ffcf6b');p(1.6,-27,1,1.6,'#ffcf6b');p(-2,-29.6,1.2,1.4,'#ffcf6b');p(1,-29.6,1.2,1.4,'#ffcf6b');aura(ctx,ox,oy-s*15,s*13,eye,.12)}
    }else if(kind===6){ /* demon */
      p(-10,-22,4,6,alpha(dark,.5));p(-12,-25,3,5,alpha(dark,.35));
      p(6,-22,4,6,alpha(dark,.5));p(9,-25,3,5,alpha(dark,.35));
      p(-4.6,-21,9.2,17,body);p(-4.6,-21,9.2,2,light);p(2.8,-20,1.8,16,dark);
      p(-4,-4,2.6,4,dark);p(1.4,-4,2.6,4,dark);
      p(-6.6,-20,2.2,8,body);p(4.4,-20,2.2,8,body);
      p(-7.2,-12.4,3,2.6,light);p(4.2,-12.4,3,2.6,light);
      p(-3.6,-26,7.2,7,body);p(-3.6,-26,7.2,1.6,light);
      p(-4.6,-30,2,5,body);p(2.6,-30,2,5,body);
      p(-5.6,-32,2,2.4,light);p(3.6,-32,2,2.4,light);
      p(-2.8,-24,2.2,2.2,eye);p(.8,-24,2.2,2.2,eye);
      p(-2.2,-23.4,1.1,1.1,'#3a1418');p(1.3,-23.4,1.1,1.1,'#3a1418');
      p(-1.4,-21.6,2.8,.8,'#2a1216');
      p(-2.6,-21.2,1,1.8,'#e8dfc8');p(1.6,-21.2,1,1.8,'#e8dfc8');
      p(5.8,-8,2,7,dark);p(6.4,-2,1.4,2,eye);
      if(boss){p(-2.4,-33,4.8,1.6,'#ffcf6b');p(-3,-32,1,1.6,'#ffcf6b');p(2,-32,1,1.6,'#ffcf6b');p(-1,-34.4,2,1.4,'#ffcf6b');aura(ctx,ox,oy-s*16,s*13,eye,.12)}
    }else{ /* fallen knight */
      p(-4,-7,3,7,dark);p(1,-7,3,7,dark);
      p(-4.4,-1.6,3.6,1.6,'#3a3e52');p(.8,-1.6,3.6,1.6,'#3a3e52');
      p(-6,-19,12,12,body);p(-6,-19,12,2.4,light);p(4,-18,2,11,dark);
      p(-6,-13,12,1.4,'#2f3346');p(-1,-11,2,3,'#ffcf6b');
      p(-8,-18,3,5,body);p(5,-18,3,5,body);
      p(-8.4,-13.4,3.4,2.4,light);p(5,-13.4,3.4,2.4,light);
      p(-4.6,-27,9.2,8,body);p(-4.6,-27,9.2,2,light);
      p(-.8,-25,1.6,5,'#2f3346');
      p(-3.2,-24,2,1.4,eye);p(1.2,-24,2,1.4,eye);
      p(-1.4,-22,2.8,.8,'#2f3346');
      p(-1,-29.4,2,3,'#8a4a5c');p(-2.6,-30.4,5.2,1.6,'#a4563f');p(-3.4,-29.4,1,2,'#a4563f');
      p(-8.8,-20,5,6.4,body);p(-8.8,-20,5,.9,light);p(-6.8,-18,1.6,3,'#ffcf6b');
      p(6,-24,1.6,17,'#dfe5ea');p(6,-24,.7,17,'#fff');p(6.6,-24,.5,17,'#9aa6b2');
      p(4.6,-7.6,4.4,1,'#8a6b45');p(6,-6.6,1.6,2.4,'#4a3020');
      if(boss){p(-1.2,-32,2.4,2.4,'#ffcf6b');p(-3,-31,1,1.6,'#ffcf6b');p(2,-31,1,1.6,'#ffcf6b');p(-4,-30.6,1,1.4,'#ffcf6b');p(3,-30.6,1,1.4,'#ffcf6b')}
    }
    if(hit){ctx.fillStyle='rgba(255,240,200,.28)';ctx.beginPath();ctx.ellipse(ox,oy-s*8,s*7,s*10,0,0,7);ctx.fill()}
  }

const KIND_BY_NAME={
    'Mossling':0,'Roadside Bandit':2,'Thornback':5,
    'Wisp':1,'Bramble Wolf':5,'Woodland Stalker':2,
    'Cave Crawler':0,'Mine Goblin':2,'Stone Golem':4,
    'Grave Warden':3,'Restless Shade':3,'Bone Hound':5,
    'Frost Sprite':1,'Ice Troll':4,'Snowfang':5,
    'Ash Drake':5,'Cinder Imp':6,'Ember Hound':5,
    'Dreadling':6,'Void Knight':7,'Ashen Reaper':3,
    'Fallen Guard':7,'Citadel Wraith':3,'Crownless Knight':7,
    'The Old Treant':0,'Woodspeaker':1,'The Deep Delver':2,'Grave Matriarch':3,
    'Frostbound Titan':4,'Cinderwing':5,'The Hollow King':6,'Fallen Sovereign':7
  };
  function enemyKind(name,region,boss){const k=KIND_BY_NAME[name];return k==null?clamp(region,0,7):k}

  /* -------------------------------------------------------------- portraits */
  function paintPortrait(canvas,hero){
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const cw=canvas.clientWidth||parseInt(canvas.getAttribute('width'))||40;
    const ch=canvas.clientHeight||parseInt(canvas.getAttribute('height'))||44;
    if(!cw||!ch)return;
    const W=Math.max(1,Math.round(cw*dpr)),H=Math.max(1,Math.round(ch*dpr));
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
    const ctx=canvas.getContext('2d');
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);
    ctx.imageSmoothingEnabled=false;
    const s=H/16;
    const feetY=2+25.4*s;
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();
    const g=ctx.createLinearGradient(0,0,0,H);
    g.addColorStop(0,alpha(hero.color||'#c9a24a',.22));g.addColorStop(1,'rgba(10,12,18,.06)');
    ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    drawHero(ctx,W/2,feetY,s,hero,{time:.8,index:0,action:'idle'});
    ctx.restore();
  }
  function paintPortraits(root){
    (root||document).querySelectorAll('canvas[data-portrait]').forEach(cv=>{
      const h=(window.state&&state.heroes||[]).find(x=>x.id===cv.dataset.portrait);
      if(h)paintPortrait(cv,h);
    });
  }
  return {drawHero,drawEnemy,enemyKind,paintPortrait,paintPortraits,EPITHET,CLASS,shade,mix};
})();
