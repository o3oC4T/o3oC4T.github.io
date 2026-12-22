import * as T from './three.js';
import { buildDock, pitch, rackZ, slotZ } from './dock-model.js';
import { clamp, ease, dockPose } from './dock-motion.js';

const mix = (a, b, t) => a + (b - a) * t;
const motionIn = 1830,
  motionOut = 1220;

export function createProjectBox(box, controls, images) {
  const state = controls.getState();
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  box.prepend(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  const { deck, chips, knob, updateDisplay, movingShadow } = buildDock(scene, state.cards, images);
  const buttons = controls.getButtons();
  const ray = new T.Raycaster(),
    mouse = new T.Vector2(),
    point = new T.Vector3();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const raised = chips.map(() => 0);
  let frame,
    lastTime,
    width = 0,
    height = 0,
    about = 0,
    ready = false,
    disposed = false;
  let journey = null,
    down = null,
    oldAbout = false;

  function request() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    // Bound fill rate even on high-density phones and external displays.
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3300000 / (width * height))));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    request();
  }

  function pick(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.set(
      ((event.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((event.clientY - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(chips, true)[0];
    if (hit) return chips.indexOf(hit.object.parent);
    // Expand touch targets through the gaps without making the reader clickable.
    if (event.pointerType === 'touch') {
      let nearest = -1,
        distance = Infinity;
      chips.forEach((chip, i) => {
        point.setFromMatrixPosition(chip.matrixWorld).project(camera);
        const dx = ((mouse.x - point.x) * rect.width) / 2,
          dy = ((mouse.y - point.y) * rect.height) / 2;
        const d = Math.hypot(dx, dy * 0.7);
        if (d < distance && d < Math.max(24, width * 0.065)) {
          distance = d;
          nearest = i;
        }
      });
      return nearest;
    }
    return -1;
  }

  function interactive() {
    return state.canStart && !state.about && !state.paused && !journey;
  }
  function hover(index) {
    if (state.hovered !== index) state.onHover(index);
  }
  function pointerMove(event) {
    if (!interactive() || event.pointerType === 'touch') return;
    const i = pick(event);
    tilt.tx = mouse.x;
    tilt.ty = mouse.y;
    hover(i < 0 ? null : i);
    request();
  }
  function leave() {
    tilt.tx = tilt.ty = 0;
    if (!journey) hover(null);
    request();
  }
  function start(event) {
    if (!event.isPrimary) {
      down = null;
      return;
    }
    if (!interactive() || event.button !== 0) return;
    const index = pick(event);
    down = index < 0 ? null : { index, id: event.pointerId, x: event.clientX, y: event.clientY };
  }
  function release(event) {
    const begin = down;
    down = null;
    if (
      !begin ||
      event.pointerId !== begin.id ||
      Math.hypot(event.clientX - begin.x, event.clientY - begin.y) > 14
    )
      return;
    select(begin.index);
  }
  function select(index, trigger) {
    if (!interactive() || !chips[index]) return;
    if (state.mobileSelected !== null) controls.onPick(index);
    journey = {
      index,
      trigger: trigger || buttons[index],
      progress: 0,
      phase: 'insert',
      start: raised[index],
    };
    box.dataset.flight = 'true';
    box.dataset.chip = state.cards[index].id;
    hover(null);
    request();
  }

  function animateChip(index, pose) {
    const chip = chips[index],
      x = (index - 2.5) * pitch;
    const { lift, traverse, arc, insert, latch, forward, side } = pose;
    // Come forward away from adjacent chips before crossing the bank.
    chip.position.set(
      x * (1 - side),
      2.65 +
        0.42 * journey.start * (1 - lift) +
        1.04 * lift +
        0.43 * arc -
        0.55 * traverse -
        1.065 * insert -
        0.024 * latch,
      mix(rackZ - 0.16, slotZ, forward),
    );
    chip.rotation.set(-0.17 * (1 - traverse), (0.36 - x * 0.056) * arc, -0.06 * x * arc);
    chip.userData.foil.value = mix(journey.start, 1, lift);
    movingShadow.position.x = chip.position.x;
    movingShadow.position.z = chip.position.z;
    movingShadow.material.opacity = 0.35 - 0.17 * arc + 0.2 * insert;
  }

  function frameCamera(pose, compact) {
    const { zoom, enter } = pose;
    const focus = 1 - enter;
    const aspect = camera.aspect;
    const span = Math.max(compact ? 7.8 : 8.7, (compact ? 12.1 : 14.25) / aspect);
    const size = mix(mix(span, Math.max(5.95, 7.3 / aspect), zoom), 0.93, enter);
    camera.fov = (2 * Math.atan(size / 40) * 180) / Math.PI;
    camera.updateProjectionMatrix();
    const angle = mix((compact ? 0.52 : 0.47) + tilt.y * 0.044, 0.31, zoom) * focus;
    const y = mix(mix(1.84, 1.82, zoom), 0.74, enter);
    const z = mix(0, 1.8, zoom);
    camera.position.set(0, y + Math.sin(angle) * 20, z + Math.cos(angle) * 20);
    camera.lookAt(0, y, z);
    deck.rotation.y = mix((compact ? -0.105 : -0.235) + tilt.x * 0.135, -0.1, zoom) * focus;
    deck.scale.setScalar(1 - 0.35 * about);
    deck.position.set((compact ? 0 : span * aspect * 0.182) * about, 0.62 * about, 0);
    canvas.style.opacity = String((1 - ease((enter - 0.45) / 0.55)) * (1 - (width < 950 ? 0.85 : 0) * about));
  }

  function draw(now) {
    frame = 0;
    if (disposed || document.hidden || !width || !height) return;
    if (state.paused) {
      lastTime = null;
      return;
    }
    const dt = lastTime == null ? 16 : Math.min(85, now - lastTime);
    lastTime = now;
    const compact = state.mobileSelected !== null;
    const instant = reduced.matches;
    let running = false;
    function approach(from, to, speed) {
      if (instant || Math.abs(to - from) < 0.001) return to;
      running = true;
      return mix(from, to, 1 - Math.exp(-dt / speed));
    }
    if (state.about !== oldAbout) {
      oldAbout = state.about;
      state.onAboutSettled(oldAbout);
      leave();
    }
    about = approach(about, state.about ? 1 : 0, 112);
    tilt.x = approach(tilt.x, journey || instant ? 0 : tilt.tx, 125);
    tilt.y = approach(tilt.y, journey || instant ? 0 : tilt.ty, 125);
    if (journey) {
      if (journey.phase === 'mounted') journey.phase = 'eject';
      const direction = journey.phase === 'insert' ? 1 : -1;
      journey.progress = instant
        ? direction === 1
          ? 1
          : 0
        : clamp(journey.progress + (direction * dt) / (direction === 1 ? motionIn : motionOut));
      if (direction < 0 && journey.progress === 0) {
        journey = null;
        delete box.dataset.flight;
        delete box.dataset.chip;
        delete box.dataset.dockPhase;
      }
    }
    const index = journey?.index ?? (state.about ? null : (state.mobileSelected ?? state.hovered));
    const p = journey?.progress || 0;
    const pose = dockPose(p);
    movingShadow.visible = !!journey;
    chips.forEach((chip, i) => {
      if (journey && index === i) {
        animateChip(i, pose);
        return;
      }
      raised[i] = approach(raised[i], index === i ? 1 : 0, 85);
      chip.userData.foil.value = raised[i];
      chip.position.set((i - 2.5) * pitch, 2.65 + raised[i] * 0.42, rackZ - 0.16);
      chip.rotation.set(-0.17, 0, 0);
    });
    updateDisplay(index, pose.step);
    knob.rotation.y = (index ?? 0) * 0.24;
    frameCamera(pose, compact);
    renderer.render(scene, camera);
    if (!journey && !state.about) {
      chips.forEach((chip, i) => {
        point.setFromMatrixPosition(chip.matrixWorld).project(camera);
        buttons[i].style.setProperty('--card-x', `${((1 + point.x) * width) / 2 + canvas.offsetLeft}px`);
        buttons[i].style.setProperty('--card-y', `${((1 - point.y) * height) / 2 + canvas.offsetTop}px`);
      });
    }
    if (!ready) {
      ready = true;
      state.onReady();
    }
    if (journey) {
      box.dataset.dockPhase =
        journey.phase === 'eject'
          ? 'eject'
          : p < 0.25
            ? 'lift'
            : p < 0.53
              ? 'align'
              : p < 0.68
                ? 'insert'
                : 'read';
      if (p >= 1) {
        journey.phase = 'mounted';
        state.onOpen(journey.index, journey.trigger);
        return;
      }
      running = true;
    }
    if (running) request();
    else lastTime = null;
  }

  const events = new AbortController();
  const opts = { signal: events.signal };
  canvas.addEventListener('pointermove', pointerMove, opts);
  canvas.addEventListener('pointerleave', leave, opts);
  canvas.addEventListener('pointerdown', start, opts);
  canvas.addEventListener('pointerup', release, opts);
  canvas.addEventListener(
    'pointercancel',
    () => {
      down = null;
      leave();
    },
    opts,
  );
  reduced.addEventListener('change', request, opts);
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = null;
      } else request();
    },
    opts,
  );
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.registerSelect(select);
  controls.registerRefresh(request);
  resize();
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    events.abort();
    observer.disconnect();
    const materials = new Set();
    scene.traverse((obj) => {
      obj.geometry?.dispose();
      if (obj.material) materials.add(obj.material);
    });
    for (const mat of materials) {
      mat.map?.dispose();
      mat.uniforms?.foil?.value.dispose();
      mat.dispose();
    }
    renderer.dispose();
    canvas.remove();
    delete box.dataset.flight;
  };
}
