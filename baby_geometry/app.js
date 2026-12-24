(() => {
  const { E, create, slider, svg, shape } = LessonKit;
  const ui = create({
    title: "Shape Studio",
    icon: "🔷",
    subtitle: "Little corners. Wonderful shapes.",
    prompt: "How many corners can you count?",
    help: "Tap the shape to add a corner. Tap a corner to remove it. Drag the middle to move or drag a corner to turn and resize. Turn it around or make it bigger. Tap Count corners to visit every corner. A square remains a square when you turn it. Try matching the target shape.",
    explanation:
      "These are regular polygons: all sides and angles are equal. Rotation and size changes preserve the number of vertices. Each interior angle is (n − 2) × 180° / n. The drawing uses a common radius, so a four-corner shape is a square.",
  });
  let n = 4,
    angle = 0,
    radius = 110,
    count = 0,
    target = 3, centerX=300, centerY=175;
  const drawing = svg("A regular polygon with labeled corners");
  ui.stage.append(drawing);
  const names = {
    3: "triangle",
    4: "square",
    5: "pentagon",
    6: "hexagon",
    7: "heptagon",
    8: "octagon",
  };
  function render() {
    drawing.replaceChildren();
    const points = Array.from({ length: n }, (_, i) => {
      const a = (((i / n) * 360 - 90 + angle) * Math.PI) / 180;
      return [centerX + radius * Math.cos(a), centerY + radius * Math.sin(a)];
    });
    shape(drawing, "polygon", {
      points: points.map((p) => p.join(",")).join(" "),
      fill: "#91c8af",
      stroke: "#236b57",
      "stroke-width": 5,
    });
    points.forEach(([x, y], i) => {
      shape(drawing, "circle", {
        cx: x,
        cy: y,
        r: i < count ? 16 : 14,
        fill: i < count ? "#f5cb61" : "#fff",
        stroke: "#236b57",
        "stroke-width": 3,
      });
      shape(
        drawing,
        "text",
        {
          x: x + (x - centerX) * 0.2,
          y: y + (y - centerY) * 0.2 + 6,
          "text-anchor": "middle",
          "font-size": 20,
        },
        i + 1,
      );
    });
    ui.say("A " + names[n] + " has " + n + " sides and " + n + " corners.");
    ui.math.textContent =
      "Interior angle: " +
      (((n - 2) * 180) / n).toFixed(1) +
      "°. Turning the shape does not change its identity.";
  }
  const result = E("p", {
    class: "challenge-result",
    role: "status",
    text: "Can you make a triangle?",
  });
  ui.stage.append(result);
  ui.controls.append(
    E("button",{text:"− Corner",onclick:()=>change(-1)}),
    E("button",{text:"+ Corner",onclick:()=>change(1)}),
    E("button", {
      text: "👆 Count corners",
      onclick: () => {
        count = (count % n) + 1;
        render();
        LessonKit.B.speak(String(count));
      },
    }),
    E("button", {
      text: "✓ Check my shape",
      onclick: () => {
        result.textContent =
          n === target
            ? "🌟 You made a " + names[target] + "!"
            : "Try " + target + " corners.";
      },
    }),
    E("button", {
      text: "🎲 New shape puzzle",
      onclick: () => {
        target = 3 + Math.floor(Math.random() * 6);
        result.textContent = "Can you make a " + names[target] + "?";
      },
    }),
  );
  function change(delta){n=Math.max(3,Math.min(8,n+delta));count=0;render()}
  let grip, start;
  LessonKit.drag(drawing,(x,y,e)=>{
    if(e.type==="pointerdown"){
      grip=e.target.tagName==="circle"?"corner":"body";
      start={x,y,cx:centerX,cy:centerY,angle,theta:Math.atan2(y-centerY,x-centerX)};
      return;
    }
    if(grip==="corner"){
      radius=Math.max(45,Math.min(125,Math.hypot(x-centerX,y-centerY)));
      angle=start.angle+(Math.atan2(y-centerY,x-centerX)-start.theta)*180/Math.PI;
    }else{
      centerX=Math.max(135,Math.min(465,start.cx+x-start.x));
      centerY=Math.max(135,Math.min(225,start.cy+y-start.y));
    }
    render();
  });
  drawing.onpointerup=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(drawing.getScreenCTM().inverse());
    if(start && Math.hypot(p.x-start.x,p.y-start.y)<5)change(grip==="corner"?-1:1);
  };
  render();
})();
