/* Unit 1 · Early Shape Play (Ages 3–6) — registration bridge (synchronous in app.js). */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  if (!S || !G || !G.u1Mounts) return;
  const { wrapCtx, u1Mounts } = G;

  S.registerUnit("geometry", "u1-early-shapes", [
    {
      id: "shape-builder",
      tier: "3-6",
      icon: "🔷",
      title: "Shape Builder & Turner",
      prompt: "Your quadrilateral has 4 sides and 4 corners! Pull a dot or spin ↻.",
      speech: {
        en: "Pull a corner, tap an edge to grow a side, or spin the shape around!",
        fr: "Tire un coin, touche un côté pour en ajouter un, ou fais tourner la forme !",
        zh: "拉一拉角落，点一点边长出新角，或者把图形转一转！",
        yue: "拉下啲角，點下條邊加隻角，或者轉下個圖形！",
      },
      biggerIdea: {
        summary: "Every simple polygon is built from corners (vertices) and straight sides (edges). Sliding or turning the whole shape keeps every side and angle the exact same size — mathematicians call those rigid motions!",
        formula: "Interior angle sum = (n − 2) × 180°",
        note: "Tap any numbered corner to hear its count in 4 languages.",
      },
      mount: (ctx) => u1Mounts.mountShapeBuilder(wrapCtx(ctx)),
    },
    {
      id: "pi-rolling-wheel",
      tier: "3-6",
      icon: "⭕",
      title: "Rolling Wheel C = πd",
      prompt: "Roll the red-rimmed wheel along the ruler until its whole circle unrolls flat!",
      speech: {
        en: "Roll the wheel forward to unroll its red ribbon and discover pi!",
        fr: "Fais rouler la roue pour dérouler son ruban rouge et découvrir pi !",
        zh: "向前滚动车轮，把红彩带铺平在尺子上，看看它比三个直径多出多少！",
        yue: "向前轆個車輪，將紅絲帶攤平喺把尺上面，睇下佢比三個直徑多出幾多！",
      },
      biggerIdea: {
        summary: "Every round wheel carries a secret number along its rim. When you roll any wheel one full turn without slipping, its colored edge stretches out past three full widths (3d) and lands at 3.14159… diameters!",
        formula: "C = π · d   ⇒   C / d = π ≈ 3.14159…",
        note: "Switch between d = 1, 2, and 3 — the ratio C / d stays the exact same π!",
      },
      mount: (ctx) => u1Mounts.mountPiRollingWheel(wrapCtx(ctx)),
    },
    {
      id: "triangle-shear-area",
      tier: "3-6",
      icon: "🔺",
      title: "Triangle Area by Shearing (½bh)",
      prompt: "Slide the top corner C along the sky track — watch the area lock steady!",
      speech: {
        en: "Slide the triangle's peak sideways along the sky track — its area never changes!",
        fr: "Fais glisser le sommet le long du ciel : son aire reste exactement la même !",
        zh: "沿着平行轨道左右拉动三角形的顶点，无论它怎么倾斜，面积永远不变！",
        yue: "沿住平行軌道左右拉動三角形嘅頂點，無論佢點斜，面積永遠唔變！",
      },
      biggerIdea: {
        summary: "Imagine slicing a triangle into thin paper strips and sliding them gently sideways. Leaning the peak along a parallel track never stretches the base or changes the height, so half-of-base-times-height stays locked!",
        formula: "Area = ½ · b · h  (invariant under parallel shear)",
        note: "Toggle Twin Parallelogram to see two matching triangles tile a full b × h parallelogram.",
      },
      mount: (ctx) => u1Mounts.mountTriangleShearArea(wrapCtx(ctx)),
    },
    {
      id: "symmetry-mirror",
      tier: "3-6",
      icon: "🦋",
      title: "Symmetry Mirror Sketchpad",
      prompt: "Draw one swirling line and watch the mirrors echo it!",
      speech: {
        en: "Draw a curly line and watch the mirror copies dance together!",
        fr: "Dessine une boucle et regarde les reflets danser ensemble !",
        zh: "画一条弯弯的线，看看镜子里的图案一起跳舞！",
        yue: "畫一條彎彎嘅線，睇下鏡入面嘅圖案一齊跳舞！",
      },
      biggerIdea: {
        summary: "Butterfly wings and snowflakes repeat the same brushstroke across mirror lines. One-fold symmetry flips left-to-right, while four-fold and six-fold symmetry spin and reflect your drawing around the center.",
        formula: "Dihedral symmetry D_n has n mirrors and 2n matching copies",
        note: "Switch between 1, 2, 4, and 6 mirrors and pick fresh colors.",
      },
      mount: (ctx) => u1Mounts.mountSymmetryMirror(wrapCtx(ctx)),
    },
    {
      id: "tangram-tiling",
      tier: "3-6",
      icon: "🧩",
      title: "Tangram Puzzle Builder",
      prompt: "Slide and tap the 7 colorful shapes to fill the puzzle silhouette!",
      speech: {
        en: "Drag the seven tangram shapes and tap them to spin into the picture!",
        fr: "Fais glisser les sept pièces du tangram et touche-les pour les faire tourner !",
        zh: "拖动七巧板拼块，点一点旋转角度，拼出漂亮的图案！",
        yue: "拖動七巧板拼塊，點一點轉角度，砌出靚圖案！",
      },
      biggerIdea: {
        summary: "Seven simple triangles, a square, and a slanted parallelogram can transform into a house, a rocket, or a giant square! Because you never cut or stretch the pieces, the total area stays identical.",
        formula: "Area(tangram picture) = Σ Area(piece_i) = constant",
        note: "Tap any piece without dragging to rotate it 45°.",
      },
      mount: (ctx) => u1Mounts.mountTangramTiling(wrapCtx(ctx)),
    },
    {
      id: "corners-and-curves",
      tier: "3-6",
      icon: "◠",
      title: "Corners & Smooth Curves",
      prompt: "Slide the ◠ handle to soften sharp corners into a gentle curve!",
      speech: {
        en: "Slide the roundness knob from pointy corners all the way to a smooth circle!",
        fr: "Fais glisser le curseur des coins pointus jusqu'à la courbe toute ronde !",
        zh: "滑动圆润度按钮，看尖尖的角怎样慢慢变成圆滑的曲线！",
        yue: "拉動圓潤度滑塊，睇下尖尖嘅角點樣慢慢變成圓滑嘅曲線！",
      },
      biggerIdea: {
        summary: "Polygons have straight walls that meet at sharp corners. As you sand each corner rounder and rounder, straight sides shrink away until one smooth loop remains!",
        formula: "Rounded corner radius r → R gives circle C = 2πR",
        note: "Compare 3-sided triangles and 6-sided hexagons as they soften.",
      },
      mount: (ctx) => u1Mounts.mountCornersAndCurves(wrapCtx(ctx)),
    },
    {
      id: "growing-squares",
      tier: "3-6",
      icon: "🟩",
      title: "Growing Square Tiles",
      prompt: "Pull the ↘ corner to grow tile rows and spot perfect squares!",
      speech: {
        en: "Pull the green corner to grow your tile garden and count every square inside!",
        fr: "Tire le coin pour agrandir le jardin de tuiles et compter les carrés !",
        zh: "拉动右下角，拼出不同的长方形和正方形方阵！",
        yue: "拉動右下角，砌出唔同嘅長方形同正方形方陣！",
      },
      biggerIdea: {
        summary: "Rows and columns of little square tiles count out area without guessing. Whenever width and height match, the shape glows green as a perfect square!",
        formula: "Area = width × height   ·   Perimeter = 2(width + height)",
        note: "Try building 3×3, 4×4, and 5×5 squares.",
      },
      mount: (ctx) => u1Mounts.mountGrowingSquares(wrapCtx(ctx)),
    },
    {
      id: "tessellation-stamps",
      tier: "3-6",
      icon: "🐝",
      title: "Honeycomb Floor Tiler",
      prompt: "Test triangles, squares, pentagons, and hexagons — which ones leave zero gaps?",
      speech: {
        en: "Tap each tile shape to see why honeybees love hexagons with zero gaps!",
        fr: "Essaie chaque tuile pour voir pourquoi les abeilles adorent les hexagones sans espace !",
        zh: "试试不同形状的地砖，看看为什么小蜜蜂的六边形蜂巢严丝合缝！",
        yue: "試下唔同形狀嘅地磚，睇下點解蜜蜂嘅六邊形蜂巢完全冇罅隙！",
      },
      biggerIdea: {
        summary: "Around a single meeting point on a floor, corners must add up to a full 360° turn. Six triangles (6×60°), four squares (4×90°), and three hexagons (3×120°) fit snugly, while pentagons (108°) leave wedges of empty space!",
        formula: "k · θ = 360°  ⇒  only n ∈ {3, 4, 6} regular tiles fit",
        note: "Drag ⇄ to slide the pattern across the floor.",
      },
      mount: (ctx) => u1Mounts.mountTessellationStamps(wrapCtx(ctx)),
    },
    {
      id: "shadow-silhouettes",
      tier: "3-6",
      icon: "🔦",
      title: "3D Shadow Flashlight",
      prompt: "Move the 🔦 flashlight above or beside the cone to change its 2D shadow!",
      speech: {
        en: "Shine the flashlight from the side or above to discover two shadows from one 3D shape!",
        fr: "Éclaire le cône par le côté ou par-dessus pour voir deux ombres différentes !",
        zh: "上下移动手电筒，看看同一个立体图形怎样投出三角形和圆形两种影子！",
        yue: "上下移動電筒，睇下同一個立體圖形點樣照出三角形同圓形兩種影子！",
      },
      biggerIdea: {
        summary: "A 3D object hides different flat shapes depending on where you look from. Shining light from above a cone reveals its round base, while light from the side reveals its pointy triangle profile!",
        formula: "Orthographic projection π : ℝ³ → ℝ²",
        note: "Compare Cone, Cylinder, and Cube from side and top views.",
      },
      mount: (ctx) => u1Mounts.mountShadowSilhouettes(wrapCtx(ctx)),
    },
  ]);
})();
