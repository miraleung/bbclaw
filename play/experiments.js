window.Experiments=(()=>{
 const bank={};
 const rand=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
 function register(id,name,play){(bank[id]||=[]).push({name,play})}
 // A model returns the scene, a prediction question, its value and the worked solution.
 function quantity(id,name,model){
   register(id,name,({E,stage,choose})=>{
     const a=rand(2,5),b=rand(1,4);
     const [scene,prompt,value,why]=model(a,b);
     stage.append(E("div",{class:"picture-example",text:scene}));
     choose(prompt,[value,value+1,value===0?2:value-1].map(String),String(value),why);
   });
 }
 const dots=(n,s="●")=>s.repeat(n);
 const models={
 math:[
 ["Join",(a,b)=>[dots(a,"🟠")+" + "+dots(b,"🔵"),"How many together?",a+b,`${a} + ${b} = ${a+b}`]],
 ["Separate",(a,b)=>[dots(a+b,"🍐"),`Give away ${b}. How many stay?`,a,`${a+b} − ${b} = ${a}`]]],
 fractions:[["Equal shares",(a,b)=>[dots(a,"🍕"),`Cut each pizza into ${b+1} equal slices. How many slices?`,a*(b+1),"Count the same number of slices for every pizza."]],["Equivalent fractions",(a,b)=>[`${b} / ${a+b}`,"Split every piece in two. How many colored pieces now?",b*2,"The numerator and denominator both double."]]],
 long_division:[["Fair baskets",(a,b)=>[dots(b,"🧺"),`Share ${a*b} apples equally. How many per basket?`,a,`${b} baskets × ${a} apples = ${a*b}.`]],["Remainders",(a,b)=>[dots(a*b+1,"●"),`Make groups of ${a}. How many left over?`,1,`${a*b+1} = ${b} × ${a} + 1.`]]],
 algebra:[["Mystery box",(a,b)=>[`📦 + ${b} = ${a+b}`,"How many in the box?",a,"Take equal amounts from both sides."]],["Equal boxes",(a,b)=>[dots(b,"📦")+" = "+a*b,"Every box holds the same. How many in one?",a,"Share the total equally across all the boxes."]]],
 vectors:[["Tip to tail",(a,b)=>[dots(a,"→")+"  "+dots(b,"→"),"How far right altogether?",a+b,"Put the second arrow's tail at the first arrow's tip."]],["Opposite arrows",(a,b)=>[dots(a+b,"→")+" "+dots(b,"←"),"How far from home?",a,"Opposite steps cancel in pairs."]],["Dot product",(a,b)=>[`Wind (${a},0) · walk (${b},1)`,"How much wind points along the walk?",a*b,"Multiply matching coordinates and add. The vertical wind is zero."]]],
 statistics:[["Mean",(a,b)=>[`${a} berries · ${a+b} berries · ${a+2*b} berries`,"Share fairly between three bowls.",a+b,"Move berries from the fullest bowl to the emptiest until they match."]],["Median",(a,b)=>[`${a+b}   ${a+2*b}   ${a}`,"Line them up from small to big. Who is in the middle?",a+b,"The median is the middle ordered value."]],["Range",(a,b)=>[`${a}  ●  ${a+b}  ●  ${a+2*b}`,"How far apart are the ends?",2*b,"Subtract the smallest from the largest."]]],
 high_school_math:[["Linear rule",(a,b)=>[`📦 → × ${a} → + 1`,`Feed the machine ${b}. What comes out?`,a*b+1,"Multiply first, then add one."]],["Square numbers",(a,b)=>[dots(a,"🟨"),`Build ${a} equal rows like this. How many tiles?`,a*a,"Rows times columns gives the area."]]],
 calculus:[["Slope",(a,b)=>[`↗ Rise ${a*b} · run ${b}`,"How far up per step across?",a,"Divide the rise by the run."]],["Area under a rate",(a,b)=>[dots(b,"⏱️"),`Roll ${a} steps each second for ${b} seconds. How far?`,a*b,"Each strip is one second wide. Add their areas."]],["Instantaneous speed",(a,b)=>[`Distance = time × time · time = ${a}`,"How fast is the cart moving right now?",2*a,"At time t the tangent slope of t squared is 2t."]]],
 multivariable:[["Hill height",(a,b)=>[`⛰️ Height = 30 − x² − y²`,`Walk to (${a}, ${b}). What height?`,30-a*a-b*b,"Square each distance from the middle and subtract both from 30."]],["Contour walk",(a,b)=>[`⛰️ (${a},0) → (0,${a})`,"Both spots are the same distance from the center of a round hill. How much does height change?",0,"A contour joins places of equal height."]]],
 differentials:[["Tiny prediction",(a,b)=>[`↗ Slope ${a} · step ${b}`,"How much rise does the tangent predict?",a*b,"Predicted rise equals slope times step."]],["Curve gap",(a,b)=>[`Hill y = x² · step ${b}`,"How far above its tangent does the hill end up?",b*b,"In (x+h)² the extra part beyond x²+2xh is h²."]]],
 differential_equations:[["Euler step",(a,b)=>[`🌱 Start ${a} · grow ${b} per hour`,"Use this rate for one hour. New height?",a+b,"An Euler step adds rate times time to the old height."]],["Multiplicative growth",(a,b)=>[dots(a,"🌱"),"Each plant makes one more every round. How many after two rounds?",4*a,"Double once, then double again."]]],
 combinatorics:[["Product rule",(a,b)=>[dots(a,"👚")+" × "+dots(b,"👖"),"One top and one bottom. How many outfits?",a*b,"Each top goes with every bottom."]],["Choose a pair",(a,b)=>[dots(a,"🧸"),"How many different pairs of bears?",a*(a-1)/2,"Pick one bear, then another. Divide by two because order does not matter."]]],
 complex_numbers:[["Quarter turns",(a,b)=>[dots(b,"↶"),"Start facing right. How many degrees counterclockwise?",90*b,"Each quarter-turn is 90 degrees."]],["Magnitude squared",(a,b)=>[`➡️ ${a}  ⬆️ ${b}`,"What is the squared distance from home?",a*a+b*b,"The real and imaginary axes meet at a right angle."]]],
 quantum:[["Equal outcomes",(a,b)=>[dots(a*b,"🟣"),`Split these counters into ${a} equal outcomes. How many per outcome?`,b,"When outcomes have equal probability, their shares are equal."]],["Interference",(a,b)=>[`〰️ Amplitudes +${a} and −${a}`,"Two paths arrive with opposite amplitudes. What is their sum?",0,"Opposite amplitudes cancel before probabilities are calculated."]]],
 physics:[["Constant speed",(a,b)=>[`🚗 ${a} metres per second`,`After ${b} seconds, how many metres?`,a*b,"Distance equals speed times time when speed is constant."]],["Net force",(a,b)=>[dots(a+b,"→")+" "+dots(b,"←"),"Each arrow pushes one unit. How much push to the right?",a,"Add forces pointing right and subtract forces pointing left."]]],
 logic:[["AND",(a,b)=>[`${a%2} AND ${b%2}`,"Will the lamp show 1 or 0?",(a%2)&(b%2),"Both inputs must be on."]],["XOR",(a,b)=>[`${a%2} XOR ${b%2}`,"Does exactly one switch glow?",(a%2)^(b%2),"XOR lights up when the switches differ."]]],
 programming:[["Loops",(a,b)=>[dots(b,"👣"),`Repeat these steps ${a} times. How many steps?`,a*b,"Each repeat adds the same number of steps."]],["Variables",(a,b)=>[`📦 Store ${a} · add ${b}`,"What is in the box now?",a+b,"Read the old value, add, then store the result."]]],
 };
 // The direct polygon model draws every side at the selected size.
 models.geometry=[["Polygon angles",(a,b)=>[`Connect ${a+1} corners in a convex shape.`,"Draw diagonals from one corner. How many triangles?",a-1,"A convex n-sided polygon splits into n−2 triangles."]],["Perimeter",(a,b)=>[`⬡ Each side has ${a} steps.`,"How many steps around?",6*a,"A regular hexagon has six equal sides."]]];
 for(const [id,list] of Object.entries(models))for(const [name,model] of list)quantity(id,name,model);
 for(const [id,source] of Object.entries({music:"music_theory",editor:"writing",camera:"vision",reader:"writing"})){
   bank[id]=PlayCatalog[source].chapters.map(c=>({name:c.name,play:({choose})=>choose(c.goal+" What happens after "+c.steps[0]+"?",c.steps,c.steps[1],c.why)}));
 }
 for(const id of ["emoji","translate","pictogram","editor","reader"]){
   for(const [language,label] of [["en","English"],["fr","French"],["zh","Chinese"]]){
     register(id,label+" picture hunt",({E,stage,choose,shuffle})=>{
       const distinct=[...new Map(BabyVocabulary.words.map(w=>[w.emoji,w])).values()];
       const [word,...others]=shuffle(distinct).slice(0,3);
       stage.append(E("p",{class:"picture-example",text:word.emoji}));
       choose("Which word goes with the picture?",[word,...others].map(w=>w[language]),word[language],[word.en,word.fr,word.zh].join(" · "));
     });
   }
 }
 // Plot actual coordinates before and after each machine. The dot travels on tap.
 const linear=[
 ["Vectors","Walk across, then up"],["Matrix columns","Move the red unit arrow"],["Matrix multiplication","Stretch, then turn left"],["Order matters","Turn left, then stretch"],["Determinant","Count the new floor tiles"],["Eigenvectors","Find a line that stays put"],["Eigenvalues","Stretch along a steady line"],["Rank","Flatten a house onto the floor"],["Null space","Find a walk that disappears"],["Inverse","Undo a stretch"],["Projection","Drop the dot onto the floor"],["Coordinates in a different basis","Measure with bigger footsteps"],["Singular values","Find the longest stretch"],["Power iteration","Watch a direction settle"],["Least squares","Find the closest point on the floor"],["Jordan shear","Repeat a sideways slide"]
 ];
 linear.forEach(([name,action],index)=>register("linear_algebra",name,({E,stage,choose})=>{
   const a=rand(2,3),b=rand(1,2),x=b,y=1;
   const records=[
    [[[x,y]],"How many horizontal steps?",x,"Read the first coordinate."],
    [[[1,0],[a,1]],"Where does one right step land? How far right?",a,`The first column (${a},1) is the image of (1,0).`],
    [[[x,y],[a*x,y],[-y,a*x]],"How high is the dot after both machines?",a*x,`First stretch x by ${a}, then rotate (u,v) to (−v,u). Matrix multiplication composes those two moves.`],
    [[[x,y],[-y,x],[-a*y,x]],"Turn first, stretch sideways second. How high now?",x,"The sideways stretch leaves height alone. Reversing matrix order changes the result."],
    [[[1,1],[a,b]],"A unit square stretches into this rectangle. How many unit tiles fit?",a*b,`det(diag(${a},${b})) = ${a} × ${b}. Its absolute value scales area.`],
    [[[1,0],[a,0]],"Stretch only across. Does the right arrow stay on its line?",1,"1 means yes. Its length changes, but it stays on the horizontal line. That makes it an eigenvector."],
    [[[x,0],[a*x,0]],"How many times longer is this arrow?",a,`A v = ${a} v. The multiplier is the eigenvalue.`],
    [[[x,y],[x,0]],"Everything lands on one line. How many independent directions survive?",1,"Rank counts independent output directions."],
    [[[0,b],[0,0]],"Erase height. How far from home does an up-only walk land?",0,"All vertical vectors map to zero. They form the null space."],
    [[[a*b,0],[b,0]],`Undo a ×${a} stretch. How far right is home base?`,b,`Divide ${a*b} by ${a} to reverse the stretch.`],
    [[[x,b],[x,0]],"Drop straight down. How far right is the shadow?",x,"Orthogonal projection onto the horizontal axis preserves x and removes y."],
    [[[a*b,0]],`Use a ruler with steps ${a} tiles long. How many new steps?`,b,"The point stays still while its coordinates change."],
    [[[1,0],[a,0]],`Stretch across ×${a} and up ×1. What is the biggest stretch of a unit arrow?`,a,"The largest singular value is the maximum length of the transformed unit vector."],
    [[[1,1],[a,1],[a*a,1]],"Stretch twice. How far right after two trips?",a*a,"Repeated applications favor the dominant eigendirection. Rescaling after each trip preserves its direction."],
    [[[x,b],[x,0]],"How far is the shortest trip down to the floor?",b,"The perpendicular residual is shorter than any slanted path to the floor."],
    [[[0,b],[b,b],[2*b,b]],"Slide right by the current height twice. How far right?",2*b,"A shear adds y to x each time. It can grow a vector even though its eigenvalues are one."]
   ];
   const [points,prompt,value,why]=records[index];
   const graph=LessonKit.svg(name+" experiment");graph.style.height="28dvh";
   const scale=Math.min(52,220/Math.max(1,...points.flat().map(Math.abs))),pos=([x,y])=>[280+scale*x,220-scale*y];
   for(let i=-10;i<=10;i++){
    const [x,y]=pos([i,i]);LessonKit.shape(graph,"line",{x1:x,x2:x,y1:10,y2:350,stroke:i?"#c8d7cd":"#60766d"});LessonKit.shape(graph,"line",{x1:10,x2:590,y1:y,y2:y,stroke:i?"#c8d7cd":"#60766d"});
   }
   let step=0;const group=LessonKit.shape(graph,"g",{});
   const advance=E("button",{text:action,onclick:()=>{step=(step+1)%points.length;paint()}});
   function paint(){group.replaceChildren();const [px,py]=pos(points[step]);
    if(index===4)LessonKit.shape(group,"rect",{x:280,y:py,width:px-280,height:220-py,fill:"#fbbe56",opacity:.55});
    LessonKit.shape(group,"line",{x1:280,y1:220,x2:px,y2:py,stroke:"#357b95","stroke-width":6});
    LessonKit.shape(group,"circle",{cx:px,cy:py,r:12,fill:"#dc765c"});
    LessonKit.shape(group,"text",{x:18,y:34,"font-size":24},`(${points[step].join(", ")}) · ${step+1}/${points.length}`);
   }
   graph.onclick=()=>advance.click();stage.append(graph,advance);paint();
   choose(prompt,[value,value+1,value===0?2:value-1].map(String),String(value),why);
 }));
 return bank;
})();
