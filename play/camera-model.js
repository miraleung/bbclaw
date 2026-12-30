// A virtual pinhole camera: on-screen coordinates scale with focal length /
// depth. A parallel camera uses one magnification at every distance.
(() => {
  const { svg, shape, drag } = LessonKit;
  const lessons = [
    ["graphics", "Move a toy toward the camera", "near", "7-12"],
    ["graphics", "Keep the image size during a dolly zoom", "dolly", "ug"],
    ["cad", "Compare parallel and perspective views", "parallel", "hs"],
    ["vision", "Estimate distance from a known size", "distance", "hs"],
  ];
  for (const [id, name, mode, tier] of lessons) {
    (Experiments[id] ||= []).push({
      name,
      tier,
      play: ({ E, stage, feedback, solution }, round) => {
        const orthographic = mode === "parallel",
          dolly = mode === "dolly";
        const base = 2 + (round % 2),
          far = base * 2;
        const goal = mode === "near" ? base : far;
        let depth = mode === "near" ? far : base,
          focal = 2;
        const targetScale = orthographic ? 1 : (dolly ? 4 : focal) / goal;
        const graph = svg(
          "Move the toy between marked distances and compare its picture",
        );
        graph.setAttribute("viewBox", "0 0 560 275");
        graph.classList.add("projection-model");
        const model = shape(graph, "g", { "aria-hidden": "true" });
        const spots = shape(graph, "g", {});
        const camera = shape(graph, "g", {
          ...(dolly
            ? {
                role: "button",
                tabindex: 0,
                "aria-label": "Change camera zoom",
              }
            : { "aria-hidden": "true" }),
        });
        shape(camera, "rect", {
          x: 21,
          y: 75,
          width: 65,
          height: 56,
          rx: 12,
          fill: "#796e9d",
          stroke: "#4c416c",
          "stroke-width": 3,
        });
        shape(camera, "circle", { cx: 72, cy: 102, r: 11, fill: "#e9dcf8" });
        shape(
          camera,
          "text",
          {
            x: 46,
            y: 108,
            "font-size": 18,
            style: "fill:white;pointer-events:none",
          },
          "📷",
        );
        if (dolly) {
          shape(camera, "rect", {
            x: 10,
            y: 44,
            width: 88,
            height: 22,
            rx: 11,
            fill: "#fde68a",
            stroke: "#b45309",
            "stroke-width": 1.5,
          });
          shape(
            camera,
            "text",
            {
              x: 54,
              y: 59,
              "font-size": 11,
              "font-weight": "bold",
              "text-anchor": "middle",
              style: "fill:#78350f;pointer-events:none",
            },
            "🔍 Zoom (tap)",
          );
        }
        const visual = shape(graph, "g", { "aria-hidden": "true" });
        const caption = E("output", { class: "projection-readout" });
        const bx = (n) => 93 + 41 * n;
        let dragging = false,
          downAt = 0;
        const choose = (n) => {
          depth = Math.min(7, Math.max(1, n));
          paint();
        };
        function toggle() {
          if (!dolly) return;
          focal = focal === 2 ? 4 : 2;
          paint();
        }
        camera.onclick = toggle;
        camera.onkeydown = (e) => {
          if ([" ", "Enter"].includes(e.key)) {
            e.preventDefault();
            toggle();
          }
        };
        const position = shape(graph, "g", {
          role: "button",
          tabindex: 0,
          "aria-label": "Drag toy",
        });
        designToy(position, "#d46869");
        function designToy(group, color) {
          shape(group, "rect", {
            x: -17,
            y: -43,
            width: 34,
            height: 45,
            rx: 9,
            fill: color,
            stroke: "#6b4244",
            "stroke-width": 2,
          });
          shape(group, "circle", { cx: 0, cy: -29, r: 7, fill: "#fff4d6" });
          shape(group, "path", {
            d: "M-10 -43 L-9 -56 L0 -48 L8 -55 L10 -43",
            fill: color,
            stroke: "#6b4244",
            "stroke-width": 2,
          });
        }
        for (let n = 1; n <= 7; n++) {
          const group = shape(spots, "g", {
            role: "button",
            tabindex: 0,
            "aria-label": "Distance " + n,
          });
          shape(group, "rect", {
            x: bx(n) - 20,
            y: 129,
            width: 40,
            height: 46,
            rx: 8,
            fill: "#ede9dc",
            stroke: "#a3af9b",
            "stroke-width": 2,
          });
          shape(
            group,
            "text",
            {
              x: bx(n),
              y: 157,
              "text-anchor": "middle",
              style: "fill:#263e34;pointer-events:none",
            },
            n,
          );
          group.onclick = () => choose(n);
          group.onkeydown = (e) => {
            if (["Enter", " "].includes(e.key)) {
              e.preventDefault();
              choose(n);
            }
          };
        }
        drag(graph, (x, y, e) => {
          if (e.type === "pointerdown") {
            dragging = e.target.closest("[aria-label='Drag toy']") !== null;
            downAt = x;
          } else if (dragging && Math.abs(x - downAt) > 2)
            choose(Math.round((x - 93) / 41));
        });
        graph.addEventListener("lostpointercapture", () => (dragging = false));
        // A drag capture belongs only to the toy. Camera and distance tiles
        // still receive their own tap events.
        const pointerStart = graph.onpointerdown;
        graph.onpointerdown = (e) => {
          if (e.target.closest("[aria-label='Drag toy']")) pointerStart(e);
        };
        position.onkeydown = (e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          choose(depth + (e.key === "ArrowLeft" ? -1 : 1));
        };
        function paint() {
          const zoom = orthographic ? 1 : focal / depth;
          model.replaceChildren();
          shape(model, "line", {
            x1: 86,
            x2: bx(depth),
            y1: 102,
            y2: 110,
            stroke: "#68877c",
            "stroke-width": 2,
            "stroke-dasharray": "5 4",
          });
          shape(
            model,
            "text",
            { x: 24, y: 153, "font-size": 13, style: "fill:#253e35" },
            orthographic ? "Parallel" : "Zoom ×" + focal,
          );
          position.setAttribute("transform", `translate(${bx(depth)} 125)`);
          visual.replaceChildren();
          for (const [x, mag, label, color] of [
            [220, zoom, "Your picture", "#d46869"],
            [371, targetScale, "Goal", "#73afa5"],
          ]) {
            shape(visual, "rect", {
              x: x - 63,
              y: 188,
              width: 126,
              height: 84,
              rx: 12,
              fill: "#f3f3e9",
              stroke: "#9eaaa1",
              "stroke-width": 2,
            });
            const icon = shape(visual, "g", {
              transform: `translate(${x} 252) scale(${mag * 0.28})`,
            });
            designToy(icon, color);
            shape(
              visual,
              "text",
              {
                x,
                y: 267,
                "text-anchor": "middle",
                "font-size": 12,
                style: "fill:#283e34",
              },
              label,
            );
          }
          const won = depth === goal && (!dolly || focal === 4);
          feedback.textContent = won
            ? orthographic
              ? "★ Parallel projection kept the toy the same size."
              : "★ The image sizes match."
            : "Drag the toy or tap a distance." +
              (dolly ? " Tap the camera to change zoom." : "");
          caption.textContent =
            "Distance " +
            depth +
            " · Picture size ×" +
            zoom.toFixed(2) +
            (dolly
              ? ` · ${focal === 4 ? "☑" : "⬜"} Zoom ×4 · ${depth === goal ? "☑" : "⬜"} Match size`
              : "");
          if (won) LessonKit.B.sfx?.win();
          solution(
            "Tap distance " +
              goal +
              "." +
              (dolly ? " Keep zoom ×4." : "") +
              "\n" +
              (orthographic
                ? "A parallel view uses the same scale at both distances."
                : "Perspective size equals toy size × focal length ÷ distance.") +
              (dolly
                ? " Doubling both focal length and distance keeps the toy’s picture the same size."
                : ""),
          );
        }
        const prompt = {
          near: "Make the toy bigger by bringing it closer.",
          dolly: "Zoom in and move the toy. Keep its picture size the same.",
          parallel: "Move the toy farther away. What happens to picture size?",
          distance: "How far away must the toy be to match the picture?",
        }[mode];
        stage.append(E("h2", { text: prompt }), graph, caption);
        paint();
      },
    });
  }
})();
