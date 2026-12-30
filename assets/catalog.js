// Each chapter describes a concrete experiment. The three steps also supply
// the worked example and the pieces in the ordering and missing-step games.
window.PlayCatalog = {};
function course(id,title,icon,category,lessons) {
  PlayCatalog[id]={title,icon,category,chapters:lessons.trim().split("\n").map(line=>{
    const [name,goal,path,why]=line.trim().split("|");
    return {name,goal,steps:path.split(" > "),why};
  })};
}
course("computers","Inside a Computer","💻","Coding",`
Input and output|Make a letter appear.|⌨️ Press A > 🧠 Read key code > 🖥️ Draw A|The keyboard sends a number. The program chooses the matching letter.
Memory|Remember a puppy's name.|🏷️ Choose a box > 🐶 Store Spot > 📖 Read Spot|An address names a place where a value can be found again.
Instruction cycle|Help the processor add one.|📖 Fetch instruction > 🔍 Decode ADD > ➕ Add one|A processor fetches, decodes and executes instructions.
Cache|Fetch a missing toy faster next time.|🔎 Check small shelf > 📦 Fetch from big shelf > 🧸 Keep a nearby copy|A cache trades a little space for faster repeated reads.
Pipeline|Start a second instruction while the first works.|📖 Fetch A > 🔍 Decode A and fetch B > ⚙️ Run A and decode B|Different stages can work at the same time. A dependency can make a stage wait.
Branch prediction|Repair a wrong guess at a fork.|🔮 Guess left > ➡️ Discover right > ↩️ Discard guessed work|Speculative work is kept only when the prediction is correct.`);
course("internet","Packet Post","📬","Coding",`
Packets|Send a big picture through little mail slots.|🖼️ Split picture > ✉️ Send pieces > 🧩 Join pieces|Numbered pieces can be put back in order.
Names and addresses|Find the house called Moon.|🔤 Ask for Moon > 📒 Look up address > 🏠 Visit address|DNS translates a name into an address.
Routing|Cross the river by a relay.|📮 Reach router > 🗺️ Choose next hop > 📨 Forward packet|Each router makes a local forwarding decision.
Reliable delivery|Replace a missing numbered piece.|🔢 Notice gap > 📣 Request missing piece > 🧩 Fit it in|Sequence numbers distinguish missing pieces from duplicates.
Congestion|Help a crowded road clear.|🚗 Send traffic > 🚦 Notice crowd > 🐢 Slow sending|Senders adjust their rate when a path gets crowded.
Anycast|Reach one of several matching post offices.|🏤 Advertise same address > 🗺️ Compare routes > 📬 Deliver to one office|Several sites can offer one address. Routing chooses a reachable site.`);
course("algorithms","Puzzle Paths","🗺️","Coding",`
Sorting|Slide the small shell left.|🐚 Compare neighbors > ↔️ Swap out of order pair > 🔎 Check next pair|Neighbor swaps remove inversions, pairs in the wrong order.
Binary search|Find 7 in a sorted row from 1 to 9.|🔎 Open middle 5 > ➡️ Keep larger half > 🎯 Open 7|Comparing with the middle rules out a whole half.
Breadth first search|Find the nearest picnic.|🏠 Mark home > 👣 Visit neighbors > 🧺 Check next ring|Each ring is one more step from home on an unweighted map.
Recursion|Open a nest of boxes.|📦 Open outer box > 🎁 Open inner box > ⭐ Stop at star|Each call solves a smaller problem until a base case stops it.
Dynamic programming|Count paths into a garden gate.|⬅️ Count left routes > ⬆️ Count upper routes > ➕ Add the counts|Each route ends with one last move. Store counts to reuse them.
Greedy scheduling|Fit as many play dates as possible.|⏰ Choose earliest finish > ✂️ Remove overlaps > 🔁 Choose again|Ending early leaves room for later dates when all dates count equally.`);
course("distributed","Together Town","🏘️","Coding",`
Replication|Keep a drawing in two homes.|🖍️ Draw sun > 📨 Send copy > 🏠 Store copy|Copies keep data available when one home is away.
Delayed messages|Find why two boards disagree.|📝 Change board A > 🐢 Letter travels > 📝 Update board B|A reader can see an older value while a message travels.
Majorities|Pick one captain from three voters in a round.|🙋 Ask for votes > 🗳️ Collect two votes > 👑 Announce captain|Two groups of two among three share a voter. Each voter votes once per round.
Causal order|Deliver a reply after its question.|❓ Send question > 👀 Read question > 💬 Send reply|Receiving a message links the earlier send to the later reply.
Idempotence|Receive the same ticket twice.|🎫 Read ticket 8 > 📋 Mark 8 done > ✋ Skip repeat 8|An operation made idempotent has the same effect when retried.
Snapshot|Count tokens that are still traveling.|📸 Record local pile > ✉️ Record crossing tokens > ➕ Combine counts|A consistent snapshot includes messages in transit.`);
course("learning","Pattern School","🐾","Coding",`
Labels|Teach a sorter about cats.|🐈 Show cat > 🏷️ Attach cat label > 📦 Save example|Supervised learning uses examples paired with desired answers.
Nearest neighbor|Name a new fruit by a similar fruit.|🍐 Show pear > 📏 Find closest example > 🏷️ Copy its label|The distance rule controls what counts as similar.
Loss|Teach a guesser to count dots.|🔮 Guess four > 🔵 Count six > 📏 Measure gap two|A loss gives a number to the mismatch.
Gradient descent|Walk downhill to improve a guess.|⛰️ Measure slope > 👣 Step downhill > 📏 Measure again|Small steps can reduce a smooth loss near the current point.
Generalization|Check a sorter on new pictures.|📚 Learn from one pile > 🔒 Keep other pile separate > 🔍 Test on other pile|Testing on unseen examples probes generalization.
Active learning|Ask for a helpful label.|🤔 Find uncertain example > 🙋 Ask its name > 📚 Learn from answer|Choosing informative questions can save labeling effort.`);
course("computation","Rule Machines","🚦","Coding",`
States|Make a lamp change when tapped twice.|💡 Start lit > 🌑 Tap to dark > 💡 Tap to lit|A state and an input determine the next state.
Acceptance|Accept a string ending in red.|🔵 Read blue > 🔴 Read red > ✅ End in red state|A finite machine remembers just enough about the past to decide.
Stack|Match a pair of brackets.|📥 Push opening mark > 📤 Pop for closing mark > ✅ Finish empty|Stack memory matches nested pairs in reverse order.
Tape machine|Move a mark one square right.|🧽 Erase mark > ➡️ Move head right > ✏️ Write mark|A tape machine reads and changes a local symbol at each step.
Reduction|Use a color matcher to match shapes.|🔵 Encode circle as blue > 🔎 Compare encoded colors > 🔁 Translate answer back|A reduction preserves answers when transforming one problem into another.
Pumping a loop|Build longer accepted paths.|🚪 Reach loop > 🔁 Repeat loop > 🏁 Follow original exit|A repeated state permits repeating the intervening input segment.`);
course("vision","Pixel Detective","🔍","Coding",`
Pixels|Build a picture from squares.|🧱 Lay grid > 🟥 Color squares > 🖼️ View together|Every pixel stores a sample at a position.
Threshold|Find bright spots.|💡 Measure brightness > ⚖️ Compare to cutoff > ⚪ Mark bright pixels|A threshold converts many intensities into two classes.
Edges|Find where a stripe starts.|⬛ Sample left > ⬜ Sample right > 📏 Measure difference|A large local difference can mark a boundary.
Convolution|Smooth one speck of noise.|🔲 Cover neighbors > ➕ Add their brightness > ⚖️ Divide by count|A local mean is one convolution kernel.
Stereo|Locate a near toy.|👁️ Take two views > 🧸 Match same toy > 📏 Measure sideways shift|For aligned cameras a nearby object has greater disparity.
Segmentation|Find one connected island.|🌱 Pick seed > 👣 Visit touching land > 🗺️ Mark whole island|A connected component joins neighboring pixels that meet a rule.`);
course("graphics","Picture Projector","🎥","Coding",`
Vertices|Draw a triangle.|📍 Place three points > 📐 Join edges > 🟪 Fill inside|Vertices and edges define a triangle.
Camera|Show a toy on a flat screen.|🧸 Place toy > 👁️ Choose viewpoint > 🖼️ Project points|Projection maps a three dimensional scene onto a plane.
Depth buffer|Hide the far toy.|📏 Compare depths > 🧸 Keep nearer surface > 🎨 Paint pixel|A depth buffer stores the closest visible fragment.
Shadows|Test a spot for shade.|📍 Pick spot > ☀️ Look toward light > 🌳 Find a blocker|An opaque object can block direct light.
Antialiasing|Smooth a jagged edge.|🔬 Sample inside pixel > 🎨 Mix sample colors > 🖼️ Paint average|Multiple samples estimate the fraction covered by a shape.
Ray tracing|Find a mirror color.|👁️ Send viewing ray > ✨ Reflect at mirror > 🎨 Use hit color|A reflected ray samples what the mirror shows.`);
course("cad","Solid Workshop","🎲","Coding",`
Extrusion|Pull a square into a box.|🟦 Draw square > ⬆️ Pull upward > 📦 Cap solid|Extrusion sweeps a profile along a direction.
Revolution|Spin a rectangle into a cylinder.|🧱 Draw rectangle > 📍 Choose edge axis > 🔄 Spin full turn|Every point follows a circle around the axis.
Difference|Make a bead with a hole.|🎲 Place solid > 🥢 Insert cylinder > 🕳️ Subtract cylinder|Boolean difference keeps points inside the first solid and outside the tool.
Constraints|Keep a wheel round while resizing.|📍 Fix center > 📏 Set radius > ⭕ Solve circle|A constraint limits which designs are possible.
Assembly|Attach a swinging door.|🚪 Place door > 📍 Align hinge > 🔄 Rotate around hinge|A revolute joint leaves one rotational degree of freedom.
Meshing|Approximate a curved roof.|🌈 Choose surface > 🔺 Tile with triangles > 🔍 Refine curved parts|Smaller facets can reduce geometric approximation error.`);
course("systems","Task Kitchen","🍳","Coding",`
Scheduling|Let two cooks share one stove.|🍲 Cook soup briefly > ⏸️ Save soup step > 🥘 Give stew a turn|Time slicing lets several tasks progress on one processor.
Memory pages|Find a block in memory.|🏷️ Read page number > 📒 Consult page table > 📦 Open physical frame|Virtual addresses map through a page table.
Files|Find a saved drawing.|📁 Open folder > 🏷️ Look up name > 🖼️ Read file|A directory maps names to file entries.
Interrupts|Answer a ringing timer.|⏸️ Pause current task > 🔔 Handle signal > ▶️ Resume task|An interrupt transfers control to a handler.
Locks|Share one paint pot.|🔑 Take lock > 🎨 Paint > 🔓 Release lock|Mutual exclusion allows one holder in a critical section.
Copy on write|Give twins independent drawings.|🖼️ Share original > 🖍️ One twin edits > 📄 Copy before changing|Unchanged pages can stay shared.`);
course("civil","Bridge Builders","🌉","Science",`
Loads|Carry a toy truck across a bridge.|🚚 Load deck > 🏛️ Pass load to piers > 🌍 Spread into ground|A load path connects the load to its supports.
Trusses|Brace a wobbly frame.|🟨 Make rectangle > 📐 Add diagonal > 🔺 Form two triangles|With fixed side lengths a triangle holds its angles.
Drainage|Guide a raindrop downhill.|🌧️ Catch rain > ↘️ Follow slope > 🌊 Reach outlet|Gravity drives flow from higher elevation.
Foundations|Spread a tower's weight.|🏢 Weigh tower > 🟫 Widen base > 👣 Reduce pressure|The same force over more area gives less average pressure.
Thermal expansion|Leave room for a warm bridge.|☀️ Deck warms > ↔️ Deck lengthens > 📏 Gap narrows|Expansion joints accommodate changes in length.
Fatigue|Check a repeatedly loaded beam.|🚚 Load and unload > 🔎 Measure tiny crack > 📈 Compare after cycles|Repeated loading can grow a crack over time.`);
course("electricity","Circuit Garden","🔋","Science",`
Closed loop|Light a bulb.|🔋 Connect battery > 💡 Connect bulb > 🔁 Close return path|A complete conducting path allows steady current.
Series|Run one current through two bulbs.|🔋 Leave source > 💡 Cross first bulb > 💡 Cross second bulb|The same steady current goes through every series element.
Parallel|Keep a second lamp lit.|🔀 Split path > 💡 Use open branch's neighbor > 🔁 Rejoin path|Separate branches can carry current independently.
Resistance|Dim a lamp with a resistor.|🔋 Keep voltage fixed > 🧱 Add series resistance > 🐢 Reduce current|For an ohmic circuit current equals voltage divided by resistance.
Capacitance|Store separated charge.|🔋 Connect source > ⚡ Charge plates > 📈 Build voltage|For a fixed capacitance, voltage grows with stored charge.
Feedback|Hold a light level steady.|👁️ Measure light > ⚖️ Compare with target > 💡 Adjust lamp|Negative feedback counteracts deviations from a target.`);
course("web","Page Painter","🌐","Coding",`
HTML|Put a heading on a page.|🔤 Write title words > 🏷️ Mark as heading > 🖥️ Render heading|Markup gives content structure.
CSS|Turn a heading purple.|🎯 Select heading > 🟣 Set color > 🖌️ Paint letters|A style rule pairs a selector with declarations.
Events|Make a button count taps.|👆 Tap button > ⚡ Run handler > 🔢 Update count|An event handler runs in response to an action.
Layout|Fit tiles on a narrow screen.|📏 Measure width > 🧱 Arrange columns > ↩️ Wrap remaining tiles|Responsive layout adapts to available space.
Accessibility|Name a picture button.|🎨 Draw icon > 🏷️ Add action name > 🔊 Read name aloud|An accessible name tells a person what a control does.
Rendering|Show a changed box.|📐 Compute layout > 🎨 Paint layers > 🧩 Composite screen|The browser turns structure and styles into pixels.`);
course("backend","Message Café","☕","Coding",`
Request and reply|Order a cup.|🙋 Ask for tea > 🍵 Prepare tea > 📨 Return cup|A client sends a request and a server returns a response.
Validation|Accept an order for three cups.|📨 Read order > 🔢 Check positive count > 📋 Record three|Validation checks inputs against the service's rules.
Transactions|Move one token between jars.|📤 Remove from A > 📥 Add to B > ✅ Commit both|A transaction groups changes so they all commit together.
Index|Find the red recipe.|📒 Open index > 🏷️ Match red > 📖 Follow page number|An index speeds lookup at a cost in space and updates.
Queues|Let a cake bake after ordering.|🎫 Queue ticket > 👩‍🍳 Worker takes ticket > 🎂 Mark cake ready|A queue decouples accepting work from completing it.
Backpressure|Keep a busy kitchen from overflowing.|📈 Notice full queue > ✋ Limit new orders > 🍳 Finish waiting work|Backpressure slows producers when consumers cannot keep up.`);
course("linux","Penguin Paths","🐧","Coding",`
Directories|Find a picture in Pictures.|📂 Enter Pictures > 📋 List files > 🖼️ Find cat.png|cd changes working directory. ls lists entries.
Pipes|Count the lines that say cat.|📄 Read lines > 🐱 Keep cat lines > 🔢 Count lines|A pipe sends one command's output to the next command's input.
Permissions|Open a readable file.|👤 Identify user > 🔑 Check read permission > 📖 Read contents|File access depends on identity and permissions.
Processes|Watch a running job.|▶️ Launch task > 🏷️ Find process ID > 🔎 Inspect status|A process is a running program with its own execution state.
Links|Find a file through another name.|🏷️ Choose symbolic link > 🧵 Follow stored path > 📄 Reach file|A symbolic link stores a path to another entry.
Mounts|Attach a new file tree.|💾 Choose filesystem > 📁 Choose mount point > 🌳 Attach tree|Mounting exposes a filesystem under a directory.`);
course("terminals","Punch Card Post","🎟️","Coding",`
Holes and bits|Read a tiny punched message.|🎫 Insert card > 🔦 Shine light > 👁️ Detect hole|A sensor distinguishes a hole from intact card.
Columns|Read a card in order.|⬅️ Start at left > 🔢 Read column > ➡️ Advance one column|A coding scheme assigns meanings to hole patterns.
Deck order|Run steps from a deck.|🎫 Read top card > ⚙️ Follow instruction > 📥 Feed next card|Physical order can encode program order.
Batch jobs|Send a job without a conversation.|📚 Submit deck > ⏳ Wait in queue > 🖨️ Collect output|Batch systems collect input before running a job.
Terminals|Ask a computer a question.|⌨️ Type line > 📡 Send characters > 🖥️ Display reply|A terminal exchanges input and output with a host.
Echo|Show which key was typed.|⌨️ Press A > 📨 Host returns A > 🔤 Terminal displays A|Remote echo makes typed input visible after a round trip.`);
course("geometry_lab","Geometry Trails","📐","Numbers",`
Angles|Compare two turns.|📍 Match corners > ➡️ Align one side > 🔄 Compare opening|An angle measures a turn, independently of side length.
Congruence|Fit one triangle over another.|↔️ Slide > 🔄 Turn > 🔺 Match all corners|Rigid motions preserve lengths and angles.
Similarity|Make a bigger matching triangle.|📍 Pick center > ↗️ Double every distance > 🔺 Join new corners|Uniform scaling preserves angles and side ratios.
Pythagoras|Build a square on the long side of a right triangle.|🟦 Count 3 × 3 > 🟩 Add 4 × 4 > 🟪 Match 5 × 5|For a right triangle the squared legs sum to the squared hypotenuse.
Geodesics|Stretch a string across a globe.|🌍 Mark two cities > 🧵 Pull string snug > 🖊️ Trace shorter arc|On a sphere a shortest route follows a great circle.
Topology|Turn a soft ring into an oval.|⭕ Hold ring > ↔️ Stretch gently > 🥚 Keep one hole|Continuous deformation without tearing or gluing preserves topology.
Curvature|Walk a triangle on a globe.|⬆️ Walk to pole > ↘️ Return on new meridian > 🌍 Follow equator home|A spherical triangle can have three right angles.`);
course("writing","Story Workshop","✏️","Words",`
Claims|Explain why a tree belongs in the yard.|🌳 Name your idea > ☀️ Give a shade reason > 🏞️ Show the cool bench|A claim becomes persuasive when reasons connect to evidence.
Order|Tell how a seed grew.|🌰 Plant seed > 🌱 See sprout > 🌻 Find flower|Time order helps a reader follow changes.
Evidence|Show that the class likes pears.|❓ Ask classmates > 📊 Count answers > 🍐 Report pear votes|Evidence is stronger when readers can see how it was gathered.
Counterargument|Answer a reader who worries about leaves.|🍂 Name the worry > 👂 Explain it fairly > 🧹 Offer a leaf plan|Addressing a real objection makes the argument more precise.
Revision|Help a reader picture an animal.|🐾 Find vague noun > 🦊 Choose fox > 📖 Reread sentence|Specific language makes a sentence clearer.
Synthesis|Compare two accounts of a storm.|📖 Read both > 🔍 Find shared clues > 🧩 Explain differences|Synthesis connects sources while preserving their differences.
Scope|Repair a claim about every bird.|🐦 Read all birds fly > 🐧 Find penguin > ✏️ Narrow the claim|A counterexample disproves a universal claim.`);
course("music_theory","Sound Shapes","🎵","Music",`
Pulse|Keep time for walking feet.|👣 Find steady steps > 👏 Clap each step > 🔁 Keep spacing even|A pulse is a regularly recurring beat.
Octaves|Compare a string with half its length.|🎻 Keep tension fixed > ✂️ Halve sounding length > ⬆️ Hear octave above|An ideal string's fundamental frequency doubles.
Intervals|Count a major third from C.|🎹 Start on C > 👣 Count four semitones > 🎯 Land on E|Interval size can be measured in semitones.
Triads|Build a C major chord.|🎹 Find C > 🎵 Add E > 🎵 Add G|A major triad stacks a major third and a minor third.
Inversion|Give a chord a new bottom.|🎹 Start C E G > ⬆️ Lift low C an octave > 🎵 Hear E G C|An inversion changes the bass while keeping the chord's pitch classes.
Harmonics|Find the second harmonic of a string.|🎻 Vibrate whole string > 📍 Make midpoint a node > 〰️ Fit two loops|An ideal string supports standing waves at integer multiples of its fundamental.`);
course("biology","Living Garden","🌿","Science",`
Roots|Follow water into a leaf.|💧 Wet soil > 🌱 Enter root > 🍃 Reach leaf|Water moves through the plant's conducting tissue.
Photosynthesis|Help a leaf store sunshine.|☀️ Capture light > 💧 Use water and carbon dioxide > 🍬 Build sugar|Plants use light energy to build sugars.
Cells|Find a cell's boundary.|🔬 Look closely > ⭕ Trace membrane > ↔️ Watch material cross|A membrane helps control what enters and leaves.
Food webs|Follow energy through a meadow.|🌿 Grass grows > 🐇 Rabbit eats grass > 🦊 Fox eats rabbit|Energy passes between organisms through feeding.
Osmosis|Follow water across a selective divider.|💧 Separate solutions > 🧂 Put more salt on one side > ➡️ Water tends toward saltier side|With equal pressure and a membrane permeable only to water, water moves toward lower water potential.
Population sampling|Estimate flowers in a field.|🎲 Choose random patches > 🌼 Count each patch > 📏 Scale mean by area|Sampling estimates a population with uncertainty.`);
course("medicine","Body Explorers","❤️","Science",`
Breathing|Follow air into a lung.|👃 Enter nose > 💨 Reach tiny air sacs > ❤️ Oxygen enters blood|Tiny air sacs are called alveoli. Gas moves across their thin walls.
Circulation|Carry oxygen to a toe.|💨 Collect oxygen > ❤️ Pump blood > 🦶 Deliver oxygen|The heart drives circulation to tissues.
Digestion|Follow a bite of pear.|🦷 Chew pear > 🍽️ Mix in stomach > 🌀 Absorb in small intestine|Digestion breaks food down. Nutrients cross into the body.
Kidneys|Follow water through a kidney.|💧 Filter blood plasma > 💧 Return needed water > 🚽 Send urine onward|Filtration and reabsorption help regulate fluid balance.
Reflexes|Follow a quick pull-away signal.|👆 Sense hot surface > ⚡ Relay in spinal cord > 💪 Contract muscle|A spinal reflex can begin before conscious awareness.
Study design|Compare two pretend treatments fairly.|🎲 Assign groups randomly > 📏 Measure same outcome > ⚖️ Compare groups|Random allocation helps separate treatment effects from pre-existing differences.`);
course("law","Fair Hearing","⚖️","Words",`
Rules|Share one swing fairly.|👧 Hear both children > 📜 Agree on turns > ⏰ Apply same timer|A clear rule helps people know what to expect.
Evidence|Find who left a muddy print.|👣 Look at print > 👟 Compare soles > 🔎 Explain match|Evidence can support or weaken a claim.
Witnesses|Hear what someone saw.|👁️ Observe event > 💬 Tell what happened > ❓ Ask clarifying questions|Questions can test what a witness actually remembers.
Juries|Decide a pretend disputed fact.|👂 Hear evidence > ⚖️ Weigh accounts > 🗳️ Reach verdict|In a US jury trial the jury evaluates facts under the judge's instructions.
Appeals|Review a disputed rule in a US trial.|📄 Read trial record > 📜 Check legal ruling > ⚖️ Give decision|Appellate courts review claimed errors in the earlier proceedings.
Precedent|Compare an earlier playground ruling.|📖 Read earlier case > 🔍 Compare important facts > 💬 Explain the fit|Precedent reasons from prior decisions and their relevant similarities.`);
course("physical","Physics Field Trips","🔭","Science",`
Inertia|Slide a puck on ice.|👆 Push puck > 🖐️ Let go > ➡️ Watch it coast|With negligible net force velocity stays constant.
Energy|Roll down a ramp.|🏔️ Lift ball > 🟡 Release ball > 💨 Reach bottom faster|Gravitational potential energy changes into kinetic energy.
Momentum|Watch two carts stick.|🛒 Roll first cart > 💥 Meet resting cart > ➡️ Coast together|When external impulse is negligible total momentum stays constant.
Waves|Send a ripple down a rope.|👋 Lift one end > 〰️ Watch pulse travel > 📍 Watch a knot bob|The disturbance travels while the rope moves locally.
Heat|Warm a cold spoon.|☕ Place in warm water > 🌡️ Heat flows into spoon > ⚖️ Temperatures approach|Thermal energy flows spontaneously from hotter to colder matter.
Relativity|Send a light pulse on a moving train.|🚆 Ride train > 🔦 Flash light > ⏱️ Compare clock readings|Inertial observers measure the same vacuum light speed. Their time intervals need not agree.
Measurement uncertainty|Estimate the period of a swing.|⏱️ Time ten swings > ➗ Divide by ten > 🔁 Repeat and compare|Repeated measurements reveal variation. Timing several cycles reduces the relative effect of reaction time.`);
course("boolean","Bit Builders","💡","Coding",`
Bits|Store a yes answer.|❓ Ask yes or no > ✅ Choose yes > 🔆 Store one|A bit distinguishes two states.
Binary place value|Make five lights worth of value.|🔆 Turn on four > 🌑 Leave two off > 🔆 Turn on one|Binary digits have weights that double at each place.
AND|Light a lamp with two keys.|🔑 Turn key A > 🔑 Turn key B > 💡 Lamp lights|AND is true exactly when both inputs are true.
NOT|Reverse a switch signal.|🔆 Read one > 🔄 Invert it > 🌑 Output zero|NOT swaps true and false.
Unification|Match owns(Ada, X) to a fact.|📋 Read owns(Ada, cat) > 🔍 Match Ada > 🐈 Bind X to cat|Unification finds substitutions that make terms equal.
Backtracking|Find a second matching pet.|🐶 Try dog > ✋ Spot failed condition > 🐈 Try next fact|A logic program can revisit a choice when a goal fails.
Resolution|Prove wet from rain.|🌧️ Take fact rain > 📜 Apply rain implies wet > 💧 Conclude wet|An inference rule derives a consequence from premises.`);
for(const [id,title,icon,category] of [
 ["drawing","Paint Box","🎨","Arts"],["clock","Clock Garden","🕰️","Numbers"],["alphabet","Alphabet Friends","🔤","Words"],["hanzi","汉字画室","🖌️","Words"],["mandarin","中文词句","💬","Words"],["bricks","Brick Yard","🧱","Arts"],
]) PlayCatalog[id]={title,icon,category};
