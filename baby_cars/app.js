(() => {
  const S = window.StemStudio;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function setReadout(ctx, rows) {
    ctx.readout.replaceChildren();
    for (const [label, val] of rows) {
      ctx.readout.append(
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          ctx.E("span", { class: "stem-readout-val", text: String(val) }),
        ]),
      );
    }
  }

  function moveHandle(g, nx, ny) {
    g.setAttribute("transform", `translate(${nx.toFixed(1)},${ny.toFixed(1)})`);
  }

  const chapters = [
    // 1. 3-6 · Tire Pressure & Star Lug Nuts
    {
      id: "tire-lugs",
      tier: "3-6",
      icon: "🔧",
      title: "Tire Air & Star Lugs",
      prompt: "Drag the air hose onto the tire valve, then tap 5 lug nuts in a star!",
      speech: {
        en: "Pump the tire into the green zone, then tighten the five lug nuts in a star pattern.",
        fr: "Gonfle le pneu dans la zone verte, puis serre les cinq écrous en étoile.",
        zh: "把轮胎打气到绿色区域，再按五角星顺序拧紧五个螺母。",
        yue: "將車胎打氣去綠色區，跟住按星星順序扭緊五粒螺絲母。",
      },
      biggerIdea: {
        summary: "Correct tire pressure keeps the tread flat on the road, and tightening lug nuts in a criss-cross star pulls the wheel flush without warping the brake rotor.",
        formula: "P_target ≈ 32–35 PSI (220–240 kPa)\nStar sequence: 1 → 3 → 5 → 2 → 4",
        note: "Tightening nuts in a circle can tilt the hub on one side before the opposite side seats.",
      },
      mount(ctx) {
        const svg = ctx.svg("Tire inflation and 5-lug star tightening");
        ctx.stage.append(svg);

        let psi = 18;
        let chuckPos = { x: 118, y: 318 };
        let chuckConnected = false;
        let tightened = [];
        let won = false;
        let pumpTimer = null;

        // Background bays
        ctx.shape(svg, "rect", { x: 14, y: 16, width: 300, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 326, y: 16, width: 300, height: 368, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 164, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Air Pressure (PSI)");
        ctx.shape(svg, "text", { x: 476, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. Star Lug Pattern");

        // Compressor tank & hose
        ctx.shape(svg, "rect", { x: 24, y: 270, width: 68, height: 84, rx: 14, fill: "var(--sky)", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 58, y: 316, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, "AIR");
        const hose = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });

        // Tire & gauge
        const tireOuter = ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 96, fill: "#1f2937", stroke: "#0f172a", "stroke-width": 4 });
        ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 54, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": 3 });
        ctx.shape(svg, "circle", { cx: 195, cy: 205, r: 16, fill: "#475569" });
        // Valve stem
        ctx.shape(svg, "rect", { x: 189, y: 256, width: 12, height: 22, rx: 3, fill: "#f59e0b", stroke: "var(--ink)", "stroke-width": 1.5 });
        const valveHalo = ctx.shape(svg, "circle", { cx: 195, cy: 278, r: 20, fill: "none", stroke: "var(--accent)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

        // PSI Bar Gauge
        ctx.shape(svg, "rect", { x: 64, y: 66, width: 200, height: 24, rx: 12, fill: "var(--surface)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 184, y: 68, width: 32, height: 20, rx: 4, fill: "var(--success-soft)" });
        const psiBar = ctx.shape(svg, "rect", { x: 66, y: 69, width: 40, height: 18, rx: 9, fill: "var(--coral)" });
        const psiLabel = ctx.shape(svg, "text", { x: 164, y: 108, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "18 PSI");

        // Star hub on right
        ctx.shape(svg, "circle", { cx: 476, cy: 205, r: 104, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 4 });
        ctx.shape(svg, "circle", { cx: 476, cy: 205, r: 28, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2 });
        const starLinesGroup = ctx.shape(svg, "g", {});

        const lugCoords = [0, 1, 2, 3, 4].map((i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
          return { idx: i, x: 476 + Math.cos(a) * 66, y: 205 + Math.sin(a) * 66 };
        });

        function validNextLugs() {
          if (tightened.length === 0) return [0, 1, 2, 3, 4];
          if (tightened.length === 5) return [];
          const last = tightened[tightened.length - 1];
          const remaining = [0, 1, 2, 3, 4].filter((i) => !tightened.includes(i));
          const nonAdj = remaining.filter((i) => {
            const diff = Math.abs(i - last);
            return diff !== 1 && diff !== 4;
          });
          return nonAdj.length ? nonAdj : remaining;
        }

        const lugNodes = lugCoords.map((pt) => {
          const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
          ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: 25, fill: "transparent" });
          const ring = ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: 19, fill: "none", stroke: "var(--accent)", "stroke-width": 3, "stroke-dasharray": "4 3" });
          const nut = ctx.shape(g, "polygon", {
            points: [0, 1, 2, 3, 4, 5].map((k) => {
              const aa = (k * Math.PI) / 3;
              return `${(pt.x + Math.cos(aa) * 14).toFixed(1)},${(pt.y + Math.sin(aa) * 14).toFixed(1)}`;
            }).join(" "),
            fill: "#cbd5e1",
            stroke: "#334155",
            "stroke-width": 2,
          });
          const num = ctx.shape(g, "text", { x: pt.x, y: pt.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a", "pointer-events": "none" }, String(pt.idx + 1));
          g.addEventListener("click", () => {
            if (tightened.includes(pt.idx)) return;
            const valid = validNextLugs();
            if (!valid.includes(pt.idx)) {
              ctx.sfx.boing();
              ctx.status("Skip adjacent nuts — pick a glowing across-the-hub star nut!", "warn");
              return;
            }
            tightened.push(pt.idx);
            ctx.sfx.chime();
            render();
          });
          return { g, ring, nut, num, pt };
        });

        // Draggable air chuck
        const chuck = ctx.handle(svg, 0, 0, {
          color: "#0284c7",
          r: 20,
          hitR: 28,
          label: "AIR",
          pulse: true,
          onDrag: {
            onMove(x, y) {
              chuckPos = { x: clamp(x, 40, 296), y: clamp(y, 110, 356) };
              const d = Math.hypot(chuckPos.x - 195, chuckPos.y - 278);
              const wasConn = chuckConnected;
              chuckConnected = d < 36;
              if (chuckConnected && !wasConn) {
                chuckPos = { x: 195, y: 278 };
                ctx.sfx.whoosh();
              }
              render();
            },
            onEnd() {
              if (chuckConnected) {
                chuckPos = { x: 195, y: 278 };
              }
              render();
            },
          },
        });
        chuck.querySelector("text")?.setAttribute("font-size", "11.5");

        pumpTimer = setInterval(() => {
          if (!chuckConnected) return;
          if (psi < 44) {
            psi = Math.min(44, psi + 0.7);
            if (Math.round(psi * 10) % 20 === 0) ctx.sfx.pop();
            render();
          }
        }, 90);
        ctx.onCleanup(() => clearInterval(pumpTimer));

        function render() {
          moveHandle(chuck, chuckPos.x, chuckPos.y);
          hose.setAttribute("d", `M 92 308 Q 130 355 ${chuckPos.x.toFixed(1)} ${chuckPos.y.toFixed(1)}`);

          const psiFrac = clamp(psi / 45, 0.08, 1);
          psiBar.setAttribute("width", (196 * psiFrac).toFixed(1));
          const inGreen = psi >= 30 && psi <= 36;
          const over = psi > 38;
          psiBar.setAttribute("fill", inGreen ? "var(--success)" : over ? "var(--coral)" : "var(--yellow)");
          psiLabel.textContent = `${Math.round(psi)} PSI ${inGreen ? "✅ Target" : over ? "⚠️ High!" : "(Target 32–35)"}`;
          tireOuter.setAttribute("r", (88 + (psi / 45) * 12).toFixed(1));
          valveHalo.setAttribute("stroke", chuckConnected ? "var(--success)" : "var(--accent)");

          const valid = validNextLugs();
          starLinesGroup.replaceChildren();
          for (let i = 1; i < tightened.length; i++) {
            const a = lugCoords[tightened[i - 1]];
            const b = lugCoords[tightened[i]];
            ctx.shape(starLinesGroup, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "var(--accent)", "stroke-width": 3, "stroke-dasharray": "5 4" });
          }

          lugNodes.forEach(({ ring, nut, pt }) => {
            const done = tightened.includes(pt.idx);
            const isValid = valid.includes(pt.idx);
            nut.setAttribute("fill", done ? "var(--success)" : isValid ? "#fde68a" : "#cbd5e1");
            ring.setAttribute("opacity", isValid && !done ? "1" : "0");
          });

          const allDone = inGreen && tightened.length === 5;
          if (allDone && !won) {
            won = true;
            ctx.sfx.win();
          }

          if (allDone) {
            ctx.status("Wheel inflated & star-torqued safely! Ready to roll!", "good");
          } else if (over) {
            ctx.status("Overinflated! Disconnect hose & tap Bleed Air down to 33 PSI.", "warn");
          } else if (chuckConnected) {
            ctx.status("Inflating tire… pull hose away when PSI hits 32–35!", inGreen ? "good" : "");
          } else {
            ctx.status(`Tire: ${Math.round(psi)} PSI · Lugs: ${tightened.length}/5 tightened`);
          }

          setReadout(ctx, [
            ["Tire Pressure", `${Math.round(psi)} PSI (Target 32–35)`],
            ["Lug Nuts", `${tightened.length} / 5 (${tightened.map((i) => i + 1).join("→") || "—"})`],
            ["Hose", chuckConnected ? "Connected" : "Drag to valve"],
          ]);
        }

        ctx.controls.append(
          ctx.btn("💨 Bleed -2 PSI", () => {
            psi = Math.max(12, psi - 2);
            chuckConnected = false;
            chuckPos = { x: 118, y: 318 };
            ctx.sfx.whoosh();
            render();
          }),
          ctx.btn("↺ Reset Tire", () => {
            psi = 18;
            chuckConnected = false;
            chuckPos = { x: 118, y: 318 };
            tightened = [];
            won = false;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 2. 3-6 · 12V Battery Jump & Fuse Box
    {
      id: "battery-fuses",
      tier: "3-6",
      icon: "🔋",
      title: "12V Jump & Fuse Box",
      prompt: "Clip jumper cables in safe 1-2-3-4 order, then replace the blown fuse!",
      speech: {
        en: "Clip red to dead positive, red to donor positive, black to donor negative, and black to bare metal ground.",
        fr: "Pince rouge sur plus déchargé, rouge sur donneur, noir sur moins donneur, puis noir sur le châssis.",
        zh: "按安全顺序夹好电瓶线：先夹正极，最后把负极夹在车架金属上，再更换烧断的保险丝。",
        yue: "按安全順序夾好過江龍：先夾正極，最後負極夾車架金屬，再換返粒燒咗嘅保險絲。",
      },
      biggerIdea: {
        summary: "Connecting the final black clamp to unpainted chassis metal keeps any tiny spark away from hydrogen gas near the battery.",
        formula: "Safe order: 1.(+ Dead) → 2.(+ Donor) → 3.(− Donor) → 4.(Chassis Ground)",
        note: "Automotive blade fuses melt intentionally during overcurrent so wires do not catch fire.",
      },
      mount(ctx) {
        const svg = ctx.svg("12V Battery Jump Start and Blade Fuse Box");
        ctx.stage.append(svg);

        let step = 0; // 0..4 clamps done
        let sparkMsg = "";
        let blownPulled = false;
        let fuseFixed = false;

        // Batteries
        ctx.shape(svg, "rect", { x: 24, y: 24, width: 220, height: 152, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 134, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Dead Car Battery");
        ctx.shape(svg, "rect", { x: 396, y: 24, width: 220, height: 152, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 506, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Donor Battery (12.8V)");

        // Dead battery box
        ctx.shape(svg, "rect", { x: 52, y: 60, width: 132, height: 80, rx: 10, fill: "#334155", stroke: "#0f172a", "stroke-width": 2 });
        const deadVoltTxt = ctx.shape(svg, "text", { x: 118, y: 114, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fde047" }, "10.1 V");
        // Chassis ground bolt
        ctx.shape(svg, "rect", { x: 196, y: 90, width: 38, height: 46, rx: 8, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 215, y: 150, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Chassis");

        // Donor battery box
        ctx.shape(svg, "rect", { x: 438, y: 60, width: 136, height: 80, rx: 10, fill: "#1e293b", stroke: "#0f172a", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 506, y: 114, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#4ade80" }, "12.8 V");

        const cableLayer = ctx.shape(svg, "g", {});
        const sparkCircle = ctx.shape(svg, "circle", { cx: 320, cy: 100, r: 0, fill: "#facc15", opacity: 0 });

        const posts = [
          { id: 1, x: 80, y: 62, label: "+ Dead", color: "#ef4444", sub: "+" },
          { id: 2, x: 472, y: 62, label: "+ Donor", color: "#ef4444", sub: "+" },
          { id: 3, x: 542, y: 62, label: "− Donor", color: "#111827", sub: "−" },
          { id: 4, x: 215, y: 110, label: "Ground", color: "#111827", sub: "⏚" },
          { id: 99, x: 156, y: 62, label: "− Dead (Avoid!)", color: "#111827", sub: "−", hazard: true },
        ];

        const postEls = posts.map((p) => {
          const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
          ctx.shape(g, "circle", { cx: p.x, cy: p.y, r: 24, fill: "transparent" });
          const ring = ctx.shape(g, "circle", { cx: p.x, cy: p.y, r: 17, fill: p.color, stroke: "#fff", "stroke-width": 2.5 });
          ctx.shape(g, "text", { x: p.x, y: p.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, p.sub);
          g.addEventListener("click", () => {
            if (step >= 4) return;
            if (p.id === step + 1) {
              step++;
              sparkMsg = "";
              ctx.sfx.chime();
              render();
            } else {
              ctx.sfx.boing();
              sparkMsg = p.hazard
                ? "Hazard! Never clip the final black clamp on the dead battery (−) post!"
                : `Order check: Next clamp is Step ${step + 1}!`;
              sparkCircle.setAttribute("cx", p.x);
              sparkCircle.setAttribute("cy", p.y);
              sparkCircle.setAttribute("r", 26);
              sparkCircle.setAttribute("opacity", 0.85);
              setTimeout(() => sparkCircle.setAttribute("opacity", 0), 260);
              render();
            }
          });
          return { p, ring };
        });

        // Fuse Box (bottom half)
        ctx.shape(svg, "rect", { x: 24, y: 194, width: 592, height: 188, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 42, y: 218, "font-size": 14, "font-weight": 800 }, "3. Under-Hood Fuse Block (Headlight 20A)");

        const fuses = [
          { name: "Horn 15A", x: 64, color: "#3b82f6", ok: true },
          { name: "Headlight 20A", x: 174, color: "#eab308", ok: false },
          { name: "Wiper 15A", x: 284, color: "#3b82f6", ok: true },
        ];
        fuses.forEach((f) => {
          ctx.shape(svg, "rect", { x: f.x, y: 242, width: 76, height: 88, rx: 12, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2 });
          ctx.shape(svg, "text", { x: f.x + 38, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, f.name);
          if (f.ok) {
            ctx.shape(svg, "rect", { x: f.x + 14, y: 256, width: 48, height: 58, rx: 8, fill: f.color });
            ctx.shape(svg, "path", { d: `M ${f.x + 28} 296 L ${f.x + 38} 274 L ${f.x + 48} 296`, fill: "none", stroke: "#fff", "stroke-width": 3 });
          }
        });

        const blownFuseG = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const blownBody = ctx.shape(blownFuseG, "rect", { x: 188, y: 256, width: 48, height: 58, rx: 8, fill: "#71717a", stroke: "var(--coral)", "stroke-width": 3 });
        const blownBreak = ctx.shape(blownFuseG, "path", { d: "M 200 296 L 207 283 M 217 280 L 224 296", fill: "none", stroke: "#ef4444", "stroke-width": 3 });
        ctx.shape(blownFuseG, "text", { x: 212, y: 274, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "#fca5a5" }, "BLOWN");
        blownFuseG.addEventListener("click", () => {
          if (fuseFixed) return;
          blownPulled = true;
          ctx.sfx.pop();
          render();
        });

        const spareTray = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(spareTray, "rect", { x: 404, y: 244, width: 88, height: 84, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(spareTray, "rect", { x: 424, y: 256, width: 48, height: 56, rx: 8, fill: "#eab308" });
        ctx.shape(spareTray, "text", { x: 448, y: 290, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#111" }, "20A");
        ctx.shape(spareTray, "text", { x: 448, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent)" }, "Tap New Fuse");
        spareTray.addEventListener("click", () => {
          if (!blownPulled) {
            ctx.sfx.boing();
            sparkMsg = "Tap the blackened blown 20A fuse first to pull it out!";
            render();
            return;
          }
          if (!fuseFixed) {
            fuseFixed = true;
            sparkMsg = "";
            ctx.sfx.chime();
            render();
          }
        });

        // Car headlights preview
        ctx.shape(svg, "rect", { x: 514, y: 246, width: 84, height: 78, rx: 14, fill: "#1e293b" });
        const beamL = ctx.shape(svg, "polygon", { points: "530,295 504,352 556,352", fill: "#fde047", opacity: 0 });
        const beamR = ctx.shape(svg, "polygon", { points: "582,295 556,352 608,352", fill: "#fde047", opacity: 0 });
        ctx.shape(svg, "circle", { cx: 530, cy: 292, r: 10, fill: "#fef08a" });
        ctx.shape(svg, "circle", { cx: 582, cy: 292, r: 10, fill: "#fef08a" });
        ctx.shape(svg, "text", { x: 556, y: 270, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "LIGHTS");

        function render() {
          cableLayer.replaceChildren();
          if (step >= 2) {
            ctx.shape(cableLayer, "path", { d: "M 80 62 Q 276 12 472 62", fill: "none", stroke: "#ef4444", "stroke-width": 7, "stroke-linecap": "round" });
          } else if (step === 1) {
            ctx.shape(cableLayer, "path", { d: "M 80 62 Q 160 22 250 42", fill: "none", stroke: "#ef4444", "stroke-width": 6, "stroke-dasharray": "6 4" });
          }
          if (step >= 4) {
            ctx.shape(cableLayer, "path", { d: "M 542 62 Q 380 154 215 110", fill: "none", stroke: "#111827", "stroke-width": 7, "stroke-linecap": "round" });
          } else if (step === 3) {
            ctx.shape(cableLayer, "path", { d: "M 542 62 Q 470 120 400 112", fill: "none", stroke: "#111827", "stroke-width": 6, "stroke-dasharray": "6 4" });
          }

          postEls.forEach(({ p, ring }) => {
            const isNext = p.id === step + 1;
            ring.setAttribute("stroke", isNext ? "#fde047" : "#ffffff");
            ring.setAttribute("stroke-width", isNext ? "4.5" : "2.5");
          });

          deadVoltTxt.textContent = step >= 4 ? "13.6 V" : "10.1 V";
          deadVoltTxt.setAttribute("fill", step >= 4 ? "#4ade80" : "#fde047");

          if (fuseFixed) {
            blownFuseG.setAttribute("opacity", "1");
            blownBody.setAttribute("fill", "#eab308");
            blownBody.setAttribute("stroke", "var(--success)");
            blownBreak.setAttribute("d", "M 200 296 L 212 274 L 224 296");
            blownBreak.setAttribute("stroke", "#fff");
          } else if (blownPulled) {
            blownFuseG.setAttribute("opacity", "0.18");
          } else {
            blownFuseG.setAttribute("opacity", "1");
            blownBody.setAttribute("fill", "#71717a");
            blownBody.setAttribute("stroke", "var(--coral)");
            blownBreak.setAttribute("d", "M 200 296 L 207 283 M 217 280 L 224 296");
            blownBreak.setAttribute("stroke", "#ef4444");
          }

          const lightsOn = step >= 4 && fuseFixed;
          beamL.setAttribute("opacity", lightsOn ? "0.75" : "0");
          beamR.setAttribute("opacity", lightsOn ? "0.75" : "0");

          if (lightsOn) {
            ctx.sfx.win();
            ctx.status("12V Battery jumped safely & 20A headlight fuse restored!", "good");
          } else if (sparkMsg) {
            ctx.status(sparkMsg, "warn");
          } else {
            ctx.status(`Jumper steps: ${step}/4 · Fuse: ${fuseFixed ? "Fixed" : blownPulled ? "Insert 20A" : "Tap blown fuse"}`);
          }

          setReadout(ctx, [
            ["Jumper Order", `${step} / 4 (${["+ Dead", "+ Donor", "− Donor", "Ground"][step] || "Done"})`],
            ["Dead Battery", step >= 4 ? "13.6 V (Charging)" : "10.1 V (Flat)"],
            ["Headlight Fuse", fuseFixed ? "20A Good" : blownPulled ? "Empty slot" : "Blown open"],
          ]);
        }

        ctx.controls.append(
          ctx.btn("📣 Honk Horn", () => {
            if (step < 4) {
              ctx.sfx.boing();
              ctx.status("Battery is still flat — finish the 4-step jump start!", "warn");
              return;
            }
            ctx.sfx.tone(440, 0.16);
            setTimeout(() => ctx.sfx.tone(554, 0.22), 70);
          }),
          ctx.btn("↺ Reset", () => {
            step = 0;
            sparkMsg = "";
            blownPulled = false;
            fuseFixed = false;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 3. 7-12 · Oil Dipstick, Filter & Coolant Check
    {
      id: "oil-coolant",
      tier: "7-12",
      icon: "💧",
      title: "Oil Dipstick & Coolant",
      prompt: "Check the dipstick, change oil & filter, and cool the engine before checking coolant!",
      speech: {
        en: "Pull and wipe the dipstick, drain old oil, spin on a new filter, pour fresh oil, and wait for the radiator to cool.",
        fr: "Tire et essuie la jauge, vidange l'huile, change le filtre, verse de l'huile neuve et laisse refroidir le radiateur.",
        zh: "擦拭并读取机油尺，放掉旧机油，更换机油滤芯，加注新机油，等发动机冷却后再打开水箱盖。",
        yue: "抹乾淨再睇機油尺，放走舊機油，換新機油格，倒新機油，等引擎降溫先打開水箱蓋。",
      },
      biggerIdea: {
        summary: "Fresh motor oil lubricates moving metal at high temperature, while pressurized coolant raises water's boiling point above 100°C—opening a hot cap causes flash boiling.",
        formula: "Dipstick rule: Pull → Wipe → Re-insert → Read\nCoolant safety: Open only when T < 45°C",
        note: "Viscosity grades like 5W-30 balance cold-start flow (5W) with hot film protection (30).",
      },
      mount(ctx) {
        const svg = ctx.svg("Engine Oil Service and Coolant Safety Inspection");
        ctx.stage.append(svg);

        let dipStage = "in"; // in, wiped, read
        let oilDrained = false;
        let filterNew = false;
        let oilPoured = false;
        let engineTemp = 95;
        let coolantChecked = false;
        let steamWarn = false;

        // Engine cutaway frame
        ctx.shape(svg, "rect", { x: 18, y: 18, width: 390, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 212, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Engine Oil Sump & Filter");

        // Sump & Oil Pool
        ctx.shape(svg, "rect", { x: 74, y: 248, width: 256, height: 84, rx: 14, fill: "#334155", stroke: "#0f172a", "stroke-width": 2 });
        const oilPool = ctx.shape(svg, "rect", { x: 80, y: 280, width: 244, height: 46, rx: 8, fill: "#292524" });

        // Drain plug
        const drainBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(drainBtn, "rect", { x: 170, y: 330, width: 64, height: 34, rx: 8, fill: "#94a3b8", stroke: "var(--ink)", "stroke-width": 2 });
        const drainTxt = ctx.shape(drainBtn, "text", { x: 202, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, "Drain");
        drainBtn.addEventListener("click", () => {
          if (oilDrained) return;
          oilDrained = true;
          ctx.sfx.whoosh();
          render();
        });

        // Oil filter
        const filterG = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const filterBody = ctx.shape(filterG, "rect", { x: 274, y: 174, width: 54, height: 64, rx: 10, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
        const filterTxt = ctx.shape(filterG, "text", { x: 301, y: 210, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "OLD");
        ctx.shape(filterG, "text", { x: 301, y: 165, "text-anchor": "middle", "font-size": 11, "font-weight": 700 }, "Oil Filter");
        filterG.addEventListener("click", () => {
          if (!oilDrained) {
            ctx.sfx.boing();
            ctx.status("Drain the old oil first before spinning off the filter!", "warn");
            return;
          }
          if (!filterNew) {
            filterNew = true;
            ctx.sfx.chime();
            render();
          }
        });

        // Oil fill cap / amber jug
        const pourG = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(pourG, "rect", { x: 144, y: 74, width: 92, height: 68, rx: 12, fill: "#f59e0b", stroke: "#78350f", "stroke-width": 2 });
        ctx.shape(pourG, "text", { x: 190, y: 106, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, "5W-30");
        ctx.shape(pourG, "text", { x: 190, y: 124, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, "Tap Pour");
        pourG.addEventListener("click", () => {
          if (!oilDrained || !filterNew) {
            ctx.sfx.boing();
            ctx.status("Drain old oil & install new filter before pouring fresh 5W-30!", "warn");
            return;
          }
          if (!oilPoured) {
            oilPoured = true;
            ctx.sfx.chime();
            render();
          }
        });

        // Dipstick assembly
        ctx.shape(svg, "rect", { x: 100, y: 148, width: 14, height: 142, rx: 5, fill: "#64748b" });
        const dipBlade = ctx.shape(svg, "rect", { x: 104, y: 152, width: 6, height: 125, fill: "#cbd5e1" });
        const dipOilMark = ctx.shape(svg, "rect", { x: 104, y: 245, width: 6, height: 22, fill: "#292524" });
        const dipHandle = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(dipHandle, "circle", { cx: 107, cy: 132, r: 22, fill: "transparent" });
        ctx.shape(dipHandle, "circle", { cx: 107, cy: 132, r: 14, fill: "#eab308", stroke: "#713f12", "stroke-width": 2.5 });
        ctx.shape(dipHandle, "text", { x: 107, y: 104, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Dipstick");
        dipHandle.addEventListener("click", () => {
          dipStage = dipStage === "in" ? "wiped" : dipStage === "wiped" ? "read" : "in";
          ctx.sfx.pop();
          render();
        });

        // Right card: Coolant & Temp safety
        ctx.shape(svg, "rect", { x: 422, y: 18, width: 200, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 522, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Coolant Safety");
        ctx.shape(svg, "rect", { x: 468, y: 126, width: 108, height: 134, rx: 16, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 2.5 });
        const coolantFill = ctx.shape(svg, "rect", { x: 472, y: 184, width: 100, height: 72, rx: 10, fill: "#22c55e" });
        const capBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const capRect = ctx.shape(capBtn, "rect", { x: 484, y: 102, width: 76, height: 26, rx: 8, fill: "#ef4444", stroke: "var(--ink)", "stroke-width": 2 });
        const capTxt = ctx.shape(capBtn, "text", { x: 522, y: 119, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "Cap (Hot)");
        const tempTxt = ctx.shape(svg, "text", { x: 522, y: 78, "text-anchor": "middle", "font-size": 18, "font-weight": 800 }, "95 °C");
        const steamTxt = ctx.shape(svg, "text", { x: 522, y: 312, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--coral)" }, "");

        capBtn.addEventListener("click", () => {
          if (engineTemp > 45) {
            steamWarn = true;
            ctx.sfx.boing();
            render();
            return;
          }
          coolantChecked = true;
          steamWarn = false;
          ctx.sfx.chime();
          render();
        });

        function render() {
          // Dipstick visual
          const pulledY = dipStage === "in" ? 0 : -46;
          dipHandle.setAttribute("transform", `translate(0,${pulledY})`);
          dipBlade.setAttribute("y", 152 + pulledY);
          const oilColor = oilPoured ? "#f59e0b" : "#292524";
          oilPool.setAttribute("fill", oilPoured ? "#f59e0b" : oilDrained ? "transparent" : "#292524");
          oilPool.setAttribute("height", oilPoured ? "48" : oilDrained ? "0" : "24");
          oilPool.setAttribute("y", oilPoured ? "278" : "302");
          dipOilMark.setAttribute("fill", dipStage === "wiped" ? "transparent" : oilColor);
          dipOilMark.setAttribute("y", (oilPoured ? 226 : 254) + pulledY);
          dipOilMark.setAttribute("height", oilPoured ? 42 : oilDrained ? 0 : 14);

          drainTxt.textContent = oilDrained ? "Plugged" : "Drain";
          filterBody.setAttribute("fill", filterNew ? "#0284c7" : "#475569");
          filterTxt.textContent = filterNew ? "NEW" : "OLD";

          tempTxt.textContent = `${engineTemp} °C`;
          tempTxt.setAttribute("fill", engineTemp > 45 ? "var(--coral)" : "var(--success)");
          capRect.setAttribute("fill", coolantChecked ? "var(--success)" : engineTemp > 45 ? "#ef4444" : "var(--sky)");
          capTxt.setAttribute("fill", coolantChecked || engineTemp <= 45 ? "#0f172a" : "#ffffff");
          capTxt.textContent = coolantChecked ? "Inspected" : engineTemp > 45 ? "Cap (Hot!)" : "Open Cap";
          coolantFill.setAttribute("opacity", coolantChecked ? "1" : "0.55");
          steamTxt.textContent = steamWarn ? "⚠️ STEAM HAZARD!" : coolantChecked ? "✅ 50/50 Green OK" : "";

          const allDone = oilPoured && coolantChecked && dipStage === "read";
          if (allDone) {
            ctx.sfx.win();
            ctx.status("Fresh 5W-30 oil between Min/Max dots & coolant verified safely!", "good");
          } else if (steamWarn) {
            ctx.status("Danger! Pressurized 95°C radiator cap — cool engine below 45°C first!", "danger");
          } else {
            ctx.status(`Dipstick: ${dipStage} · Oil: ${oilPoured ? "Fresh" : oilDrained ? "Drained" : "Dirty"} · Temp: ${engineTemp}°C`);
          }

          setReadout(ctx, [
            ["Dipstick", dipStage === "read" ? (oilPoured ? "FULL (Amber)" : "LOW (Dark)") : dipStage === "wiped" ? "Wiped clean" : "Inserted"],
            ["Oil & Filter", oilPoured ? "Fresh 5W-30" : filterNew ? "New filter" : oilDrained ? "Drained" : "Due"],
            ["Coolant Cap", coolantChecked ? "Safe & Full" : `${engineTemp}°C (${engineTemp > 45 ? "Wait!" : "Safe"})`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("❄️ Cool Engine", () => {
            engineTemp = Math.max(30, engineTemp - 25);
            steamWarn = false;
            ctx.sfx.whoosh();
            render();
          }),
          ctx.btn("↺ Reset Bay", () => {
            dipStage = "in";
            oilDrained = false;
            filterNew = false;
            oilPoured = false;
            engineTemp = 95;
            coolantChecked = false;
            steamWarn = false;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 4. 7-12 · Brake Pads, Rotors & Hydraulic Bleeding
    {
      id: "brake-bleed",
      tier: "7-12",
      icon: "🛑",
      title: "Brake Pads & Bleeding",
      prompt: "Swap the worn brake pad, push the piston back, and bleed air bubbles out!",
      speech: {
        en: "Remove the thin worn brake pad, push the piston back, fit the new pad, and bleed the trapped air bubbles.",
        fr: "Retire la plaquette usée, repousse le piston, pose la nouvelle plaquette et purge les bulles d'air.",
        zh: "拆下磨损的刹车片，推回刹车活塞，装入新刹车片，再按步骤排出油管里的气泡。",
        yue: "拆走磨蝕咗嘅迫力皮，推返個活塞入去，裝新迫力皮，再排走油管入面嘅氣泡。",
      },
      biggerIdea: {
        summary: "Liquids are incompressible (Pascal's Law), whereas trapped air bubbles compress like a sponge—causing a mushy pedal until bled out.",
        formula: "P = F / A   (Hydraulic pressure transmits equally)\nBleed cycle: Down → Open → Close → Release",
        note: "Closing the bleeder valve BEFORE releasing the pedal stops air from sucking back in.",
      },
      mount(ctx) {
        const svg = ctx.svg("Disc Brake Pad Replacement and Hydraulic Bleed");
        ctx.stage.append(svg);

        let padState = "worn"; // worn, removed, piston_back, new_pad
        let pistonX = 165;
        let bubbles = 3;
        let bleedStep = 0; // 0: ready for pedal down, 1: pedal down (open bleeder), 2: bleeder open (close), 3: closed (release)
        let bleedMsg = "";

        ctx.shape(svg, "rect", { x: 16, y: 18, width: 320, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 348, y: 18, width: 276, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 176, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Rotor & Caliper Pad");
        ctx.shape(svg, "text", { x: 486, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. Hydraulic Bleed Line");

        // Rotor
        ctx.shape(svg, "rect", { x: 242, y: 74, width: 34, height: 246, rx: 6, fill: "#94a3b8", stroke: "#475569", "stroke-width": 2.5 });
        ctx.shape(svg, "text", { x: 259, y: 340, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Rotor");

        // Caliper housing & piston
        ctx.shape(svg, "path", { d: "M 70 116 H 234 V 156 H 134 V 236 H 234 V 276 H 70 Z", fill: "#ef4444", stroke: "#7f1d1d", "stroke-width": 2.5 });
        const pistonRect = ctx.shape(svg, "rect", { x: 165, y: 164, width: 42, height: 64, rx: 6, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 2, style: "cursor:pointer" });
        pistonRect.addEventListener("click", () => {
          if (padState === "removed") {
            padState = "piston_back";
            ctx.sfx.whoosh();
            render();
          } else if (padState === "worn") {
            ctx.sfx.boing();
            bleedMsg = "Tap the thin worn pad out first!";
            render();
          }
        });

        // Brake pad slot
        const padG = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const padRect = ctx.shape(padG, "rect", { x: 214, y: 158, width: 20, height: 76, rx: 4, fill: "#78350f", stroke: "#0f172a", "stroke-width": 2 });
        const padTxt = ctx.shape(padG, "text", { x: 224, y: 148, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "2mm Worn");
        padG.addEventListener("click", () => {
          if (padState === "worn") {
            padState = "removed";
            ctx.sfx.pop();
            render();
          }
        });

        // New pad tray
        const newPadBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(newPadBtn, "rect", { x: 40, y: 300, width: 178, height: 58, rx: 12, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(newPadBtn, "rect", { x: 54, y: 314, width: 26, height: 30, rx: 4, fill: "#10b981" });
        ctx.shape(newPadBtn, "text", { x: 148, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--accent)" }, "New 12mm Pad");
        newPadBtn.addEventListener("click", () => {
          if (padState === "piston_back") {
            padState = "new_pad";
            ctx.sfx.chime();
            render();
          } else {
            ctx.sfx.boing();
            bleedMsg = padState === "worn" ? "Remove the worn pad first!" : "Push the caliper piston back first so the thick pad fits!";
            render();
          }
        });

        // Right half: Bleeder hose, bubbles, catch bottle & pedal indicator
        ctx.shape(svg, "path", { d: "M 380 120 H 468 V 256", fill: "none", stroke: "#cbd5e1", "stroke-width": 16, "stroke-linecap": "round" });
        ctx.shape(svg, "path", { d: "M 380 120 H 468 V 256", fill: "none", stroke: "#fca5a5", "stroke-width": 10, "stroke-linecap": "round" });
        const bleederValve = ctx.shape(svg, "rect", { x: 422, y: 104, width: 22, height: 32, rx: 5, fill: "#f59e0b", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 438, y: 242, width: 64, height: 96, rx: 10, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "rect", { x: 442, y: 286, width: 56, height: 48, rx: 6, fill: "#fca5a5" });
        ctx.shape(svg, "text", { x: 470, y: 356, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Catch Bottle");

        const bubbleDots = [0, 1, 2].map((i) =>
          ctx.shape(svg, "circle", { cx: 396 + i * 24, cy: 120, r: 5, fill: "#fff", stroke: "#0284c7", "stroke-width": 1.5 }),
        );

        const pedalBar = ctx.shape(svg, "rect", { x: 540, y: 110, width: 44, height: 110, rx: 10, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
        const pedalTxt = ctx.shape(svg, "text", { x: 562, y: 242, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Pedal UP");

        function doBleedAction(actionIdx) {
          if (padState !== "new_pad") {
            ctx.sfx.boing();
            bleedMsg = "Install the new brake pad before bleeding!";
            render();
            return;
          }
          if (bubbles <= 0 && bleedStep === 0) return;
          if (actionIdx === bleedStep) {
            bleedMsg = "";
            if (bleedStep === 1) {
              bubbles = Math.max(0, bubbles - 1);
              ctx.sfx.whoosh();
            } else {
              ctx.sfx.pop();
            }
            bleedStep = (bleedStep + 1) % 4;
            if (bubbles === 0 && bleedStep === 0) ctx.sfx.win();
            render();
          } else {
            ctx.sfx.boing();
            if (bleedStep === 2 && actionIdx === 3) {
              bleedMsg = "Close bleeder BEFORE releasing pedal, or air sucks back in!";
            } else {
              bleedMsg = `Next step: ${["1. Pedal Down", "2. Open Bleeder", "3. Close Bleeder", "4. Release Pedal"][bleedStep]}`;
            }
            render();
          }
        }

        function render() {
          pistonX = padState === "piston_back" ? 132 : padState === "new_pad" ? 148 : 165;
          pistonRect.setAttribute("x", pistonX);

          if (padState === "removed" || padState === "piston_back") {
            padRect.setAttribute("opacity", "0.18");
            padTxt.textContent = "Empty";
          } else if (padState === "new_pad") {
            padRect.setAttribute("opacity", "1");
            padRect.setAttribute("x", "198");
            padRect.setAttribute("width", "38");
            padRect.setAttribute("fill", "#10b981");
            padTxt.textContent = "12mm New";
          } else {
            padRect.setAttribute("opacity", "1");
            padRect.setAttribute("x", "220");
            padRect.setAttribute("width", "16");
            padRect.setAttribute("fill", "#78350f");
            padTxt.textContent = "2mm Worn";
          }

          bubbleDots.forEach((dot, i) => dot.setAttribute("opacity", i < bubbles ? "1" : "0"));
          const isOpen = bleedStep === 2;
          const isDown = bleedStep === 1 || bleedStep === 2 || bleedStep === 3;
          bleederValve.setAttribute("fill", isOpen ? "#4ade80" : "#f59e0b");
          pedalBar.setAttribute("transform", isDown ? "rotate(22 562 110)" : "");
          pedalTxt.textContent = isDown ? "Pedal DOWN" : "Pedal UP";

          const done = padState === "new_pad" && bubbles === 0 && bleedStep === 0;
          if (done) {
            ctx.status("New 12mm pads seated & 0 air bubbles — pedal is rock-firm!", "good");
          } else if (bleedMsg) {
            ctx.status(bleedMsg, "warn");
          } else {
            ctx.status(`Pad: ${padState} · Air bubbles: ${bubbles}`);
          }

          setReadout(ctx, [
            ["Brake Pad", padState === "new_pad" ? "12 mm (New)" : padState === "worn" ? "2 mm (Worn)" : padState],
            ["Air Bubbles", `${bubbles} remaining`],
            ["Pedal Feel", bubbles === 0 && bleedStep === 0 ? "Firm (100%)" : "Spongy (Air in line)"],
          ]);
        }

        ctx.controls.append(
          ctx.btn("1. Pedal Down", () => doBleedAction(0)),
          ctx.btn("2. Open Bleeder", () => doBleedAction(1)),
          ctx.btn("3. Close Bleeder", () => doBleedAction(2)),
          ctx.btn("4. Release Pedal", () => doBleedAction(3)),
          ctx.btn("↺ Reset", () => {
            padState = "worn";
            bubbles = 3;
            bleedStep = 0;
            bleedMsg = "";
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 5. HS · 4-Stroke ICE: Timing & Spark
    {
      id: "four-stroke-ice",
      tier: "hs",
      icon: "🔥",
      title: "4-Stroke ICE & Spark",
      prompt: "Spin the crankshaft through 720° and drag spark advance to hit MBT without knock!",
      speech: {
        en: "Rotate the crankshaft through intake, compression, power, and exhaust, and tune spark timing for peak torque.",
        fr: "Fais tourner le vilebrequin sur les quatre temps et règle l'avance à l'allumage sans cliquetis.",
        zh: "转动曲轴体验进气、压缩、做功和排气四冲程，并调整点火提前角以获得最大扭矩。",
        yue: "轉動曲軸睇吸氣、壓縮、做功同排氣四衝程，仲可以調較點火時間避免爆震。",
      },
      biggerIdea: {
        summary: "A 4-stroke engine completes one power impulse every 720° (2 crankshaft turns). Igniting slightly before Top Dead Center (MBT) lets peak combustion pressure land just after TDC.",
        formula: "θ_crank ∈ [0°, 720°)   ·   1 cycle = 2 crank revs = 1 cam rev\nToo early (>30° BTDC) → Auto-ignition Knock!",
        note: "Direct-injection and knock sensors pull back timing automatically when high-pressure auto-ignition is detected.",
      },
      mount(ctx) {
        const svg = ctx.svg("Four-Stroke Internal Combustion Engine and Spark Timing");
        ctx.stage.append(svg);

        let theta = 20; // 0..720 deg
        let sparkAdv = 18; // -10 .. +40 deg BTDC (positive = before TDC 360)
        let running = false;
        let rafId = null;
        let lastTime = performance.now();

        // Cylinder cutaway
        ctx.shape(svg, "rect", { x: 46, y: 38, width: 230, height: 326, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 102, y: 84, width: 118, height: 156, fill: "#e2e8f0", stroke: "#334155", "stroke-width": 3 });

        const chamberFill = ctx.shape(svg, "rect", { x: 105, y: 87, width: 112, height: 60, fill: "#38bdf8", opacity: 0.4 });
        const intakeValve = ctx.shape(svg, "line", { x1: 132, y1: 68, x2: 132, y2: 88, stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });
        const exhaustValve = ctx.shape(svg, "line", { x1: 190, y1: 68, x2: 190, y2: 88, stroke: "#f97316", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(svg, "rect", { x: 155, y: 60, width: 12, height: 26, fill: "#64748b" });
        const sparkStar = ctx.shape(svg, "circle", { cx: 161, cy: 90, r: 10, fill: "#fde047", opacity: 0 });

        // Crankcase & Crank circle
        ctx.shape(svg, "circle", { cx: 161, cy: 294, r: 50, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 3 });
        const conRod = ctx.shape(svg, "line", { x1: 161, y1: 160, x2: 161, y2: 294, stroke: "#475569", "stroke-width": 7, "stroke-linecap": "round" });
        const pistonRect = ctx.shape(svg, "rect", { x: 107, y: 146, width: 108, height: 34, rx: 4, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });

        const crankPin = ctx.handle(svg, 0, 0, {
          color: "var(--accent)",
          r: 13,
          hitR: 26,
          pulse: true,
          onDrag: {
            onMove(x, y) {
              running = false;
              const a = (Math.atan2(x - 161, -(y - 294)) * 180) / Math.PI;
              const norm = (a + 360) % 360;
              const half = theta >= 360 ? 360 : 0;
              if (Math.abs(norm - (theta % 360)) > 200) {
                theta = (theta >= 360 ? 0 : 360) + norm;
              } else {
                theta = half + norm;
              }
              render();
            },
          },
        });

        // Right panel: P-V / Torque & Spark Timing Slider on SVG
        ctx.shape(svg, "rect", { x: 296, y: 38, width: 324, height: 326, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 458, y: 62, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Spark Timing & P-V Loop");

        // Timing track
        ctx.shape(svg, "rect", { x: 328, y: 84, width: 260, height: 14, rx: 7, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 448, y: 84, width: 52, height: 14, rx: 4, fill: "var(--success-soft)" }); // MBT zone ~13..23
        ctx.shape(svg, "rect", { x: 528, y: 84, width: 60, height: 14, rx: 4, fill: "var(--warn-soft)" }); // Knock zone >28
        const sparkLabel = ctx.shape(svg, "text", { x: 458, y: 122, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Spark: 18° BTDC");

        const sparkHandle = ctx.handle(svg, 0, 0, {
          color: "#eab308",
          r: 12,
          hitR: 24,
          onDrag: {
            onMove(x) {
              const frac = clamp((x - 328) / 260, 0, 1);
              sparkAdv = Math.round(-10 + frac * 50);
              render();
            },
          },
        });

        // P-V Diagram
        ctx.shape(svg, "rect", { x: 332, y: 142, width: 256, height: 174, rx: 10, fill: "var(--surface)", stroke: "var(--line)" });
        const pvCurve = ctx.shape(svg, "path", { fill: "color-mix(in srgb, var(--accent) 18%, transparent)", stroke: "var(--accent)", "stroke-width": 2.5 });
        const pvDot = ctx.shape(svg, "circle", { cx: 400, cy: 200, r: 6, fill: "var(--coral)" });
        const strokeTitle = ctx.shape(svg, "text", { x: 458, y: 342, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "1. Intake Stroke");

        function stepAnim(now) {
          const dt = Math.min(0.05, (now - lastTime) / 1000);
          lastTime = now;
          if (running) {
            theta = (theta + dt * 220) % 720;
            render();
          }
          rafId = requestAnimationFrame(stepAnim);
        }
        rafId = requestAnimationFrame(stepAnim);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          const rad = (theta * Math.PI) / 180;
          const crankX = 161 + Math.sin(rad) * 38;
          const crankY = 294 - Math.cos(rad) * 38;
          moveHandle(crankPin, crankX, crankY);

          const strokeFrac = (1 - Math.cos(rad)) / 2; // 0 at TDC, 1 at BDC
          const pistonTop = 94 + strokeFrac * 96;
          pistonRect.setAttribute("y", pistonTop.toFixed(1));
          conRod.setAttribute("y1", (pistonTop + 16).toFixed(1));
          conRod.setAttribute("x2", crankX.toFixed(1));
          conRod.setAttribute("y2", crankY.toFixed(1));

          // Chamber color & height
          chamberFill.setAttribute("height", Math.max(8, pistonTop - 86).toFixed(1));
          const strokeIdx = Math.floor(theta / 180);
          const names = ["1. Intake (Air + Fuel)", "2. Compression", "3. Power (Expansion)", "4. Exhaust"];
          strokeTitle.textContent = names[strokeIdx];

          const intakeOpen = theta < 190;
          const exhaustOpen = theta > 530;
          intakeValve.setAttribute("y2", intakeOpen ? "100" : "86");
          exhaustValve.setAttribute("y2", exhaustOpen ? "100" : "86");

          const sparkAngle = 360 - sparkAdv;
          const isSpark = Math.abs(theta - sparkAngle) < 16;
          sparkStar.setAttribute("opacity", isSpark ? "1" : "0");

          const knock = sparkAdv > 28;
          const colors = ["#38bdf8", "#fb923c", knock ? "#ef4444" : "#facc15", "#94a3b8"];
          chamberFill.setAttribute("fill", colors[strokeIdx]);

          // Spark handle position
          const sx = 328 + ((sparkAdv + 10) / 50) * 260;
          moveHandle(sparkHandle, sx, 91);
          const torqueEff = Math.round(clamp(100 - Math.pow((sparkAdv - 18) * 1.4, 2) * 0.25, 35, 100));
          sparkLabel.textContent = `Spark: ${sparkAdv}° BTDC · ${knock ? "⚠️ KNOCK!" : torqueEff >= 92 ? "✅ MBT Peak" : "Retarded"}`;

          // P-V loop path
          const pts = [];
          for (let a = 0; a <= 720; a += 18) {
            const v = (1 - Math.cos((a * Math.PI) / 180)) / 2;
            let p = 0.14;
            if (a >= 180 && a < 360) p = 0.14 + Math.pow(1 - v, 1.5) * 0.35;
            else if (a >= 360 && a < 540) p = 0.2 + Math.pow(1 - v, 1.3) * (0.45 + torqueEff * 0.003);
            const px = 352 + v * 214;
            const py = 296 - p * 140;
            pts.push(`${a === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
          }
          pvCurve.setAttribute("d", pts.join(" ") + " Z");

          const curV = strokeFrac;
          const curP = strokeIdx === 1 ? 0.14 + Math.pow(1 - curV, 1.5) * 0.35 : strokeIdx === 2 ? 0.2 + Math.pow(1 - curV, 1.3) * 0.72 : 0.14;
          pvDot.setAttribute("cx", (352 + curV * 214).toFixed(1));
          pvDot.setAttribute("cy", (296 - curP * 140).toFixed(1));

          if (knock) {
            ctx.status("⚠️ Knock detected! Retard spark closer to 15–22° BTDC.", "danger");
          } else if (torqueEff >= 92) {
            ctx.status(`${names[strokeIdx]} · Optimal MBT spark timing (${torqueEff}% torque)`, "good");
          } else {
            ctx.status(`${names[strokeIdx]} · Crank ${Math.round(theta)}°`);
          }

          setReadout(ctx, [
            ["Crank Angle", `${Math.round(theta)}° / 720°`],
            ["Spark Timing", `${sparkAdv}° BTDC`],
            ["Indicated Torque", `${torqueEff}% ${knock ? "(Knock!)" : ""}`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("▶ Spin / Pause", () => {
            running = !running;
            ctx.sfx.pop();
          }, { primary: true }),
          ctx.btn("Step +90°", () => {
            running = false;
            theta = (theta + 90) % 720;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("Optimal 18°", () => {
            sparkAdv = 18;
            ctx.sfx.chime();
            render();
          }),
        );

        render();
      },
    },

    // 6. HS · OBD-II Scanner & Fault Triage
    {
      id: "obd2-diagnostics",
      tier: "hs",
      icon: "📡",
      title: "OBD-II Fault Triage",
      prompt: "Plug in the OBD-II scanner, read the live code & waveform, and fix the faulty part!",
      speech: {
        en: "Plug in the OBD-II scanner to read the diagnostic trouble code and repair the faulty engine part.",
        fr: "Branche le lecteur OBD-II pour lire le code défaut et réparer la pièce défectueuse.",
        zh: "插上OBD-II诊断仪读取故障码和传感器波形，点击并修复损坏的发动机零件。",
        yue: "插上OBD-II診斷機讀取故障碼同波形，再維修壞咗嘅引擎零件。",
      },
      biggerIdea: {
        summary: "On-Board Diagnostics (OBD-II) monitors combustion misfires, fuel trims (STFT/LTFT), and catalyst oxygen storage to pinpoint faults without guesswork.",
        formula: "P0302 → Cyl #2 Misfire (Ignition/Spark)\nP0171 → Lean Mix (Unmetered Air / MAF)",
        note: "Long-Term Fuel Trim > +15% signals the ECU is adding extra fuel to compensate for a vacuum leak or dirty MAF.",
      },
      mount(ctx) {
        const svg = ctx.svg("OBD-II Diagnostic Scanner and Engine Fault Repair");
        ctx.stage.append(svg);

        const scenarios = [
          { code: "P0302", name: "Cyl #2 Misfire", trim: "+3% STFT", fault: "plug", hint: "Weak spark arc on Cylinder #2!" },
          { code: "P0171", name: "System Too Lean", trim: "+24% LTFT", fault: "hose", hint: "High +24% fuel trim = cracked vacuum hose!" },
          { code: "P0101", name: "MAF Range/Perf", trim: "+19% LTFT", fault: "maf", hint: "Flatlined airflow sensor = dirty MAF!" },
        ];
        let scenIdx = 0;
        let plugged = false;
        let repaired = false;
        let cleared = false;

        // Scanner & Waveform (left)
        ctx.shape(svg, "rect", { x: 18, y: 18, width: 280, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 36, y: 38, width: 244, height: 156, rx: 14, fill: "#0f172a", stroke: "#475569", "stroke-width": 3 });
        const dtcTxt = ctx.shape(svg, "text", { x: 158, y: 74, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: "#fbbf24" }, "NO LINK");
        const subTxt = ctx.shape(svg, "text", { x: 158, y: 98, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#94a3b8" }, "Plug OBD-II connector");
        const wavePath = ctx.shape(svg, "path", { fill: "none", stroke: "#38bdf8", "stroke-width": 2.5 });

        // OBD Port & Draggable Plug
        ctx.shape(svg, "rect", { x: 108, y: 224, width: 100, height: 36, rx: 8, fill: "#334155", stroke: "var(--accent)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(svg, "text", { x: 158, y: 247, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "OBD-II Port");

        let plugPos = { x: 158, y: 326 };
        const cable = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 6, "stroke-linecap": "round" });
        const plugHandle = ctx.handle(svg, 0, 0, {
          color: "#0284c7",
          r: 23,
          hitR: 28,
          label: "OBD",
          pulse: true,
          onDrag: {
            onMove(x, y) {
              plugPos = { x: clamp(x, 48, 270), y: clamp(y, 210, 354) };
              if (Math.hypot(plugPos.x - 158, plugPos.y - 242) < 34) {
                plugPos = { x: 158, y: 242 };
                if (!plugged) {
                  plugged = true;
                  ctx.sfx.chime();
                }
              }
              render();
            },
          },
        });
        plugHandle.querySelector("text")?.setAttribute("font-size", "12");

        // Engine Bay Parts (right)
        ctx.shape(svg, "rect", { x: 314, y: 18, width: 308, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 468, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Tap Faulty Engine Part to Fix");

        const parts = [
          { id: "plug", label: "Spark Plug #2", y: 74, desc: "Ignition coil & ceramic plug" },
          { id: "hose", label: "Vacuum Hose", y: 170, desc: "Intake manifold air line" },
          { id: "maf", label: "MAF Sensor", y: 266, desc: "Hot-wire airflow meter" },
        ];
        const partNodes = parts.map((pt) => {
          const g = ctx.shape(svg, "g", { style: "cursor:pointer" });
          const box = ctx.shape(g, "rect", { x: 336, y: pt.y, width: 264, height: 78, rx: 14, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 2.5 });
          ctx.shape(g, "text", { x: 356, y: pt.y + 32, "font-size": 15, "font-weight": 800 }, pt.label);
          ctx.shape(g, "text", { x: 356, y: pt.y + 54, "font-size": 12, fill: "var(--muted)" }, pt.desc);
          const badge = ctx.shape(g, "text", { x: 584, y: pt.y + 44, "text-anchor": "end", "font-size": 13, "font-weight": 800 }, "OK");
          g.addEventListener("click", () => {
            if (!plugged) {
              ctx.sfx.boing();
              ctx.status("Plug in the OBD-II scanner first so you know which part failed!", "warn");
              return;
            }
            const cur = scenarios[scenIdx];
            if (pt.id === cur.fault) {
              repaired = true;
              ctx.sfx.chime();
              render();
            } else {
              ctx.sfx.boing();
              ctx.status(`${pt.label} is healthy — check the live code: ${cur.hint}`, "warn");
            }
          });
          return { pt, box, badge };
        });

        function render() {
          const cur = scenarios[scenIdx];
          moveHandle(plugHandle, plugPos.x, plugPos.y);
          cable.setAttribute("d", `M 158 194 Q 100 280 ${plugPos.x} ${plugPos.y}`);

          if (!plugged) {
            dtcTxt.textContent = "NO LINK";
            dtcTxt.setAttribute("fill", "#94a3b8");
            subTxt.textContent = "Drag OBD plug into port ↑";
            wavePath.setAttribute("d", "");
          } else if (cleared) {
            dtcTxt.textContent = "0 CODES";
            dtcTxt.setAttribute("fill", "#4ade80");
            subTxt.textContent = "MIL OFF · All Monitors Ready";
            wavePath.setAttribute("d", "M 50 150 Q 90 120 130 150 T 210 150 T 266 150");
          } else {
            dtcTxt.textContent = repaired ? `${cur.code} (Fixed)` : cur.code;
            dtcTxt.setAttribute("fill", repaired ? "#4ade80" : "#fbbf24");
            subTxt.textContent = `${cur.name} · ${repaired ? "0% Trim" : cur.trim}`;
            const pts = [];
            for (let x = 50; x <= 266; x += 8) {
              const t = (x - 50) / 216;
              let y = 148 - Math.sin(t * Math.PI * 6) * 24;
              if (!repaired && cur.fault === "plug" && t > 0.4 && t < 0.6) y = 168;
              if (!repaired && cur.fault === "hose") y -= 14;
              if (!repaired && cur.fault === "maf") y = 166;
              pts.push(`${x === 50 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
            }
            wavePath.setAttribute("d", pts.join(" "));
          }

          partNodes.forEach(({ pt, box, badge }) => {
            const isFault = plugged && pt.id === cur.fault && !repaired;
            const isFixed = plugged && pt.id === cur.fault && repaired;
            box.setAttribute("stroke", isFault ? "var(--coral)" : isFixed ? "var(--success)" : "var(--line)");
            badge.textContent = isFault ? "⚠️ Inspect/Fix" : isFixed ? "✅ Replaced" : "OK";
            badge.setAttribute("fill", isFault ? "var(--coral)" : isFixed ? "var(--success)" : "var(--muted)");
          });

          if (cleared) {
            ctx.status(`Fault ${cur.code} repaired and Check Engine light cleared!`, "good");
          } else if (repaired) {
            ctx.status("Faulty part replaced! Tap 'Clear DTC' to reset Check Engine light.", "good");
          } else if (plugged) {
            ctx.status(`Live DTC ${cur.code}: ${cur.hint}`);
          } else {
            ctx.status("Drag the blue OBD-II plug up into the diagnostic port.");
          }

          setReadout(ctx, [
            ["Scanner Link", plugged ? "Connected (CAN)" : "Unplugged"],
            ["Active DTC", !plugged ? "—" : cleared ? "None (Ready)" : `${cur.code} · ${cur.name}`],
            ["Fuel Trim", !plugged ? "—" : repaired ? "+1% Normal" : cur.trim],
          ]);
        }

        const scenGroup = ctx.chipGroup(
          scenarios.map((s, i) => ({ value: i, label: s.code })),
          0,
          (v) => {
            scenIdx = Number(v);
            repaired = false;
            cleared = false;
            render();
          },
        );

        ctx.controls.append(
          scenGroup,
          ctx.btn("🧹 Clear DTC", () => {
            if (!plugged || !repaired) {
              ctx.sfx.boing();
              ctx.status("Repair the root cause before clearing the fault code!", "warn");
              return;
            }
            cleared = true;
            ctx.sfx.win();
            render();
          }, { primary: true }),
        );

        render();
      },
    },

    // 7. UG · Gearbox, Clutch & Differential Torque
    {
      id: "drivetrain-diff",
      tier: "ug",
      icon: "⚙️",
      title: "Gearbox & Differential",
      prompt: "Shift gears 1–5, engage the clutch, and compare Open Diff vs. LSD on blue ice!",
      speech: {
        en: "Shift gears to trade speed for torque, then switch from open differential to limited slip on ice.",
        fr: "Change de vitesse pour échanger couple et vitesse, puis compare différentiel ouvert et autobloquant sur la glace.",
        zh: "换挡体会扭矩与车速的权衡，并在冰面上对比开放式差速器与限滑差速器。",
        yue: "轉波睇吓扭力同車速嘅變化，再喺冰面比較開放式差速器同限滑差速器。",
      },
      biggerIdea: {
        summary: "Lower gears multiply torque by gear ratio r, while an Open Differential splits torque 50/50—limiting both wheels to the icy wheel's tiny traction unless an LSD locks torque across.",
        formula: "τ_axle = τ_engine · r_gear · r_final\nOpen Diff: τ_L = τ_R ≤ μ_ice · N_L · R",
        note: "Clutch slip smooths launch torque from stationary flywheel to transmission input shaft.",
      },
      mount(ctx) {
        const svg = ctx.svg("Manual Transmission, Clutch, and Open vs Limited-Slip Differential");
        ctx.stage.append(svg);

        const gears = [
          { name: "1st", ratio: 3.6 },
          { name: "2nd", ratio: 2.1 },
          { name: "3rd", ratio: 1.4 },
          { name: "4th", ratio: 1.0 },
          { name: "5th", ratio: 0.8 },
        ];
        let gearIdx = 0;
        let clutchEngaged = true;
        let lsd = false;
        let leftIce = false;
        let spinL = 0;
        let spinR = 0;
        let rafId = null;
        let last = performance.now();

        // Top-down drivetrain chassis
        ctx.shape(svg, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });

        // Road patches under wheels
        const leftPatch = ctx.shape(svg, "rect", { x: 400, y: 40, width: 170, height: 118, rx: 14, fill: "#334155", style: "cursor:pointer" });
        const leftPatchTxt = ctx.shape(svg, "text", { x: 485, y: 60, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, "Dry Asphalt (μ=0.9)");
        ctx.shape(svg, "rect", { x: 400, y: 242, width: 170, height: 118, rx: 14, fill: "#334155" });
        ctx.shape(svg, "text", { x: 485, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Dry Asphalt (μ=0.9)");
        leftPatch.addEventListener("click", () => {
          leftIce = !leftIce;
          ctx.sfx.pop();
          render();
        });

        // Engine -> Clutch -> Gearbox -> Diff
        ctx.shape(svg, "rect", { x: 46, y: 158, width: 84, height: 84, rx: 12, fill: "#c2410c", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 88, y: 196, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "Engine");
        ctx.shape(svg, "text", { x: 88, y: 214, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#fff" }, "200 N·m");

        const clutchLine = ctx.shape(svg, "rect", { x: 148, y: 168, width: 22, height: 64, rx: 6, fill: "#10b981", stroke: "var(--ink)", "stroke-width": 2, style: "cursor:pointer" });
        ctx.shape(svg, "text", { x: 159, y: 252, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Clutch");
        clutchLine.addEventListener("click", () => {
          clutchEngaged = !clutchEngaged;
          ctx.sfx.pop();
          render();
        });

        ctx.shape(svg, "rect", { x: 194, y: 154, width: 124, height: 92, rx: 12, fill: "#3b82f6", stroke: "var(--ink)", "stroke-width": 2 });
        const gearTxt = ctx.shape(svg, "text", { x: 256, y: 196, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "1st · 3.6:1");
        const axleTorqueTxt = ctx.shape(svg, "text", { x: 256, y: 218, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#dbeafe" }, "2160 N·m");

        // Driveshaft & Diff
        ctx.shape(svg, "line", { x1: 318, y1: 200, x2: 454, y2: 200, stroke: "#64748b", "stroke-width": 10 });
        const diffBox = ctx.shape(svg, "circle", { cx: 485, cy: 200, r: 30, fill: "#7c3aed", stroke: "#fff", "stroke-width": 2.5, style: "cursor:pointer" });
        const diffTxt = ctx.shape(svg, "text", { x: 485, y: 204, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, "OPEN");
        diffBox.addEventListener("click", () => {
          lsd = !lsd;
          ctx.sfx.chime();
          render();
        });

        // Half-shafts & Wheels
        ctx.shape(svg, "line", { x1: 485, y1: 112, x2: 485, y2: 288, stroke: "#64748b", "stroke-width": 8 });
        const wheelL = ctx.shape(svg, "rect", { x: 454, y: 74, width: 62, height: 42, rx: 8, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
        const wheelR = ctx.shape(svg, "rect", { x: 454, y: 284, width: 62, height: 42, rx: 8, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
        const treadL = ctx.shape(svg, "line", { x1: 460, y1: 95, x2: 510, y2: 95, stroke: "#fde047", "stroke-width": 4 });
        const treadR = ctx.shape(svg, "line", { x1: 460, y1: 305, x2: 510, y2: 305, stroke: "#fde047", "stroke-width": 4 });

        const tqL = ctx.shape(svg, "text", { x: 526, y: 100, "font-size": 12, "font-weight": 800, fill: "#fff" }, "50%");
        const tqR = ctx.shape(svg, "text", { x: 526, y: 310, "font-size": 12, "font-weight": 800, fill: "#fff" }, "50%");

        function computePhysics() {
          const r = gears[gearIdx].ratio;
          const totalRatio = r * 3.0;
          const axleTq = clutchEngaged ? Math.round(200 * totalRatio) : 0;
          let rpmL = 0, rpmR = 0, splitL = 50, splitR = 50, carKmh = 0;
          if (clutchEngaged) {
            const baseWheelRpm = Math.round(2400 / totalRatio);
            if (!leftIce) {
              rpmL = baseWheelRpm;
              rpmR = baseWheelRpm;
              carKmh = Math.round(baseWheelRpm * 0.11);
            } else if (!lsd) {
              rpmL = baseWheelRpm * 2;
              rpmR = 12;
              splitL = 50;
              splitR = 50;
              carKmh = 4; // stuck spinning on ice!
            } else {
              rpmL = Math.round(baseWheelRpm * 0.9);
              rpmR = Math.round(baseWheelRpm * 0.9);
              splitL = 18;
              splitR = 82;
              carKmh = Math.round(baseWheelRpm * 0.095);
            }
          }
          return { r, axleTq, rpmL, rpmR, splitL, splitR, carKmh };
        }

        function tick(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const ph = computePhysics();
          spinL = (spinL + dt * ph.rpmL * 0.4) % 36;
          spinR = (spinR + dt * ph.rpmR * 0.4) % 36;
          treadL.setAttribute("y1", 80 + spinL * 0.8);
          treadL.setAttribute("y2", 80 + spinL * 0.8);
          treadR.setAttribute("y1", 290 + spinR * 0.8);
          treadR.setAttribute("y2", 290 + spinR * 0.8);
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          const ph = computePhysics();
          leftPatch.setAttribute("fill", leftIce ? "#38bdf8" : "#334155");
          leftPatchTxt.setAttribute("fill", leftIce ? "#0f172a" : "#ffffff");
          leftPatchTxt.textContent = leftIce ? "Blue Ice (μ=0.1)" : "Dry Asphalt (μ=0.9)";
          tqL.setAttribute("fill", leftIce ? "#0f172a" : "#ffffff");
          clutchLine.setAttribute("fill", clutchEngaged ? "#10b981" : "#94a3b8");
          clutchLine.setAttribute("x", clutchEngaged ? "148" : "138");
          gearTxt.textContent = `${gears[gearIdx].name} · ${ph.r}:1`;
          axleTorqueTxt.textContent = `${ph.axleTq} N·m`;
          diffBox.setAttribute("fill", lsd ? "#10b981" : "#7c3aed");
          diffTxt.textContent = lsd ? "LSD" : "OPEN";
          tqL.textContent = `${ph.splitL}%`;
          tqR.textContent = `${ph.splitR}%`;
          wheelL.setAttribute("stroke", leftIce && !lsd && clutchEngaged ? "#ef4444" : "#cbd5e1");

          if (!clutchEngaged) {
            ctx.status("Clutch disengaged — engine freewheeling, 0 N·m to wheels.");
          } else if (leftIce && !lsd) {
            ctx.status("Open Diff on Ice! Left wheel spins freely while right wheel stalls.", "warn");
          } else if (leftIce && lsd) {
            ctx.status("LSD locked torque (82%) to gripping right wheel — pulling off ice!", "good");
          } else {
            ctx.status(`${gears[gearIdx].name} gear: ${ph.axleTq} N·m axle torque · ${ph.carKmh} km/h`);
          }

          setReadout(ctx, [
            ["Axle Torque", `${ph.axleTq} N·m (${gears[gearIdx].name})`],
            ["Differential", lsd ? "LSD (Torque Bias)" : "Open (50/50 Equal)"],
            ["Vehicle Speed", `${ph.carKmh} km/h`],
          ]);
        }

        const gearChips = ctx.chipGroup(
          gears.map((g, i) => ({ value: i, label: g.name })),
          0,
          (v) => {
            gearIdx = Number(v);
            render();
          },
        );

        ctx.controls.append(
          gearChips,
          ctx.btn("🦶 Toggle Clutch", () => {
            clutchEngaged = !clutchEngaged;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("❄️ Toggle Left Ice", () => {
            leftIce = !leftIce;
            ctx.sfx.pop();
            render();
          }),
          ctx.btn("🔒 Open / LSD", () => {
            lsd = !lsd;
            ctx.sfx.chime();
            render();
          }, { primary: true }),
        );

        render();
      },
    },

    // 8. UG · Hybrid Planetary eCVT & Regen Braking
    {
      id: "hybrid-ecvt",
      tier: "ug",
      icon: "♻️",
      title: "Hybrid Planetary eCVT",
      prompt: "Drag the Throttle and Brake pedals to balance ICE, MG1, MG2, and Battery regen!",
      speech: {
        en: "Drag throttle and brake pedals to watch the planetary power-split gears and regenerative energy flow.",
        fr: "Actionne l'accélérateur et le frein pour observer le train épicycloïdal hybride et la régénération.",
        zh: "拖动油门和刹车踏板，观察混动行星齿轮功率分流和动能回收。",
        yue: "拉動油門同迫力腳踏，睇吓混動行星齒輪分流同動能回收。",
      },
      biggerIdea: {
        summary: "A power-split hybrid replaces a stepped gearbox with a planetary gearset: MG1 (Sun), ICE (Carrier), and MG2/Wheels (Ring) obey one linear speed equation.",
        formula: "ω_S + ρ · ω_R = (1 + ρ) · ω_C   (ρ = Z_R / Z_S = 2.6)\nRegen Braking: Kinetic → MG2 Generator → HV Battery",
        note: "By varying MG1 speed smoothly, the engine runs at its peak efficiency RPM independent of wheel speed.",
      },
      mount(ctx) {
        const svg = ctx.svg("Hybrid Planetary Gearset, Speed Nomogram, and Energy Flow");
        ctx.stage.append(svg);

        let throttle = 35; // 0..100
        let brake = 0; // 0..100
        let angleR = 0;
        let angleS = 0;
        let rafId = null;
        let last = performance.now();

        // Left: Planetary gearset
        ctx.shape(svg, "rect", { x: 14, y: 16, width: 284, height: 248, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 156, y: 38, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Planetary Split (Ring=MG2, Sun=MG1)");
        const ringG = ctx.shape(svg, "circle", { cx: 156, cy: 148, r: 86, fill: "none", stroke: "#0284c7", "stroke-width": 16, "stroke-dasharray": "14 6" });
        const carrierG = ctx.shape(svg, "g", {});
        [0, 1, 2, 3].forEach((i) => {
          const a = (i * Math.PI) / 2;
          ctx.shape(carrierG, "circle", { cx: 156 + Math.cos(a) * 52, cy: 148 + Math.sin(a) * 52, r: 19, fill: "#f97316", stroke: "#fff", "stroke-width": 2 });
        });
        const sunG = ctx.shape(svg, "circle", { cx: 156, cy: 148, r: 28, fill: "#7c3aed", stroke: "#fff", "stroke-width": 3, "stroke-dasharray": "8 4" });
        ctx.shape(svg, "text", { x: 156, y: 152, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "MG1");

        // Bottom-left: Interactive Pedals
        ctx.shape(svg, "rect", { x: 16, y: 274, width: 280, height: 110, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "rect", { x: 46, y: 300, width: 92, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "rect", { x: 174, y: 300, width: 92, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "text", { x: 92, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Throttle %");
        ctx.shape(svg, "text", { x: 220, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Brake Regen %");

        const thrHandle = ctx.handle(svg, 0, 0, {
          color: "var(--success)",
          r: 13,
          hitR: 24,
          onDrag: {
            onMove(x) {
              throttle = Math.round(clamp((x - 46) / 92, 0, 1) * 100);
              if (throttle > 0) brake = 0;
              render();
            },
          },
        });
        const brkHandle = ctx.handle(svg, 0, 0, {
          color: "var(--coral)",
          r: 13,
          hitR: 24,
          onDrag: {
            onMove(x) {
              brake = Math.round(clamp((x - 174) / 92, 0, 1) * 100);
              if (brake > 0) throttle = 0;
              render();
            },
          },
        });

        // Right: Speed Nomogram + HV Battery Flow
        ctx.shape(svg, "rect", { x: 310, y: 16, width: 314, height: 368, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 467, y: 38, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Speed Nomogram & Energy Flow");

        // Nomogram vertical axes: Sun(MG1), Carrier(ICE), Ring(MG2) with exact lever ratio rho = 2.6
        // (xCar - xSun) / (xRing - xCar) = (516 - 360) / (576 - 516) = 156 / 60 = 2.6 = rho
        const xSun = 360, xCar = 516, xRing = 576;
        [
          { x: xSun, lbl: "MG1", sub: "Sun" },
          { x: xCar, lbl: "ICE", sub: "Carrier" },
          { x: xRing, lbl: "MG2", sub: "Ring" },
        ].forEach((ax) => {
          ctx.shape(svg, "line", { x1: ax.x, y1: 58, x2: ax.x, y2: 228, stroke: "var(--line-strong)", "stroke-width": 2.5 });
          ctx.shape(svg, "text", { x: ax.x, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, ax.lbl);
          ctx.shape(svg, "text", { x: ax.x, y: 257, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--muted)" }, ax.sub);
        });
        ctx.shape(svg, "line", { x1: 340, y1: 186, x2: 594, y2: 186, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
        const nomoLine = ctx.shape(svg, "line", { stroke: "var(--accent)", "stroke-width": 4 });
        const dotS = ctx.shape(svg, "circle", { cx: xSun, cy: 186, r: 7, fill: "#7c3aed" });
        const dotC = ctx.shape(svg, "circle", { cx: xCar, cy: 186, r: 7, fill: "#f97316" });
        const dotR = ctx.shape(svg, "circle", { cx: xRing, cy: 186, r: 7, fill: "#0284c7" });

        // Energy Flow Diagram bottom-right
        ctx.shape(svg, "rect", { x: 332, y: 274, width: 80, height: 54, rx: 10, fill: "#c2410c" });
        ctx.shape(svg, "text", { x: 372, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "ICE");
        ctx.shape(svg, "rect", { x: 432, y: 274, width: 74, height: 54, rx: 10, fill: "#047857" });
        ctx.shape(svg, "text", { x: 469, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "HV Batt");
        ctx.shape(svg, "rect", { x: 526, y: 274, width: 78, height: 54, rx: 10, fill: "#0369a1" });
        ctx.shape(svg, "text", { x: 565, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Wheels");
        const flowTxt = ctx.shape(svg, "text", { x: 467, y: 356, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Power Split");

        function kinematics() {
          const rho = 2.6;
          let rpmR = 0, rpmC = 0;
          if (brake > 0) {
            rpmR = Math.round(1400 - brake * 8);
            rpmC = 0; // Fuel cut on regen
          } else if (throttle <= 25) {
            rpmR = Math.round(throttle * 38); // EV launch
            rpmC = 0;
          } else {
            rpmR = Math.round(950 + (throttle - 25) * 34);
            rpmC = Math.round(1100 + (throttle - 25) * 36);
          }
          const rpmS = Math.round((1 + rho) * rpmC - rho * rpmR);
          const mode = brake > 0 ? "Regen Braking (Batt +kW)" : throttle <= 25 ? "EV Electric Only" : "Hybrid Power-Split";
          return { rpmR, rpmC, rpmS, mode };
        }

        function tick(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const k = kinematics();
          angleR = (angleR + dt * k.rpmR * 0.08) % 360;
          angleS = (angleS + dt * k.rpmS * 0.08) % 360;
          ringG.setAttribute("transform", `rotate(${angleR.toFixed(1)} 156 148)`);
          sunG.setAttribute("transform", `rotate(${angleS.toFixed(1)} 156 148)`);
          carrierG.setAttribute("transform", `rotate(${((angleR + angleS) * 0.2).toFixed(1)} 156 148)`);
          rafId = requestAnimationFrame(tick);
        }
        rafId = requestAnimationFrame(tick);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          moveHandle(thrHandle, 46 + (throttle / 100) * 92, 306);
          moveHandle(brkHandle, 174 + (brake / 100) * 92, 306);
          const k = kinematics();
          const mapY = (rpm) => 186 - (rpm / 5000) * 92;
          const yS = mapY(k.rpmS);
          const yC = mapY(k.rpmC);
          const yR = mapY(k.rpmR);
          dotS.setAttribute("cy", yS.toFixed(1));
          dotC.setAttribute("cy", yC.toFixed(1));
          dotR.setAttribute("cy", yR.toFixed(1));
          nomoLine.setAttribute("x1", xSun);
          nomoLine.setAttribute("y1", yS.toFixed(1));
          nomoLine.setAttribute("x2", xRing);
          nomoLine.setAttribute("y2", yR.toFixed(1));

          flowTxt.textContent = brake > 0
            ? `Wheels ──▶ HV Batt (+${Math.round(brake * 0.45)} kW Regen)`
            : throttle <= 25
            ? `HV Batt ──▶ MG2 Wheels (${Math.round(throttle * 0.9)} kW EV)`
            : `ICE + Batt ──▶ Wheels (${Math.round(throttle * 1.4)} kW)`;

          ctx.status(k.mode, brake > 0 ? "good" : "");
          setReadout(ctx, [
            ["Mode", k.mode],
            ["MG1 / ICE / MG2", `${k.rpmS} / ${k.rpmC} / ${k.rpmR} RPM`],
            ["Pedals", `Thr ${throttle}% · Brk ${brake}%`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("⚡ EV Launch", () => { throttle = 20; brake = 0; ctx.sfx.pop(); render(); }),
          ctx.btn("🏎️ Full Merge", () => { throttle = 88; brake = 0; ctx.sfx.pop(); render(); }),
          ctx.btn("♻️ Regen Brake", () => { throttle = 0; brake = 75; ctx.sfx.chime(); render(); }, { primary: true }),
        );

        render();
      },
    },

    // 9. MS · EV High-Voltage Safety & Service Interlock
    {
      id: "ev-hv-safety",
      tier: "ms",
      icon: "⚡",
      title: "EV High-Voltage Safety",
      prompt: "Follow EV Lockout/Tagout: Gloves → Orange MSD → Bleed Capacitors → Verify 0V → Open!",
      speech: {
        en: "Put on insulated gloves, pull the orange service disconnect, wait for capacitor bleed down, and verify zero volts before opening the inverter.",
        fr: "Mets les gants isolants, retire le sectionneur orange, attends la décharge des condensateurs et vérifie zéro volt.",
        zh: "戴上高压绝缘手套，拔出橙色维修开关，等待电容放电至0伏并测压确认后，再打开逆变器盖。",
        yue: "戴好高壓絕緣手套，拔出橙色維修開關，等電容放晒電到零伏並度表確認，先打開蓋。",
      },
      biggerIdea: {
        summary: "EV DC bus capacitors stay lethal at 400–800 V even after pulling the service plug. Engineers follow strict LOTO + Live-Dead-Live verification before touching HV hardware.",
        formula: "V_bus(t) = V_0 · e^(−t / τ)   (Safe < 5 V)\n1000 V Class-0 Gloves + MSD + Multimeter Check",
        note: "HVIL (High-Voltage Interlock Loop) cuts main contactors instantly if any orange connector is unlatched.",
      },
      mount(ctx) {
        const svg = ctx.svg("EV High-Voltage Lockout/Tagout Sequence");
        ctx.stage.append(svg);

        let glovesOn = false;
        let msdPulled = false;
        let busVolts = 400;
        let meterChecked = false;
        let lidOpen = false;
        let hazardMsg = "";
        let timer = null;

        // Glove tray
        const gloveBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const gloveBox = ctx.shape(gloveBtn, "rect", { x: 20, y: 24, width: 156, height: 100, rx: 14, fill: "var(--surface-low)", stroke: "var(--accent)", "stroke-width": 2.5 });
        ctx.shape(gloveBtn, "text", { x: 98, y: 66, "text-anchor": "middle", "font-size": 28 }, "🧤");
        const gloveLbl = ctx.shape(gloveBtn, "text", { x: 98, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "1. Class-0 Gloves");
        gloveBtn.addEventListener("click", () => {
          glovesOn = true;
          hazardMsg = "";
          ctx.sfx.pop();
          render();
        });

        // 400V Pack + Orange MSD
        ctx.shape(svg, "rect", { x: 196, y: 24, width: 200, height: 150, rx: 16, fill: "#1e293b", stroke: "#f97316", "stroke-width": 3 });
        ctx.shape(svg, "text", { x: 296, y: 50, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "400V Traction Pack");
        const msdBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const msdRect = ctx.shape(msdBtn, "rect", { x: 246, y: 74, width: 100, height: 70, rx: 12, fill: "#f97316", stroke: "#fff", "stroke-width": 2.5 });
        const msdTxt = ctx.shape(msdBtn, "text", { x: 296, y: 114, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "2. Pull MSD");
        msdBtn.addEventListener("click", () => {
          if (!glovesOn) {
            hazardMsg = "⚠️ Put on 1000V Class-0 insulated gloves BEFORE touching the MSD!";
            ctx.sfx.boing();
            render();
            return;
          }
          if (!msdPulled) {
            msdPulled = true;
            hazardMsg = "";
            ctx.sfx.whoosh();
            render();
          }
        });

        // DC Bus Capacitor Gauge
        ctx.shape(svg, "rect", { x: 416, y: 24, width: 204, height: 150, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 518, y: 50, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "3. DC Bus Bleed-Down");
        const capVoltTxt = ctx.shape(svg, "text", { x: 518, y: 108, "text-anchor": "middle", "font-size": 30, "font-weight": 800, fill: "#ef4444" }, "400 V");
        const capSubTxt = ctx.shape(svg, "text", { x: 518, y: 140, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, "Capacitors Charged");

        // Inverter Lid & Multimeter Verify
        ctx.shape(svg, "rect", { x: 20, y: 196, width: 600, height: 184, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        const invBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        const invBox = ctx.shape(invBtn, "rect", { x: 260, y: 222, width: 320, height: 136, rx: 14, fill: "#c2410c", stroke: "#7c2d12", "stroke-width": 3 });
        const invTxt = ctx.shape(invBtn, "text", { x: 420, y: 296, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "5. Open HV Inverter Cover");
        invBtn.addEventListener("click", () => {
          if (!msdPulled || busVolts > 5) {
            hazardMsg = `⚡ ARC FLASH HAZARD! DC Bus is still at ${Math.round(busVolts)} V!`;
            ctx.sfx.boing();
            render();
            return;
          }
          if (!meterChecked) {
            hazardMsg = "Verify 0 V with the multimeter probes first before unbolting!";
            ctx.sfx.boing();
            render();
            return;
          }
          lidOpen = true;
          hazardMsg = "";
          ctx.sfx.win();
          render();
        });

        const meterBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(meterBtn, "rect", { x: 44, y: 222, width: 184, height: 136, rx: 14, fill: "#eab308", stroke: "#713f12", "stroke-width": 2.5 });
        ctx.shape(meterBtn, "rect", { x: 64, y: 238, width: 144, height: 48, rx: 8, fill: "#0f172a" });
        const meterScreen = ctx.shape(meterBtn, "text", { x: 136, y: 270, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#4ade80" }, "--- V");
        ctx.shape(meterBtn, "text", { x: 136, y: 322, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#111" }, "4. Tap Verify 0V");
        meterBtn.addEventListener("click", () => {
          if (!glovesOn || !msdPulled) {
            hazardMsg = "Wear gloves and pull MSD before probing the bus!";
            ctx.sfx.boing();
            render();
            return;
          }
          meterChecked = busVolts <= 5;
          ctx.sfx.chime();
          render();
        });

        timer = setInterval(() => {
          if (msdPulled && busVolts > 0.2) {
            busVolts = busVolts * 0.78;
            if (busVolts < 0.8) busVolts = 0;
            render();
          }
        }, 160);
        ctx.onCleanup(() => clearInterval(timer));

        function render() {
          gloveBox.setAttribute("fill", glovesOn ? "var(--success-soft)" : "var(--surface-low)");
          gloveLbl.textContent = glovesOn ? "1. Gloves ON ✅" : "1. Class-0 Gloves";
          msdRect.setAttribute("fill", msdPulled ? "#64748b" : "#f97316");
          msdTxt.textContent = msdPulled ? "MSD Removed ✅" : "2. Pull MSD";

          capVoltTxt.textContent = `${Math.round(busVolts)} V`;
          capVoltTxt.setAttribute("fill", busVolts <= 5 ? "var(--success)" : busVolts < 50 ? "var(--yellow-ink)" : "#ef4444");
          capSubTxt.textContent = busVolts <= 5 ? "Zero-Energy Reached" : msdPulled ? "Bleeding via resistor…" : "Live 400V DC Bus";

          meterScreen.textContent = meterChecked ? "0.0 V ✅" : msdPulled ? `${Math.round(busVolts)} V` : "--- V";
          invBox.setAttribute("fill", lidOpen ? "#047857" : "#c2410c");
          invTxt.textContent = lidOpen ? "✅ Safe! SiC Inverter Exposed" : "5. Open HV Inverter Cover";

          if (lidOpen) {
            ctx.status("EV Lockout/Tagout complete — verified 0 V safe to service!", "good");
          } else if (hazardMsg) {
            ctx.status(hazardMsg, "danger");
          } else {
            ctx.status(`Bus: ${Math.round(busVolts)} V · Complete steps 1→5 in order`);
          }

          setReadout(ctx, [
            ["PPE Gloves", glovesOn ? "Class-0 1000V ON" : "Not worn"],
            ["MSD Plug", msdPulled ? "Pulled & Tagged" : "Inserted (LIVE)"],
            ["DC Bus Voltage", `${Math.round(busVolts)} V ${meterChecked ? "(Verified)" : ""}`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("↺ Reset LOTO", () => {
            glovesOn = false;
            msdPulled = false;
            busVolts = 400;
            meterChecked = false;
            lidOpen = false;
            hazardMsg = "";
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 10. MS · EV Inverter, BMS & Cell Balancing
    {
      id: "ev-bms-inverter",
      tier: "ms",
      icon: "🔌",
      title: "BMS & 3-Phase Inverter",
      prompt: "Balance Li-ion cells within 10 mV, then switch 3-phase SiC PWM to spin the PMSM!",
      speech: {
        en: "Bleed the highest lithium cells until all voltages match, then switch the three-phase inverter to spin the motor.",
        fr: "Équilibre les cellules lithium sous 10 millivolts, puis active l'onduleur triphasé pour faire tourner le moteur.",
        zh: "开启均衡电阻使电芯压差小于10毫伏，再切换三相碳化硅逆变器驱动永磁电机旋转。",
        yue: "開啟電芯均衡令壓差細過十毫伏，再開三相碳化矽逆變器驅動摩打轉。",
      },
      biggerIdea: {
        summary: "A series battery pack is limited by its highest and lowest cells; BMS balancing equalizes State of Charge, while a 3-phase SiC inverter synthesizes a rotating stator magnetic vector.",
        formula: "ΔV = max(V_i) − min(V_i) < 10 mV\nV_abc = V_dc · [sin(ωt), sin(ωt−120°), sin(ωt+120°)]",
        note: "Space-Vector PWM (SVPWM) achieves 15% higher DC bus utilization than basic sinusoidal PWM.",
      },
      mount(ctx) {
        const svg = ctx.svg("EV Battery Management System Balancing and 3-Phase PMSM Inverter");
        ctx.stage.append(svg);

        let cells = [3.94, 4.14, 3.88, 4.07];
        let bleeders = [false, false, false, false];
        let pwmMode = "off"; // off, sixstep, svpwm
        let rotorDeg = 0;
        let rafId = null;
        let last = performance.now();

        // Left: 4-Cell Pack
        ctx.shape(svg, "rect", { x: 16, y: 18, width: 294, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 163, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "1. Li-Ion BMS Cell Balancing");

        const cellBars = cells.map((_, i) => {
          const y = 66 + i * 74;
          ctx.shape(svg, "rect", { x: 34, y, width: 176, height: 56, rx: 10, fill: "var(--surface)", stroke: "var(--line)" });
          const fill = ctx.shape(svg, "rect", { x: 38, y: y + 4, width: 100, height: 48, rx: 8, fill: "var(--accent)", opacity: 0.34 });
          const txt = ctx.shape(svg, "text", { x: 122, y: y + 34, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "4.00 V");
          const btnG = ctx.shape(svg, "g", { style: "cursor:pointer" });
          const btnRect = ctx.shape(btnG, "rect", { x: 222, y: y + 4, width: 72, height: 48, rx: 10, fill: "#64748b" });
          const btnTxt = ctx.shape(btnG, "text", { x: 258, y: y + 33, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Bleed");
          btnG.addEventListener("click", () => {
            bleeders[i] = !bleeders[i];
            ctx.sfx.pop();
            render();
          });
          return { fill, txt, btnRect, btnTxt };
        });

        // Right: 3-Phase SiC Inverter + PMSM Stator/Rotor
        ctx.shape(svg, "rect", { x: 324, y: 18, width: 300, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 474, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "2. 3-Phase SiC PMSM Vector");

        ctx.shape(svg, "circle", { cx: 474, cy: 174, r: 90, fill: "#1e293b", stroke: "#475569", "stroke-width": 4 });
        const fluxArrow = ctx.shape(svg, "line", { x1: 474, y1: 174, x2: 474, y2: 104, stroke: "#facc15", "stroke-width": 5, "stroke-linecap": "round" });
        const rotorG = ctx.shape(svg, "g", {});
        ctx.shape(rotorG, "circle", { cx: 474, cy: 174, r: 46, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2 });
        ctx.shape(rotorG, "rect", { x: 468, y: 132, width: 12, height: 42, fill: "#ef4444" });
        ctx.shape(rotorG, "rect", { x: 468, y: 174, width: 12, height: 42, fill: "#3b82f6" });

        // 3-phase U/V/W live wave preview
        const waveU = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 2.5 });
        const waveV = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 2.5 });
        const waveW = ctx.shape(svg, "path", { fill: "none", stroke: "#3b82f6", "stroke-width": 2.5 });

        function step(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          let changed = false;
          const minV = Math.min(...cells);
          for (let i = 0; i < 4; i++) {
            if (bleeders[i] && cells[i] > minV + 0.002) {
              cells[i] = Math.max(minV, cells[i] - dt * 0.08);
              changed = true;
            } else if (bleeders[i] && cells[i] <= minV + 0.002) {
              bleeders[i] = false;
              changed = true;
            }
          }
          if (pwmMode !== "off") {
            const speed = pwmMode === "svpwm" ? 260 : 190;
            rotorDeg = (rotorDeg + dt * speed) % 360;
            changed = true;
          }
          if (changed) render();
          rafId = requestAnimationFrame(step);
        }
        rafId = requestAnimationFrame(step);
        ctx.onCleanup(() => cancelAnimationFrame(rafId));

        function render() {
          const dvMv = Math.round((Math.max(...cells) - Math.min(...cells)) * 1000);
          const balanced = dvMv <= 10;

          cells.forEach((v, i) => {
            const frac = clamp((v - 3.7) / 0.5, 0.12, 1);
            cellBars[i].fill.setAttribute("width", (168 * frac).toFixed(1));
            cellBars[i].fill.setAttribute("fill", balanced ? "var(--success)" : v === Math.max(...cells) ? "var(--coral)" : "var(--sky)");
            cellBars[i].txt.textContent = `${v.toFixed(3)} V`;
            cellBars[i].btnRect.setAttribute("fill", bleeders[i] ? "#f59e0b" : "#64748b");
            cellBars[i].btnTxt.textContent = bleeders[i] ? "Bleeding" : "Bleed";
          });

          rotorG.setAttribute("transform", `rotate(${rotorDeg.toFixed(1)} 474 174)`);
          const rad = (rotorDeg * Math.PI) / 180;
          fluxArrow.setAttribute("x2", (474 + Math.sin(rad) * 74).toFixed(1));
          fluxArrow.setAttribute("y2", (174 - Math.cos(rad) * 74).toFixed(1));

          const amp = pwmMode === "off" ? 0 : pwmMode === "svpwm" ? 28 : 22;
          const makeWave = (phase) => {
            const pts = [];
            for (let x = 350; x <= 598; x += 8) {
              const t = ((x - 350) / 248) * Math.PI * 2 + rad + phase;
              const y = 324 - Math.sin(t) * amp;
              pts.push(`${x === 350 ? "M" : "L"} ${x} ${y.toFixed(1)}`);
            }
            return pts.join(" ");
          };
          waveU.setAttribute("d", makeWave(0));
          waveV.setAttribute("d", makeWave((-2 * Math.PI) / 3));
          waveW.setAttribute("d", makeWave((2 * Math.PI) / 3));

          if (balanced && pwmMode === "svpwm") {
            ctx.status(`Pack balanced (ΔV = ${dvMv} mV < 10 mV) & SVPWM driving PMSM!`, "good");
          } else if (balanced) {
            ctx.status(`Cells balanced (ΔV = ${dvMv} mV)! Activate SVPWM to spin the PMSM.`, "good");
          } else {
            ctx.status(`Cell imbalance ΔV = ${dvMv} mV — bleed the highest cells!`);
          }

          setReadout(ctx, [
            ["Pack ΔV", `${dvMv} mV ${balanced ? "✅ Balanced" : "(Target <10mV)"}`],
            ["Inverter PWM", pwmMode === "off" ? "Off" : pwmMode === "sixstep" ? "6-Step (86% Vdc)" : "SVPWM (100% Vdc)"],
            ["Rotor Angle", `${Math.round(rotorDeg)}°`],
          ]);
        }

        const pwmChips = ctx.chipGroup(
          [
            { value: "off", label: "Off" },
            { value: "sixstep", label: "6-Step" },
            { value: "svpwm", label: "SVPWM" },
          ],
          "off",
          (v) => {
            pwmMode = v;
            render();
          },
        );

        ctx.controls.append(
          pwmChips,
          ctx.btn("⚖️ Auto-Balance High", () => {
            const minV = Math.min(...cells);
            bleeders = cells.map((v) => v > minV + 0.01);
            ctx.sfx.chime();
            render();
          }),
          ctx.btn("↺ Reset Pack", () => {
            cells = [3.94, 4.14, 3.88, 4.07];
            bleeders = [false, false, false, false];
            pwmMode = "off";
            pwmChips.setValue("off");
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 11. PhD · EV Thermal Management Heat Pump
    {
      id: "ev-thermal-loop",
      tier: "phd",
      icon: "🌡️",
      title: "EV Octovalve Heat Pump",
      prompt: "Route the 4-way octovalve at -15°C to warm the battery to 25°C for 250 kW fast charging!",
      speech: {
        en: "Route the octovalve and heat pump at minus fifteen degrees to warm the battery to twenty-five degrees for fast charging.",
        fr: "Oriente l'octovalve et la pompe à chaleur à moins quinze degrés pour préchauffer la batterie à vingt-cinq degrés.",
        zh: "在零下十五度下切换八通阀与热泵管路，将电池预热至二十五度以开启250千瓦快充。",
        yue: "喺零下十五度切換多路閥同熱泵管路，將電池預熱到二十五度去支援二百五十千瓦快充。",
      },
      biggerIdea: {
        summary: "Charging a cold (<0°C) Li-ion battery rapidly causes metallic lithium plating on the anode. An octovalve + heat pump scavenges inverter heat and ambient enthalpy to precondition the pack.",
        formula: "C_th · dT_b/dt = Q_scavenge + COP·P_comp − hA(T_b − T_amb)\nSafe 250 kW DCFC requires T_batt ≥ 20°C",
        note: "When T_batt reaches >38°C during high-rate charging, the octovalve switches to Radiator Cooling.",
      },
      mount(ctx) {
        const svg = ctx.svg("EV Octovalve Thermal Loop and Battery Preconditioning");
        ctx.stage.append(svg);

        let route = "radiator"; // radiator, scavenge, heatpump
        let tBatt = -15;
        let tAmb = -15;
        let pumpOn = true;
        let timer = null;

        ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Ambient: -15°C · Click Octovalve or Route Chips");

        // 4 Nodes: Battery, Inverter, Heat Pump, Radiator
        const battBox = ctx.shape(svg, "rect", { x: 44, y: 74, width: 170, height: 96, rx: 14, fill: "#0369a1", stroke: "var(--ink)", "stroke-width": 2 });
        const battTxt = ctx.shape(svg, "text", { x: 129, y: 116, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "Battery: -15°C");
        const chargeTxt = ctx.shape(svg, "text", { x: 129, y: 142, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#e0f2fe" }, "Limit: 25 kW");

        ctx.shape(svg, "rect", { x: 426, y: 74, width: 170, height: 96, rx: 14, fill: "#c2410c", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 511, y: 116, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, "Inverter (+4 kW)");
        ctx.shape(svg, "text", { x: 511, y: 140, "text-anchor": "middle", "font-size": 12, fill: "#ffedd5" }, "Waste Heat");

        ctx.shape(svg, "rect", { x: 30, y: 248, width: 198, height: 96, rx: 14, fill: "#6d28d9", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 129, y: 290, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#fff" }, "Heat Pump (COP 2.8)");
        ctx.shape(svg, "text", { x: 129, y: 314, "text-anchor": "middle", "font-size": 12, fill: "#ede9fe" }, "+10 kW Thermal");

        ctx.shape(svg, "rect", { x: 426, y: 248, width: 170, height: 96, rx: 14, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
        ctx.shape(svg, "text", { x: 511, y: 290, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, "Front Radiator");
        ctx.shape(svg, "text", { x: 511, y: 314, "text-anchor": "middle", "font-size": 12, fill: "#e2e8f0" }, "Rejects to -15°C");

        // Pipes
        const pipeBattInv = ctx.shape(svg, "path", { d: "M 214 122 L 284 180 M 426 122 L 356 180", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });
        const pipeBattHP = ctx.shape(svg, "path", { d: "M 129 170 L 129 248 M 228 286 L 284 226", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });
        const pipeRad = ctx.shape(svg, "path", { d: "M 426 286 L 356 226", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });

        // Center Octovalve
        const valveG = ctx.shape(svg, "g", { style: "cursor:pointer" });
        ctx.shape(valveG, "circle", { cx: 320, cy: 204, r: 44, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 4 });
        const valveTxt = ctx.shape(valveG, "text", { x: 320, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Octovalve");
        valveG.addEventListener("click", () => {
          const order = ["radiator", "scavenge", "heatpump"];
          route = order[(order.indexOf(route) + 1) % 3];
          routeChips.setValue(route);
          ctx.sfx.pop();
          render();
        });

        timer = setInterval(() => {
          if (!pumpOn) return;
          const qNet = route === "heatpump" ? 13.5 : route === "scavenge" ? 4.2 : -2.5;
          const loss = (tBatt - tAmb) * 0.08;
          tBatt = clamp(tBatt + (qNet - loss) * 0.14, -15, 45);
          render();
        }, 180);
        ctx.onCleanup(() => clearInterval(timer));

        function render() {
          const maxKw = tBatt < 0 ? 25 : tBatt < 20 ? Math.round(25 + (tBatt / 20) * 165) : tBatt <= 38 ? 250 : 140;
          const warm = tBatt >= 20 && tBatt <= 38;
          battBox.setAttribute("fill", tBatt < 0 ? "#0369a1" : warm ? "#047857" : tBatt > 38 ? "#b91c1c" : "#b45309");
          battTxt.textContent = `Battery: ${tBatt.toFixed(1)}°C`;
          chargeTxt.textContent = `DCFC Max: ${maxKw} kW`;

          pipeBattInv.setAttribute("stroke", route === "scavenge" || route === "heatpump" ? "#f97316" : "#cbd5e1");
          pipeBattHP.setAttribute("stroke", route === "heatpump" ? "#a855f7" : "#cbd5e1");
          pipeRad.setAttribute("stroke", route === "radiator" ? "#38bdf8" : "#cbd5e1");
          valveTxt.textContent = route === "heatpump" ? "Heat Pump" : route === "scavenge" ? "Scavenge" : "Radiator";

          if (warm) {
            ctx.status("Optimal 25°C preconditioning window! 250 kW DC Fast-Charge ready!", "good");
          } else if (route === "radiator" && tBatt < 10) {
            ctx.status("Radiator dumps heat to -15°C air — switch to Heat Pump!", "warn");
          } else {
            ctx.status(`Preconditioning: ${tBatt.toFixed(1)}°C · Max Charge ${maxKw} kW`);
          }

          setReadout(ctx, [
            ["Battery Temp", `${tBatt.toFixed(1)} °C (Target 20–35°C)`],
            ["Octovalve", route === "heatpump" ? "HP + Scavenge (+14kW)" : route === "scavenge" ? "Inverter Only (+4kW)" : "Radiator Reject"],
            ["Fast Charge", `${maxKw} kW`],
          ]);
        }

        const routeChips = ctx.chipGroup(
          [
            { value: "radiator", label: "Radiator" },
            { value: "scavenge", label: "Inverter Scavenge" },
            { value: "heatpump", label: "Heat Pump Boost" },
          ],
          "radiator",
          (v) => {
            route = v;
            render();
          },
        );

        ctx.controls.append(
          routeChips,
          ctx.btn("↺ Cold Reset (-15°C)", () => {
            tBatt = -15;
            ctx.sfx.pop();
            render();
          }),
        );

        render();
      },
    },

    // 12. PhD · Battery EKF (SOC/SOH) & Torque Vectoring
    {
      id: "ekf-torque-vector",
      tier: "phd",
      icon: "🧭",
      title: "Battery EKF & Vectoring",
      prompt: "Drag the EKF Q/R trust handle to defeat drift, and enable torque vectoring on split-μ ice!",
      speech: {
        en: "Tune the Extended Kalman Filter gain to eliminate current sensor drift, and activate dual-motor torque vectoring on split ice.",
        fr: "Règle le filtre de Kalman étendu pour corriger la dérive du capteur, puis active la vectorisation du couple sur glace.",
        zh: "调节扩展卡尔曼滤波信任度消除电流漂移误差，并在对称冰雪弯道启用双电机扭矩矢量控制。",
        yue: "調較卡爾曼濾波比例消除電流飄移誤差，再喺冰面彎路開雙摩打扭力矢量控制。",
      },
      biggerIdea: {
        summary: "An EKF fuses noisy Coulomb counting (integral of I·dt) with nonlinear OCV(SOC) voltage updates via Kalman gain K, while dual-motor torque vectoring creates a stabilizing yaw moment ΔMz.",
        formula: "x_k = x_{k-1} − (ηΔt/C)I_k + w_k,  K_k = P_k H^T (H P_k H^T + R)^{-1}\nYaw Moment: ΔM_z = (T_R − T_L) · track / (2 R_w)",
        note: "Trusting raw current alone (R→∞) causes unbounded drift; tuning Q/R balances smooth tracking with OCV correction.",
      },
      mount(ctx) {
        const svg = ctx.svg("Battery Extended Kalman Filter and Split-Mu Torque Vectoring");
        ctx.stage.append(svg);

        let qrTrust = 0.65; // 0 = pure Coulomb (drift), 1 = optimal EKF
        let torqueVector = false;
        let steerDeg = 22;

        // Top Panel: EKF SOC Plot
        ctx.shape(svg, "rect", { x: 16, y: 14, width: 608, height: 176, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 32, y: 36, "font-size": 13, "font-weight": 800 }, "1. Extended Kalman Filter SOC (True vs. Drifted Coulomb vs. EKF)");

        const trueLine = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 3 });
        const driftLine = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
        const ekfLine = ctx.shape(svg, "path", { fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });

        ctx.shape(svg, "rect", { x: 430, y: 42, width: 172, height: 12, rx: 6, fill: "#cbd5e1" });
        ctx.shape(svg, "text", { x: 516, y: 74, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "EKF Trust (Coulomb ←→ OCV)");
        const ekfHandle = ctx.handle(svg, 0, 0, {
          color: "#7c3aed",
          r: 12,
          hitR: 24,
          onDrag: {
            onMove(x) {
              qrTrust = clamp((x - 430) / 172, 0, 1);
              render();
            },
          },
        });

        // Bottom Panel: Split-Mu Icy Corner & Yaw Torque Vectoring
        ctx.shape(svg, "rect", { x: 16, y: 202, width: 608, height: 184, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
        ctx.shape(svg, "text", { x: 32, y: 224, "font-size": 13, "font-weight": 800 }, "2. Split-μ Corner (Left Ice μ=0.15 / Right Dry μ=0.85)");

        // Split surface road
        ctx.shape(svg, "rect", { x: 32, y: 240, width: 280, height: 58, rx: 8, fill: "#38bdf8", opacity: 0.45 });
        ctx.shape(svg, "rect", { x: 32, y: 298, width: 280, height: 58, rx: 8, fill: "#475569", opacity: 0.45 });

        const targetArc = ctx.shape(svg, "path", { d: "M 64 298 Q 184 296 296 258", fill: "none", stroke: "#10b981", "stroke-width": 4, "stroke-dasharray": "6 5" });
        const actualArc = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 4 });
        const carIcon = ctx.shape(svg, "rect", { x: 118, y: 278, width: 52, height: 28, rx: 8, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });

        // Steer handle
        ctx.shape(svg, "rect", { x: 372, y: 274, width: 210, height: 12, rx: 6, fill: "#cbd5e1" });
        const steerTxt = ctx.shape(svg, "text", { x: 477, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Corner Steer: 22°");
        const steerHandle = ctx.handle(svg, 0, 0, {
          color: "var(--accent)",
          r: 12,
          hitR: 24,
          onDrag: {
            onMove(x) {
              steerDeg = Math.round(clamp((x - 372) / 210, 0, 1) * 35);
              render();
            },
          },
        });

        function render() {
          moveHandle(ekfHandle, 430 + qrTrust * 172, 48);
          moveHandle(steerHandle, 372 + (steerDeg / 35) * 210, 280);

          // EKF curves
          const pTrue = [], pDrift = [], pEkf = [];
          let sumSq = 0;
          for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            const x = 36 + t * 370;
            const socTrue = 82 - t * 36;
            const socDrift = socTrue + t * 14; // +14% drift
            const noise = Math.sin(i * 2.1) * (qrTrust * 2.2);
            const socEkf = socDrift * (1 - qrTrust) + socTrue * qrTrust + (qrTrust > 0.85 ? noise : noise * 0.4);
            sumSq += Math.pow(socEkf - socTrue, 2);
            const mapY = (s) => 170 - ((s - 35) / 60) * 114;
            pTrue.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socTrue).toFixed(1)}`);
            pDrift.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socDrift).toFixed(1)}`);
            pEkf.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socEkf).toFixed(1)}`);
          }
          trueLine.setAttribute("d", pTrue.join(" "));
          driftLine.setAttribute("d", pDrift.join(" "));
          ekfLine.setAttribute("d", pEkf.join(" "));
          const rmse = Math.sqrt(sumSq / 21);

          // Torque Vectoring trajectory
          const deltaMz = torqueVector ? Math.round(steerDeg * 42) : 0;
          const understeer = torqueVector ? 0 : steerDeg * 1.45;
          const endY = 258 + understeer;
          actualArc.setAttribute("d", `M 64 298 Q 184 ${296 + understeer * 0.4} 296 ${endY.toFixed(1)}`);
          actualArc.setAttribute("stroke", torqueVector ? "#10b981" : "#f97316");
          carIcon.setAttribute("transform", `rotate(${(-steerDeg * 0.45 + understeer * 0.25).toFixed(1)} 144 292)`);
          steerTxt.textContent = `Corner Steer: ${steerDeg}° · ΔM_z = ${deltaMz} N·m`;

          const goodEkf = rmse < 1.8;
          if (goodEkf && torqueVector) {
            ctx.status(`EKF RMSE ${rmse.toFixed(1)}% & Active Yaw ΔM_z=${deltaMz} N·m holding icy apex!`, "good");
          } else {
            ctx.status(`EKF RMSE: ${rmse.toFixed(1)}% · ${torqueVector ? "Vectoring ON" : "Open 50/50 Understeering"}`);
          }

          setReadout(ctx, [
            ["EKF SOC RMSE", `${rmse.toFixed(2)}% (K=${qrTrust.toFixed(2)})`],
            ["Torque Split", torqueVector ? "22% Left / 78% Right" : "50% Left / 50% Right"],
            ["Yaw Moment ΔMz", `${deltaMz} N·m`],
          ]);
        }

        ctx.controls.append(
          ctx.btn("🎯 Optimal EKF (Q/R)", () => { qrTrust = 0.72; ctx.sfx.pop(); render(); }),
          ctx.btn("⚡ Toggle Torque Vectoring", () => { torqueVector = !torqueVector; ctx.sfx.chime(); render(); }, { primary: true }),
        );

        render();
      },
    },
  ];

  S.create({
    id: "cars",
    title: "Car Garage",
    icon: "🚗",
    subtitle: "Inspect, wrench, diagnose, and engineer gas, hybrid & electric cars.",
    help: "Drag tools onto valves, tap parts in safe sequence, or switch chapters from 3–6 to PhD!",
    chapters,
  });
})();
