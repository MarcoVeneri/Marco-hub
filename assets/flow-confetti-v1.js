/* Marco Hub shared interaction effect — Flow v25, 16 December 2026.
 * Use: load this script, then MarcoEffects.confetti(buttonOrRect, optionalCard)
 * synchronously on successful deletion. Pass a DOM element or a DOMRect.
 * Exact Flow palette, 18 particles, 620 ms, optional card pop, reduced-motion
 * support and a best-effort 10 ms vibration on compatible browsers.
 * iOS Safari/PWA may not expose navigator.vibrate; animation still works.
 */
(()=>{"use strict";
const css="@keyframes flowItemPop{0%{opacity:1;transform:scale(1)}25%{opacity:1;transform:scale(1.025)}100%{opacity:0;transform:scale(.88)}}\n.delete-burst{position:fixed;z-index:2147483647;width:0;height:0;pointer-events:none;overflow:visible}\n.delete-burst i{position:absolute;display:block;width:8px;height:8px;left:-4px;top:-4px;border-radius:2px;background:var(--particle);animation:flowParticle .62s cubic-bezier(.12,.65,.25,1) forwards;will-change:transform,opacity}\n.delete-burst i:nth-child(3n){border-radius:50%;width:7px;height:7px}\n@keyframes flowParticle{0%{opacity:1;transform:translate(0,0) scale(.75)}25%{opacity:1;transform:translate(var(--mx),var(--my)) scale(1.15)}72%{opacity:.9}100%{opacity:0;transform:translate(var(--dx),var(--dy)) rotate(var(--spin)) scale(.35)}}\n.flow-delete-ghost{position:fixed!important;z-index:9996;pointer-events:none!important;margin:0!important;box-sizing:border-box;animation:flowItemPop .23s ease-out forwards;will-change:transform,opacity}\n@keyframes flowParticleReduced{0%,55%{opacity:1}100%{opacity:0}} @media(prefers-reduced-motion:reduce){.flow-delete-ghost{display:none!important}.delete-burst i{transform:translate(var(--mx),var(--my));animation:flowParticleReduced .45s linear forwards}}";
function ensureStyle(){if(document.getElementById("marco-flow-confetti-style"))return;const style=document.createElement("style");style.id="marco-flow-confetti-style";style.textContent=css;document.head.appendChild(style)}
function flowDeleteEffect(button,card=null){
 if(!button)return;
 ensureStyle();
 const r=typeof button.getBoundingClientRect==="function"?button.getBoundingClientRect():button;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const layer=document.createElement('div');layer.className='delete-burst';layer.setAttribute('aria-hidden','true');
 layer.style.left=(r.left+r.width/2)+'px';layer.style.top=(r.top+r.height/2)+'px';
 const colors=['#198856','#246bea','#8ab5ff','#e43f50','#f3ad32'];
 for(let i=0;i<18;i++){
  const p=document.createElement('i'),angle=i*Math.PI*2/18,distance=30+(i%3)*15,dx=Math.round(Math.cos(angle)*distance),dy=Math.round(Math.sin(angle)*distance);
  p.style.setProperty('--dx',dx+'px');p.style.setProperty('--dy',dy+'px');p.style.setProperty('--mx',Math.round(dx*.4)+'px');p.style.setProperty('--my',Math.round(dy*.4)+'px');p.style.setProperty('--spin',(i*49)+'deg');p.style.setProperty('--particle',colors[i%colors.length]);layer.appendChild(p)
 }
 document.body.appendChild(layer);setTimeout(()=>layer.remove(),700);
 if(card&&!reduced){try{const b=card.getBoundingClientRect(),ghost=card.cloneNode(true);ghost.classList.add('flow-delete-ghost');ghost.setAttribute('aria-hidden','true');ghost.inert=true;Object.assign(ghost.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});document.body.appendChild(ghost);setTimeout(()=>ghost.remove(),350)}catch{}}
 try{if(typeof navigator.vibrate==='function')navigator.vibrate(10)}catch{}
}
window.MarcoEffects=Object.assign(window.MarcoEffects||{},{confetti:flowDeleteEffect});
})();
