// Each dial is a tappable object on the experiment table. Model functions
// are used for both the live result and selecting reachable challenge goals.
(() => {
 const board=(id,name,objects,observe,unit,idea)=>{
   const chapter={name,play:({E,stage,solution,feedback,shuffle})=>{
     const values=objects.map(()=>0);
     const possible=[];
     function enumerate(i,state){
       if(i===objects.length){possible.push({state,result:observe(...state)});return}
       objects[i][1].forEach((_,v)=>enumerate(i+1,[...state,v]));
     }
     enumerate(0,[]);
     const start=observe(...values),goal=shuffle(possible.filter(p=>p.result!==start))[0];
     const target=E("h2",{text:"Can you make "+goal.result+" "+unit+"?"});
     const tray=E("div",{class:"lab-tray"}),output=E("output",{class:"lab-output","aria-live":"polite"});
     function update(){
       const result=observe(...values);
       objects.forEach(([label,settings],i)=>{
         const button=tray.children[i];button.replaceChildren(E("strong",{text:settings[values[i]]}),E("small",{text:label}));
       });
       output.textContent=result+" "+unit;
       feedback.textContent=result===goal.result?"★ "+idea:"Tap the pieces. Watch what changes.";
       output.classList.toggle("matched",result===goal.result);
     }
     objects.forEach(([label,settings],i)=>tray.append(E("button",{onclick:()=>{values[i]=(values[i]+1)%settings.length;update()}})));
     stage.append(target,tray,output);solution(goal.state.map((v,i)=>objects[i][0]+" · "+objects[i][1][v]).join("\n")+"\n"+idea);update();
   }};
   (Experiments[id]||=[]).push(chapter);
 };
 const switcher=name=>[name,["○ Off","● On"]], count=(label,icon,max=4)=>[label,Array.from({length:max+1},(_,i)=>i?icon.repeat(i):"○")];
 board("computers","Build a binary register",[switcher("Fours"),switcher("Twos"),switcher("Ones")],(a,b,c)=>4*a+2*b+c,"in memory","Each lit bit adds its place value.");
 board("computers","Cache working set",[count("Different toys","🧸"),count("Shelf spaces","🗃️")],(a,b)=>Math.max(0,a-b),"toys without a shelf","A working set fits only when there is space for every distinct item.");
 board("internet","Packets on a link",[count("Pieces","✉️"),["Pieces per turn",["1","2","3"]]],(a,b)=>Math.ceil(a/(b+1)),"delivery turns","Each turn carries at most the link's capacity.");
 board("internet","Route cost",[count("Forest path","🌲"),count("River path","💧"),count("Direct path","⛰️")],(a,b,c)=>Math.min(a+b,c),"steps on the shortest route","Compare the two-hop cost with the direct cost.");
 board("distributed","Vote together",[switcher("Fox votes yes"),switcher("Owl votes yes"),switcher("Bear votes yes")],(a,b,c)=>a+b+c>=2?"a YES":"a NO","majority","Any two of three voters form a majority.");
 board("distributed","Vector clocks",[count("Fox events","🦊"),count("Fox events known to owl","🦉")],(a,b)=>Math.max(a,b),"fox events after merging","Merge a vector clock by taking the maximum in each coordinate.");
 board("algorithms","Merge two queues",[count("Red line","🔴"),count("Blue line","🔵")],(a,b)=>a&&b?a+b-1:0,"comparisons in the worst case","When both nonempty sorted lists interleave, one pick can be needed for every element except the last.");
 board("algorithms","Memoized paths",[count("Paths from left","➡️"),count("Paths from above","⬇️")],(a,b)=>a+b,"ways to the tile","Each path enters through exactly one of the two neighbors.");
 board("learning","Train a tiny classifier",[count("Red neighbors","🔴"),count("Blue neighbors","🔵")],(a,b)=>a===b?"a tie":a>b?"a red":"a blue","prediction","Nearby labeled examples vote for the class of the new point.");
 board("learning","Fit a line",[count("Input","🟡"),count("Weight","🟣"),count("Bias","🔵")],(a,b,c)=>a*b+c,"predicted dots","A linear unit multiplies input by weight, then adds bias.");
 board("learning","Squared error",[count("Prediction","🟡"),count("Observed dots","🔵")],(a,b)=>(a-b)**2,"loss points","Squaring the gap penalizes larger mistakes more strongly.");
 board("computation","Parity machine",[switcher("First mark"),switcher("Second mark"),switcher("Third mark")],(a,b,c)=>(a+b+c)%2?"an odd":"an even","final state","A lit mark flips the state. An unlit mark leaves it alone.");
 board("computation","Stack matching",[count("Opening brackets","("),count("Closing brackets",")")],(a,b)=>a===b?"a balanced":a>b?"an unfinished":"a rejected","word","Each closing mark must pop one opening mark. An accepted word ends with an empty stack.");
 board("vision","Find an edge",[count("Left pixel","☀️"),count("Right pixel","☀️")],(a,b)=>Math.abs(a-b),"brightness difference","An edge detector compares neighboring brightness values.");
 board("vision","Median filter",[count("Left pixel","🟨"),count("Middle pixel","🟨"),count("Right pixel","🟨")],(a,b,c)=>[a,b,c].sort((x,y)=>x-y)[1],"units of filtered light","The middle brightness resists a single extreme speck.");
 board("graphics","Depth test",[count("Fox distance","🟠"),count("Owl distance","🟣")],(a,b)=>a===b?"equal":a<b?"fox in front at":"owl in front at","depth","At a shared pixel, a nearer opaque surface hides the farther one.");
 board("graphics","Pixel coverage",[switcher("Top left"),switcher("Top right"),switcher("Bottom left"),switcher("Bottom right")],(a,b,c,d)=>25*(a+b+c+d),"% color coverage","Four samples estimate how much of the pixel a shape covers.");
 board("cad","Extrude a solid",[count("Width","🟦"),count("Depth","🟪"),count("Pull up","🟨")],(a,b,c)=>a*b*c,"unit cubes","Build a rectangular base and stack identical layers.");
 board("cad","Hollow shell",[["Outer side",["3 cubes","4 cubes","5 cubes"]],switcher("Remove center")],(a,b)=>(a+3)**3-(b?(a+1)**3:0),"cubes of material","Remove the inner cube to leave a wall one cube thick.");
 board("systems","Round-robin scheduler",[count("Fox work","🦊"),count("Owl work","🦉"),["Time slice",["1","2","3"]]],(a,b,c)=>Math.ceil(a/(c+1))+Math.ceil(b/(c+1)),"slices to finish","Each task can use up to one time slice per turn.");
 board("systems","Page allocation",[count("Requested bytes","📄",6),["Page size",["1 byte","2 bytes","4 bytes"]]],(a,b)=>Math.ceil(a/(2**b)),"allocated pages","A partially used page still occupies a whole frame.");
 board("civil","Balance a beam",[count("Left load","🧱"),count("Right load","🧱"),["Right arm",["1 step","2 steps","3 steps"]]],(a,b,c)=>a-b*(c+1),"units of left turning effect","Multiply each load by its distance from the support. Opposite turns subtract.");
 board("civil","Rain tank",[count("Rain caught","💧"),count("Drain capacity","🕳️")],(a,b)=>Math.max(a-b,0),"drops left","The drain removes at most its capacity and cannot remove more water than arrives.");
 board("electricity","Series switches",[switcher("Battery connected"),switcher("First switch"),switcher("Second switch")],(a,b,c)=>a&&b&&c?"a lit":"a dark","lamp","All three links must close to complete this circuit.");
 board("electricity","Parallel lamps",[switcher("Battery connected"),switcher("Upper branch"),switcher("Lower branch")],(a,b,c)=>a*(b+c),"lit lamps","Each closed branch has its own route to the source.");
 board("web","Grid layout",[count("Tiles","🟦",6),["Columns",["1","2","3"]]],(a,b)=>Math.ceil(a/(b+1)),"rows on the page","Fill a row, then wrap to a new one when it is full.");
 board("backend","Service queues",[count("Waiting requests","✉️"),count("New requests","📨"),count("Workers","👩‍🍳")],(a,b,c)=>Math.max(0,a+b-c),"requests still waiting","Each worker finishes one request in this time step.");
 board("backend","Atomic transfer",[count("Starting coins","🟡"),count("Coins to send","📨")],(a,b)=>b>a?a:a-b,"coins left in the first jar","A transfer with insufficient funds fails as a whole.");
 board("linux","Permission bits",[switcher("Read · 4"),switcher("Write · 2"),switcher("Execute · 1")],(a,b,c)=>4*a+2*b+c,"as the owner's mode digit","Read, write and execute occupy separate bits in this octal digit.");
 board("terminals","Punch a number",[switcher("Hole worth 8"),switcher("Hole worth 4"),switcher("Hole worth 2"),switcher("Hole worth 1")],(a,b,c,d)=>8*a+4*b+2*c+d,"on this binary card","This toy encoding sums the weights of holes detected by the reader.");
 board("boolean","Horn rule",[switcher("Has fur"),switcher("Purrs"),switcher("Already labeled cat")],(a,b,c)=>a&&b||c?"a derived":"an unproved","cat label","Our toy rule derives cat when both premises hold. A stored fact also suffices.");
 board("boolean","Full adder",[switcher("A"),switcher("B"),switcher("Carry in")],(a,b,c)=>`${(a+b+c)%2} sum and ${Math.floor((a+b+c)/2)}`,"carry","Two ones make one carry into the next binary column.");
 board("geometry_lab","Euler characteristic",[["Corners",["3","4","5","6"]],["Edges",["3","4","5","6"]],["Faces",["1","2","3","4"]]],(a,b,c)=>(a+3)-(b+3)+c+1,"for V − E + F","Count vertices minus edges plus faces. A filled polygon has value one. Invented counts need not make a real surface.");
 board("music_theory","Invert an interval",[["Semitones above C",["1","2","3","4","5","6","7","8","9","10","11"]]],a=>11-a,"semitones left to the octave","An interval and its octave complement add to twelve semitones.");
 board("biology","Meadow population",[count("Starting rabbits","🐇"),count("Births","🐰"),count("Departures","🐾")],(a,b,c)=>Math.max(0,a+b-c),"rabbits remaining","Births add and departures remove members. Departures stop when the meadow is empty.");
 board("medicine","Study counts",[count("Blue group successes","🔵"),count("Gold group successes","🟡")],(a,b)=>25*(a-b),"percentage-point difference","Each pretend group has four participants. Compare proportions with the same denominator.");
 board("physical","Collision carts",[count("Right momentum","➡️"),count("Left momentum","⬅️")],(a,b)=>a-b,"net momentum to the right","Momentum has direction. In an isolated collision its total stays constant.");
 board("law","Apply a written rule",[switcher("Library open"),switcher("Card shown"),switcher("Book available")],(a,b,c)=>a&&b&&c?"an approved":"a waiting","loan","This fictional library rule requires all three facts. Test which fact changes the decision.");
 board("writing","Test a claim",[count("Swans observed","🦢"),switcher("One black swan")],(a,b)=>b?"a refuted":a?"a supported":"an untested","claim","One black swan refutes the claim that every swan is white. White examples alone cannot prove it.");
})();
