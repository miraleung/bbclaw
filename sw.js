/* Same-origin assets only. External translation requests and user photos are never cached here. */
const CACHE = "baby-apps-v37-release";
const DATA_CACHE = "baby-apps-data-v1";

/* Fast unlock & home shell cached first during install so password unlock works offline immediately. */
const UNLOCK_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/style.css",
  "./assets/app.js",
  "./assets/catalog.js",
  "./assets/home.js",
  "./assets/pinyin-guide.js",
  "./assets/vendor/pinyin-pro.js",
];

const ENGINE_MODULES = [
  "./assets/engines/common.js",
  "./assets/engines/graph-workbench.js",
  "./assets/engines/geometry-workbench.js",
  "./assets/engines/circuit-signal-engine.js",
  "./assets/engines/algo-graph-engine.js",
  "./assets/engines/ode-field-engine.js",
  "./assets/engines/prob-inference-engine.js",
];
const UNIT_PACKS = [
  "./baby_algebra/units/u1-early-balance.js",
  "./baby_algebra/units/u2-linear-foundations.js",
  "./baby_algebra/units/u3-hs-quadratics-systems.js",
  "./baby_algebra/units/u4-polynomial-algebra.js",
  "./baby_algebra/units/u5-groups-rings-fields.js",
  "./baby_algebra/units/u6-graduate-galois-rep.js",
  "./baby_algebra/units/u7-phd-elliptic-lie-homological.js",
  "./baby_algebra/units/u8-extra-frontier-labs.js",
  "./baby_fractions/units/u1-early-sharing.js",
  "./baby_fractions/units/u2-equivalence-operations.js",
  "./baby_fractions/units/u3-rational-functions-hs.js",
  "./baby_fractions/units/u4-foundations-of-q.js",
  "./baby_fractions/units/u5-approximation-ergodic.js",
  "./baby_fractions/units/u6-padic-heights-phd.js",
  "./baby_fractions/units/u7-rational-probability-analysis.js",
  "./baby_fractions/units/u8-extra-frontier-studies.js",
  "./baby_geometry/units/u1-early-shapes.js",
  "./baby_geometry/units/u2-angles-area.js",
  "./baby_geometry/units/u3-euclidean-hs.js",
  "./baby_geometry/units/u4-trig-conics-transforms.js",
  "./baby_geometry/units/u5-projective-non-euclidean.js",
  "./baby_geometry/units/u6-differential-discrete-ms.js",
  "./baby_geometry/units/u7-riemannian-topology-phd.js",
  "./baby_geometry/units/u8-extra-frontiers.js",
  "./baby_long_division/units/u1-fair-sharing.js",
  "./baby_long_division/units/u2-place-value-division.js",
  "./baby_long_division/units/u3-decimals-factors.js",
  "./baby_long_division/units/u4-polynomial-division.js",
  "./baby_long_division/units/u5-euclidean-modular.js",
  "./baby_long_division/units/u6-multivariate-hardware-division.js",
  "./baby_long_division/units/u7-algebraic-coding-phd.js",
  "./baby_long_division/units/u8-extra-frontiers.js",
  "./baby_math/units/u1-number-sense.js",
  "./baby_math/units/u2-arithmetic-operations.js",
  "./baby_math/units/u3-primes-sequences.js",
  "./baby_math/units/u4-number-theory-foundations.js",
  "./baby_math/units/u5-algebraic-induction-structures.js",
  "./baby_math/units/u6-analytic-p-adic-theory.js",
  "./baby_math/units/u7-algebraic-modular-frontiers.js",
  "./baby_math/units/u8-math-frontiers.js",
  "./baby_combinatorics/units/u1-early-counting.js",
  "./baby_combinatorics/units/u2-counting-principles.js",
  "./baby_combinatorics/units/u3-hs-combinatorics.js",
  "./baby_combinatorics/units/u4-ug-enumerative.js",
  "./baby_combinatorics/units/u5-ms-algebraic.js",
  "./baby_combinatorics/units/u6-ms-phd-probabilistic.js",
  "./baby_combinatorics/units/u7-phd-frontiers.js",
  "./baby_combinatorics/units/u8-extra-applications.js",
  "./baby_complex_numbers/units/u1-early-turns.js",
  "./baby_complex_numbers/units/u2-argand-arithmetic.js",
  "./baby_complex_numbers/units/u3-polar-euler-roots.js",
  "./baby_complex_numbers/units/u4-complex-analysis.js",
  "./baby_complex_numbers/units/u5-dynamics-geometric-analysis.js",
  "./baby_complex_numbers/units/u6-advanced-analytic-theory.js",
  "./baby_complex_numbers/units/u7-phd-riemann-teichmuller.js",
  "./baby_complex_numbers/units/u8-extra-complex-applications.js",
  "./baby_high_school_math/units/u1-early-patterns.js",
  "./baby_high_school_math/units/u2-algebra-geometry-bridge.js",
  "./baby_high_school_math/units/u3-trig-conics-precalc.js",
  "./baby_high_school_math/units/u4-advanced-precalc-linalg.js",
  "./baby_high_school_math/units/u5-undergrad-analysis-ode.js",
  "./baby_high_school_math/units/u6-grad-approximation-opt.js",
  "./baby_high_school_math/units/u7-phd-analysis-geometry.js",
  "./baby_high_school_math/units/u8-extra-frontiers.js",
  "./baby_statistics/units/u1-early-data-garden.js",
  "./baby_statistics/units/u2-data-detective.js",
  "./baby_statistics/units/u3-hs-inference.js",
  "./baby_statistics/units/u4-ug-estimation.js",
  "./baby_statistics/units/u5-ms-modeling.js",
  "./baby_statistics/units/u6-causal-bayes-theory.js",
  "./baby_statistics/units/u7-phd-frontiers.js",
  "./baby_statistics/units/u8-extra-case-studies.js",
  "./baby_vectors/units/u1-treasure-arrows.js",
  "./baby_vectors/units/u2-components-forces.js",
  "./baby_vectors/units/u3-dot-span-gram.js",
  "./baby_vectors/units/u4-3d-basis-duals.js",
  "./baby_vectors/units/u5-fields-svd-quaternions.js",
  "./baby_vectors/units/u6-tensors-forms-krylov.js",
  "./baby_vectors/units/u7-manifolds-bundles-sobolev.js",
  "./baby_vectors/units/u8-vector-frontiers.js",
  "./baby_calculus/units/u1-early-rates.js",
  "./baby_calculus/units/u2-change-and-area.js",
  "./baby_calculus/units/u3-hs-calculus.js",
  "./baby_calculus/units/u4-ug-analysis.js",
  "./baby_calculus/units/u5-ms-real-functional.js",
  "./baby_calculus/units/u6-ms-phd-operators.js",
  "./baby_calculus/units/u7-phd-frontiers.js",
  "./baby_calculus/units/u8-extra-calculus.js",
  "./baby_differential_equations/units/u1-river-sprouts.js",
  "./baby_differential_equations/units/u2-rates-and-steps.js",
  "./baby_differential_equations/units/u3-ode-foundations.js",
  "./baby_differential_equations/units/u4-systems-and-pdes.js",
  "./baby_differential_equations/units/u5-ms-dynamics-numerics.js",
  "./baby_differential_equations/units/u6-ms-phd-pdes-waves.js",
  "./baby_differential_equations/units/u7-phd-stochastic-geometry.js",
  "./baby_differential_equations/units/u8-extra-frontiers.js",
  "./baby_differentials/units/u1-tiny-steps-intuition.js",
  "./baby_differentials/units/u2-linear-approximation.js",
  "./baby_differentials/units/u3-one-variable-differentials.js",
  "./baby_differentials/units/u4-multivariable-differentials.js",
  "./baby_differentials/units/u5-exterior-autodiff-analysis.js",
  "./baby_differentials/units/u6-geometry-stochastic-differentials.js",
  "./baby_differentials/units/u7-advanced-differential-structures.js",
  "./baby_differentials/units/u8-differentials-extra-labs.js",
  "./baby_linear_algebra/units/u1-early-shapes.js",
  "./baby_linear_algebra/units/u2-matrices-determinants.js",
  "./baby_linear_algebra/units/u3-systems-eigen-hs.js",
  "./baby_linear_algebra/units/u4-factorizations-ug.js",
  "./baby_linear_algebra/units/u5-numerical-ms.js",
  "./baby_linear_algebra/units/u6-spectral-algebraic.js",
  "./baby_linear_algebra/units/u7-manifolds-random-phd.js",
  "./baby_linear_algebra/units/u8-extra-applications.js",
  "./baby_multivariable/units/u1-hill-contours.js",
  "./baby_multivariable/units/u2-slices-flows.js",
  "./baby_multivariable/units/u3-partials-integrals.js",
  "./baby_multivariable/units/u4-vector-calculus.js",
  "./baby_multivariable/units/u5-analysis-forms.js",
  "./baby_multivariable/units/u6-riemannian-pde.js",
  "./baby_multivariable/units/u7-geometry-transport.js",
  "./baby_multivariable/units/u8-multivar-frontiers.js",
  "./baby_physics/units/u1-motion-play.js",
  "./baby_physics/units/u2-forces-waves-heat.js",
  "./baby_physics/units/u3-classical-em-optics.js",
  "./baby_physics/units/u4-analytical-thermo-fluids.js",
  "./baby_physics/units/u5-grad-statmech-chaos.js",
  "./baby_physics/units/u6-field-theory-nonlinear.js",
  "./baby_physics/units/u7-phd-frontiers.js",
  "./baby_physics/units/u8-extra-frontiers.js",
  "./baby_quantum/units/u1-quantum-playground.js",
  "./baby_quantum/units/u2-wave-quanta.js",
  "./baby_quantum/units/u3-quantum-foundations.js",
  "./baby_quantum/units/u4-wave-mechanics.js",
  "./baby_quantum/units/u5-quantum-info-algo.js",
  "./baby_quantum/units/u6-open-systems-qec.js",
  "./baby_quantum/units/u7-quantum-frontiers.js",
  "./baby_quantum/units/u8-quantum-extra.js",
  "./baby_logic/units/u1-first-logic.js",
  "./baby_logic/units/u2-boolean-circuits.js",
  "./baby_logic/units/u3-formal-digital-logic.js",
  "./baby_logic/units/u4-sat-automata-deduction.js",
  "./baby_logic/units/u5-modal-constructive-verification.js",
  "./baby_logic/units/u6-proof-theory-epistemic.js",
  "./baby_logic/units/u7-advanced-foundations.js",
  "./baby_logic/units/u8-logic-frontiers.js",
  "./baby_programming/units/u1-early-coding-bots.js",
  "./baby_programming/units/u2-cs-foundations-motion.js",
  "./baby_programming/units/u3-algorithms-kinematics.js",
  "./baby_programming/units/u4-systems-estimation.js",
  "./baby_programming/units/u5-distributed-control.js",
  "./baby_programming/units/u6-compilers-autonomy.js",
  "./baby_programming/units/u7-verification-wholebody.js",
  "./baby_programming/units/u8-frontiers-challenges.js",
  "./baby_rl/units/u1-early-play.js",
  "./baby_rl/units/u2-bandits-horizons.js",
  "./baby_rl/units/u3-mdp-bellman.js",
  "./baby_rl/units/u4-td-planning-vfa.js",
  "./baby_rl/units/u5-policy-gradient-deep-rl.js",
  "./baby_rl/units/u6-alignment-offline-hier.js",
  "./baby_rl/units/u7-phd-theory-marl.js",
  "./baby_rl/units/u8-extra-frontiers.js",
  "./baby_cars/units/u1-garage-play.js",
  "./baby_cars/units/u2-forces-geometry.js",
  "./baby_cars/units/u3-automotive-systems.js",
  "./baby_cars/units/u4-vehicle-dynamics.js",
  "./baby_cars/units/u5-control-thermal-hybrid.js",
  "./baby_cars/units/u6-advanced-mechatronics.js",
  "./baby_cars/units/u7-phd-autonomy-electrochem.js",
  "./baby_cars/units/u8-extra-motorsport-challenges.js",
  "./baby_coding/units/u1-scratch-motion.js",
  "./baby_coding/units/u2-scratch-logic-loops.js",
  "./baby_coding/units/u3-python-basics.js",
  "./baby_coding/units/u4-python-structures.js",
  "./baby_coding/units/u5-lisp-bubbles.js",
  "./baby_coding/units/u6-lisp-lambda-lists.js",
  "./baby_coding/units/u7-polyglot-compilers.js",
  "./baby_coding/units/u8-extra-polyglot.js",
  "./baby_vim/units/u1-cursor-adventure.js",
  "./baby_vim/units/u2-modal-editing.js",
  "./baby_vim/units/u3-operators-motions.js",
  "./baby_vim/units/u4-text-objects.js",
  "./baby_vim/units/u5-dot-repeat-visual.js",
  "./baby_vim/units/u6-search-ex-refactor.js",
  "./baby_vim/units/u7-vim-golf-masters.js",
  "./baby_vim/units/u8-extra-vim-golf.js",
  "./baby_circuits/units/u1-early-circuits.js",
  "./baby_circuits/units/u2-ohms-components.js",
  "./baby_circuits/units/u3-kirchhoff-rlc-opamp.js",
  "./baby_circuits/units/u4-mna-analog-devices.js",
  "./baby_circuits/units/u5-rf-power-mixed-signal.js",
  "./baby_circuits/units/u6-nanoscale-highspeed.js",
  "./baby_circuits/units/u7-phd-quantum-frontiers.js",
  "./baby_circuits/units/u8-extra-labs.js",
  "./baby_civil/units/u1-foundation-blocks.js",
  "./baby_civil/units/u2-forces-bridges-flow.js",
  "./baby_civil/units/u3-statics-hydraulics-traffic.js",
  "./baby_civil/units/u4-indeterminate-geotech-hydrology.js",
  "./baby_civil/units/u5-seismic-fem-trafficwaves.js",
  "./baby_civil/units/u6-dynamics-reliability-wind.js",
  "./baby_civil/units/u7-phd-resilience-frontiers.js",
  "./baby_civil/units/u8-extra-landmarks-labs.js",
  "./baby_electrical/units/u1-power-play.js",
  "./baby_electrical/units/u2-circuits-grid.js",
  "./baby_electrical/units/u3-em-machines-rf.js",
  "./baby_electrical/units/u4-power-dsp-rf.js",
  "./baby_electrical/units/u5-grid-control-comms.js",
  "./baby_electrical/units/u6-advanced-power-rf.js",
  "./baby_electrical/units/u7-phd-frontiers.js",
  "./baby_electrical/units/u8-extra-case-studies.js",
  "./baby_mechanical/units/u1-wonder-machines.js",
  "./baby_mechanical/units/u2-simple-mechanisms.js",
  "./baby_mechanical/units/u3-hs-mechanics-thermo.js",
  "./baby_mechanical/units/u4-ug-solid-fluid-thermo.js",
  "./baby_mechanical/units/u5-ms-computational-continuum.js",
  "./baby_mechanical/units/u6-nonlinear-multiphysics.js",
  "./baby_mechanical/units/u7-phd-continuum-frontiers.js",
  "./baby_mechanical/units/u8-extra-case-studies.js",
  "./baby_self_driving/units/u1-perception-play.js",
  "./baby_self_driving/units/u2-sensors-safety.js",
  "./baby_self_driving/units/u3-geometry-planning.js",
  "./baby_self_driving/units/u4-estimation-control.js",
  "./baby_self_driving/units/u5-slam-mpc-bev.js",
  "./baby_self_driving/units/u6-safety-verification.js",
  "./baby_self_driving/units/u7-phd-frontiers.js",
  "./baby_self_driving/units/u8-extra-case-studies.js",
  "./baby_survival/units/u1-early-camp.js",
  "./baby_survival/units/u2-field-skills.js",
  "./baby_survival/units/u3-physics-wilderness.js",
  "./baby_survival/units/u4-ug-field-science.js",
  "./baby_survival/units/u5-ms-systems-odes.js",
  "./baby_survival/units/u6-coupled-resilience.js",
  "./baby_survival/units/u7-phd-frontiers.js",
  "./baby_survival/units/u8-extra-expeditions.js",
];

/* Complete lightweight app shell (~3.0 MB total) for all 34 apps, /play/ courses, reader, and OCR loader. */
const CORE = [
  ...UNLOCK_SHELL,
  ...ENGINE_MODULES,
  ...UNIT_PACKS,
  "./play/experiments.js",
  "./play/matrix.js",
  "./play/cs-engines.js",
  "./play/algo-visualizers.js",
  "./play/cs-systems-visualizers.js",
  "./play/stem-humanities-engines.js",
  "./play/mastery-labs.js",
  "./play/routes.js",
  "./play/pixels.js",
  "./play/rasterizer.js",
  "./play/camera-model.js",
  "./play/evidence.js",
  "./play/machines.js",
  "./play/solids.js",
  "./play/waves.js",
  "./play/workshop.js",
  "./play/points.js",
  "./play/beam.js",
  "./play/counterexamples.js",
  "./play/memory-lab.js",
  "./play/virtual-memory.js",
  "./play/journal.js",
  "./play/arguments.js",
  "./play/writing-project.js",
  "./play/science-projects.js",
  "./play/app.js",
  "./play/study-paths.js",
  "./play/hands.js",
  "./play/character-shelf.js",
  "./play/hanzi/index.json",
  "./play/word-dictionary.js",
  "./play/mandarin.js",
  "./play/transfer.js",
  "./play/network-flow.js",
  "./play/interleavings.js",
  "./play/mesh.js",
  "./play/model-selection.js",
  "./play/logic-workbench.js",
  "./play/nodal-circuits.js",
  "./play/fair-tests.js",
  "./play/dossier.js",
  "./play/budget.js",
  "./play/body-court.js",
  "./play/physiology.js",
  "./play/labs.js",
  "./play/strokes.json",
  "./play/index.html",
  "./play/style.css",
  "./baby_reader/app.js",
  "./baby_reader/index.html",
  "./baby_reader/style.css",
  "./assets/books/classics.js",
  "./assets/books/tales.js",
  "./assets/books/fables.js",
  "./assets/books/adventures.js",
  "./assets/books/library.js",
  "./assets/books/images.json",
  "./baby_differential_equations/app.js",
  "./baby_differential_equations/style.css",
  "./baby_differential_equations/index.html",
  "./baby_long_division/app.js",
  "./baby_long_division/style.css",
  "./baby_long_division/index.html",
  "./baby_high_school_math/app.js",
  "./baby_high_school_math/style.css",
  "./baby_high_school_math/index.html",
  "./baby_programming/app.js",
  "./baby_programming/engine.js",
  "./baby_programming/projects.js",
  "./baby_programming/robotics.js",
  "./baby_programming/index.html",
  "./baby_programming/style.css",
  "./baby_calculus/app.js",
  "./baby_calculus/style.css",
  "./baby_calculus/index.html",
  "./baby_multivariable/app.js",
  "./baby_multivariable/style.css",
  "./baby_multivariable/index.html",
  "./baby_geometry/app.js",
  "./baby_geometry/style.css",
  "./baby_geometry/index.html",
  "./baby_linear_algebra/app.js",
  "./baby_linear_algebra/style.css",
  "./baby_linear_algebra/index.html",
  "./baby_statistics/app.js",
  "./baby_statistics/style.css",
  "./baby_statistics/index.html",
  "./baby_algebra/app.js",
  "./baby_algebra/style.css",
  "./baby_algebra/index.html",
  "./baby_fractions/app.js",
  "./baby_fractions/style.css",
  "./baby_fractions/index.html",
  "./baby_camera/app.js",
  "./baby_camera/index.html",
  "./baby_camera/style.css",
  "./baby_logic/app.js",
  "./baby_logic/index.html",
  "./baby_logic/style.css",
  "./baby_combinatorics/app.js",
  "./baby_combinatorics/index.html",
  "./baby_combinatorics/style.css",
  "./baby_music/app.js",
  "./baby_music/index.html",
  "./baby_music/style.css",
  "./baby_physics/app.js",
  "./baby_physics/style.css",
  "./baby_physics/index.html",
  "./baby_editor/app.js",
  "./baby_editor/index.html",
  "./baby_editor/style.css",
  "./baby_differentials/app.js",
  "./baby_differentials/style.css",
  "./baby_differentials/index.html",
  "./baby_math/app.js",
  "./baby_math/index.html",
  "./baby_math/style.css",
  "./baby_translate/app.js",
  "./baby_translate/index.html",
  "./baby_complex_numbers/app.js",
  "./baby_complex_numbers/index.html",
  "./baby_complex_numbers/style.css",
  "./baby_quantum/app.js",
  "./baby_quantum/style.css",
  "./baby_quantum/index.html",
  "./baby_vectors/app.js",
  "./baby_vectors/index.html",
  "./baby_vectors/style.css",
  "./baby_emoji/app.js",
  "./baby_emoji/index.html",
  "./baby_pictogram/app.js",
  "./baby_pictogram/index.html",
  "./baby_circuits/app.js",
  "./baby_circuits/index.html",
  "./baby_circuits/style.css",
  "./baby_electrical/app.js",
  "./baby_electrical/index.html",
  "./baby_electrical/style.css",
  "./baby_mechanical/app.js",
  "./baby_mechanical/index.html",
  "./baby_mechanical/style.css",
  "./baby_civil/app.js",
  "./baby_civil/index.html",
  "./baby_civil/style.css",
  "./baby_cars/app.js",
  "./baby_cars/index.html",
  "./baby_cars/style.css",
  "./baby_coding/app.js",
  "./baby_coding/index.html",
  "./baby_coding/style.css",
  "./baby_coding/engines/blocks-sim.js",
  "./baby_coding/engines/python-sim.js",
  "./baby_coding/engines/lisp-sim.js",
  "./baby_vim/app.js",
  "./baby_vim/index.html",
  "./baby_vim/style.css",
  "./baby_vim/vim-engine.js",
  "./baby_self_driving/app.js",
  "./baby_self_driving/index.html",
  "./baby_self_driving/style.css",
  "./baby_survival/app.js",
  "./baby_survival/index.html",
  "./baby_survival/style.css",
  "./baby_rl/index.html",
  "./baby_rl/style.css",
  "./baby_rl/characters.js",
  "./baby_rl/rl-engine.js",
  "./baby_rl/app.js",
  "./assets/explanation-kit.css",
  "./assets/explanation-kit.js",
  "./assets/exercise-kit.js",
  "./assets/stem-studio.js",
  "./assets/stem-studio.css",
  "./assets/lesson-kit.js",
  "./assets/picture-app.js",
  "./assets/dictionary.js",
  "./assets/dictionary/manifest.json",
  "./assets/dictionary/README.md",
  "./assets/translation.js",
  "./assets/lessons.css",
  "./assets/vocabulary.js",
  "./assets/emoji/1f6dd.svg",
  "./assets/emoji/1f6de.svg",
  "./assets/emoji/1f912.svg",
  "./assets/emoji/1f914.svg",
  "./assets/emoji/1f915.svg",
  "./assets/emoji/1f916.svg",
  "./assets/emoji/1f917.svg",
  "./assets/emoji/1f91d.svg",
  "./assets/emoji/1f929.svg",
  "./assets/emoji/1f92b.svg",
  "./assets/emoji/1f932.svg",
  "./assets/emoji/1f938.svg",
  "./assets/emoji/1f93e.svg",
  "./assets/emoji/1f941.svg",
  "./assets/emoji/1f944.svg",
  "./assets/emoji/1f950.svg",
  "./assets/emoji/1f951.svg",
  "./assets/emoji/1f952.svg",
  "./assets/emoji/1f954.svg",
  "./assets/emoji/1f955.svg",
  "./assets/emoji/1f956.svg",
  "./assets/emoji/1f957.svg",
  "./assets/emoji/1f958.svg",
  "./assets/emoji/1f95a.svg",
  "./assets/emoji/1f95b.svg",
  "./assets/emoji/1f95c.svg",
  "./assets/emoji/1f95d.svg",
  "./assets/emoji/1f95e.svg",
  "./assets/emoji/1f95f.svg",
  "./assets/emoji/1f960.svg",
  "./assets/emoji/1f963.svg",
  "./assets/emoji/1f964.svg",
  "./assets/emoji/1f965.svg",
  "./assets/emoji/1f966.svg",
  "./assets/emoji/1f967.svg",
  "./assets/emoji/1f968.svg",
  "./assets/emoji/1f96a.svg",
  "./assets/emoji/1f96c.svg",
  "./assets/emoji/1f96d.svg",
  "./assets/emoji/1f96f.svg",
  "./assets/emoji/1f970.svg",
  "./assets/emoji/1f971.svg",
  "./assets/emoji/1f975.svg",
  "./assets/emoji/1f976.svg",
  "./assets/emoji/1f980.svg",
  "./assets/emoji/1f981.svg",
  "./assets/emoji/1f982.svg",
  "./assets/emoji/1f983.svg",
  "./assets/emoji/1f984.svg",
  "./assets/emoji/1f985.svg",
  "./assets/emoji/1f986.svg",
  "./assets/emoji/1f987.svg",
  "./assets/emoji/1f988.svg",
  "./assets/emoji/1f989.svg",
  "./assets/emoji/1f98a.svg",
  "./assets/emoji/1f98c.svg",
  "./assets/emoji/1f98d.svg",
  "./assets/emoji/1f98e.svg",
  "./assets/emoji/1f98f.svg",
  "./assets/emoji/1f990.svg",
  "./assets/emoji/1f991.svg",
  "./assets/emoji/1f992.svg",
  "./assets/emoji/1f993.svg",
  "./assets/emoji/1f994.svg",
  "./assets/emoji/1f995.svg",
  "./assets/emoji/1f997.svg",
  "./assets/emoji/1f998.svg",
  "./assets/emoji/1f999.svg",
  "./assets/emoji/1f99a.svg",
  "./assets/emoji/1f99b.svg",
  "./assets/emoji/1f99c.svg",
  "./assets/emoji/1f99d.svg",
  "./assets/emoji/1f99e.svg",
  "./assets/emoji/1f99f.svg",
  "./assets/emoji/1f9a1.svg",
  "./assets/emoji/1f9a2.svg",
  "./assets/emoji/1f9a3.svg",
  "./assets/emoji/1f9a4.svg",
  "./assets/emoji/1f9a5.svg",
  "./assets/emoji/1f9a6.svg",
  "./assets/emoji/1f9a7.svg",
  "./assets/emoji/1f9a8.svg",
  "./assets/emoji/1f9a9.svg",
  "./assets/emoji/1f9aa.svg",
  "./assets/emoji/1f9ab.svg",
  "./assets/emoji/1f9ac.svg",
  "./assets/emoji/1f9ad.svg",
  "./assets/emoji/1f9b4.svg",
  "./assets/emoji/1f9b5.svg",
  "./assets/emoji/1f9b6.svg",
  "./assets/emoji/1f9b7.svg",
  "./assets/emoji/1f9c0.svg",
  "./assets/emoji/1f9c1.svg",
  "./assets/emoji/1f9c2.svg",
  "./assets/emoji/1f9c3.svg",
  "./assets/emoji/1f9c4.svg",
  "./assets/emoji/1f9c5.svg",
  "./assets/emoji/1f9c7.svg",
  "./assets/emoji/1f9c8.svg",
  "./assets/emoji/1f9ca.svg",
  "./assets/emoji/1f9cd.svg",
  "./assets/emoji/1f9d1-200d-1f33e.svg",
  "./assets/emoji/1f9d1-200d-1f373.svg",
  "./assets/emoji/1f9d1-200d-1f3a8.svg",
  "./assets/emoji/1f9d1-200d-1f3eb.svg",
  "./assets/emoji/1f9d1-200d-1f527.svg",
  "./assets/emoji/1f9d1-200d-1f52c.svg",
  "./assets/emoji/1f9d1-200d-1f680.svg",
  "./assets/emoji/1f9d1-200d-1f692.svg",
  "./assets/emoji/1f9d1-200d-1f91d-200d-1f9d1.svg",
  "./assets/emoji/1f9d1-200d-2695.svg",
  "./assets/emoji/1f9d1-200d-2708.svg",
  "./assets/emoji/1f9d7.svg",
  "./assets/emoji/1f9e0.svg",
  "./assets/emoji/1f9e2.svg",
  "./assets/emoji/1f9e3.svg",
  "./assets/emoji/1f9e4.svg",
  "./assets/emoji/1f9e5.svg",
  "./assets/emoji/1f9e6.svg",
  "./assets/emoji/1f9e7.svg",
  "./assets/emoji/1f9e9.svg",
  "./assets/emoji/1f9ef.svg",
  "./assets/emoji/1f9f1.svg",
  "./assets/emoji/1f9f2.svg",
  "./assets/emoji/1f9f4.svg",
  "./assets/emoji/1f9f5.svg",
  "./assets/emoji/1f9f7.svg",
  "./assets/emoji/1f9f8.svg",
  "./assets/emoji/1f9f9.svg",
  "./assets/emoji/1f9fa.svg",
  "./assets/emoji/1f9fb.svg",
  "./assets/emoji/1f9fc.svg",
  "./assets/emoji/1f9fd.svg",
  "./assets/emoji/1fa76.svg",
  "./assets/emoji/1fa77.svg",
  "./assets/emoji/1fa7b.svg",
  "./assets/emoji/1fa80.svg",
  "./assets/emoji/1fa81.svg",
  "./assets/emoji/1fa91.svg",
  "./assets/emoji/1fa99.svg",
  "./assets/emoji/1fa9c.svg",
  "./assets/emoji/1fa9e.svg",
  "./assets/emoji/1fa9f.svg",
  "./assets/emoji/1faa1.svg",
  "./assets/emoji/1faa2.svg",
  "./assets/emoji/1faa3.svg",
  "./assets/emoji/1faa5.svg",
  "./assets/emoji/1faa8.svg",
  "./assets/emoji/1faae.svg",
  "./assets/emoji/1fab0.svg",
  "./assets/emoji/1fab1.svg",
  "./assets/emoji/1fab2.svg",
  "./assets/emoji/1fab4.svg",
  "./assets/emoji/1fab5.svg",
  "./assets/emoji/1fab6.svg",
  "./assets/emoji/1fab8.svg",
  "./assets/emoji/1faba.svg",
  "./assets/emoji/1fabc.svg",
  "./assets/emoji/1fabf.svg",
  "./assets/emoji/1fac0.svg",
  "./assets/emoji/1fac1.svg",
  "./assets/emoji/1face.svg",
  "./assets/emoji/1facf.svg",
  "./assets/emoji/1fad0.svg",
  "./assets/emoji/1fad1.svg",
  "./assets/emoji/1fad2.svg",
  "./assets/emoji/1fad4.svg",
  "./assets/emoji/1fad6.svg",
  "./assets/emoji/1fad8.svg",
  "./assets/emoji/1fada.svg",
  "./assets/emoji/1fadb.svg",
  "./assets/emoji/1fae3.svg",
  "./assets/emoji/1fae7.svg",
  "./assets/emoji/1faf4.svg",
  "./assets/emoji/1faf7.svg",
  "./assets/vendor/ocr/tesseract.min.js",
  "./assets/vendor/ocr/worker.min.js",
];

const DICTIONARY_PAIRS = [
  "./assets/dictionary/en-zh.json",
  "./assets/dictionary/zh-en.json",
  "./assets/dictionary/fr-zh.json",
  "./assets/dictionary/zh-fr.json",
  "./assets/dictionary/en-fr.json",
  "./assets/dictionary/fr-en.json",
];

const OCR_LANGS = [
  "./assets/vendor/ocr/lang/eng.traineddata.gz",
  "./assets/vendor/ocr/lang/chi_sim.traineddata.gz",
  "./assets/vendor/ocr/lang/chi_tra.traineddata.gz",
];

const HANZI_PACKS = Array.from(
  { length: 100 },
  (_, n) => "./play/hanzi/" + n + ".json",
);

const EMOJI_FONT = "./assets/vendor/emoji/noto-color-emoji.woff2";
const MANDARIN_WORDS = "./assets/mandarin/words.json";
const EXTENDED_VOCAB = "./assets/vocabulary-extended.json";
const WORD_AUDIO = [
  "./assets/audio/zh-words.json",
  "./assets/audio/zh-words.mp3",
  "./assets/audio/yue-words.json",
  "./assets/audio/yue-words.mp3",
];

const ROOT_PATH = new URL("./", self.location.href).pathname;
const SW_PATH = new URL("./sw.js", self.location.href).pathname;
const toAbs = (rel) => new URL(rel, self.location.href).href;

function isDataPathname(pathname) {
  if (!pathname.startsWith(ROOT_PATH)) return false;
  const rel = pathname.slice(ROOT_PATH.length);
  return (
    /^assets\/dictionary\/(?:en|fr|zh)-(?:en|fr|zh)\.json$/i.test(rel) ||
    rel === "assets/mandarin/words.json" ||
    rel === "assets/vocabulary-extended.json" ||
    rel === "assets/vendor/emoji/noto-color-emoji.woff2" ||
    /^assets\/audio\//i.test(rel) ||
    /^assets\/books\/(?:art|pooh)\//i.test(rel) ||
    /^assets\/vendor\/ocr\/(?:core|lang)\//i.test(rel) ||
    /^play\/hanzi\/\d+\.json$/i.test(rel)
  );
}

function detectOcrCoreFile() {
  try {
    if (
      typeof WebAssembly !== "undefined" &&
      typeof WebAssembly.validate === "function"
    ) {
      const relaxedSimd = WebAssembly.validate(
        new Uint8Array([
          0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10,
          15, 1, 13, 0, 65, 1, 253, 15, 65, 2, 253, 15, 253, 128, 2, 11,
        ]),
      );
      if (relaxedSimd)
        return "./assets/vendor/ocr/core/tesseract-core-relaxedsimd-lstm.wasm.js";
      const simd = WebAssembly.validate(
        new Uint8Array([
          0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10,
          10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11,
        ]),
      );
      if (simd)
        return "./assets/vendor/ocr/core/tesseract-core-simd-lstm.wasm.js";
    }
  } catch {}
  return "./assets/vendor/ocr/core/tesseract-core-lstm.wasm.js";
}

async function getBookImageUrls() {
  try {
    const appCache = await caches.open(CACHE);
    const cached = await appCache.match(toAbs("./assets/books/images.json"));
    const response = cached || (await fetch("./assets/books/images.json"));
    if (response && response.ok) {
      const paths = await response.json();
      if (Array.isArray(paths))
        return paths.map((p) => "./assets/books/" + p);
    }
  } catch {}
  return [];
}

async function getDataPacks() {
  const books = await getBookImageUrls();
  const ocrCore = detectOcrCoreFile();
  return [
    { key: "audio", urls: WORD_AUDIO, batchSize: 2 },
    { key: "books", urls: books, batchSize: 16 },
    { key: "hanzi", urls: HANZI_PACKS, batchSize: 12 },
    { key: "font", urls: [EMOJI_FONT], batchSize: 1 },
    { key: "mandarin", urls: [MANDARIN_WORDS], batchSize: 1 },
    { key: "ocr", urls: [ocrCore, ...OCR_LANGS], batchSize: 2 },
    { key: "dictionary", urls: DICTIONARY_PAIRS, batchSize: 2 },
    { key: "vocab", urls: [EXTENDED_VOCAB], batchSize: 1 },
  ];
}

async function cacheOne(cache, url, { bypassHttpCache = false } = {}) {
  const abs = toAbs(url);
  const req = bypassHttpCache
    ? new Request(abs, { cache: "no-cache" })
    : new Request(abs);
  const response = await fetch(req);
  if (!response || response.status !== 200 || response.type !== "basic")
    return false;
  const clean = response.redirected
    ? new Response(await response.arrayBuffer(), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      })
    : response;
  await cache.put(abs, clean);
  return true;
}

async function cacheBatch(
  cache,
  urls,
  batchSize = 28,
  { bypassHttpCache = false, existingSet = null, abortOnZeroSlice = false } = {},
) {
  const todo = existingSet
    ? urls.filter((url) => !existingSet.has(toAbs(url)))
    : urls;
  const succeeded = new Set();
  let okCount = 0;
  let failCount = 0;
  let aborted = false;
  for (let i = 0; i < todo.length; i += batchSize) {
    if (
      abortOnZeroSlice &&
      typeof self.navigator !== "undefined" &&
      self.navigator.onLine === false
    ) {
      aborted = true;
      break;
    }
    const slice = todo.slice(i, i + batchSize);
    let sliceOk = 0;
    await Promise.allSettled(
      slice.map(async (url) => {
        const ok = await cacheOne(cache, url, { bypassHttpCache });
        if (ok) {
          sliceOk++;
          okCount++;
          const abs = toAbs(url);
          succeeded.add(abs);
          if (existingSet) existingSet.add(abs);
        } else {
          failCount++;
        }
      }),
    );
    if (abortOnZeroSlice && slice.length > 0 && sliceOk === 0) {
      aborted = true;
      break;
    }
  }
  return { okCount, failCount, aborted, succeeded };
}

let warmPromise = null;
let warming = false;
let warmRetryRequested = false;

async function getOfflineStatus() {
  const [appCache, dataCache, packs] = await Promise.all([
    caches.open(CACHE),
    caches.open(DATA_CACHE),
    getDataPacks(),
  ]);
  const [appKeys, dataKeys] = await Promise.all([
    appCache.keys(),
    dataCache.keys(),
  ]);
  const appSet = new Set(appKeys.map((r) => r.url));
  const dataSet = new Set(dataKeys.map((r) => r.url));
  const cachedCore = CORE.filter((u) => appSet.has(toAbs(u))).length;
  const unlockReady =
    appSet.has(toAbs("./index.html")) &&
    appSet.has(toAbs("./assets/app.js")) &&
    appSet.has(toAbs("./assets/style.css"));
  const appReady = unlockReady && cachedCore >= CORE.length;
  const packSummary = {};
  let cachedData = 0;
  let totalData = 0;
  for (const pack of packs) {
    const total = pack.urls.length;
    const cached = pack.urls.filter((u) => dataSet.has(toAbs(u))).length;
    packSummary[pack.key] = { cached, total };
    cachedData += cached;
    totalData += total;
  }
  return {
    type: "OFFLINE_STATUS",
    cacheVersion: CACHE,
    unlockReady,
    appReady,
    cachedCore,
    totalCore: CORE.length,
    cachedData,
    totalData,
    warming,
    packs: packSummary,
  };
}

async function broadcastStatus() {
  try {
    const clients = await self.clients.matchAll({ type: "window" });
    if (!clients.length) return;
    const status = await getOfflineStatus();
    for (const client of clients) client.postMessage(status);
  } catch {}
}

function warmOfflineData({ notify = false } = {}) {
  if (warmPromise) {
    warmRetryRequested = true;
    return warmPromise;
  }
  warming = true;
  warmRetryRequested = false;
  warmPromise = (async () => {
    try {
      const [appCache, dataCache] = await Promise.all([
        caches.open(CACHE),
        caches.open(DATA_CACHE),
      ]);
      for (let pass = 0; pass < 3; pass++) {
        warmRetryRequested = false;
        const [appKeys, dataKeys, packs] = await Promise.all([
          appCache.keys(),
          dataCache.keys(),
          getDataPacks(),
        ]);
        const appSet = new Set(appKeys.map((r) => r.url));
        const existingSet = new Set(dataKeys.map((r) => r.url));
        if (notify) await broadcastStatus();

        // Repair any core app-shell files missed on a flaky initial install.
        const missingCore = CORE.filter((u) => !appSet.has(toAbs(u)));
        let aborted = false;
        if (missingCore.length) {
          const coreRes = await cacheBatch(appCache, missingCore, 28, {
            bypassHttpCache: true,
            existingSet: appSet,
            abortOnZeroSlice: true,
          });
          if (notify) await broadcastStatus();
          if (coreRes.aborted) aborted = true;
        }

        if (!aborted) {
          for (const pack of packs) {
            if (!pack.urls.length) continue;
            const missing = pack.urls.filter((u) => !existingSet.has(toAbs(u)));
            if (!missing.length) continue;
            const res = await cacheBatch(dataCache, missing, pack.batchSize, {
              existingSet,
              abortOnZeroSlice: true,
            });
            if (notify) await broadcastStatus();
            if (res.aborted) {
              aborted = true;
              break;
            }
          }
        }

        const stillOffline =
          typeof self.navigator !== "undefined" &&
          self.navigator.onLine === false;
        if (!warmRetryRequested || stillOffline) break;
      }
    } catch {
      /* Offline or interrupted; safe to resume later. */
    } finally {
      warming = false;
      warmRetryRequested = false;
      warmPromise = null;
      await broadcastStatus();
    }
  })();
  return warmPromise;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const unlockRes = await cacheBatch(cache, UNLOCK_SHELL, 12, {
        bypassHttpCache: true,
      });
      for (const critical of [
        "./index.html",
        "./assets/app.js",
        "./assets/style.css",
      ]) {
        if (!unlockRes.succeeded.has(toAbs(critical))) {
          throw new Error("Critical offline shell failed to cache: " + critical);
        }
      }
      await cacheBatch(cache, CORE.slice(UNLOCK_SHELL.length), 28, {
        bypassHttpCache: true,
      });
      // One quick retry pass for any transient blip during install.
      const existing = new Set((await cache.keys()).map((r) => r.url));
      const missing = CORE.filter((u) => !existing.has(toAbs(u)));
      if (missing.length) {
        await cacheBatch(cache, missing, 28, {
          bypassHttpCache: true,
          existingSet: existing,
        });
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("baby-apps-") &&
                key !== CACHE &&
                key !== DATA_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "WARM_OFFLINE_DATA") {
    event.waitUntil(warmOfflineData({ notify: true }));
    return;
  }
  if (data.type === "GET_OFFLINE_STATUS") {
    event.waitUntil(
      getOfflineStatus().then((status) => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage(status);
        } else if (event.source) {
          event.source.postMessage(status);
        }
      }),
    );
  }
});

async function matchFromCaches(request, url, isNavigate) {
  const [appCache, dataCache] = await Promise.all([
    caches.open(CACHE),
    caches.open(DATA_CACHE),
  ]);
  if (url.pathname === ROOT_PATH) {
    const rootHtml =
      (await appCache.match(toAbs("./index.html"))) ||
      (await appCache.match(toAbs("./")));
    if (rootHtml) return rootHtml;
  }
  const direct =
    (await appCache.match(request, { ignoreSearch: true })) ||
    (await dataCache.match(request, { ignoreSearch: true }));
  if (direct) return direct;

  if (url.pathname.endsWith("/")) {
    const indexMatch = await appCache.match(
      new URL(url.pathname + "index.html", url.origin).href,
      { ignoreSearch: true },
    );
    if (indexMatch) return indexMatch;
  } else if (isNavigate) {
    const lastSegment = url.pathname.split("/").pop() || "";
    if (!lastSegment.includes(".")) {
      const dirIndexMatch = await appCache.match(
        new URL(url.pathname + "/index.html", url.origin).href,
        { ignoreSearch: true },
      );
      if (dirIndexMatch) {
        return Response.redirect(
          url.origin + url.pathname + "/" + url.search,
          302,
        );
      }
    }
  }
  return null;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (request.cache === "only-if-cached" && request.mode !== "same-origin")
    return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(ROOT_PATH)) return;
  if (url.pathname === SW_PATH) return;

  const isNavigate = request.mode === "navigate";
  const isStaticAsset =
    url.pathname.endsWith("/") ||
    /\.(?:js|css|html|gz|json|webp|svg|woff2|wasm|webmanifest|png|md|txt|mp3|ogg|opus|m4a|wav)$/i.test(
      url.pathname,
    );
  if (!isNavigate && !isStaticAsset) return;

  const isAppJs = url.pathname === ROOT_PATH + "assets/app.js";

  event.respondWith(
    (async () => {
      const cached = await matchFromCaches(request, url, isNavigate);
      if (isAppJs) {
        const online =
          typeof self.navigator === "undefined" ||
          self.navigator.onLine !== false;
        if (online || !cached) {
          const ctrl =
            cached && typeof AbortController === "function"
              ? new AbortController()
              : null;
          const timer = ctrl
            ? setTimeout(() => {
                try {
                  ctrl.abort();
                } catch {}
              }, 2000)
            : null;
          try {
            const req = new Request(request, {
              cache: "no-cache",
              ...(ctrl ? { signal: ctrl.signal } : {}),
            });
            const response = await fetch(req);
            if (timer) clearTimeout(timer);
            if (
              response &&
              response.status === 200 &&
              response.type === "basic" &&
              !response.redirected
            ) {
              const storeKey = url.origin + url.pathname;
              const copy = response.clone();
              event.waitUntil(
                caches
                  .open(CACHE)
                  .then((cache) => cache.put(storeKey, copy))
                  .catch(() => {}),
              );
              return response;
            }
            if (cached) return cached;
            return response;
          } catch (err) {
            if (timer) clearTimeout(timer);
            if (cached) return cached;
            throw err;
          }
        }
        return cached;
      }
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (
          response &&
          response.status === 200 &&
          response.type === "basic" &&
          !response.redirected
        ) {
          const targetCacheName = isDataPathname(url.pathname)
            ? DATA_CACHE
            : CACHE;
          const storeKey = url.origin + url.pathname;
          const copy = response.clone();
          event.waitUntil(
            caches
              .open(targetCacheName)
              .then((cache) => cache.put(storeKey, copy))
              .catch(() => {}),
          );
        }
        return response;
      } catch (err) {
        if (isNavigate) {
          const appCache = await caches.open(CACHE);
          const homeHref = toAbs("./index.html");
          const homePath = new URL(homeHref).pathname;
          const fallback =
            (await appCache.match(homeHref)) ||
            (await appCache.match(toAbs("./")));
          if (fallback) {
            if (url.pathname !== ROOT_PATH && url.pathname !== homePath) {
              return Response.redirect(homeHref, 302);
            }
            return fallback;
          }
        }
        throw err;
      }
    })(),
  );
});
