for(let i=0;i<14;i++)document.querySelector('.keys').append(document.createElement('i'))
for(let i=0;i<48;i++)document.querySelector('.map').append(document.createElement('i'))
const links=[...document.querySelectorAll('nav a')]
function update(){
  let active=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<innerHeight*.34).pop()
  if(innerHeight+scrollY>=document.body.scrollHeight-3)active=links.at(-1)
  links.forEach(a=>a.classList.toggle('active',a===active))
}
addEventListener('scroll',update,{passive:true})
update()

function startBackground(){
  const canvas=document.querySelector('canvas')
  const draw=createSpectrum(canvas)
  if(!draw)return
  let visible=true, frame=0, last=0, elapsed=0
  const state={x:.5,y:.5,time:4.4,chat:1,light:0,direction:1,pulse:0,wipe:0}
  function tick(now){
    frame=requestAnimationFrame(tick)
    if(now-last<32)return
    elapsed+=Math.min(80,now-last)/1000
    last=now
    state.time=4.4+3.95*Math.sin(elapsed*.21)
    draw(state)
  }
  function sync(){
    cancelAnimationFrame(frame)
    if(visible&&!document.hidden&&!canvas.hidden){
      draw(state)
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
  }
  document.addEventListener('visibilitychange',sync)
  canvas.addEventListener('webglcontextlost',sync)
  canvas.addEventListener('spectrumrestored',sync)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas)
  new ResizeObserver(()=>{
    const {width,height}=canvas.getBoundingClientRect()
    const scale=Math.min(devicePixelRatio,1.6,Math.sqrt(1100000/(width*height)))
    canvas.width=Math.round(width*scale)
    canvas.height=Math.round(height*scale)
    sync()
  }).observe(canvas)
}
try{startBackground()}catch(error){document.querySelector('canvas').hidden=true;console.warn(error)}

