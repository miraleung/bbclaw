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
Input and output|Wake up the screen so letter A pops onto the glass.|⌨️ Press A > 🧠 Read key code > 🖥️ Draw A|Tap a key and it turns into a secret number, which the screen paints back as the letter A.
Memory|Tuck a puppy’s name safely into a numbered cubby.|🏷️ Choose a box > 🐶 Store Spot > 📖 Read Spot|Every cubby has its own street address so the computer never forgets where it hid Spot.
Instruction cycle|Help the tiny processor count one step higher.|📖 Fetch instruction > 🔍 Decode ADD > ➕ Add one|Fetch the note, read what it asks, and do the math—that steady three-beat dance runs every chip!
Cache|Keep a favorite toy close by for speedy repeats.|🔎 Check small shelf > 📦 Fetch from big shelf > 🧸 Keep a nearby copy|A small front shelf saves a long walk to the back closet whenever you grab the same toy twice.
Pipeline|Start baking batch two while batch one is still in the oven.|📖 Fetch A > 🔍 Decode A and fetch B > ⚙️ Run A and decode B|Lining up workers in an assembly line gets more done—unless one step has to wait on the step ahead.
Branch prediction|Guess which fork in the trail leads home, and rewind if wrong.|🔮 Guess left > ➡️ Discover right > ↩️ Discard guessed work|Fast chips peek ahead down a guessed trail, then neatly sweep away wrong guesses if the road turns.`);
course("internet","Packet Post","📬","Coding",`
Packets|Mail a giant painting by snipping it into postcard pieces.|🖼️ Split picture > ✉️ Send pieces > 🧩 Join pieces|Numbered postcards can zip along different roads and still snap back into one crisp picture.
Names and addresses|Look up Moon House in the neighborhood address book.|🔤 Ask for Moon > 📒 Look up address > 🏠 Visit address|DNS is the internet’s big address book, turning friendly names like Moon into house numbers.
Routing|Pass a postcard from corner to corner across the river.|📮 Reach router > 🗺️ Choose next hop > 📨 Forward packet|Each street-corner router only picks the best next hop—and somehow the postcard crosses the whole map!
Reliable delivery|Spot a missing postcard number and ask for a resend.|🔢 Notice gap > 📣 Request missing piece > 🧩 Fit it in|Numbering every piece lets the receiver tell a missing card apart from a slow duplicate.
Congestion|Ease a busy traffic jam before cars lock bumpers.|🚗 Send traffic > 🚦 Notice crowd > 🐢 Slow sending|When the highway slows down, polite senders tap the brakes so traffic can flow again.
Anycast|Drop your letter at whichever matching post office is closest.|🏤 Advertise same address > 🗺️ Compare routes > 📬 Deliver to one office|When many shops share one address, the road network naturally guides your letter to a nearby door.`);
course("algorithms","Puzzle Paths","🗺️","Coding",`
Sorting|Nudge the smaller seashell left until the shelf is tidy.|🐚 Compare neighbors > ↔️ Swap out of order pair > 🔎 Check next pair|Swapping out-of-order neighbors untangles a messy row one gentle nudge at a time.
Binary search|Spot lucky number 7 in a sorted row without peeking at every card.|🔎 Open middle 5 > ➡️ Keep larger half > 🎯 Open 7|Checking the middle card cuts the search in half every single time!
Breadth first search|Find the closest picnic blanket ring by ring from home.|🏠 Mark home > 👣 Visit neighbors > 🧺 Check next ring|Stepping outward in ripples guarantees the very first picnic you touch is the shortest walk.
Recursion|Open nested gift boxes until you reach the tiny star inside.|📦 Open outer box > 🎁 Open inner box > ⭐ Stop at star|Each box holds a smaller box just like itself—until the base star says stop!
Dynamic programming|Count every winding trail to the garden gate without recounting.|⬅️ Count left routes > ⬆️ Count upper routes > ➕ Add the counts|Jotting down counts at each corner turns a tangle of paths into quick, cheerful addition.
Greedy scheduling|Squeeze the most play dates into one sunny afternoon.|⏰ Choose earliest finish > ✂️ Remove overlaps > 🔁 Choose again|Picking whichever game finishes earliest leaves the widest open afternoon for more fun.`);
course("distributed","Together Town","🏘️","Coding",`
Replication|Keep the same sunny drawing safe in two cozy houses.|🖍️ Draw sun > 📨 Send copy > 🏠 Store copy|Sharing copies across homes keeps your drawing safe even if one house turns off its lights.
Delayed messages|See why two chalkboards disagree while a letter is still in the mail.|📝 Change board A > 🐢 Letter travels > 📝 Update board B|While the mail turtle is still walking, two boards can tell two different stories for a moment.
Majorities|Elect one team captain when three friends each get one vote.|🙋 Ask for votes > 🗳️ Collect two votes > 👑 Announce captain|Any two groups of two out of three must share a friend—so two votes can never crown two captains!
Causal order|Make sure the answer arrives after the question, never before.|❓ Send question > 👀 Read question > 💬 Send reply|Reading a question links cause to effect, keeping stories in sensible time order.
Idempotence|Keep ticket #8 from counting twice if the mailman delivers it again.|🎫 Read ticket 8 > 📋 Mark 8 done > ✋ Skip repeat 8|Checking off ticket #8 makes extra retries harmless—one ticket, one turn!
Snapshot|Count coins on the tables AND coins mid-air in envelopes.|📸 Record local pile > ✉️ Record crossing tokens > ➕ Combine counts|A true group photo freezes both what sits on every desk and what is still flying through the air.`);
course("learning","Pattern School","🐾","Coding",`
Labels|Show a sorting buddy what a whiskery cat looks like.|🐈 Show cat > 🏷️ Attach cat label > 📦 Save example|Paired picture-and-name cards give a learner clear examples to study from.
Nearest neighbor|Guess a mystery fruit by checking which snack it sits closest to.|🍐 Show pear > 📏 Find closest example > 🏷️ Copy its label|How you measure closeness decides which neighbor gets copied.
Loss|Score how far a dot-guesser landed from the real count.|🔮 Guess four > 🔵 Count six > 📏 Measure gap two|Loss turns a miss into a clear number so the guesser knows how much to improve.
Gradient descent|Feel the slope under your boots and step downhill toward the valley.|⛰️ Measure slope > 👣 Step downhill > 📏 Measure again|Tiny downhill steps gently guide a rough guess toward the lowest valley of error.
Generalization|Test your fruit sorter on brand-new apples it never practiced on.|📚 Learn from one pile > 🔒 Keep other pile separate > 🔍 Test on other pile|Hiding a fresh test pile checks whether the learner truly understood or just memorized.
Active learning|Ask a helpful question about the fuzzier picture on the desk.|🤔 Find uncertain example > 🙋 Ask its name > 📚 Learn from answer|Asking about the trickiest example saves time and teaches the most per label.`);
course("computation","Rule Machines","🚦","Coding",`
States|Flip a bedside lamp between glowing bright and cozy dark.|💡 Start lit > 🌑 Tap to dark > 💡 Tap to lit|Remembering whether it is lit or dark lets one button do two opposite jobs.
Acceptance|Give a green checkmark only to trains ending with a red caboose.|🔵 Read blue > 🔴 Read red > ✅ End in red state|A state machine carries just the memory it needs—where the train is right now!
Stack|Match every opening bookend with its closing partner.|📥 Push opening mark > 📤 Pop for closing mark > ✅ Finish empty|Piling plates up and lifting from the top matches nested pairs inside-out.
Tape machine|Pick up a chalk mark and nudge it one square to the right.|🧽 Erase mark > ➡️ Move head right > ✏️ Write mark|Even simple read-move-write steps on a paper tape can power any computer!
Reduction|Solve a shape puzzle by borrowing a trusty color-matching machine.|🔵 Encode circle as blue > 🔎 Compare encoded colors > 🔁 Translate answer back|Translating one puzzle cleanly into another lets one clever solver handle both.
Pumping a loop|Spin around a traffic roundabout to stretch a path longer.|🚪 Reach loop > 🔁 Repeat loop > 🏁 Follow original exit|Any walk that visits the same corner twice can loop around that circle forever!`);
course("vision","Pixel Detective","🔍","Coding",`
Pixels|Build a colorful mosaic out of tiny painted tiles.|🧱 Lay grid > 🟥 Color squares > 🖼️ View together|Up close a digital picture is a quilt of tiny squares—step back and it blends into art!
Threshold|Spot every bright firefly glowing above the dusk cutoff.|💡 Measure brightness > ⚖️ Compare to cutoff > ⚪ Mark bright pixels|A brightness cutoff cleanly separates bright objects from dark background.
Edges|Spot the cliff where dark night meets bright snow.|⬛ Sample left > ⬜ Sample right > 📏 Measure difference|Edges pop out wherever neighboring squares suddenly jump in brightness.
Convolution|Calm a noisy speck by averaging with its friendly neighbors.|🔲 Cover neighbors > ➕ Add their brightness > ⚖️ Divide by count|Sliding a small neighbor window smooths speckles while keeping the bigger picture.
Stereo|Tell how close a teddy bear is by comparing left-eye and right-eye views.|👁️ Take two views > 🧸 Match same toy > 📏 Measure sideways shift|Closer toys hop sideways more between your left and right eyes than distant trees!
Segmentation|Color an entire connected island starting from one beach footprint.|🌱 Pick seed > 👣 Visit touching land > 🗺️ Mark whole island|Stepping from neighbor to touching neighbor gathers one whole island together.`);
course("graphics","Picture Projector","🎥","Coding",`
Vertices|Pin three corners down and stretch a colorful triangle between them.|📍 Place three points > 📐 Join edges > 🟪 Fill inside|Three corners and three straight edges make the sturdy building block of 3D worlds.
Camera|Flatten a 3D teddy bear onto a flat movie screen.|🧸 Place toy > 👁️ Choose viewpoint > 🖼️ Project points|Choosing where your camera stands maps a 3D room onto flat screen coordinates.
Depth buffer|Make sure the nearby teddy hides the distant tree behind it.|📏 Compare depths > 🧸 Keep nearer surface > 🎨 Paint pixel|Recording the closest depth at each pixel keeps nearer toys neatly in front.
Shadows|Check if a sunny spot is blocked by a shady oak tree.|📍 Pick spot > ☀️ Look toward light > 🌳 Find a blocker|If a straight line to the sun bumps into a leaf or wall, that pixel rests in shade!
Antialiasing|Soften staircase jaggies along a slanted roof edge.|🔬 Sample inside pixel > 🎨 Mix sample colors > 🖼️ Paint average|Peeking at several spots inside each pixel blends sharp edges smoothly.
Ray tracing|Follow a bounce beam off a shiny bathroom mirror.|👁️ Send viewing ray > ✨ Reflect at mirror > 🎨 Use hit color|Bouncing light rays backward from your eye lets mirrors reflect the whole room.`);
course("cad","Solid Workshop","🎲","Coding",`
Extrusion|Pull a flat blue square upward into a solid wooden block.|🟦 Draw square > ⬆️ Pull upward > 📦 Cap solid|Sweeping a 2D shape straight up turns a drawing into a 3D part you can hold.
Revolution|Spin a paper rectangle around a straw to sculpt a round drum.|🧱 Draw rectangle > 📍 Choose edge axis > 🔄 Spin full turn|Spinning a flat profile in a circle sweeps out smooth, round cylinders and bowls.
Difference|Drill a neat round tunnel right through a wooden block.|🎲 Place solid > 🥢 Insert cylinder > 🕳️ Subtract cylinder|Subtracting one 3D shape from another carves clean holes, slots, and pockets.
Constraints|Pin a wheel’s hub so resizing the rim never moves the axle.|📍 Fix center > 📏 Set radius > ⭕ Solve circle|Geometric rules lock important features in place while you tweak sizes.
Assembly|Hang a wooden door on a hinge so it swings smoothly.|🚪 Place door > 📍 Align hinge > 🔄 Rotate around hinge|A hinge leaves one clean spinning motion while keeping the door attached to its frame.
Meshing|Tile a curved dome out of snug little triangles.|🌈 Choose surface > 🔺 Tile with triangles > 🔍 Refine curved parts|Smaller triangles hug tight curves closely without leaving jagged gaps.`);
course("systems","Task Kitchen","🍳","Coding",`
Scheduling|Let two hungry cooks take fast turns at one busy stove.|🍲 Cook soup briefly > ⏸️ Save soup step > 🥘 Give stew a turn|Quick turns let many programs feel like they are running side by side on one chip.
Memory pages|Look up which physical pantry shelf holds a recipe page.|🏷️ Read page number > 📒 Consult page table > 📦 Open physical frame|A page table translates each app’s neat page numbers into real shelves in RAM.
Files|Follow folder signs to pull a saved cat drawing off the shelf.|📁 Open folder > 🏷️ Look up name > 🖼️ Read file|Folders pair friendly file names with the exact spots where bytes live on disk.
Interrupts|Pause chopping carrots when the kitchen timer dings, then jump back.|⏸️ Pause current task > 🔔 Handle signal > ▶️ Resume task|Interrupts let a computer answer urgent signals right away without losing its place.
Locks|Pass one golden key so two painters never dip into the pot at once.|🔑 Take lock > 🎨 Paint > 🔓 Release lock|A lock protects shared tools so two workers don’t smudge each other’s work.
Copy on write|Share one master drawing between twins until someone grabs a crayon.|🖼️ Share original > 🖍️ One twin edits > 📄 Copy before changing|Sharing read-only pages saves memory and only copies a page the moment someone edits it.`);
course("civil","Bridge Builders","🌉","Science",`
Loads|Trace a heavy dump truck’s weight down through piers into solid earth.|🚚 Load deck > 🏛️ Pass load to piers > 🌍 Spread into ground|Every bridge carries weight safely along a clear path from deck to ground.
Trusses|Lock a wobbly rectangular frame with one sturdy diagonal brace.|🟨 Make rectangle > 📐 Add diagonal > 🔺 Form two triangles|Triangles cannot squish without bending their bars—that is why bridges love triangles!
Drainage|Guide rain puddles cleanly down a sloped street to the storm drain.|🌧️ Catch rain > ↘️ Follow slope > 🌊 Reach outlet|Sloping a road gently lets gravity whisk rainwater away before puddles form.
Foundations|Give a tall tower wide snowshoes so it won’t sink into soft dirt.|🏢 Weigh tower > 🟫 Widen base > 👣 Reduce pressure|Spreading the same weight over a wider pad lowers pressure on the soil below.
Thermal expansion|Leave wiggle room in summer so a hot steel bridge won’t buckle.|☀️ Deck warms > ↔️ Deck lengthens > 📏 Gap narrows|Expansion joints give sun-warmed steel and concrete safe room to stretch.
Fatigue|Inspect a busy bridge beam for tiny cracks after thousands of trucks roll by.|🚚 Load and unload > 🔎 Measure tiny crack > 📈 Compare after cycles|Even small loads repeated thousands of times can slowly grow tiny cracks.`);
course("electricity","Circuit Garden","🔋","Science",`
Closed loop|Complete the golden circle so electricity flows and lights the lamp.|🔋 Connect battery > 💡 Connect bulb > 🔁 Close return path|Current needs an unbroken round-trip track from battery, through the lamp, and back home.
Series|Send one single-file stream through two glowing bulbs in a row.|🔋 Leave source > 💡 Cross first bulb > 💡 Cross second bulb|In a single loop, the exact same current marches through every bulb along the line.
Parallel|Give a second lamp its own lane so it shines even if lane one opens.|🔀 Split path > 💡 Use open branch's neighbor > 🔁 Rejoin path|Side-by-side branches let each lamp run independently across the battery.
Resistance|Tuck a tiny resistor into the track to calm current and dim the lamp.|🔋 Keep voltage fixed > 🧱 Add series resistance > 🐢 Reduce current|More resistance narrows the path, slowing the steady current (I = V / R).
Capacitance|Store electric charge across two nearby plates like a tiny spring.|🔋 Connect source > ⚡ Charge plates > 📈 Build voltage|Piling more charge onto two plates pushes the voltage between them higher.
Feedback|Watch a room’s brightness and nudge the dimmer to keep it cozy.|👁️ Measure light > ⚖️ Compare with target > 💡 Adjust lamp|Negative feedback checks the output and steers gently back whenever it drifts.`);
course("web","Page Painter","🌐","Coding",`
HTML|Give your web page a clear title banner with structured tags.|🔤 Write title words > 🏷️ Mark as heading > 🖥️ Render heading|HTML tags give every heading, list, and story clear meaning and structure.
CSS|Paint a plain black heading in cheerful grape purple.|🎯 Select heading > 🟣 Set color > 🖌️ Paint letters|CSS rules pick an element on the page and dress it up with color, spacing, and shape.
Events|Make a shiny button count up every time someone taps it.|👆 Tap button > ⚡ Run handler > 🔢 Update count|Event handlers listen patiently for taps or keys and spring into action when triggered.
Layout|Help picture tiles wrap neatly onto a phone-sized screen.|📏 Measure width > 🧱 Arrange columns > ↩️ Wrap remaining tiles|Responsive layouts measure the screen and tuck tiles into neat rows without squeezing.
Accessibility|Give an icon button a clear spoken name for every visitor.|🎨 Draw icon > 🏷️ Add action name > 🔊 Read name aloud|Accessible labels let screen readers and keyboards announce what every button does.
Rendering|Turn tags and paint rules into crisp pixels on glass.|📐 Compute layout > 🎨 Paint layers > 🧩 Composite screen|The browser measures boxes, paints layers, and stacks them into each smooth frame.`);
course("backend","Message Café","☕","Coding",`
Request and reply|Ask the café counter for warm tea and carry the cup back.|🙋 Ask for tea > 🍵 Prepare tea > 📨 Return cup|Every web click sends a neat request and waits for the server’s reply.
Validation|Check that an order asks for a sensible count like three cups.|📨 Read order > 🔢 Check positive count > 📋 Record three|Checking inputs at the door stops silly or broken orders from tangling the kitchen.
Transactions|Move one shiny coin from Jar A to Jar B as one unbreakable step.|📤 Remove from A > 📥 Add to B > ✅ Commit both|Wrapping both jar moves in a transaction keeps coins from ever vanishing mid-transfer.
Index|Jump straight to the red-berry recipe using the cookbook index.|📒 Open index > 🏷️ Match red > 📖 Follow page number|An index trades a tiny bit of extra shelf space for lightning-fast lookups.
Queues|Hand out order tickets so bakers work smoothly during a rush.|🎫 Queue ticket > 👩‍🍳 Worker takes ticket > 🎂 Mark cake ready|A queue lets the counter take orders fast while the kitchen bakes at a steady pace.
Backpressure|Put up a gentle “Line full” sign when the kitchen ovens are packed.|📈 Notice full queue > ✋ Limit new orders > 🍳 Finish waiting work|Backpressure slows new arrivals down so a busy server catches up instead of crashing.`);
course("linux","Penguin Paths","🐧","Coding",`
Directories|Hop into the Pictures folder to find your favorite cat photo.|📂 Enter Pictures > 📋 List files > 🖼️ Find cat.png|Move into a folder with cd and peek inside with ls—two tiny commands take you anywhere!
Pipes|Count how many lines mention “cat” by chaining two small tools.|📄 Read lines > 🐱 Keep cat lines > 🔢 Count lines|A pipe pours the output of one simple tool straight into the mouth of the next.
Permissions|Check your badge before opening a locked diary file.|👤 Identify user > 🔑 Check read permission > 📖 Read contents|Linux checks who you are and which read, write, or run bits a file grants.
Processes|Peek at a running job’s ID badge and see how busy it is.|▶️ Launch task > 🏷️ Find process ID > 🔎 Inspect status|Every running program is a process with its own ID badge and live state.
Links|Follow a shortcut signpost straight to a file in another folder.|🏷️ Choose symbolic link > 🧵 Follow stored path > 📄 Reach file|A symbolic link is a handy signpost pointing to a file’s real home.
Mounts|Plug a fresh USB drive cleanly into your folder tree.|💾 Choose filesystem > 📁 Choose mount point > 🌳 Attach tree|Mounting hooks a whole new drive right onto a branch of your directory tree.`);
course("terminals","Punch Card Post","🎟️","Coding",`
Holes and bits|Shine light through a punched card to read a hidden message.|🎫 Insert card > 🔦 Shine light > 👁️ Detect hole|Light passing through a tiny hole vs blocked paper turns cardboard into 1s and 0s!
Columns|Read a punchcard column by column from left edge to right.|⬅️ Start at left > 🔢 Read column > ➡️ Advance one column|Each column’s hole pattern spells one character in an agreed-upon code.
Deck order|Feed a tidy stack of recipe cards into the reader from top to bottom.|🎫 Read top card > ⚙️ Follow instruction > 📥 Feed next card|The order of cards in the box IS the step-by-step order of your program!
Batch jobs|Drop off a card deck at the desk and return when the printout is ready.|📚 Submit deck > ⏳ Wait in queue > 🖨️ Collect output|Early batch computers ran one whole deck at a time while programmers waited for paper output.
Terminals|Type a live question at a keyboard and read the computer’s reply right back.|⌨️ Type line > 📡 Send characters > 🖥️ Display reply|Interactive terminals turned waiting hours for printouts into real-time conversation.
Echo|See the letter A pop on screen after your host computer bounces it back.|⌨️ Press A > 📨 Host returns A > 🔤 Terminal displays A|Remote echo proves your typed key traveled all the way to the host and returned safely!`);
course("geometry_lab","Geometry Trails","📐","Numbers",`
Angles|Compare how wide two doors swing open, no matter how long the doors are.|📍 Match corners > ➡️ Align one side > 🔄 Compare opening|An angle measures pure turning—long rays and short rays can make the exact same turn!
Congruence|Slide and spin one triangle until it hugs its twin corner-for-corner.|↔️ Slide > 🔄 Turn > 🔺 Match all corners|Rigid slides and turns keep every side length and corner angle unchanged.
Similarity|Zoom a triangle to twice its size while keeping every corner identical.|📍 Pick center > ↗️ Double every distance > 🔺 Join new corners|Uniform scaling stretches every side by the same factor while preserving shape!
Pythagoras|Watch the two small squares on a right triangle fill the big square together.|🟦 Count 3 × 3 > 🟩 Add 4 × 4 > 🟪 Match 5 × 5|For every right triangle, a² + b² equals c²—the two leg squares tile the hypotenuse square!
Geodesics|Pull a string taut between two cities on a round globe.|🌍 Mark two cities > 🧵 Pull string snug > 🖊️ Trace shorter arc|On a curved globe, the shortest flight follows a great-circle arc, not a flat-map line.
Topology|Squish a rubber ring into an oval without tearing or gluing.|⭕ Hold ring > ↔️ Stretch gently > 🥚 Keep one hole|To a topologist, stretching and bending preserve holes—so a mug and a donut match!
Curvature|March a triangle on Earth with three crisp 90° corners!|⬆️ Walk to pole > ↘️ Return on new meridian > 🌍 Follow equator home|Curved space lets spherical triangles bulge past 180°—even holding three right angles!`);
course("writing","Story Workshop","✏️","Words",`
Claims|Convince a friend why planting a shady oak belongs in the yard.|🌳 Name your idea > ☀️ Give a shade reason > 🏞️ Show the cool bench|A claim shines brightest when clear reasons link directly to concrete proof.
Order|Tell the story of a sunflower from tiny seed to tall bloom.|🌰 Plant seed > 🌱 See sprout > 🌻 Find flower|Time order lets readers watch each change unfold naturally step by step.
Evidence|Back up your snack report with real votes from classmates.|❓ Ask classmates > 📊 Count answers > 🍐 Report pear votes|Showing how you counted makes your claim trustworthy and easy to check.
Counterargument|Answer a neighbor’s worry about autumn leaves with a friendly rake plan.|🍂 Name the worry > 👂 Explain it fairly > 🧹 Offer a leaf plan|Listening fairly to an objection and answering it makes your own argument stronger.
Revision|Swap a blurry word for a vivid one so readers see the fox right away.|🐾 Find vague noun > 🦊 Choose fox > 📖 Reread sentence|Sharp, specific nouns paint bright pictures in a reader’s mind.
Synthesis|Put two weather diaries side by side to tell the whole storm story.|📖 Read both > 🔍 Find shared clues > 🧩 Explain differences|Good synthesis weaves voices together while honoring where they see things differently.
Scope|Trim an overly bold “all birds fly” claim after spotting a waddling penguin.|🐦 Read all birds fly > 🐧 Find penguin > ✏️ Narrow the claim|One real counterexample invites you to refine a sweeping rule into an honest one.`);
course("music_theory","Sound Shapes","🎵","Music",`
Pulse|Keep a steady walking heartbeat for your feet and clapping hands.|👣 Find steady steps > 👏 Clap each step > 🔁 Keep spacing even|A musical pulse is the friendly, even heartbeat underneath every song.
Octaves|Pinch a guitar string at its exact halfway mark and hear it jump an octave.|🎻 Keep tension fixed > ✂️ Halve sounding length > ⬆️ Hear octave above|Halving a vibrating string doubles its frequency—sounding the same note one octave higher!
Intervals|Hop up four piano keys from C to hear a sunny Major Third.|🎹 Start on C > 👣 Count four semitones > 🎯 Land on E|Counting semitone steps gives every musical leap an exact, hearable distance.
Triads|Stack C, E, and G together for a bright, happy C major chord.|🎹 Find C > 🎵 Add E > 🎵 Add G|A major triad stacks a cheerful major third under a minor third to sound warm and settled.
Inversion|Lift the low C up an octave to give the same chord a fresh bass note.|🎹 Start C E G > ⬆️ Lift low C an octave > 🎵 Hear E G C|Moving the bottom note up an octave refreshes the color while keeping the same three notes.
Harmonics|Touch the string’s gentle midpoint so it sings in two shimmering loops.|🎻 Vibrate whole string > 📍 Make midpoint a node > 〰️ Fit two loops|Strings naturally vibrate in whole-number loops, creating the overtones that give instruments their voice.`);
course("biology","Living Garden","🌿","Science",`
Roots|Follow cool raindrops sipping up through thirsty roots into a leaf.|💧 Wet soil > 🌱 Enter root > 🍃 Reach leaf|Tiny root hairs drink soil water and send it climbing up plant vessels to the sun.
Photosynthesis|Watch a green leaf bottle sunshine, water, and air into sweet sugar.|☀️ Capture light > 💧 Use water and carbon dioxide > 🍬 Build sugar|Leaves are solar-powered kitchens turning light, water, and CO₂ into plant food!
Cells|Trace the soft gatekeeper wall around a living cell.|🔬 Look closely > ⭕ Trace membrane > ↔️ Watch material cross|A cell membrane guards what slips inside and what gets carried out.
Food webs|Follow sunshine energy hopping from meadow grass to rabbit to fox.|🌿 Grass grows > 🐇 Rabbit eats grass > 🦊 Fox eats rabbit|Every bite passes captured sunlight energy one link further along the meadow web.
Osmosis|Watch water drift across a picky barrier toward the saltier side.|💧 Separate solutions > 🧂 Put more salt on one side > ➡️ Water tends toward saltier side|When only water can cross a thin divider, water naturally flows toward the saltier side.
Population sampling|Estimate a whole meadow of daisies by counting a few tossed hoops.|🎲 Choose random patches > 🌼 Count each patch > 📏 Scale mean by area|Counting random sample squares lets scientists estimate huge fields accurately.`);
course("medicine","Body Explorers","❤️","Science",`
Breathing|Ride a breath of fresh air down into tiny spongy lung pockets.|👃 Enter nose > 💨 Reach tiny air sacs > ❤️ Oxygen enters blood|Millions of tiny alveoli trade fresh oxygen right across paper-thin walls into blood.
Circulation|Ride a red blood cell from lungs to beating heart to wiggly toes.|💨 Collect oxygen > ❤️ Pump blood > 🦶 Deliver oxygen|Your heart powers a nonstop delivery loop bringing oxygen to every cell.
Digestion|Follow a crunchy bite of pear as it turns into body fuel.|🦷 Chew pear > 🍽️ Mix in stomach > 🌀 Absorb in small intestine|Chewing, stomach acid, and gentle intestinal villi break food down into tiny nutrients.
Kidneys|Watch a kidney filter blood, rescue good water, and flush waste out.|💧 Filter blood plasma > 💧 Return needed water > 🚽 Send urine onward|Your kidneys filter constantly, saving what your body needs and letting extra waste go.
Reflexes|Follow a quick “ouch, hot!” signal that bounces straight from your spine.|👆 Sense hot surface > ⚡ Relay in spinal cord > 💪 Contract muscle|A spinal reflex jerks your hand back fast—before the message even reaches your thinking brain!
Study design|Flip a coin to sort two test groups fairly before measuring results.|🎲 Assign groups randomly > 📏 Measure same outcome > ⚖️ Compare groups|Random sorting keeps hidden differences balanced so a fair test shows what truly worked.`);
course("law","Fair Hearing","⚖️","Words",`
Rules|Share one playground swing with clear turn-taking timers everyone knows.|👧 Hear both children > 📜 Agree on turns > ⏰ Apply same timer|Clear, shared rules let everyone play fairly and know what to expect.
Evidence|Match a muddy shoeprint on the porch to figure out who walked by.|👣 Look at print > 👟 Compare soles > 🔎 Explain match|Physical clues connect a story to facts you can actually test and compare.
Witnesses|Listen closely to what someone saw, and ask gentle follow-up questions.|👁️ Observe event > 💬 Tell what happened > ❓ Ask clarifying questions|Thoughtful questions reveal what a witness saw firsthand versus what they only guessed.
Juries|Listen to both sides of a dispute and weigh the evidence together.|👂 Hear evidence > ⚖️ Weigh accounts > 🗳️ Reach verdict|In a jury trial, everyday citizens weigh the facts carefully under the judge’s rules.
Appeals|Ask a higher panel of judges to double-check a tricky rule from trial.|📄 Read trial record > 📜 Check legal ruling > ⚖️ Give decision|Appellate courts check whether the law was applied fairly in the earlier trial.
Precedent|Compare today’s playground puzzle with how a past case was settled.|📖 Read earlier case > 🔍 Compare important facts > 💬 Explain the fit|Checking earlier decisions keeps rulings consistent when important facts match.`);
course("physical","Physics Field Trips","🔭","Science",`
Inertia|Give a hockey puck a gentle tap on glassy ice and watch it glide.|👆 Push puck > 🖐️ Let go > ➡️ Watch it coast|Without friction or pushes to stop it, a moving puck keeps gliding at steady speed!
Energy|Roll a yellow marble down a hill and watch height turn into speed.|🏔️ Lift ball > 🟡 Release ball > 💨 Reach bottom faster|Height stores potential energy that pours into brisk kinetic motion on the way down.
Momentum|Bump two rolling carts together and watch them coast off as a pair.|🛒 Roll first cart > 💥 Meet resting cart > ➡️ Coast together|Even when carts bump and stick, total momentum before and after stays conserved.
Waves|Snap a jump rope once and watch the ripple race while the knot bobs in place.|👋 Lift one end > 〰️ Watch pulse travel > 📍 Watch a knot bob|A wave carries energy forward across the rope while each bit of rope just bobs up and down.
Heat|Drop a chilly metal spoon into cocoa and feel warmth flow in.|☕ Place in warm water > 🌡️ Heat flows into spoon > ⚖️ Temperatures approach|Heat drifts naturally from warmer cocoa into the cooler spoon until both match.
Relativity|Flash a laser inside a speeding train and compare two ticking clocks.|🚆 Ride train > 🔦 Flash light > ⏱️ Compare clock readings|Because light speed never changes, moving clocks actually tick slower than stationary ones!
Measurement uncertainty|Time ten swings of a playground pendulum to smooth out shaky thumbs.|⏱️ Time ten swings > ➗ Divide by ten > 🔁 Repeat and compare|Timing ten swings spreads your reaction-time wiggle across ten cycles for a sharper answer.`);
course("boolean","Bit Builders","💡","Coding",`
Bits|Flip a tiny switch to remember one crisp yes-or-no answer.|❓ Ask yes or no > ✅ Choose yes > 🔆 Store one|One bit holds one clean choice: on or off, true or false, 1 or 0.
Binary place value|Light up the 4s lamp and 1s lamp to spell five in binary.|🔆 Turn on four > 🌑 Leave two off > 🔆 Turn on one|Each binary lamp doubles in value (1, 2, 4, 8…), letting switches count any number!
AND|Wire two keys in a row so the vault lamp glows only when BOTH turn.|🔑 Turn key A > 🔑 Turn key B > 💡 Lamp lights|An AND gate says YES only when every single input key is turned on.
NOT|Flip a signal upside-down so ON turns OFF and OFF turns ON.|🔆 Read one > 🔄 Invert it > 🌑 Output zero|A NOT gate is a little contrarian—it always outputs the opposite of its input.
Unification|Match the clue owns(Ada, X) to find which pet Ada keeps.|📋 Read owns(Ada, cat) > 🔍 Match Ada > 🐈 Bind X to cat|Unification fills in the blank X so two logical patterns match word for word.
Backtracking|Try “dog,” spot the mismatch, and hop back to check “cat.”|🐶 Try dog > ✋ Spot failed condition > 🐈 Try next fact|When one guess hits a dead end, logic solvers cleanly back up and test the next branch.
Resolution|Combine “it is raining” with “rain makes sidewalks wet.”|🌧️ Take fact rain > 📜 Apply rain implies wet > 💧 Conclude wet|Linking a known fact to an if-then rule lets a reasoner deduce brand-new truths.`);
for(const [id,title,icon,category] of [
 ["drawing","Paint Box","🎨","Arts"],["clock","Clock Garden","🕰️","Numbers"],["alphabet","Alphabet Friends","🔤","Words"],["hanzi","汉字画室","🖌️","Words"],["mandarin","中文词句","💬","Words"],["bricks","Brick Yard","🧱","Arts"],
]) PlayCatalog[id]={title,icon,category};

// Attach concept-specific 2-page direct-illustration SVG comics, multi-paragraph summaries,
// and 4-section textbooks onto PlayCatalog chapters without altering existing test keys.
(() => {
  const esc = (s) => String(s || "").replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[m]));
  const clip = (s, n = 22) => {
    const t = String(s || "").trim();
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  };
  const svgWrap = (inner, label) =>
    `<svg viewBox="0 0 280 150" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;

  const DOMAIN_PALETTE = {
    Science: { bg: "#f0fdf4", fillA: "#dcfce7", strokeA: "#15803d", fillB: "#d9effd", strokeB: "#0284c7", inkA: "#14532d", inkB: "#0b4166" },
    Computing: { bg: "#f8fafc", fillA: "#d9effd", strokeA: "#0284c7", fillB: "#ede6fe", strokeB: "#6d28d9", inkA: "#0b4166", inkB: "#4c1d95" },
    Engineering: { bg: "#fffdf8", fillA: "#fde9c6", strokeA: "#d97706", fillB: "#d4f3e0", strokeB: "#15803d", inkA: "#78350f", inkB: "#14532d" },
    Design: { bg: "#fffbf7", fillA: "#fee2e2", strokeA: "#dc2626", fillB: "#fef3c7", strokeB: "#d97706", inkA: "#991b1b", inkB: "#78350f" },
    Humanities: { bg: "#fdfcf8", fillA: "#ede9fe", strokeA: "#6d28d9", fillB: "#fde9c6", strokeB: "#d97706", inkA: "#4c1d95", inkB: "#78350f" },
    Arts: { bg: "#fffbf5", fillA: "#fef3c7", strokeA: "#d97706", fillB: "#d9effd", strokeB: "#0284c7", inkA: "#78350f", inkB: "#0b4166" },
    Numbers: { bg: "#f8fafc", fillA: "#d9effd", strokeA: "#0284c7", fillB: "#dcfce7", strokeB: "#15803d", inkA: "#0b4166", inkB: "#14532d" },
    Words: { bg: "#fffdf8", fillA: "#fde9c6", strokeA: "#d97706", fillB: "#dcfce7", strokeB: "#15803d", inkA: "#78350f", inkB: "#14532d" },
  };

  const FORMULA_HINTS = {
    Relativity: "γ = 1 / √(1 − v²/c²)",
    Curvature: "α + β + γ = 180° + Area/R²",
    Osmosis: "Water moves: Low Solute → High Solute",
    "Population sampling": "Sample Ratio ≈ Population Ratio (± margin)",
    "Study design": "Randomize Groups ⇒ Isolate Cause",
    Harmonics: "fₙ = n · f₁  (n nodes / antinodes)",
    Triads: "Major = Root + 4st + 3st",
    Inversion: "C-E-G → E-G-C (1st inv) → G-C-E (2nd inv)",
    Resolution: "(A ∧ (A ⇒ B)) ⊢ B",
    Unification: "Match Variable X to Concrete Value",
    Pipeline: "Overlap Fetch | Decode | Execute",
    "Branch prediction": "Speculate Likely Path · Flush on Miss",
    Congestion: "Shrink Window on Drop · Ramp Up Slowly",
    Anycast: "Same IP → Route to Nearest Healthy Pop",
    "Dynamic programming": "Optimal(N) = Best Choice + Cached Optimal(Sub)",
    "Causal order": "If A → B then Timestamp(A) < Timestamp(B)",
    Idempotence: "Apply(Key, Apply(Key, State)) = Apply(Key, State)",
    "Gradient descent": "θ_next = θ − η · ∇Loss(θ)",
    Generalization: "Fit Signal on Train · Check on Unseen Test",
    "Ray tracing": "Camera Ray → Surface Hit → Shadow / Bounce",
    Transactions: "ALL Steps Commit or ALL Roll Back (ACID)",
    Backpressure: "Consumer Busy ⇒ Signal Producer Slow Down",
    Precedent: "Prior Holding + Materially Similar Facts",
    Appeals: "Review Legal Error · Deference to Trial Facts",
  };

  for (const [courseId, courseObj] of Object.entries(PlayCatalog)) {
    if (!courseObj || !Array.isArray(courseObj.chapters)) continue;
    const pal = DOMAIN_PALETTE[courseObj.category] || DOMAIN_PALETTE.Science;
    for (const ch of courseObj.chapters) {
      if (ch.explanation) continue;
      const steps = Array.isArray(ch.steps) ? ch.steps : [];
      const s0 = clip(steps[0] || ch.goal || ch.name, 20);
      const s1 = clip(steps[1] || "Test change", 20);
      const s2 = clip(steps[2] || "Observe result", 20);
      const formula = FORMULA_HINTS[ch.name] || `${clip(s0, 14)} → ${clip(s1, 14)} → ${clip(s2, 14)}`;

      const p1Svg = svgWrap(
        `<rect x="4" y="4" width="272" height="142" rx="12" fill="${pal.bg}" stroke="#cbd5e1" stroke-width="1.5"/>` +
          `<rect x="14" y="38" width="76" height="52" rx="9" fill="${pal.fillA}" stroke="${pal.strokeA}" stroke-width="1.8"/>` +
          `<text x="52" y="59" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.inkA}">1. Setup</text>` +
          `<text x="52" y="76" text-anchor="middle" font-size="8.5" font-weight="700" fill="${pal.inkA}">${esc(clip(s0, 13))}</text>` +
          `<line x1="92" y1="64" x2="100" y2="64" stroke="${pal.strokeA}" stroke-width="2.5"/>` +
          `<rect x="102" y="38" width="76" height="52" rx="9" fill="${pal.fillB}" stroke="${pal.strokeB}" stroke-width="1.8"/>` +
          `<text x="140" y="59" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.inkB}">2. Action</text>` +
          `<text x="140" y="76" text-anchor="middle" font-size="8.5" font-weight="700" fill="${pal.inkB}">${esc(clip(s1, 13))}</text>` +
          `<line x1="180" y1="64" x2="188" y2="64" stroke="${pal.strokeB}" stroke-width="2.5"/>` +
          `<rect x="190" y="38" width="76" height="52" rx="9" fill="${pal.fillA}" stroke="${pal.strokeA}" stroke-width="1.8"/>` +
          `<text x="228" y="59" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.inkA}">3. Outcome</text>` +
          `<text x="228" y="76" text-anchor="middle" font-size="8.5" font-weight="700" fill="${pal.inkA}">${esc(clip(s2, 13))}</text>` +
          `<text x="140" y="120" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">${esc(clip(ch.name + " — " + courseObj.title, 40))}</text>`,
        `${ch.name} three-step causal diagram`,
      );

      const p2Svg = svgWrap(
        `<rect x="4" y="4" width="272" height="142" rx="12" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>` +
          `<rect x="22" y="26" width="236" height="44" rx="10" fill="${pal.fillB}" stroke="${pal.strokeB}" stroke-width="1.8"/>` +
          `<text x="140" y="52" text-anchor="middle" font-size="10.5" font-weight="800" fill="${pal.inkB}">${esc(clip(formula, 38))}</text>` +
          `<rect x="22" y="84" width="236" height="44" rx="10" fill="${pal.fillA}" stroke="${pal.strokeA}" stroke-width="1.8"/>` +
          `<text x="140" y="110" text-anchor="middle" font-size="9.5" font-weight="800" fill="${pal.inkA}">Result: ${esc(clip(ch.why || ch.goal, 34))}</text>`,
        `${ch.name} underlying principle diagram`,
      );

      ch.explanation = {
        summary: {
          paragraphs: [
            ch.goal,
            ch.why,
          ],
          formula,
          note: `Follow the three physical steps in order: ${steps.join(" → ")}.`,
        },
        comic: {
          pages: [
            {
              title: `Page 1 · How ${ch.name} Works`,
              panels: [{
                title: "Cause → Action → Effect",
                caption: `${ch.goal} Each stage changes the physical or logical state cleanly.`,
                svgHtml: p1Svg,
              }],
            },
            {
              title: "Page 2 · Core Principle & Check",
              panels: [{
                title: "Why It Behaves This Way",
                caption: ch.why,
                svgHtml: p2Svg,
              }],
            },
          ],
        },
        textbook: {
          sections: [
            { heading: "1. Core Intuition", body: `${ch.goal} ${ch.why}` },
            {
              heading: "2. Step-by-Step Worked Example",
              body: `Step 1: ${steps[0] || ch.goal}\nStep 2: ${steps[1] || "Apply the rule"}\nStep 3: ${steps[2] || "Verify outcome"}`,
              formula,
            },
            {
              heading: "3. Formal Rule, Notation & Edge Cases",
              body: `${ch.why} Skipping step 2 or applying steps out of sequence breaks the invariant (${formula}).`,
            },
            {
              heading: "4. Real-World Application & Common Pitfalls",
              body: `Appears across ${courseObj.title} (${courseObj.category}) systems. Pitfall: jumping straight to step 3 without establishing the precondition in step 1.`,
            },
          ],
        },
      };
    }
  }
})();
