// Realistic red roses (inline SVG, shaded petals) + forced black theme. No build step needed.
(()=>{const R=document.documentElement;
const dark=()=>R.getAttribute("data-bs-theme")!=="dark"&&R.setAttribute("data-bs-theme","dark");dark();
new MutationObserver(dark).observe(R,{attributes:true,attributeFilter:["data-bs-theme"]});
const D="M100 102C54 102 26 62 42 34C58 6 142 6 158 34C174 62 146 102 100 102Z",E="M46 36C62 10 138 10 154 36";
const pt=(g,s,a)=>`<g transform="rotate(${a} 100 100) translate(100 100) scale(${s}) translate(-100 -100)"><path d="${D}" fill="url(#${g})" stroke="#150002" stroke-opacity=".55" stroke-width="1.6"/><path d="${E}" fill="none" stroke="#ff9aa4" stroke-opacity=".38" stroke-width="2.6" stroke-linecap="round"/></g>`;
const ring=(n,s,o,g)=>Array.from({length:n},(_,i)=>pt(g,s,o+i*360/n)).join("");
const gr=(id,a,b,c)=>`<radialGradient id="${id}" cx=".5" cy=".1" r="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
const ROSE=`<defs>${gr("rA","#c81e30","#760b18","#2a0208")}${gr("rB","#e0303f","#a50f1f","#470310")}${gr("rC","#f25566","#c8202f","#650008")}<radialGradient id="rD" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff7a88"/><stop offset=".6" stop-color="#c8202f"/><stop offset="1" stop-color="#5a0009"/></radialGradient></defs><ellipse cx="100" cy="108" rx="96" ry="92" fill="#000" opacity=".4"/>${ring(8,1,0,"rA")}${ring(7,.8,20,"rB")}${ring(6,.62,8,"rB")}${ring(5,.44,30,"rC")}${ring(4,.28,0,"rC")}<circle cx="100" cy="100" r="13" fill="url(#rD)" stroke="#5a0009" stroke-width="1.6"/><path d="M100 93a7 7 0 1 1-7 7a13 13 0 1 1 13 13" fill="none" stroke="#7a000c" stroke-width="2" stroke-linecap="round"/>`;
const add=(el,list)=>list.forEach(([s,x,y,r,o])=>el.insertAdjacentHTML("afterbegin",`<svg class="rose-deco" viewBox="0 0 200 200" aria-hidden="true" style="width:${s}vmin;height:${s}vmin;left:${x}%;top:${y}%;transform:rotate(${r}deg);opacity:${o}">${ROSE}</svg>`));
let sd=11;const r=()=>(sd=sd*16807%2147483647)/2147483647;
const edge=(n,a,b,o1,o2,y0=-6,y1=100)=>Array.from({length:n},(_,i)=>[a+r()*(b-a),i%2?70+r()*24:-34+r()*24,y0+i*((y1-y0)/n)+r()*5,r()*360,o1+r()*(o2-o1)]);
const w=document.getElementById("welcome");w&&add(w,edge(14,22,46,.85,1));
document.querySelectorAll("#root section").forEach(s=>add(s,edge(4,18,34,.45,.7)));})();
