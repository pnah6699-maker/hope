// Site engine. Lessons register themselves with addLesson(); see README.md for the format.
const lessons = [];
const addLesson = lesson => lessons.push(lesson);

const $ = id => document.getElementById(id);
const el = (tag, className, html) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html != null) node.innerHTML = html;
  return node;
};
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Maths ----------
function maths(tex, displayMode = true) {
  const node = el(displayMode ? 'div' : 'span', 'maths');
  if (window.katex) katex.render(tex, node, { displayMode, throwOnError: false });
  else node.textContent = tex; // KaTeX did not load (offline): show the source
  return node;
}

// Turns $...$ inside lesson text into inline maths.
function prose(html, className) {
  const node = el('p', className);
  html.split(/\$([^$]+)\$/).forEach((part, i) => {
    if (i % 2) node.append(maths(part, false));
    else node.insertAdjacentHTML('beforeend', part);
  });
  return node;
}

// ---------- Moving pictures ----------
// spec: { caption, controls, start, animate, smooth, turn, draw }
// A control is a slider {id,label,min,max,step,value,unit} or a choice {id,label,value,options:[{value,label}]}.
// draw(ctx, w, h, values, seconds, colours, target) may return a line of text to show as a live readout.
// With turn: true (or {yaw, pitch}) the picture is 3-D: the reader can drag it, and draw gets the view as its
// eighth argument, to hand to space().
// With smooth: true, `values` glides to a new setting while `target` holds the setting itself.
let liveFigures = [];
let figureCount = 0;

function makeFigure(spec) {
  const fig = el('figure');
  const canvas = el('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', spec.caption);
  const controls = el('div', 'controls');
  const caption = el('figcaption');
  const readout = el('strong');
  const note = el('span');
  const slider = !spec.turn && (spec.controls || []).find(c => !c.options); // what dragging inside a flat picture moves
  note.textContent = spec.caption + (spec.turn ? ' Drag the picture sideways to turn it.' : slider ? ' You can also drag inside the picture.' : '');
  caption.append(readout, note);
  fig.append(canvas, controls, caption);

  // Enlarge: the figure fills the window until it is closed again.
  const enlarge = el('button', 'enlarge', 'Enlarge');
  enlarge.type = 'button';
  const setBig = big => {
    fig.classList.toggle('big', big);
    document.body.classList.toggle('locked', big);
    enlarge.textContent = big ? 'Close' : 'Enlarge';
  };
  enlarge.addEventListener('click', () => setBig(!fig.classList.contains('big')));
  fig.addEventListener('keydown', e => { if (e.key === 'Escape' && fig.classList.contains('big')) { setBig(false); enlarge.focus(); } });
  fig.append(enlarge);

  const values = { ...spec.start }; // what the controls say
  let shown = { ...values };        // what is drawn
  const prefix = 'fig' + ++figureCount;
  let seconds = 0, last = 0, frame = 0, visible = false;
  let playing = !!spec.animate && !reducedMotion.matches;
  const view = spec.turn && { yaw: 0.5, pitch: 0.4, ...spec.turn };
  let swing = view && !reducedMotion.matches ? 1 : 0;

  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    const ratio = devicePixelRatio || 1;
    const pw = Math.round(w * ratio), ph = Math.round(h * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = '16px ' + getComputedStyle(document.body).fontFamily;
    readout.textContent = spec.draw(ctx, w, h, shown, seconds, colours(), values, view) || '';
  }
  function tick(now) {
    frame = 0;
    if (!visible) return;
    const dt = Math.min(Math.max(now - last, 0) / 1000, 0.1);
    last = now;
    if (playing) seconds += dt;
    let gliding = glide(dt);
    if (swing > 0) { // the first time a 3-D picture is seen it swings a little, to show that it can be turned
      const before = Math.sin((1 - swing) * 2 * Math.PI);
      swing = Math.max(0, swing - dt / 2.4);
      view.yaw += 0.22 * (Math.sin((1 - swing) * 2 * Math.PI) - before);
      gliding = true;
    }
    draw();
    if (playing || gliding) frame = requestAnimationFrame(tick);
  }
  function run() {
    if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
  }
  // Moves the drawn values part of the way to their settings; true while there is still some way to go.
  function glide(dt) {
    let gliding = false;
    for (const id in values) {
      const gap = values[id] - shown[id];
      if (Math.abs(gap) <= 0.002 * Math.max(1, Math.abs(values[id]))) shown[id] = values[id];
      else { shown[id] += gap * (1 - Math.exp(-6 * dt)); gliding = true; }
    }
    return gliding;
  }
  function changed() {
    if (spec.smooth && visible && !reducedMotion.matches) return run();
    shown = { ...values };
    draw();
  }
  if (view) {
    const turnBy = (sideways, up) => {
      swing = 0;
      view.yaw += sideways;
      view.pitch = Math.min(1.4, Math.max(0.05, view.pitch + up));
      if (!frame) draw();
    };
    let from = null;
    canvas.className = 'turn';
    canvas.tabIndex = 0;
    canvas.addEventListener('pointerdown', e => { from = e; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!from) return;
      turnBy((e.clientX - from.clientX) * 0.01, (e.clientY - from.clientY) * 0.01);
      from = e;
    });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { from = null; });
    canvas.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (step) { e.preventDefault(); turnBy(...step); }
    });
  }
  // Dragging sideways in a flat picture moves its slider. With grab: [from, to] (shares of the width that
  // stand for the lowest and highest value) the value follows the pointer exactly.
  const inputs = {};
  if (slider) {
    const { id, min, max, step } = slider;
    let from = null;
    const put = value => {
      const input = inputs[id], fixed = Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step));
      if (+input.value === +fixed.toFixed(6)) return;
      input.value = fixed;
      input.dispatchEvent(new Event('input'));
    };
    const follow = e => {
      const box = canvas.getBoundingClientRect(), share = (e.clientX - box.left) / box.width;
      if (spec.grab) put(min + ((share - spec.grab[0]) / (spec.grab[1] - spec.grab[0])) * (max - min));
      else put(from.value + (share - from.share) * (max - min));
    };
    canvas.className = 'slide';
    canvas.addEventListener('pointerdown', e => {
      const box = canvas.getBoundingClientRect();
      from = { share: (e.clientX - box.left) / box.width, value: values[id] };
      canvas.setPointerCapture(e.pointerId);
      if (spec.grab) follow(e);
    });
    canvas.addEventListener('pointermove', e => { if (from) follow(e); });
    for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { from = null; });
  }
  fig.setValues = next => { Object.assign(values, next); changed(); };

  for (const c of spec.controls || []) {
    values[c.id] = shown[c.id] = c.value;
    if (c.options) {
      const group = el('div', 'choices');
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', c.label);
      for (const option of c.options) {
        const button = el('button', '', option.label);
        button.type = 'button';
        button.setAttribute('aria-pressed', option.value === c.value);
        button.addEventListener('click', () => {
          for (const b of group.children) b.setAttribute('aria-pressed', b === button);
          fig.setValues({ [c.id]: option.value });
        });
        group.append(button);
      }
      controls.append(group);
      continue;
    }
    const label = el('label');
    const out = el('output');
    const input = inputs[c.id] = el('input');
    const show = () => { out.textContent = values[c.id] + (c.unit ? (c.unit === '°' ? '' : ' ') + c.unit : ''); };
    Object.assign(input, { type: 'range', id: prefix + '-' + c.id, min: c.min, max: c.max, step: c.step, value: c.value });
    input.addEventListener('input', () => { values[c.id] = +input.value; show(); changed(); });
    label.append(c.label, out, input);
    show();
    controls.append(label);
  }
  if (spec.animate) {
    const button = el('button');
    button.type = 'button';
    const show = () => { button.textContent = playing ? 'Pause' : 'Play'; };
    button.addEventListener('click', () => { playing = !playing; show(); run(); });
    show();
    controls.append(button);
  }

  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
  sight.observe(canvas);

  liveFigures.push({ fig, draw, stop() { playing = false; resize.disconnect(); sight.disconnect(); } });
  return fig;
}

// Drawing helper for lessons: a straight arrow whose tip is at (x2, y2).
function arrow(ctx, x1, y1, x2, y2, colour, width) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  if (!length) return;
  const head = Math.min(width * 3, length), ux = (x2 - x1) / length, uy = (y2 - y1) / length;
  const bx = x2 - ux * head, by = y2 - uy * head, side = head * 0.55;
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(bx - uy * side, by + ux * side);
  ctx.lineTo(bx + uy * side, by - ux * side);
  ctx.fill();
}

// Drawing helper for pictures that remember something from one moment to the next. Call it once per picture;
// the function it returns gives the time since the last drawing, and whether the lesson was opened again.
function stopwatch() {
  let last = 0;
  return seconds => {
    const step = { dt: Math.min(Math.max(seconds - last, 0), 0.1), again: seconds < last };
    last = seconds;
    return step;
  };
}

// Drawing helper for 3-D pictures: x to the right, y away from the reader, z up.
// Everything is collected first; render() then paints it from back to front. To get that order right from
// every angle, each flat face cuts the scene in two: what lies behind it is painted first, then the face,
// then what lies in front of it. Lines and faces that cross another face are split there.
const rockColour = '#cdb98f', oilColour = '#3f9b60';
let ballShade = null;
function space(ctx, view, cx, cy, scale) {
  const cosY = Math.cos(view.yaw), sinY = Math.sin(view.yaw), cosP = Math.cos(view.pitch), sinP = Math.sin(view.pitch);
  const far = 2200 / scale; // distance from the eye to the middle of the scene
  const eye = [-far * sinY * cosP, -far * cosY * cosP, far * sinP];
  const items = [], labels = [], extent = [];
  const at = ([x, y, z]) => {
    const across = x * cosY - y * sinY, back = x * sinY + y * cosY;
    const near = 1 / (1 + (back * cosP - z * sinP) / far);
    return { x: cx + across * scale * near, y: cy - (z * cosP + back * sinP) * scale * near, near };
  };
  const mix = (a, b, f) => a.map((n, i) => n + (b[i] - n) * f);
  const middle = points => points[0].map((_, i) => points.reduce((sum, p) => sum + p[i], 0) / points.length);
  const away = p => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]);

  if (!ballShade) {
    ballShade = el('canvas');
    ballShade.width = ballShade.height = 64;
    const c = ballShade.getContext('2d'), g = c.createRadialGradient(24, 20, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.65)');
    g.addColorStop(0.35, 'rgba(255,255,255,.05)');
    g.addColorStop(1, 'rgba(0,0,0,.5)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(32, 32, 32, 0, 2 * Math.PI);
    c.fill();
  }
  const trace = (points, close) => {
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (close) ctx.closePath();
  };
  // The outline of a solid shape on the screen (convex hull of its corners).
  const hull = corners => {
    const points = corners.map(at).sort((a, b) => a.x - b.x || a.y - b.y);
    const half = list => {
      const out = [];
      for (const p of list) {
        while (out.length > 1) {
          const [a, b] = out.slice(-2);
          if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) > 0) break;
          out.pop();
        }
        out.push(p);
      }
      return out.slice(0, -1);
    };
    return [...half(points), ...half(points.slice().reverse())];
  };

  // Three kinds of item: face (points), line (a, b) and spot (p).
  const paintFace = (points, open, fill, { alpha = 1, edge, width = 1.5, shade = 0, mark }) => {
    const q = points.map(at);
    ctx.beginPath();
    trace(q, true);
    ctx.globalAlpha = alpha;
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (fill && shade) { ctx.fillStyle = `rgba(0,0,0,${shade})`; ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = width;
      ctx.beginPath();
      q.forEach((p, i) => { if (!open[i]) trace([p, q[(i + 1) % q.length]]); });
      ctx.stroke();
    }
    if (mark) {
      ctx.strokeStyle = mark.colour;
      ctx.lineWidth = mark.width;
      ctx.beginPath(); trace(mark.points.map(at)); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  };
  const addFace = (points, open, fill, options) => {
    const [a, b, c] = points, u = b.map((n, i) => n - a[i]), v = c.map((n, i) => n - a[i]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const size = Math.hypot(...normal);
    if (size < 1e-12) return null;
    const n = normal.map(k => k / size), d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
    const face = { points, open, fill, options, side: p => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - d };
    face.paint = () => paintFace(points, open, fill, options);
    return face;
  };
  const addLine = (a, b, paint) => ({ a, b, key: away(mix(a, b, 0.5)), cut: paint, paint: () => paint(a, b) });

  const tiny = 1e-6 * far;
  const sign = n => (n > tiny ? 1 : n < -tiny ? -1 : 0);
  const crosses = (face, points) => {
    const signs = points.map(p => sign(face.side(p)));
    return signs.includes(1) && signs.includes(-1);
  };
  // Puts one item behind (-1), on (0) or in front (1) of a face; splits it if it crosses.
  const sort = (item, face, put) => {
    if (item.p) return put(sign(face.side(item.p)) || sign(face.side(eye)), item);
    if (item.points) {
      const { points, open } = item;
      if (!crosses(face, points)) return put(points.map(p => sign(face.side(p))).find(k => k) || 0, item);
      for (const keep of [1, -1]) {
        const part = [], gaps = [];
        points.forEach((p, i) => {
          const q = points[(i + 1) % points.length], a = face.side(p) * keep, b = face.side(q) * keep;
          if (a >= 0) { part.push(p); gaps.push(open[i]); }
          if ((a > 0 && b < 0) || (a < 0 && b > 0)) { part.push(mix(p, q, a / (a - b))); gaps.push(a > 0 ? true : open[i]); }
        });
        const piece = part.length > 2 && addFace(part, gaps, item.fill, item.options);
        if (piece) put(keep, piece);
      }
      return;
    }
    const a = face.side(item.a), b = face.side(item.b);
    if (!crosses(face, [item.a, item.b])) return put(sign(a) || sign(b), item);
    const m = mix(item.a, item.b, a / (a - b));
    put(sign(a), addLine(item.a, m, item.cut));
    put(sign(b), addLine(m, item.b, item.cut));
  };
  const paint = list => {
    const faces = list.filter(i => i.points);
    if (!faces.length) return list.sort((a, b) => b.key - a.key).forEach(i => i.paint());
    let best, fewest = Infinity;
    for (const face of faces) {
      const cuts = faces.filter(other => other !== face && crosses(face, other.points)).length;
      if (cuts < fewest) { best = face; fewest = cuts; }
      if (!cuts) break;
    }
    const sides = { '-1': [], 0: [], 1: [] };
    for (const item of list) item === best ? sides[0].push(item) : sort(item, best, (k, piece) => sides[k].push(piece));
    const front = best.side(eye) > 0 ? 1 : -1;
    paint(sides[-front]);
    sides[0].forEach(i => i.paint());
    paint(sides[front]);
  };

  const s = {
    at,
    // Which way the sides nearest to the reader face: -1 or 1 along x and along y. Good places for labels.
    front: { x: sinY > 0 ? -1 : 1, y: cosY > 0 ? -1 : 1 },
    // Corners that must stay inside the picture, besides faces and tubes.
    keep(...points) { extent.push(...points); },
    // inside: corners of a solid shape; nothing of the ball is drawn outside it, as if the shape were cut out.
    ball(p, radius, colour, alpha = 1, inside) {
      items.push({ p, key: Math.sqrt(Math.max(0, away(p) ** 2 - radius ** 2)), paint() {
        const q = at(p), r = radius * scale * q.near;
        ctx.save();
        if (inside) { ctx.beginPath(); trace(hull(inside), true); ctx.clip(); }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(q.x, q.y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.drawImage(ballShade, q.x - r, q.y - r, 2 * r, 2 * r);
        ctx.restore();
      } });
    },
    // options: alpha, edge (line colour), width, shade (0 to 1, darker), mark (a line drawn on the face),
    // under (a floor: in a surface picture it is painted before everything else)
    face(points, fill, options = {}) {
      const face = addFace(points, points.map(() => false), fill, options);
      extent.push(...points);
      if (face) items.push(face);
    },
    box([x0, y0, z0], [x1, y1, z1], fill, options = {}) {
      const side = (shade, ...points) => s.face(points, fill, { shade, ...options });
      side(0.3, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
      side(0, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
      side(0.12, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
      side(0.12, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
      side(0.24, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
      side(0.24, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
    },
    // An upright glass tube from z0 to z1, filled with a colour up to `level`.
    tube(x, y, z0, z1, radius, { level = z0, fill, edge, width = 1.5 }) {
      const around = Array.from({ length: 25 }, (_, i) => [radius * Math.cos((i * Math.PI) / 12), radius * Math.sin((i * Math.PI) / 12)]);
      const ring = z => around.map(([a, b]) => at([x + a, y + b, z]));
      const ends = list => [list.reduce((a, b) => (b.x < a.x ? b : a)), list.reduce((a, b) => (b.x > a.x ? b : a))];
      extent.push([x - radius, y - radius, z0], [x + radius, y + radius, z0], [x - radius, y - radius, z1], [x + radius, y + radius, z1]);
      items.push({ p: [x, y, (z0 + z1) / 2], key: away([x, y, z0]), paint() {
        const low = ring(z0), high = ring(z1), [lowL, lowR] = ends(low), [highL, highR] = ends(high);
        const stroke = parts => {
          if (!edge) return;
          ctx.strokeStyle = edge;
          ctx.lineWidth = width;
          ctx.beginPath(); parts.forEach(p => trace(p)); ctx.stroke();
        };
        // The near half of the bottom ring is in front of the liquid, the far half is behind it.
        const isNear = i => around[i][0] * sinY + around[i][1] * cosY < 1e-9;
        const arcs = wanted => around.slice(1).map((_, i) => [i, i + 1]).filter(([i, j]) => (isNear(i) && isNear(j)) === wanted).map(([i, j]) => [low[i], low[j]]);
        stroke(arcs(false));
        if (level > z0) {
          const top = ring(level), [topL, topR] = ends(top);
          ctx.fillStyle = fill;
          for (const part of [low, [lowL, lowR, topR, topL], top]) { ctx.beginPath(); trace(part, true); ctx.fill(); }
          ctx.fillStyle = 'rgba(255,255,255,.3)';
          ctx.beginPath(); trace(top, true); ctx.fill();
        }
        stroke([...arcs(true), high, [lowL, highL], [lowR, highR]]);
      } });
    },
    // A circle around the x direction, and a see-through pipe along it.
    ring(x, y, z, radius, colour, width = 2) {
      const point = i => [x, y + radius * Math.cos((i * Math.PI) / 12), z + radius * Math.sin((i * Math.PI) / 12)];
      for (let i = 0; i < 24; i++) s.line(point(i), point(i + 1), colour, width);
    },
    pipe(x0, x1, y, z, radius, fill, options = {}) {
      const point = (x, i) => [x, y + radius * Math.cos((i * Math.PI) / 9), z + radius * Math.sin((i * Math.PI) / 9)];
      for (let i = 0; i < 18; i++) s.face([point(x0, i), point(x1, i), point(x1, i + 1), point(x0, i + 1)], fill, options);
    },
    line(a, b, colour, width = 2, dash = []) {
      items.push(addLine(a, b, (from, to) => {
        const p = at(from), q = at(to), start = at(a);
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.lineDashOffset = Math.hypot(p.x - start.x, p.y - start.y); // a split line keeps its pattern
        ctx.beginPath(); trace([p, q]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineDashOffset = 0;
      }));
    },
    arrow(a, b, colour, width = 4) {
      const p = at(a), q = at(b), length = Math.hypot(q.x - p.x, q.y - p.y);
      if (length < 0.5) return;
      const head = mix(b, a, Math.min(1, (width * 3) / length));
      if (length > width * 3) s.line(a, head, colour, width);
      items.push({ p: mix(head, b, 0.5), key: away(mix(head, b, 0.5)), paint() {
        const from = at(head), to = at(b), long = Math.hypot(to.x - from.x, to.y - from.y) || 1;
        const ux = (to.x - from.x) / long, uy = (to.y - from.y) / long, half = Math.min(width * 3, long) * 0.55;
        ctx.fillStyle = colour;
        ctx.beginPath();
        trace([to, { x: from.x - uy * half, y: from.y + ux * half }, { x: from.x + uy * half, y: from.y - ux * half }], true);
        ctx.fill();
      } });
    },
    text(words, p, colour, dx = 0, dy = 0, align = 'center') { labels.push([words, p, colour, dx, dy, align]); },
    // surface: for a sheet made of many faces, paint simply by distance along the ground.
    render(halo, { surface = false } = {}) {
      // Shrink and move the scene if turning it would push it out of the picture.
      const ratio = devicePixelRatio || 1, w = ctx.canvas.width / ratio, h = ctx.canvas.height / ratio;
      const screen = extent.map(at), xs = screen.map(p => p.x), ys = screen.map(p => p.y);
      const pad = Math.min(26, h * 0.08), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const k = Math.min(1, (w - 2 * pad) / (x1 - x0), (h - 2 * pad) / (y1 - y0));
      const place = (low, high, middle, size) => {
        const a = middle + (low - middle) * k, b = middle + (high - middle) * k;
        return middle + Math.max(0, pad - a) - Math.max(0, b - (size - pad));
      };
      [cx, cy] = [place(x0, x1, cx, w), place(y0, y1, cy, h)];
      scale *= k;

      ctx.lineJoin = 'round';
      if (surface) {
        const back = i => { if (i.options && i.options.under) return Infinity; const p = i.points ? middle(i.points) : i.p || mix(i.a, i.b, 0.5); return p[0] * sinY + p[1] * cosY; };
        items.sort((a, b) => back(b) - back(a)).forEach(i => i.paint());
      } else paint(items);
      ctx.globalAlpha = 1;
      ctx.textBaseline = 'middle';
      for (const [words, p, colour, dx, dy, align] of labels) {
        const q = at(p);
        ctx.textAlign = align;
        ctx.strokeStyle = halo;
        ctx.lineWidth = 5;
        ctx.strokeText(words, q.x + dx, q.y + dy);
        ctx.fillStyle = colour;
        ctx.fillText(words, q.x + dx, q.y + dy);
      }
    },
  };
  return s;
}

// Canvas cannot read CSS variables, so resolve the site colours for it.
function colours() {
  const probe = $('colour-probe') || document.body.appendChild(Object.assign(el('i'), { id: 'colour-probe', hidden: true }));
  const out = {};
  for (const name of ['bg', 'ink', 'soft', 'line', 'field', 'yel', 'accent', 'second']) {
    probe.style.color = `var(--${name})`;
    out[name] = getComputedStyle(probe).color;
  }
  return out;
}

// ---------- Lesson pages ----------
const blocks = {
  heading: b => el('h2', '', b.heading),
  text: b => prose(b.text),
  equation: b => {
    const node = el('div', 'equation');
    node.append(maths(b.equation));
    if (b.note) node.append(prose(b.note));
    return node;
  },
  steps: b => {
    const list = el('ol', 'steps');
    for (const s of b.steps) {
      const item = el('li');
      item.append(maths(s.maths), prose(s.why));
      list.append(item);
    }
    return list;
  },
  figure: b => makeFigure(b.figure),
  // A picture and a derivation that advance together, one press at a time.
  build: b => {
    const node = el('div', 'build');
    const { figure, steps } = b.build;
    const fig = makeFigure({ ...figure, start: steps[0].set });
    const bar = el('div', 'build-bar');
    const button = el('button');
    button.type = 'button';
    const count = el('span');
    const now = el('ol', 'steps now'); // the current step stays right under the picture
    now.setAttribute('aria-live', 'polite');
    const earlier = el('ol', 'steps');
    let at = -1;
    const next = () => {
      at = (at + 1) % steps.length;
      if (at) earlier.append(...now.children);
      else earlier.replaceChildren();
      const item = el('li');
      item.append(maths(steps[at].maths), prose(steps[at].why));
      now.replaceChildren(item);
      fitMaths(node);
      earlier.hidden = !at;
      if (steps[at].set) fig.setValues(steps[at].set);
      button.textContent = at === steps.length - 1 ? 'Start again' : 'Next step';
      count.textContent = `Step ${at + 1} of ${steps.length}`;
    };
    button.addEventListener('click', next);
    next();
    bar.append(button, count);
    node.append(fig, now, bar, earlier);
    return node;
  },
  // A question answered before the explanation is shown.
  guess: b => {
    const { question, options, right, explain } = b.guess;
    const node = el('div', 'guess');
    const choices = el('div', 'choices');
    const result = el('div');
    result.setAttribute('aria-live', 'polite');
    options.forEach((text, i) => {
      const button = el('button', '', text);
      button.type = 'button';
      button.setAttribute('aria-pressed', false);
      button.addEventListener('click', () => {
        for (const x of choices.children) x.setAttribute('aria-pressed', x === button);
        const verdict = i === right ? 'Yes, that is right.' : `Not quite. The answer is “${options[right]}”.`;
        result.replaceChildren(prose(`<strong>${verdict}</strong> ${explain}`));
      });
      choices.append(button);
    });
    node.append(prose(question, 'ask'), choices, result);
    return node;
  },
  check: b => {
    const node = el('div', 'check');
    for (const q of b.check) {
      const item = el('details');
      const question = el('summary');
      question.append(...prose(q.question).childNodes);
      item.append(question, prose(q.answer));
      node.append(item);
    }
    return node;
  },
};

// Long equations get smaller until they fit (down to two thirds); what is still too long can be scrolled.
function fitMaths(root) {
  for (const node of root.querySelectorAll('.equation .maths, .steps .maths')) {
    node.style.fontSize = '';
    if (node.clientWidth && node.scrollWidth > node.clientWidth + 1) node.style.fontSize = Math.max(66, Math.floor((97 * node.clientWidth) / node.scrollWidth)) + '%';
  }
}
addEventListener('resize', () => fitMaths(document));

function showLesson(lesson) {
  const page = $('lesson');
  page.append(el('h1', '', lesson.title));
  const needs = (lesson.needs || []).map(id => lessons.find(l => l.id === id)).filter(Boolean);
  if (needs.length) page.append(prose('Maths used here: ' + needs.map(l => `<a href="#${l.id}">${l.title}</a>`).join(', '), 'needs'));
  for (const b of lesson.blocks) {
    const type = Object.keys(blocks).find(k => k in b);
    if (type) page.append(blocks[type](b));
    else console.error('Unknown block in lesson', lesson.id, b);
  }
  // A long lesson starts with a list of its sections.
  const heads = [...page.querySelectorAll('h2')];
  if (heads.length > 7) {
    const list = el('div', 'contents');
    for (const head of heads) {
      const button = el('button', '', head.textContent);
      button.type = 'button';
      button.addEventListener('click', () => head.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' }));
      list.append(button);
    }
    heads[0].before(list);
  }
  const i = lessons.indexOf(lesson);
  const pager = el('div', 'pager');
  const link = (target, words) => {
    const a = el('a');
    a.href = '#' + target.id;
    a.textContent = words + target.title;
    pager.append(a);
  };
  if (lessons[i - 1]) link(lessons[i - 1], 'Previous: ');
  if (lessons[i + 1]) link(lessons[i + 1], 'Next: ');
  page.append(pager);
  fitMaths(page);
}

// The groups in the order in which they first appear: [name, its lessons].
const groups = () => [...new Set(lessons.map(l => l.group))].map(name => [name, lessons.filter(l => l.group === name)]);
function lessonLinks(list) {
  const rows = el('ul');
  for (const l of list) {
    const item = el('li'), a = el('a');
    a.href = '#' + l.id;
    a.textContent = l.title;
    item.append(a);
    rows.append(item);
  }
  return rows;
}

// The bar at the top: one button for each group, which opens the list of its lessons.
function closeMenus(except) {
  for (const button of document.querySelectorAll('.menu button')) {
    if (button === except) continue;
    button.setAttribute('aria-expanded', false);
    button.nextElementSibling.hidden = true;
  }
}
function showMenu() {
  for (const [name, list] of groups()) {
    const holder = el('div', 'menu'), button = el('button', '', name), panel = lessonLinks(list);
    button.type = 'button';
    button.setAttribute('aria-expanded', false);
    panel.hidden = true;
    button.addEventListener('click', () => {
      closeMenus(button);
      panel.hidden = !panel.hidden;
      button.setAttribute('aria-expanded', !panel.hidden);
    });
    panel.addEventListener('click', e => { if (e.target.closest('a')) closeMenus(); });
    holder.append(button, panel);
    $('menu').append(holder);
  }
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) closeMenus(); });
  document.addEventListener('keydown', e => {
    const open = e.key === 'Escape' && document.querySelector('.menu button[aria-expanded=true]');
    if (open) { closeMenus(); open.focus(); }
  });
}

function showList() {
  for (const [name, list] of groups()) {
    const group = el('div', 'group');
    group.append(el('h3', '', name), lessonLinks(list));
    $('lesson-list').append(group);
  }
}

// ---------- Navigation ----------
function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  if (id === 'main') return; // the skip link, not a page
  const lesson = lessons.find(l => l.id === id);

  liveFigures = liveFigures.filter(f => {
    if (!$('lesson').contains(f.fig)) return true;
    f.stop();
    return false;
  });
  $('lesson').replaceChildren();
  $('home-page').hidden = !!lesson;
  $('lesson').hidden = !lesson;
  if (lesson) showLesson(lesson);

  document.title = lesson ? lesson.title : 'Where equations come from';
  closeMenus();
  document.body.classList.remove('locked');
  for (const a of document.querySelectorAll('#menu a')) {
    if (lesson && a.hash === '#' + lesson.id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  for (const holder of document.querySelectorAll('.menu')) holder.classList.toggle('here', !!holder.querySelector('[aria-current]'));
  if (id === 'lessons') $('lessons').scrollIntoView();
  else scrollTo(0, 0);
}

// ---------- Home page picture: area under a curve built from strips ----------
const heroPicture = {
  caption: 'Add more strips and their total closes in on the true area under the curve.',
  controls: [{ id: 'strips', label: 'Number of strips', min: 2, max: 60, step: 1, value: 8 }],
  draw(ctx, w, h, v, t, c) {
    const f = x => 1.2 + 0.5 * x + 0.9 * Math.sin(x);
    const F = x => 1.2 * x + 0.25 * x ** 2 - 0.9 * Math.cos(x); // integral of f
    const end = 6, top = 4.4;
    const left = 24, right = w - 24, base = h - 22;
    const X = x => left + (x / end) * (right - left);
    const Y = y => base - (y / top) * (base - 14);
    const dx = end / v.strips;
    let total = 0;
    for (let i = 0; i < v.strips; i++) {
      const y = f(i * dx);
      total += y * dx;
      ctx.fillStyle = c.yel;
      ctx.fillRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
      ctx.strokeStyle = c.bg;
      ctx.lineWidth = v.strips > 30 ? 1 : 2;
      ctx.strokeRect(X(i * dx), Y(y), X(dx) - X(0), base - Y(y));
    }
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) ctx.lineTo(X((i / 120) * end), Y(f((i / 120) * end)));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left, base);
    ctx.lineTo(right, base);
    ctx.strokeStyle = c.ink;
    ctx.lineWidth = 2;
    ctx.stroke();
    return `Strips add up to ${total.toFixed(2)}. True area is ${(F(end) - F(0)).toFixed(2)}.`;
  },
};

function start() {
  $('hero-figure').append(makeFigure(heroPicture));
  showMenu();
  showList();
  addEventListener('hashchange', route);
  const redraw = () => liveFigures.forEach(f => f.draw());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  route();
}
