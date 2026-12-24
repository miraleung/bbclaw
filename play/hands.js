window.Hands={};
Hands.drawing=({B,E,row,stage,solution,feedback,select})=>{
 const canvas=LessonKit.svg("Drawing paper");canvas.setAttribute("viewBox","0 0 800 450");canvas.classList.add("paper");stage.append(canvas);
 let ink="#2a5366",width=12,strokes=B.load("paintStrokes",[]),redo=[],current=null;
 const paint=()=>{
   canvas.replaceChildren();for(const s of strokes){
     LessonKit.shape(canvas,"polyline",{points:s.points.join(" "),fill:"none",stroke:s.ink,"stroke-width":s.width,"stroke-linecap":"round","stroke-linejoin":"round"});
   }
 };
 const colors=[["Blue","#2a5366"],["Cherry","#cf4359"],["Sun","#efaa22"],["Leaf","#368a63"],["Purple","#8356ad"],["Eraser","#ffffff"]];
 const palette=E("div",{class:"swatches"});
 colors.forEach(([name,color])=>palette.append(E("button",{text:name,"aria-pressed":color===ink,style:"border-bottom:6px solid "+color,onclick:e=>{ink=color;for(const b of palette.children)b.setAttribute("aria-pressed",String(b===e.currentTarget))}})));
 const point=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(canvas.getScreenCTM().inverse());return Math.round(p.x)+","+Math.round(p.y)};
 canvas.onpointerdown=e=>{
   if(current)return;const start=point(e);canvas.setPointerCapture(e.pointerId);current={id:e.pointerId,ink,width,points:[start,start]};strokes.push(current);redo=[];paint();
 };
 canvas.onpointermove=e=>{if(current?.id!==e.pointerId)return;current.points.push(point(e));canvas.lastChild.setAttribute("points",current.points.join(" "))};
 const save=()=>B.save("paintStrokes",strokes);
 canvas.onlostpointercapture=()=>{current=null;save()};
 const prompts=[["Draw a snail","🐌"],["Draw a house","🏠"],["Draw a tree","🌳"],["Draw a butterfly","🦋"],["Draw a sun","☀️"],["Draw a boat","⛵"]];
 const pick=i=>{solution(prompts[i][1]);feedback.textContent=prompts[i][0]};
 row.append(select("Drawing idea",prompts.map(p=>p[0]),pick),select("Brush width",["Medium brush","Thin brush","Wide brush"],i=>width=[12,5,26][i]),E("button",{text:"Undo",onclick:()=>{if(strokes.length)redo.push(strokes.pop());paint();save()}}),E("button",{text:"Redo",onclick:()=>{if(redo.length)strokes.push(redo.pop());paint();save()}}),E("button",{text:"Fresh paper",onclick:()=>{if(strokes.length){redo=strokes.slice().reverse();strokes=[];paint();save()}}}),E("button",{text:"Save picture",onclick:()=>{
   const paper=canvas.cloneNode(true);paper.setAttribute("xmlns","http://www.w3.org/2000/svg");paper.setAttribute("style","background:white");const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(paper)],{type:"image/svg+xml"}));E("a",{download:"my-drawing.svg",href:url}).click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }}));stage.append(palette);paint();pick(0);
};
Hands.clock=({E,row,stage,solution,select,feedback,next})=>{
 const clock=LessonKit.svg("Clock face. Tap a number to move the selected hand.");clock.setAttribute("viewBox","0 0 320 320");
 const time=E("strong",{class:"clock-time"}),goal=E("h2");
 let hours=3,minutes=0,hand=0,level=0,targetH,targetM;
 const format=(h,m)=>h+":"+String(m).padStart(2,"0");
 function draw(){
   clock.replaceChildren();LessonKit.shape(clock,"circle",{cx:160,cy:160,r:150,fill:"#fff6d8",stroke:"#dcb55c","stroke-width":4});
   const end=(num,len)=>[160+len*Math.sin(num*Math.PI/6),160-len*Math.cos(num*Math.PI/6)];
   for(let i=1;i<=12;i++){const [x,y]=end(i,122);LessonKit.shape(clock,"text",{x,y:y+9,"text-anchor":"middle","font-size":27,style:"fill:#294c55"},i)}
   [[hours+minutes/60,73,"#407d96",12],[minutes/5,107,"#e48363",7]].forEach(([n,len,color,w])=>{const [x,y]=end(n,len);LessonKit.shape(clock,"line",{x1:160,y1:160,x2:x,y2:y,stroke:color,"stroke-width":w,"stroke-linecap":"round"})});
   time.textContent=format(hours,minutes);feedback.textContent=(hours===targetH&&minutes===targetM)?"★ The hands match!":"Choose a hand, then tap or drag it around the clock.";
 }
 function challenge(){const start=1+Math.floor(Math.random()*12);targetM=level===0?0:level===1?[15,30,45][Math.floor(Math.random()*3)]:5*Math.floor(Math.random()*12);targetH=level===3?start%12+1:start;
   goal.textContent=level===3?"One hour after "+format(start,targetM):"Make "+format(targetH,targetM);solution(format(targetH,targetM)+" · Short hand near "+targetH+". Long hand on "+(targetM/5||12)+".");draw()}
 LessonKit.drag(clock,(x,y)=>{const angle=(Math.atan2(x-160,160-y)+2*Math.PI)%(2*Math.PI),number=Math.round(angle*6/Math.PI)%12;if(hand===0)hours=number||12;else minutes=number*5;draw()});
 row.append(select("Clock chapter",["Hours","Quarter hours","Five minutes","One hour later"],n=>{level=n;challenge()}),select("Move hand",["Short hour hand","Long minute hand"],n=>hand=n),E("button",{text:"New time",onclick:challenge}));
 stage.append(goal,clock,time);challenge();
};
Hands.bricks=({E,row,stage,solution,feedback,select})=>{
 const plans={Tower:["..11..","..22..","..33..","..11..","..22.."],Bridge:["......","......",".1111.",".2..2.",".3..3."],Boat:["..2...","..22..","..222.","111111",".3333."],Rocket:["..22..",".2222.",".1111.",".1331.","33..33"],"Free build":Array(5).fill("......")};
 const names=Object.keys(plans),colors=["#fcfbf3","#e8785d","#e8b649","#56a6b5"];
 let plan=plans.Tower,board,ink=1,free=false;
 const grid=E("div",{class:"brick-grid"}),guide=E("p");
 function paint(){
   grid.replaceChildren();let remaining=0,next=-1;
   for(let r=4;r>=0;r--)for(let c=0;c<6;c++){const i=r*6+c;if(plan[r][c]!=='.'&&!board[i]){remaining++;if(next<0)next=i}}
   board.forEach((v,i)=>{const r=Math.floor(i/6),c=i%6,g=plan[r][c];grid.append(E("button",{class:"stud "+(i===next?"next-stud":""),style:"--brick:"+colors[v],text:v?"●":i===next?"＋":"·","aria-label":`Row ${r+1}, column ${c+1}`,onclick:()=>{if(free)board[i]=v===ink?0:ink;else if(g!=='.')board[i]=v?0:Number(g);paint()}}))});
   guide.textContent=free?"Choose a brick color. Tap a space to build.":remaining?"Snap a brick onto the glowing spot.":"★ Your model is complete!";
 }
 function start(i){plan=plans[names[i]];free=names[i]==="Free build";board=Array(30).fill(0);solution(free?"Build any shape you imagine.":plan.map(r=>[...r].map(x=>({"1":"🟥","2":"🟨","3":"🟦",".":"⬜"})[x]).join("")).join("\n"));paint()}
 row.append(select("Building guide",names,start),select("Free build color",["Coral brick","Gold brick","Blue brick"],i=>ink=i+1),E("button",{text:"Take apart",onclick:()=>{board.fill(0);paint()}}));stage.append(guide,grid);start(0);
};
Hands.alphabet=({E,B,row,stage,solution,select,feedback,shuffle})=>{
 let language="en",letter="A",puzzle=false;
 const lang=select("Alphabet language",["English","Français"],i=>{language=i?"fr":"en";render()}),letters=E("div",{class:"letter-rail"});
 const first=w=>BabyVocabulary.normalize(w[language]).charAt(0).toUpperCase();
 const speak=s=>{B.stop();B.speak(s,B.voiceLang(language))};
 function render(){
   const words=BabyVocabulary.words.filter(w=>first(w)===letter),word=shuffle(words)[0];
   const fallback={fr:{W:["🛤️","wagon"],X:["🎶","xylophone"],Y:["🛥️","yacht"]},en:{X:["🎶","xylophone"]}};
   const [icon,label]=word?[word.emoji,word[language]]:fallback[language]?.[letter]||["🔤",letter];
   const pieces=shuffle([letter,...shuffle([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(c=>c!==letter)).slice(0,2)]);
   stage.replaceChildren(E("button",{class:"alphabet-picture",text:icon,onclick:()=>speak(label)}),E("h2",{text:puzzle?label:letter+" "+letter.toLowerCase()+" · "+label}));
   if(puzzle)stage.append(E("div",{class:"choices"},pieces.map(c=>E("button",{text:c,onclick:()=>{feedback.textContent=c===letter?"★ "+letter+" · "+label:"Try another letter.";speak(c)}}))));
   solution(letter+" · "+label);feedback.textContent="";
 }
 for(const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")letters.append(E("button",{text:c,onclick:()=>{letter=c;render();speak(c)}}));
 row.append(lang,select("Letter game",["Meet letters","Find the first letter"],i=>{puzzle=!!i;render()}),E("button",{text:"Another word",onclick:render}));stage.after(letters);stage.parentNode.parentNode.append(letters);render();
};
Hands.hanzi=async({B,E,row,stage,solution,select,feedback})=>{
 const words=[["山","⛰️","高山"],["水","💧","水滴"],["木","🌳","木材"],["火","🔥","火焰"],["日","☀️","日光"],["月","🌙","月球"],["雨","🌧️","雨量"],["田","🌾","田野"],["河","🏞️","河流"],["林","🌲","森林"],["植","🌱","植物"],["物","🌿","生物"],["光","🔆","光线"],["能","🔋","能量"],["量","⚖️","测量"],["科","🔬","科学"],["学","📚","学习"],["察","🔎","观察"],["环","🌍","环境"],["境","🏞️","环境"],["温","🌡️","温度"],["度","📏","角度"],["流","🌊","流动"],["想","💭","想象"]];
 const svg=LessonKit.svg("Trace the highlighted stroke from the green dot");svg.setAttribute("viewBox","0 0 1024 1024");const title=E("h2");stage.append(title,svg);
 let data;try{const res=await fetch("strokes.json");if(!res.ok)throw Error();data=await res.json()}catch{feedback.textContent="Character data could not load. Reload to try again.";return}
 let idx=0,stroke=0,path=[];
 function draw(){
   const [ch,icon,w]=words[idx],s=data[ch];title.textContent=icon+" "+w+" · "+BabyVocabulary.pinyin(w);
   svg.replaceChildren();const g=LessonKit.shape(svg,"g",{transform:"translate(0 900) scale(1 -1)"});
   s.strokes.forEach((d,i)=>LessonKit.shape(g,"path",{d,fill:i<stroke?"#367c69":i===stroke?"#ebba62":"#d8dfdb"}));
   if(stroke<s.medians.length){const [x,y]=s.medians[stroke][0];LessonKit.shape(g,"circle",{cx:x,cy:y,r:25,fill:"#21896d"});}
   feedback.textContent=stroke===s.strokes.length?"★ 写好了！":"从绿点开始，顺着金色笔画写。";
   solution(ch+" · "+w+" · "+s.strokes.length+" 笔");
 }
 LessonKit.drag(svg,(x,y,e)=>{if(e.type==="pointerdown")path=[];path.push([x,900-y]);if(path.length>1){const prev=path.at(-2);LessonKit.shape(svg,"line",{x1:prev[0],y1:900-prev[1],x2:x,y2:y,stroke:"#4887a3","stroke-width":23,"stroke-linecap":"round"})}});
 svg.onpointerup=()=>{
   const median=data[words[idx][0]].medians[stroke];if(!median||!path.length)return;
   const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let cursor=0;
   const follows=median.every(p=>{while(cursor<path.length&&dist(path[cursor],p)>115)cursor++;return cursor<path.length});
   if(follows&&dist(path[0],median[0])<115&&dist(path.at(-1),median.at(-1))<115)stroke++;
   draw();
 };
 row.append(select("选择汉字",words.map(w=>w[1]+" "+w[0]+" · "+w[2]),i=>{idx=i;stroke=0;draw()}),E("button",{text:"再写一次",onclick:()=>{stroke=0;draw()}}),E("button",{text:"🔊 读一读",onclick:()=>B.speak(words[idx][2],"zh-CN")}));draw();
};
