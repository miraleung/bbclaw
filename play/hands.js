window.Hands={};
Hands.drawing=({B,E,row,stage,solution,feedback,select})=>{
 const canvas=LessonKit.svg("Drawing paper");canvas.setAttribute("viewBox","0 0 800 450");canvas.classList.add("paper");stage.append(canvas);
 let ink="#2a5366",width=12,strokes=B.load("paintStrokes",[]).slice(-180),redo=[],current=null;
 const paint=()=>{
   canvas.replaceChildren();
   const defs=LessonKit.shape(canvas,"defs",{});
   const art=LessonKit.shape(canvas,"g",{});
   let maskSeq=0;
   strokes.forEach((s,idx)=>{
     if(s.ink==="erase"){
       const id="erase-mask-"+(++maskSeq);
       const mask=LessonKit.shape(defs,"mask",{id});
       LessonKit.shape(mask,"rect",{x:0,y:0,width:800,height:450,fill:"#fff"});
       LessonKit.shape(mask,"polyline",{points:s.points.join(" "),fill:"none",stroke:"#000","stroke-width":s.width*1.4,"stroke-linecap":"round","stroke-linejoin":"round"});
       const wrapped=LessonKit.shape(canvas,"g",{mask:`url(#${id})`});
       while(art.firstChild)wrapped.append(art.firstChild);
       art.append(wrapped);
     } else {
       LessonKit.shape(art,"polyline",{points:s.points.join(" "),fill:"none",stroke:s.ink,"stroke-width":s.width,"stroke-linecap":"round","stroke-linejoin":"round","data-stroke":idx});
     }
   });
 };
 const colors=[["Blue","#2a5366"],["Cherry","#cf4359"],["Sun","#efaa22"],["Leaf","#368a63"],["Purple","#8356ad"],["Eraser","erase"]];
 const palette=E("div",{class:"swatches"});
 colors.forEach(([name,color])=>palette.append(E("button",{text:name,"aria-pressed":color===ink,style:"border-bottom:6px solid "+(color==="erase"?"#94a3b8":color),onclick:e=>{ink=color;for(const b of palette.children)b.setAttribute("aria-pressed",String(b===e.currentTarget))}})));
 const point=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(canvas.getScreenCTM().inverse());return [Math.round(p.x),Math.round(p.y)]};
 canvas.onpointerdown=e=>{
   if(current)return;const [x,y]=point(e),start=x+","+y;canvas.setPointerCapture(e.pointerId);current={id:e.pointerId,ink,width,lastX:x,lastY:y,points:[start,start]};strokes.push(current);if(strokes.length>180)strokes.shift();redo=[];paint();
 };
 canvas.onpointermove=e=>{
   if(current?.id!==e.pointerId)return;
   const [x,y]=point(e);
   if(Math.hypot(x-current.lastX,y-current.lastY)<3)return;
   current.lastX=x;current.lastY=y;
   current.points.push(x+","+y);
   if(current.ink==="erase")paint();
   else {
     const node=canvas.querySelector(`polyline[data-stroke="${strokes.length-1}"]`);
     if(node)node.setAttribute("points",current.points.join(" "));
   }
 };
 const save=()=>B.save("paintStrokes",strokes.slice(-180).map(({ink:i,width:w,points:p})=>({ink:i,width:w,points:p})));
 canvas.onlostpointercapture=()=>{current=null;save()};
 const prompts=[["Draw a snail","🐌"],["Draw a house","🏠"],["Draw a tree","🌳"],["Draw a butterfly","🦋"],["Draw a sun","☀️"],["Draw a boat","⛵"],["Mirror a wing","🦋 · Draw a center line. Give the second wing the same outline, facing the other way."],["Draw near and far","🌳 · Draw two trees. Make the farther tree smaller and higher on the page."],["Show an overlap","🍊🍐 · Draw one fruit in front. Stop the back fruit’s outline where the front one covers it."],["Build an outline","🐈 · Start with an oval body and a circle head. Join them into one outline."],["Show light and shadow","☀️ 🧊 · Put a sun on one side of a cube. Shade the face pointing away."],["Draw a repeating pattern","🍃 · Repeat a leaf and a dot. Change the spacing while keeping their order."]];
 const pick=i=>{solution(prompts[i][1]);feedback.textContent=prompts[i][0]};
 row.append(select("Drawing idea",prompts.map(p=>p[0]),pick),select("Brush width",["Medium brush","Thin brush","Wide brush"],i=>width=[12,5,26][i]),E("button",{text:"Undo",onclick:()=>{if(strokes.length)redo.push(strokes.pop());paint();save()}}),E("button",{text:"Redo",onclick:()=>{if(redo.length)strokes.push(redo.pop());paint();save()}}),E("button",{text:"Fresh paper",onclick:()=>{if(strokes.length){redo=strokes.slice().reverse();strokes=[];paint();save()}}}),E("button",{text:"Save picture",onclick:()=>{
   const paper=canvas.cloneNode(true);paper.setAttribute("xmlns","http://www.w3.org/2000/svg");paper.setAttribute("style","background:white");const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(paper)],{type:"image/svg+xml"}));E("a",{download:"my-drawing.svg",href:url}).click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }}));stage.append(palette);paint();pick(0);
};
Hands.clock=({B,E,row,stage,solution,select,feedback,next})=>{
 const clock=LessonKit.svg("Clock face. Tap a number to move the selected hand.");clock.setAttribute("viewBox","0 0 320 320");
 const time=E("strong",{class:"clock-time"}),goal=E("h2");
 let hours=3,minutes=0,pm=false,use24=false,hand=0,level=0,targetH,targetM,prevDragMin=null;
 const format=(h,m)=>{
   if(use24){const h24=(h%12)+(pm?12:0);return String(h24).padStart(2,"0")+":"+String(m).padStart(2,"0");}
   return h+":"+String(m).padStart(2,"0");
 };
 const spokenTime=(h,m)=>m===0?`${h} o'clock`:m===15?`quarter past ${h}`:m===30?`half past ${h}`:m===45?`quarter to ${h%12+1}`:`${h} ${m<10?"oh "+m:m}`;
 function draw(){
   clock.replaceChildren();
   LessonKit.shape(clock,"circle",{cx:160,cy:160,r:150,fill:pm?"#e4eef8":"#fff6d8",stroke:pm?"#5c8ab5":"#dcb55c","stroke-width":4});
   const end=(num,len)=>[160+len*Math.sin(num*Math.PI/6),160-len*Math.cos(num*Math.PI/6)];
   for(let m=0;m<60;m++){
     const [x1,y1]=end(m/5,m%5===0?140:144),[x2,y2]=end(m/5,148);
     LessonKit.shape(clock,"line",{x1,y1,x2,y2,stroke:m%5===0?"#6b8288":"#b8c6c9","stroke-width":m%5===0?2.5:1.2});
   }
   for(let i=1;i<=12;i++){const [x,y]=end(i,120);LessonKit.shape(clock,"text",{x,y:y+9,"text-anchor":"middle","font-size":26,style:"fill:#294c55"},i)}
   [[hours+minutes/60,73,"#407d96",12],[minutes/5,107,"#e48363",7]].forEach(([n,len,color,w],handIdx)=>{
     const [x,y]=end(n,len);
     LessonKit.shape(clock,"line",{x1:160,y1:160,x2:x,y2:y,stroke:color,"stroke-width":w,"stroke-linecap":"round","data-hand":handIdx});
     LessonKit.shape(clock,"circle",{cx:x,cy:y,r:16,fill:color,stroke:"#fff","stroke-width":3,"data-hand":handIdx,style:"cursor:grab"});
     LessonKit.shape(clock,"circle",{cx:x,cy:y,r:28,fill:"transparent","data-hand":handIdx,style:"cursor:grab"});
   });
   time.textContent=format(hours,minutes)+(use24?"":(pm?" PM 🌙":" AM ☀️"));
   feedback.textContent=(hours===targetH&&minutes===targetM)?"★ The hands match! "+spokenTime(hours,minutes)+"!":"Drag either hand around the clock — minute hand automatically turns the hour hand past 12!";
 }
 function challenge(){const start=1+Math.floor(Math.random()*12);targetM=level===0?0:level===1?[15,30,45][Math.floor(Math.random()*3)]:level===7?Math.floor(Math.random()*60):5*Math.floor(Math.random()*12);targetH=level===3?start%12+1:start;
   if(level>=4&&level<=6){
     const startM=5*Math.floor(Math.random()*12);
     const change=level===4?25:level===5?-35:95;
     const sum=(start*60+startM+change+720)%720;
     targetH=Math.floor(sum/60)||12;targetM=sum%60;
     hours=start;minutes=startM;
     goal.textContent=format(start,startM)+" · "+Math.abs(change)+" minutes "+(change<0?"earlier":"later");
     solution(format(targetH,targetM)+" · Count "+Math.abs(change)/5+" five-minute steps "+(change<0?"back":"forward")+". Dragging past 12 automatically turns the short hour hand.");draw();return;
   }
   goal.textContent=level===3?"One hour after "+format(start,targetM):"Make "+format(targetH,targetM);solution(format(targetH,targetM)+" ("+spokenTime(targetH,targetM)+") · Short hand near "+targetH+". Long hand at "+targetM+" min.");draw()}
 LessonKit.drag(clock,(x,y,e)=>{
   if(e.type==="pointerdown"){
     if(e.target.hasAttribute("data-hand")){hand=Number(e.target.dataset.hand);handMenu.value=hand}
     prevDragMin=minutes;
   }
   const angle=(Math.atan2(x-160,160-y)+2*Math.PI)%(2*Math.PI);
   if(hand===0){
     hours=(Math.round(angle*6/Math.PI)%12)||12;
   } else {
     const newMin=level===7?Math.round(angle*30/Math.PI)%60:(Math.round(angle*6/Math.PI)%12)*5;
     if(prevDragMin!==null){
       if(prevDragMin>=45&&newMin<=15){hours=hours%12+1;if(hours===12)pm=!pm;}
       else if(prevDragMin<=15&&newMin>=45){if(hours===12)pm=!pm;hours=(hours+10)%12+1;}
     }
     minutes=newMin;prevDragMin=newMin;
   }
   draw();
 });
 const handMenu=select("Move hand",["Short hour hand","Long minute hand"],n=>hand=n);
 const ampmBtn=E("button",{text:"☀️ AM / PM",onclick:()=>{pm=!pm;draw()}});
 const h24Btn=E("button",{text:"24h",onclick:()=>{use24=!use24;h24Btn.setAttribute("aria-pressed",String(use24));draw()}});
 row.append(select("Clock chapter",["Hours","Quarter hours","Five minutes","One hour later","Travel forward","Count backward","Cross an hour","Exact minutes"],n=>{level=n;challenge()}),handMenu,ampmBtn,h24Btn,E("button",{text:"🔊 Say time",onclick:()=>{B.stop();B.speak(spokenTime(hours,minutes),"en-CA")}}),E("button",{text:"New time",onclick:challenge}));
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
 row.append(E("a",{class:"button",href:"?app=cad&chapter=Build+from+a+blueprint",text:"Build in 3D"}),select("Building guide",names,start),select("Free build color",["Coral brick","Gold brick","Blue brick"],i=>ink=i+1),E("button",{text:"Take apart",onclick:()=>{board.fill(0);paint()}}));stage.append(guide,grid);start(0);
};
Hands.alphabet=({E,B,row,stage,solution,select,feedback,shuffle})=>{
 let language="en",letter="A",puzzle=0,hideModel=false;
 const lang=select("Alphabet language",["English","Français"],i=>{language=i?"fr":"en";render()}),letters=E("div",{class:"letter-rail"});
 const first=w=>BabyVocabulary.normalize(w[language]).charAt(0).toUpperCase();
 const speak=(s,word)=>{
   B.stop();
   if(word)return B.speakMultilingual(word,language);
   B.speak(s,B.voiceLang(language));
 };
 function render(){
   const words=BabyVocabulary.words.filter(w=>first(w)===letter),word=shuffle(puzzle===2?words.filter(w=>[...w[language]].length<=9):words)[0];
   const fallback={fr:{W:["🛤️","wagon"],X:["🎶","xylophone"],Y:["🛥️","yacht"]},en:{X:["🎶","xylophone"]}};
   const [icon,label]=word?[word.emoji,word[language]]:fallback[language]?.[letter]||["🔤",letter];
   const pieces=shuffle([letter,...shuffle([..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].filter(c=>c!==letter)).slice(0,2)]);
   const heading=E("h2",{text:puzzle===0?letter+" "+letter.toLowerCase()+" · "+label:puzzle===1?"＿"+label.slice(1):hideModel?"🔊 Listen & spell":label});
   stage.replaceChildren(E("button",{class:"alphabet-picture",text:icon,onclick:()=>speak(label,word)}),heading);
   if(puzzle===2){
     const glyphs=[...label.toLocaleUpperCase(language)].filter(c=>/\p{L}/u.test(c)),placed=[];
     const paper=E("output",{class:"word-tiles"});
     const pool=E("div",{class:"spell-tiles"});
     function paintWord(){paper.textContent=glyphs.map((ch,i)=>placed[i]||"＿").join(" ")}
     for(const ch of shuffle(glyphs))pool.append(E("button",{text:ch,onclick:e=>{
       if(ch!==glyphs[placed.length]){feedback.textContent=language==="fr"?"Écoute le mot, puis regarde la lettre suivante.":"Listen and look for the next letter.";return}
       placed.push(ch);e.currentTarget.disabled=true;paintWord();
       if(placed.length===glyphs.length){heading.textContent=label;feedback.textContent="★ "+label;speak(label,word)}
     }}));
     stage.append(paper,pool);paintWord();
   }
   if(puzzle===1)stage.append(E("div",{class:"choices"},pieces.map(c=>E("button",{text:c,onclick:()=>{if(c===letter){heading.textContent=letter+" · "+label;feedback.textContent="★ "+letter+" · "+label;speak(label,word)}else{feedback.textContent="Try another letter.";speak(c)}}}))));
   solution(letter+" · "+label);feedback.textContent="";
 }
 for(const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")letters.append(E("button",{text:c,onclick:()=>{letter=c;render();speak(c)}}));
 const blindBtn=E("button",{text:"🙈 Hard mode",onclick:()=>{hideModel=!hideModel;blindBtn.setAttribute("aria-pressed",String(hideModel));render()}});
 row.append(lang,select("Letter game",["Meet letters","Find the first letter","Build the word"],i=>{puzzle=i;render()}),blindBtn,E("button",{text:"Another word",onclick:render}));stage.parentNode.parentNode.append(letters);render();
};
Hands.hanzi=async({B,E,row,stage,solution,select,feedback})=>{
 const groups={
   "起步汉字":[
     ["山", "⛰️", "高山"],
     ["水", "💧", "水滴"],
     ["木", "🌳", "木材"],
     ["火", "🔥", "火焰"],
     ["日", "☀️", "日光"],
     ["月", "🌙", "月球"],
     ["雨", "🌧️", "雨量"],
     ["田", "🌾", "田野"],
     ["河", "🏞️", "河流"],
     ["林", "🌲", "森林"],
     ["植", "🌱", "植物"],
     ["物", "🌿", "生物"],
     ["光", "🔆", "光线"],
     ["能", "🔋", "能量"],
     ["量", "⚖️", "测量"],
     ["科", "🔬", "科学"],
     ["学", "📚", "学习"],
     ["察", "🔎", "观察"],
     ["环", "🌍", "环境"],
     ["境", "🏞️", "环境"],
     ["温", "🌡️", "温度"],
     ["度", "📏", "角度"],
     ["流", "🌊", "流动"],
     ["想", "💭", "想象"]
   ],
   "自然与环境":[
     ["风", "🌬️", "微风", "微风吹动树叶。"],
     ["云", "☁️", "云朵", "云朵遮住了太阳。"],
     ["雪", "❄️", "雪花", "雪花落在手套上。"],
     ["根", "🌱", "树根", "树根从土里吸收水分。"],
     ["芽", "🌿", "发芽", "豆子发芽了。"],
     ["叶", "🍃", "树叶", "秋天的树叶变黄了。"],
     ["种", "🌰", "种子", "把种子埋进湿土里。"],
     ["森", "🌲", "森林", "松鼠住在森林里。"],
     ["蝴", "🦋", "蝴蝶", "这只蝴蝶停在花上。"],
     ["蜂", "🐝", "蜜蜂", "蜜蜂从花上采蜜。"],
     ["鸟", "🦜", "鸟巢", "鸟巢藏在树枝之间。"],
     ["湖", "🌊", "湖泊", "雨水流进湖泊。"],
     ["球", "🌎", "地球", "地球绕着太阳转。"],
     ["岸", "🏞️", "河岸", "芦苇长在河岸旁边。"]
   ],
   "科学与发明":[
     ["磁", "🧲", "磁铁", "磁铁能吸住一些金属。"],
     ["电", "💡", "电路", "合上开关，电路接通了。"],
     ["力", "⚖️", "力量", "用更大的力量可以推动箱子。"],
     ["验", "🔬", "实验", "我们用实验来检验猜想。"],
     ["观", "🔎", "观察", "我们观察豆苗长高了多少。"],
     ["测", "📏", "测量", "用尺子测量桌子的长度。"],
     ["角", "📐", "角度", "两条边张开，角度变大。"],
     ["形", "🔺", "图形", "三角形是一种有三条边的图形。"],
     ["数", "🔢", "数字", "用数字记录每天的温度。"],
     ["反", "🪞", "反射", "镜子会反射光。"],
     ["热", "🌡️", "热量", "热量从较热的物体传向较冷的物体。"],
     ["蒸", "🌫️", "蒸发", "晒过的湿衣服变干，是因为水蒸发了。"],
     ["凝", "💧", "凝结", "水蒸气遇冷，可以凝结成小水滴。"],
     ["色", "🌈", "颜色", "雨后的彩虹有不同的颜色。"],
     ["轮", "🛞", "车轮", "圆圆的车轮可以滚动。"],
     ["器", "🛠️", "机器", "这台机器把纸裁成小方块。"],
     ["向", "🧭", "方向", "指南针能帮我们辨认方向。"],
     ["声", "🎵", "声音", "风吹过窗边，发出轻轻的声音。"]
   ],
   "社区与生活":[
     ["桥", "🌉", "桥梁", "桥梁把河的两岸连起来。"],
     ["站", "🚉", "车站", "爷爷在车站等公共汽车。"],
     ["医", "🏥", "医院", "医院里有许多照顾病人的人。"],
     ["洁", "🧹", "清洁", "我们一起清洁教室。"],
     ["路", "🚌", "路线", "地图上画着公交车的路线。"],
     ["城", "🏙️", "城市", "城市里有许多条街道。"],
     ["管", "🚰", "水管", "水沿着水管流进房子里。"],
     ["校", "🏫", "学校", "学校里有一片小花园。"],
     ["市", "🛒", "市场", "我们在市场买了新鲜蔬菜。"],
     ["护", "🛡️", "保护", "我们可以保护小鸟的家。"],
     ["骑", "🚲", "骑车", "她戴上头盔去骑车。"],
     ["道", "🛣️", "道路", "穿过道路前，要先看两边。"]
   ],
   "阅读与表达":[
     ["描", "🎨", "描写", "作者用几句话描写了下雨的样子。"],
     ["议", "💬", "讨论", "我们一起讨论故事的结尾。"],
     ["记", "📝", "记录", "他把观察到的变化记录下来。"],
     ["读", "📖", "阅读", "阅读时，我猜接下来会发生什么。"],
     ["故", "🎭", "故事", "奶奶讲了一个关于小狐狸的故事。"],
     ["象", "✨", "想象", "请想象自己站在月球上。"],
     ["疑", "🤔", "疑问", "我有一个疑问：鱼为什么能在水里呼吸？"],
     ["信", "🫶", "信任", "他们互相帮助，慢慢建立了信任。"],
     ["类", "🗂️", "分类", "我们按形状给积木分类。"],
     ["解", "🧩", "解释", "请解释你为什么选了这一块拼图。"],
     ["表", "🗣️", "表达", "他用自己的话表达想法。"],
     ["结", "🧠", "结论", "根据记录，我们得出了结论。"],
     ["章", "📚", "章节", "每个章节都有不同的内容。"],
     ["词", "📔", "词语", "我从故事里学会了一个新词语。"]
   ]
 };
 const topics=Object.keys(groups);
 let words=groups[topics[0]];
 const svg=LessonKit.svg("Trace the highlighted stroke from the green dot");svg.setAttribute("viewBox","0 0 1024 1024");const title=E("h2"),example=E("p",{lang:"zh-CN"});stage.append(title,svg,example);
 let data;try{const res=await fetch("strokes.json");if(!res.ok)throw Error();data=await res.json()}catch{feedback.textContent="Character data could not load. Reload to try again.";return}
 let idx=0,stroke=0,path=[];
 function draw(){
   const [ch,icon,w,sentence]=words[idx],s=data[ch];title.textContent=icon+" "+w;
   example.textContent=sentence||[s.simplified?"简体："+s.simplified:"",s.meaning].filter(Boolean).join(" · ");example.hidden=!example.textContent;example.lang=sentence?"zh-CN":"en";
   svg.replaceChildren();const g=LessonKit.shape(svg,"g",{transform:"translate(0 900) scale(1 -1)"});
   s.strokes.forEach((d,i)=>LessonKit.shape(g,"path",{d,fill:i<stroke?"#367c69":i===stroke?"#ebba62":"#d8dfdb"}));
   if(stroke<s.medians.length){const [x,y]=s.medians[stroke][0];LessonKit.shape(g,"circle",{cx:x,cy:y,r:25,fill:"#21896d"});}
   feedback.textContent=stroke===s.strokes.length?"★ 写好了！":"从绿点开始，顺着金色笔画写。";
   solution(ch+" · "+w+" · "+s.strokes.length+" 笔");
 }
 function sample(x,y){
   const next=[x,900-y],previous=path.at(-1);
   if(previous){
     const count=Math.max(1,Math.ceil(Math.hypot(x-previous[0],next[1]-previous[1])/28));
     for(let i=1;i<count;i++)path.push(previous.map((p,k)=>p+(next[k]-p)*i/count));
     LessonKit.shape(svg,"line",{x1:previous[0],y1:900-previous[1],x2:x,y2:y,stroke:"#4887a3","stroke-width":23,"stroke-linecap":"round"});
   }
   path.push(next);
 }
 LessonKit.drag(svg,(x,y,e)=>{
   if(e.type==="pointerdown")path=[];
   if(stroke<data[words[idx][0]].strokes.length)sample(x,y);
 });
 svg.onpointercancel=()=>{path=[];draw()};
 svg.onpointerup=e=>{
   const median=data[words[idx][0]].medians[stroke];if(!median||!path.length)return;
   const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
   sample(point.x,point.y);
   const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);let cursor=0;
   const follows=median.every(p=>{while(cursor<path.length&&dist(path[cursor],p)>115)cursor++;return cursor<path.length});
   const startOk=dist(path[0],median[0])<115,endOk=dist(path.at(-1),median.at(-1))<115;
   const reversed=!startOk&&dist(path[0],median.at(-1))<115;
   let hint="";
   if(follows&&startOk&&endOk)stroke++;
   else if(reversed)hint="方向反啦！从绿点开始往另一端写。";
   else if(!startOk)hint="先从绿点下笔哦！Start on the green dot.";
   else if(!endOk)hint="再顺着金色笔画写到末端！Trace all the way to the end.";
   else hint="慢慢沿着金色笔画的路线写。Follow the gold stroke.";
   path=[];draw();
   if(hint)feedback.textContent=hint;
 };
 const characters=E("select",{"aria-label":"选择汉字","lang":"zh-CN"});
 function reset(){stroke=0;path=[];draw()}
 characters.onchange=()=>{idx=Number(characters.value);reset()};
 function topic(i){
   words=groups[topics[i]];idx=0;
   characters.replaceChildren(...words.map(([ch,icon,w],j)=>E("option",{value:j,text:icon+" "+ch+" · "+w})));
   reset();
 }
 const topicsMenu=select("选择主题",topics,topic);
 const linkedWord=new URLSearchParams(location.search).get("word");
 const fromPicture=linkedWord&&BabyVocabulary.words.find(w=>w.zh===linkedWord);
 const shelf=characterShelf(E,(ch,model)=>{
   data[ch]=model;
   const entry=fromPicture?.zh.includes(ch)?[ch,fromPicture.emoji,fromPicture.zh]:Object.values(groups).flat().find(item=>item[0]===ch)||[ch,"",ch];
   words=[entry];idx=0;topicsMenu.selectedIndex=-1;
   characters.replaceChildren(E("option",{value:0,text:ch}));
   reset();
 },fromPicture?.zh);
 let demoTimer=null;
 function demo(){
   clearInterval(demoTimer);
   const [ch]=words[idx],s=data[ch];if(!s)return;
   let step=0,pt=0;stroke=0;draw();
   demoTimer=setInterval(()=>{
     if(step>=s.strokes.length){clearInterval(demoTimer);demoTimer=null;draw();return}
     const med=s.medians[step]||[];
     if(pt<med.length){
       draw();
       const g=svg.querySelector("g");
       const [mx,my]=med[pt++];
       LessonKit.shape(g,"circle",{cx:mx,cy:my,r:34,fill:"#ef4444",opacity:"0.85",stroke:"#fff","stroke-width":6});
     } else {
       step++;stroke=step;pt=0;draw();
     }
   },140);
 }
 row.append(topicsMenu,characters,shelf,
   E("button",{text:"👁 演示",onclick:demo}),
   E("button",{text:"再写一次",onclick:()=>{clearInterval(demoTimer);reset()}}),
   E("button",{text:"🔊 读一读",onclick:()=>{B.stop();B.speakChinese(words[idx][3]||words[idx][2])}}));
 topic(0);if(fromPicture)shelf.click();
};
