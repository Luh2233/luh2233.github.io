const art=document.querySelector('.art'), slides=[...art.children]
let current=0
document.querySelectorAll('button').forEach((button,n)=>button.onclick=()=>{
  slides[current].hidden=true
  current=(current+(n?1:2))%3
  slides[current].hidden=false
  document.querySelector('output').textContent='0'+(current+1)+' / 03'
})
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
if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
  document.querySelector('figure').onpointermove=e=>{
    const box=art.getBoundingClientRect()
    art.style.transform='perspective(900px) rotateY('+((e.clientX-box.left)/box.width-.5)*16+'deg) rotateX('+(.5-(e.clientY-box.top)/box.height)*16+'deg)'
  }
  document.querySelector('figure').onpointerleave=()=>art.style.transform=''
}
