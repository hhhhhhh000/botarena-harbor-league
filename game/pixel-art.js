'use strict'
// The harbor is drawn once on a half-resolution pixel grid.
function harbor(canvas) {
  const ctx = canvas.getContext('2d'), R = randomStream('Port-7')
  const rect = (x,y,w,h,c) => {
    ctx.fillStyle=c
    ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
  }
  const sky=ctx.createLinearGradient(0,0,0,160)
  ;['#191531','#332567','#73408b','#ec6588','#ffaf72','#925197','#342765'].forEach((color,i)=>
    sky.addColorStop([0,.22,.4,.56,.72,.73,1][i],color))
  rect(0,0,600,160,sky)
  for(let i=0;i<225;i++){
    const x=R()*600,y=R()*80
    rect(x,y,1,1,['#bc99ec','#fff3c7','#ffe1e695'][i%3])
    if(i%15===1){rect(x-1,y,3,1,'#ffede8');rect(x,y-1,1,3,'#fffafc')}
  }
  const haze=ctx.createRadialGradient(300,100,6,300,100,120)
  haze.addColorStop(0,'#ffbc59ee');haze.addColorStop(1,'#ff475000')
  rect(160,0,280,140,haze)
  for(let i=0;i<32;i++){
    const x=R()*600,y=35+R()*65
    const color= y<55?'#9253a74a':'#ff90b150'
    for(let j=0;j<7;j++) rect(x+R()*48,y+Math.floor(R()*4)*2,8+R()*25,2,color)
  }
  for(let y=-37;y<=19;y++) {
    const w=Math.round(Math.sqrt(37*37-y*y))
    if(y<0 || y%5!==0)rect(300-w,96+y,w*2,1,y<-10?'#fff5ab':'#ffce82')
  }
  for(let i=0;i<260;i++){
    const x=R()*600,y=117+R()*42
    rect(x,y,R()*14,1,Math.abs(x-293)<32+R()*15?'#ffad7d':'#ee82aa65')
  }
  for(let layer=0;layer<3;layer++){
    let x=-8
    while(x<600){
      const w=Math.floor(5+R()*(10+layer*9)), d=Math.abs(x+w/2-300)
      const floor=117+layer*14
      const top=Math.floor(floor-(7+(R()*.34+.12)*d))
      const color=['#a04983','#513174','#211b47'][layer]
      if(d>30+layer*38){
        rect(x,top,w,floor-top,color)
        rect(x,top,2,floor-top,'#ffd1b121')
        rect(x+w*.25,top-3,w*.5,4,color)
        if(R()<.44){
          const h=Math.floor(R()*16+6)
          rect(x+w/2,top-h,1,h,color);rect(x+w/2,top-h,1,2,'#ff89ad')
        }
        for(let j=top+3;j<floor-1;j+=3)for(let k=x+3;k<x+w-2;k+=3)
          if(R()<.34)rect(k,j,2,1,['#ffad99','#f498cc','#bf97ff','#ffa766'][Math.floor(R()*4)])
        if(layer===2)rect(x+1,top+2,w-2,1,'#bc65df')
      }
      x+=w+Math.floor(R()*2)
    }
  }
  // Pier cranes, suspension lines and lit decks
  for(const side of [-1,1]){
    const px=(x,y,w,h,c)=>rect(side===1?x:600-x-w,y,w,h,c)
    const steel='#281b48'
    for(let i=0;i<86;i++){
      px(322+i,106-Math.floor(i*i/180),1,2,steel)
      if(i%7===1)px(322+i,106-Math.floor(i*i/180),1,10+Math.floor(i*i/180),steel)
    }
    px(322,115,100,3,steel);px(322,115,100,1,'#ff92b3')
    for(let i=0;i<8;i++)px(333+i*11,118,2,9,steel)
    px(405,57,4,72,steel);px(406,53,2,4,'#ffbe98')
    px(388,73,40,2,steel);px(392,74,1,12,steel);px(390,84,5,4,steel)
    for(let i=0;i<15;i++)px(391+i,73-i,2,2,steel)
    for(let j=0;j<4;j++){
      px(346+j*12,154-j*7,255,50,'#131127')
      px(346+j*12,154-j*7,255,1,'#75609f')
    }
  }
}
const shapes=[
  ['.....22.........','....2332........','....2112........','...022220.......'],
  ['...20......20...','...32......32...','...232....232...','...0122222210...'],
  ['......330.......','.....02220......','......11........','...2222222220...'],
  ['..230.......32..','...132....231...','....132..231....','...0222222220...'],
  ['......00........','.....0330.......','....032230......','...0222222220...'],
  ['...........23...','........2232....','.....233320.....','...0222222220...']
]
const bodies=[
  '...03333332220..',
  '..0322222222210.',
  '.00220000000010.',
  '.12010000000000.',
  '.12000ee00ee000.',
  '.11000ee00ee000.',
  '..0020000000010.',
  '...01122222210..',
  '..00.0111110.00.',
  '.032002333200320',
  '.022012101210210',
  '.011002222200110',
  '..00.0111110.00.',
  '....0210.0210...',
  '...03220.03220..',
  '...00000.00000..'
]
function sprite(bot,side=0,mini=false) {
  const i=describe(bot).sprite
  const rows=[...shapes[i],...bodies]
  if(i%2) {rows[8]='.12000e0000e000.';rows[9]='.11000ee00ee000.'}
  if(i===2||i===5)rows[8]=rows[9]='.12000eeeeee000.'
  const colors={'0':'#100e25','1':'var(--shade)','2':'var(--tone)','3':'#edffff',e:'var(--eye)'}
  const paths={}
  rows.slice(0,mini?12:20).forEach((r,y)=>{
    for(let x=0;x<r.length;x++){
      const c=r[x]
      if(c!=='.')paths[c]=(paths[c]||'')+'M'+x+' '+y+'h1v1h-1Z'
    }
  })
  return '<svg aria-hidden="true" class="sprite '+(side?'flip':'')+'" viewBox="0 0 16 '+(mini?12:20)+'" shape-rendering="crispEdges">'+
    Object.entries(paths).map(([key,d])=>'<path fill="'+colors[key]+'" d="'+d+'"/>').join('')+'</svg>'
}
const parcel = '<svg aria-hidden="true" viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="#29162b" d="M10 1h4v1h3v1h3v1h3v15h-3v1h-3v1h-3v1h-4v-1H7v-1H4v-1H1V4h3V3h3V2h3z"/><path fill="#ffac37" d="M3 7l8 3v10l-8-3z"/><path fill="#cc5123" d="M13 10l8-3v10l-8 3z"/><path fill="#ffe183" d="M3 5l9-3 9 3-9 3z"/><path fill="#e98b27" d="M6 4l10 4 3-1L9 3z"/><path fill="#fff2bb" d="M6 8l3 1v5l-3-1zM6 6l9-3 3 1-9 3z"/><path fill="#ffab5c" d="M16 15l4-1v2l-4 1z"/></svg>'
