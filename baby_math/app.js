(() => {
  const {el:E,shell}=BabyApps;
  const {main}=shell({title:"Number Playground",icon:"🔢",help:"Tap a tower to change its number. Tap the sign to switch games. Play moves the blocks to the answer."});
  let first=3,second=2,subtract=false,finished=false;
  const row=E("div",{class:"tower-equation"});
  const group=(label,action)=>E("button",{"aria-label":label,onclick:action});
  const left=group("Change first tower",()=>{first=(first+1)%11;if(subtract)second=Math.min(second,first);draw()});
  const right=group("Change second tower",()=>{second=(second+1)%((subtract?first:10)+1);draw()});
  const sign=group("Switch addition or subtraction",()=>{subtract=!subtract;if(subtract)second=Math.min(second,first);draw()});
  const answer=group("Play equation",play);
  function tower(count,split){
    return E("span",{class:"tower"},Array.from({length:count},(_,i)=>E("i",{class:i<split?"coral":"aqua"})));
  }
  function draw(){
    finished=false;
    left.replaceChildren(tower(first,first),String(first));
    right.replaceChildren(tower(second,0),String(second));
    sign.textContent=subtract?"−":"+";
    answer.replaceChildren(E("span",{class:"tower play-mark",text:"▶"}),"?");
    hint.textContent="Tap a tower to change it. Play to see what happens.";
  }
  function play(){
    if(finished)draw();
    const total=subtract?first-second:first+second;
    answer.replaceChildren(tower(total,first),String(total));
    const source=[...left.querySelectorAll("i"),...right.querySelectorAll("i")];
    const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
    answer.querySelectorAll("i").forEach((tile,i)=>{
      const a=source[i].getBoundingClientRect(),b=tile.getBoundingClientRect();
      if(!reduce)tile.animate([{transform:`translate(${a.x-b.x}px,${a.y-b.y}px)`},{transform:"translate(0,0)"}],{duration:650,delay:i*25,fill:"backwards"});
    });
    if(subtract) [...left.querySelectorAll("i")].slice(total).forEach(tile=>tile.style.opacity=".18");
    hint.textContent=subtract?`${first} take away ${second} leaves ${total}.`:`${first} and ${second} together make ${total}.`;
    finished=true;
  }
  const hint=E("p",{class:"math-explanation",role:"status"});
  row.append(left,sign,right,E("b",{text:"="}),answer);
  main.append(row,hint);
  draw();
})();
