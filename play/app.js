(() => {
 const B=BabyApps,E=B.el,query=new URLSearchParams(location.search);
 const id=query.get("app")||query.get("practice")||"algorithms",course=PlayCatalog[id];
 const {main}=B.shell({title:course?.title||((document.referrer&&sessionStorage.getItem("exerciseTitle"))||id.replaceAll("_"," "))+" games",icon:course?.icon||"✦",help:"Choose any chapter. Play by tapping the pieces. The answer starts face up. Hide solutions for a guessing game, then flip the card whenever you like."});
 const select=(label,items,change)=>{const s=E("select",{"aria-label":label});items.forEach((name,i)=>s.append(E("option",{value:i,text:name})));s.onchange=()=>change(Number(s.value));return s};
 const shuffle=items=>{const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const row=E("div",{class:"controls"}),stage=E("section",{class:"game-board"}),side=E("aside",{class:"answer-panel"}),feedback=E("p",{class:"feedback",role:"status"});
 let answer="",hide=false,flipped=false,chapter=0,round=0;
 const card=E("button",{class:"answer-card",onclick:()=>{flipped=!flipped;displayAnswer()}}),toggle=E("button",{text:"Hide solutions",onclick:()=>{hide=!hide;flipped=false;displayAnswer()}});
 function displayAnswer(){const shown=hide===flipped;card.replaceChildren(E("small",{text:shown?"Solution":"Solution · face down"}),E("strong",{text:shown?answer:"Tap to flip ↻"}));card.setAttribute("aria-expanded",String(shown));toggle.textContent=hide?"Show solutions":"Hide solutions";toggle.setAttribute("aria-pressed",String(hide))}
 function solution(text){answer=text;flipped=false;displayAnswer()}
 side.append(card,toggle);
 main.append(row,E("div",{class:"game-spread"},[stage,side]),feedback);
 const next=E("button",{text:"New game ↻",onclick:()=>{round++;render()}});
 const listen=E("button",{text:"🔊 Listen",onclick:()=>{B.stop();B.speak(stage.innerText)}});
 function choose(title,choices,correct,why){
   const prompt=E("h2",{text:title}),tray=E("div",{class:"choices"});
   for(const choice of shuffle(choices))tray.append(E("button",{text:choice,onclick:e=>{
     if(choice===correct){feedback.textContent="★ "+why;e.currentTarget.classList.add("won")}
     else feedback.textContent="Try another piece. "+title;
   }}));
   stage.append(prompt,tray);solution(correct+" · "+why);
 }
 const api={B,E,row,stage,side,feedback,solution,select,next,choose,shuffle};
 if(window.Hands[id]){window.Hands[id](api);return}
 const experiments=window.Experiments[id]||[];
 const chapters=[...(course?.chapters||[]),...experiments];
 if(!chapters.length){stage.textContent="Choose a game from the library.";side.hidden=true;return}
 let kind=0;
 row.append(select("Chapter",chapters.map(c=>c.name),n=>{chapter=n;round=0;render()}));
 const modes=select("Game",["Build the path","Find the missing piece","Find the start"],n=>{kind=n;render()});
 row.append(modes,next,listen);
 function render(){
   B.stop();stage.replaceChildren();feedback.textContent="";const c=chapters[chapter];modes.hidden=!!c.play;
   if(c.play){c.play(api,round);return}
   const steps=c.steps.slice();stage.append(E("p",{class:"concept",text:c.name}));
   if(kind===1||kind===2){
     const i=kind===2?0:round%3;stage.append(E("div",{class:"path"},steps.map((s,j)=>E("span",{text:j===i?"?":s}))));
     choose(c.goal,steps,steps[i],c.why);return;
   }
   let index=0;
   const slots=E("div",{class:"path"},steps.map((s,i)=>E("span",{text:String(i+1)}))),tray=E("div",{class:"choices"});
   stage.append(E("h2",{text:c.goal}),slots,tray);
   shuffle(steps).forEach(step=>tray.append(E("button",{text:step,onclick:e=>{
     if(step!==steps[index]){feedback.textContent=index?"What happens after "+steps[index-1]+"?":"Which piece starts the experiment?";return}
     slots.children[index++].textContent=step;e.currentTarget.disabled=true;feedback.textContent=index===3?"★ "+c.why:"What comes next?";
   }})));solution(steps.join(" → ")+" · "+c.why);
 }
 render();
})();
