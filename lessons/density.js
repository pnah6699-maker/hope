{
  const dot = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  };
  const kg = n => n.toLocaleString('en', { maximumFractionDigits: 2 });

  // Simple 3-D view: x runs down to the right, y down to the left, z up.
  function view(ctx, cx, cy, s) {
    const at = (x, y, z) => [cx + (x - y) * 0.866 * s, cy + ((x + y) * 0.5 - z) * s];
    const face = (points, fill, shade, edge) => {
      ctx.beginPath();
      points.forEach(p => ctx.lineTo(...at(...p)));
      ctx.closePath();
      for (const paint of [fill, shade]) if (paint) { ctx.fillStyle = paint; ctx.fill(); }
      if (edge) { ctx.strokeStyle = edge; ctx.stroke(); }
    };
    return {
      at,
      line(a, b) { ctx.beginPath(); ctx.moveTo(...at(...a)); ctx.lineTo(...at(...b)); ctx.stroke(); },
      // Floor and the two back walls of an open box.
      open(x, y, z, fill, edge) {
        face([[0, 0, 0], [x, 0, 0], [x, y, 0], [0, y, 0]], fill, '', edge);
        face([[0, 0, 0], [x, 0, 0], [x, 0, z], [0, 0, z]], fill, 'rgba(128,128,128,.12)', edge);
        face([[0, 0, 0], [0, y, 0], [0, y, z], [0, 0, z]], fill, 'rgba(128,128,128,.2)', edge);
      },
      solid(x0, y0, z0, x1, y1, z1, fill, edge) {
        face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], fill, 'rgba(255,255,255,.35)', edge);
        face([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], fill, 'rgba(0,0,0,.2)', edge);
        face([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], fill, '', edge);
      },
    };
  }

  // ---------- One litre of different materials on a kitchen scale ----------
  const materials = [
    { value: 0.55, label: 'Pine wood', colour: '#c99a5b' },
    { value: 0.92, label: 'Ice', colour: '#cdeaf4' },
    { value: 2.7, label: 'Aluminium', colour: '#c3c8ce' },
    { value: 7.86, label: 'Iron', colour: '#7d828a' },
    { value: 19.3, label: 'Gold', colour: '#e3b122' },
  ];
  const scale = {
    caption: 'Every block is exactly the same size: 1 litre, a cube 10 cm on each side.',
    smooth: true,
    controls: [{ id: 'mass', label: 'Material', value: 0.55, options: materials }],
    draw(ctx, w, h, v, t, c, target) {
      const material = materials.find(m => m.value === target.mass);
      const cube = h * 0.26, base = h * 0.95, plate = h * 0.36 + h * 0.05 * (v.mass / 20);
      const x = w / 2, dial = h * 0.215, dy = h * 0.69;

      // Scale: stem, plate, body and dial.
      ctx.fillStyle = c.soft;
      ctx.fillRect(x - h * 0.03, plate, h * 0.06, h * 0.12);
      ctx.fillStyle = c.ink;
      ctx.fillRect(x - h * 0.27, plate, h * 0.54, h * 0.025);
      ctx.fillStyle = c.second;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.24, h * 0.445);
      ctx.lineTo(x + h * 0.24, h * 0.445);
      ctx.lineTo(x + h * 0.33, base);
      ctx.lineTo(x - h * 0.33, base);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.bg;
      dot(ctx, x, dy, dial);

      const turn = n => Math.PI * (0.75 + 1.5 * (n / 20));
      ctx.font = ctx.font.replace('16px', h < 300 ? '11px' : '16px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      for (let n = 0; n <= 20; n += 2.5) {
        const cos = Math.cos(turn(n)), sin = Math.sin(turn(n));
        ctx.beginPath();
        ctx.moveTo(x + cos * dial * 0.86, dy + sin * dial * 0.86);
        ctx.lineTo(x + cos * dial * 0.96, dy + sin * dial * 0.96);
        ctx.stroke();
        if (n % 5 === 0) ctx.fillText(n, x + cos * dial * 0.68, dy + sin * dial * 0.68);
      }
      ctx.fillText('kg', x, dy + dial * 0.66);
      const a = turn(v.mass);
      arrow(ctx, x, dy, x + Math.cos(a) * dial * 0.8, dy + Math.sin(a) * dial * 0.8, c.accent, 3.5);
      ctx.fillStyle = c.ink;
      dot(ctx, x, dy, 5);

      // The cube, drawn with a little depth.
      const left = x - cube / 2, top = plate - cube, d = cube * 0.18;
      const face = (shade, points) => {
        ctx.beginPath();
        points.forEach(p => ctx.lineTo(...p));
        ctx.closePath();
        ctx.fillStyle = material.colour;
        ctx.fill();
        ctx.fillStyle = shade;
        ctx.fill();
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();
      };
      face('rgba(0,0,0,0)', [[left, top], [left + cube, top], [left + cube, plate], [left, plate]]);
      face('rgba(255,255,255,.35)', [[left, top], [left + d, top - d], [left + cube + d, top - d], [left + cube, top]]);
      face('rgba(0,0,0,.22)', [[left + cube, top], [left + cube + d, top - d], [left + cube + d, plate - d], [left + cube, plate]]);
      return `1 litre of ${material.label.toLowerCase()} has a mass of ${kg(target.mass)} kg`;
    },
  };

  // ---------- Mass in a space, driven by the derivation ----------
  // At V = 1 the space is 4 squares wide and at V = 2 it is 8. Each of the 8 narrow columns gets the
  // same number of dots, so every square always holds exactly the same number.
  const matter = [];
  for (let extra = 0; extra < 2; extra++) {
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 3; row++) {
        const side = (col + row + extra) % 2, nudge = ((col * 5 + row * 3 + extra * 4) % 7) / 6 - 0.5;
        matter.push({ x: (col + (side ? 0.7 : 0.3)) / 8, y: row + (extra ? 0.73 : 0.27) + nudge * 0.2, extra });
      }
    }
  }
  const crowd = {
    caption: 'Dots are mass. All the squares are the same size, so the dots in one square show the density.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      ctx.font = 'italic ' + ctx.font.replace('16px', '20px');
      const s = Math.min((w * 0.92) / 8, (h * 0.68) / 3);
      const width = 4 * s * v.volume, height = 3 * s, x0 = (w - width) / 2, y0 = (h - height) / 2;
      const label = (n, letter) => (n === 1 ? '' : n) + letter;

      ctx.fillStyle = c.field;
      ctx.fillRect(x0, y0, width, height);
      ctx.fillStyle = c.yel;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x0, y0, s, s);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = s; x < width - 1; x += s) { ctx.moveTo(x0 + x, y0); ctx.lineTo(x0 + x, y0 + height); }
      for (let y = s; y < height - 1; y += s) { ctx.moveTo(x0, y0 + y); ctx.lineTo(x0 + width, y0 + y); }
      ctx.stroke();

      ctx.fillStyle = c.second;
      for (const m of matter) {
        ctx.globalAlpha = m.extra ? Math.min(1, Math.max(0, v.mass - 1)) : 1;
        dot(ctx, x0 + m.x * width, y0 + m.y * s, s * 0.09);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 3;
      ctx.strokeRect(x0, y0, width, height);

      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = c.accent;
      ctx.fillText(label(target.mass / target.volume, 'ρ'), x0 + 2, y0 - 16);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.second;
      ctx.fillText(label(target.mass, 'm'), x0 + width - 2, y0 - 16);
      // The width of the space, marked underneath.
      const y = y0 + height + 18, gap = 22;
      arrow(ctx, w / 2 - gap, y, x0, y, c.ink, 2);
      arrow(ctx, w / 2 + gap, y, x0 + width, y, c.ink, 2);
      ctx.fillStyle = c.ink;
      ctx.textAlign = 'center';
      ctx.fillText(label(target.volume, 'V'), w / 2, y);
    },
  };

  // ---------- Small cubes of 1 cm³ filling a box of 1 m³, driven by the unit steps ----------
  const unitCube = {
    caption: 'The big box is 1 m on every side. It is filled with water, one small cube of 1 cm³ at a time.',
    smooth: true,
    draw(ctx, w, h, v, t, c, target) {
      const s = h * 0.4, box = view(ctx, w / 2, h * 0.52, s);
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      box.open(1, 1, 1, c.field, c.soft);
      const x = v.row, y = 1 - v.layer, z = v.stack;
      box.solid(0, y, 0, x, 1, z, c.second, z > 0.1 ? c.ink : c.second);
      // A line every 10 cm on the filled part.
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1;
      for (let k = 0.1; k < 0.95; k += 0.1) {
        if (k < x) { box.line([k, y, z], [k, 1, z]); box.line([k, 1, 0], [k, 1, z]); }
        if (1 - k > y) { box.line([0, 1 - k, z], [x, 1 - k, z]); box.line([x, 1 - k, 0], [x, 1 - k, z]); }
        if (k < z) { box.line([0, 1, k], [x, 1, k]); box.line([x, y, k], [x, 1, k]); }
      }
      ctx.globalAlpha = 1;

      const small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '14px' : '17px');
      ctx.fillStyle = c.ink;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const side = box.at(1, 0.5, 0);
      ctx.fillText('100 cm', side[0] + 12, side[1] + 10);
      if (target.row < 1) {
        const [cx, cy] = box.at(0, 1, 0);
        arrow(ctx, cx - 34, cy + 26, cx - 5, cy + 4, c.accent, 3);
        ctx.textAlign = 'center';
        ctx.fillText('1 cm³', cx - 34, cy + 38);
      }
    },
  };

  // ---------- A room filled with boxes of air ----------
  const room = {
    caption: 'Each box is 1 m on every side and holds about 1.2 kg of air.',
    smooth: true,
    controls: [{ id: 'boxes', label: 'Boxes of air', value: 1, options: [{ value: 1, label: 'One box' }, { value: 20, label: 'One layer' }, { value: 60, label: 'Whole room' }] }],
    draw(ctx, w, h, v, t, c, target) {
      const s = h * 0.121, box = view(ctx, w / 2 - s * 0.433, h * 0.415, s), count = Math.round(v.boxes);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2;
      box.open(5, 4, 3, c.field, c.soft);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < count; i++) {
        const z = Math.floor(i / 20), y = Math.floor((i % 20) / 5), x = i % 5;
        box.solid(x, y, z, x + 1, y + 1, z + 1, c.second, c.ink);
      }
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      ctx.fillStyle = c.ink;
      ctx.textBaseline = 'middle';
      const label = (words, x, y, z, dx, dy, align) => {
        const [px, py] = box.at(x, y, z);
        ctx.textAlign = align;
        ctx.fillText(words, px + dx, py + dy);
      };
      label('5 m', 2.5, 4, 0, -8, 12, 'right');
      label('4 m', 5, 2, 0, 8, 12, 'left');
      label('3 m', 0, 4, 1.5, -8, 0, 'right');
      ctx.font = 'bold ' + ctx.font.replace(/\d+px/, w < 500 ? '20px' : '30px');
      ctx.fillStyle = c.accent;
      ctx.textAlign = 'left';
      ctx.fillText(Math.round(count * 1.2) + ' kg', w * 0.03, h * 0.09);
      const n = target.boxes;
      return `Mass = 1.2 kg/m³ × ${n} m³ = ${kg(1.2 * n)} kg`;
    },
  };

  // ---------- Cutting a block: mass and volume shrink, density does not ----------
  const cutting = {
    caption: 'A 1 litre block of iron. The bars show what happens to its mass, volume and density.',
    smooth: true,
    controls: [{ id: 'keep', label: 'How much of the block you keep', min: 10, max: 100, step: 10, value: 100, unit: '%' }],
    draw(ctx, w, h, v, t, c, target) {
      const part = v.keep / 100, size = Math.min(w * 0.3, h * 0.5), left = w * 0.06, base = h * 0.82;
      ctx.strokeStyle = c.soft;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(left, base - size, size, size);
      ctx.setLineDash([]);
      ctx.fillStyle = '#7d828a';
      ctx.fillRect(left, base - size, size * part, size);
      ctx.strokeStyle = c.ink;
      ctx.strokeRect(left, base - size, size * part, size);

      const from = w * 0.44, room = w * 0.54, full = h * 0.64, small = w < 500;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.fillStyle = c.ink;
      ctx.fillRect(from, base, room, 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const now = target.keep / 100;
      [['Mass', part, c.second, kg(7.86 * now) + ' kg'], ['Volume', part, c.second, now + ' L'], ['Density', 1, c.accent, '7.86 kg/L']]
        .forEach(([name, share, colour, amount], i) => {
          const x = from + ((i + 0.5) / 3) * room, bar = room * 0.17;
          ctx.fillStyle = colour;
          ctx.fillRect(x - bar / 2, base - full * share, bar, full * share);
          ctx.fillStyle = c.ink;
          ctx.fillText(amount, x, base - full * share - 13);
          ctx.fillText(name, x, base + 18);
        });
      return `Density = ${kg(7.86 * now)} kg ÷ ${now} L = 7.86 kg/L`;
    },
  };

  // ---------- Solid, liquid and gas in the same space ----------
  // Lengths are in molecule widths. The box is 13 wide and 7.9 high.
  const boxW = 13, boxH = 7.9;
  const solid = [];
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < (row % 2 ? 12 : 13); col++) solid.push({ row, col, x: 0.5 + col + (row % 2) / 2, y: 0.5 + row * 0.8625, seed: (row * 13 + col) * 2.4 });
  }
  // Ice: the same pattern with every third place left empty.
  const ice = solid.filter(m => (m.col - (m.row - (m.row % 2)) / 2 - m.row + 30) % 3);
  const liquid = Array.from({ length: 98 }, (_, i) => ({ x: ((i * 0.618) % 1) * boxW, y: ((i * 0.755) % 1) * boxH, a: i * 2.4 }));
  const gas = Array.from({ length: 5 }, (_, i) => ({ x: 1 + i * 2.6, y: 1 + ((i * 3.1) % 6), vx: 3.2 * Math.cos(i * 2.4 + 0.7), vy: 3.2 * Math.sin(i * 2.4 + 0.7) }));
  // Pushes overlapping molecules apart and keeps them all inside the box.
  function separate(list) {
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < i; j++) {
        const p = list[i], q = list[j], dx = p.x - q.x, dy = p.y - q.y, gap = Math.hypot(dx, dy);
        if (gap >= 0.98 || !gap) continue;
        const push = (0.98 - gap) / 2 / gap;
        p.x += dx * push; p.y += dy * push;
        q.x -= dx * push; q.y -= dy * push;
      }
    }
    for (const p of list) {
      p.x = Math.min(boxW - 0.5, Math.max(0.5, p.x));
      p.y = Math.min(boxH - 0.5, Math.max(0.5, p.y));
    }
  }
  for (let i = 0; i < 150; i++) separate(liquid);
  let stateSeconds = 0;
  const states = {
    caption: 'The same small space, filled in four ways. Circles are molecules or atoms. A real gas is even emptier than this.',
    animate: true,
    controls: [{ id: 'state', label: 'State', value: 2, options: [{ value: 0, label: 'Solid' }, { value: 1, label: 'Liquid' }, { value: 2, label: 'Gas' }, { value: 3, label: 'Ice, a special solid' }] }],
    draw(ctx, w, h, v, t, c) {
      const dt = Math.min(Math.max(t - stateSeconds, 0), 0.05);
      stateSeconds = t;
      const s = Math.min((w * 0.9) / boxW, (h * 0.9) / boxH), x0 = (w - boxW * s) / 2, y0 = (h - boxH * s) / 2;
      let shown = [];
      if (v.state === 0 || v.state === 3) {
        shown = (v.state ? ice : solid).map(m => ({ x: m.x + 0.035 * Math.sin(t * 17 + m.seed), y: m.y + 0.035 * Math.cos(t * 19 + m.seed * 2) }));
      } else if (v.state === 1) {
        if (dt) {
          liquid.forEach((m, i) => {
            m.a += dt * 2.5 * Math.sin(t * 0.9 + i * 1.7); // each one keeps changing direction
            m.x += 1.5 * dt * Math.cos(m.a);
            m.y += 1.5 * dt * Math.sin(m.a);
          });
          for (let i = 0; i < 6; i++) separate(liquid);
        }
        shown = liquid;
      } else {
        for (const m of gas) {
          m.x += m.vx * dt;
          m.y += m.vy * dt;
          if (m.x < 0.5 || m.x > boxW - 0.5) { m.vx = Math.abs(m.vx) * (m.x < 1 ? 1 : -1); }
          if (m.y < 0.5 || m.y > boxH - 0.5) { m.vy = Math.abs(m.vy) * (m.y < 1 ? 1 : -1); }
        }
        shown = gas;
      }
      ctx.fillStyle = c.field;
      ctx.fillRect(x0, y0, boxW * s, boxH * s);
      ctx.fillStyle = c.second;
      for (const m of shown) dot(ctx, x0 + m.x * s, y0 + m.y * s, s * 0.46);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(x0 - 2, y0 - 2, boxW * s + 4, boxH * s + 4);
      return [
        'Solid: packed tightly in place. Aluminium is 2700 kg/m³.',
        'Liquid: still packed, but sliding past each other. Water is about 1000 kg/m³.',
        'Gas: mostly empty space. Air is only about 1.2 kg/m³.',
        'Ice: locked into a pattern with gaps, 917 kg/m³. The gaps are drawn bigger than they really are.',
      ][v.state];
    },
  };

  // ---------- Aluminium blocks balanced against one gold block ----------
  const balance = {
    caption: 'All the blocks are the same size and hold the same number of atoms.',
    smooth: true,
    controls: [{ id: 'blocks', label: 'Blocks of aluminium', min: 1, max: 8, step: 1, value: 1 }],
    draw(ctx, w, h, v, t, c, target) {
      const b = h * 0.13, arm = Math.min(w * 0.27, h * 0.5), x = w / 2, pivot = h * 0.77;
      const tilt = 0.2 * Math.tanh(2.5 * (1 - (v.blocks * 2700) / 19300)); // positive: gold side down
      ctx.fillStyle = c.soft;
      ctx.beginPath();
      ctx.moveTo(x, pivot);
      ctx.lineTo(x + h * 0.08, h * 0.97);
      ctx.lineTo(x - h * 0.08, h * 0.97);
      ctx.fill();
      const end = side => [x + side * arm * Math.cos(tilt), pivot + side * arm * Math.sin(tilt)];
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(...end(-1));
      ctx.lineTo(...end(1));
      ctx.stroke();
      ctx.lineCap = 'butt';
      ctx.fillStyle = c.accent;
      dot(ctx, x, pivot, 6);

      const block = (left, bottom, colour) => {
        ctx.fillStyle = c.field;
        ctx.fillRect(left, bottom - b, b, b);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 1;
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = colour;
          dot(ctx, left + (((i % 3) + 0.5) / 3) * b, bottom - ((Math.floor(i / 3) + 0.5) / 3) * b, b * 0.15);
          ctx.stroke();
        }
        ctx.strokeRect(left, bottom - b, b, b);
      };
      ctx.font = ctx.font.replace('16px', w < 500 ? '14px' : '16px');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const side of [-1, 1]) {
        const [px, py] = end(side), pan = py - h * 0.06;
        ctx.fillStyle = c.ink;
        ctx.fillRect(px - 2, pan, 4, h * 0.06);
        ctx.fillRect(px - b * 1.25, pan - 2, b * 2.5, 5);
        ctx.fillText(side < 0 ? 'Aluminium' : 'Gold', px, py + h * 0.075);
        if (side > 0) block(px - b / 2, pan - 3, '#e3b122');
        else {
          for (let i = 0; i < Math.ceil(v.blocks - 0.01); i++) {
            ctx.globalAlpha = Math.min(1, v.blocks - i);
            block(px - b + (i % 2) * b, pan - 3 - Math.floor(i / 2) * b, '#c3c8ce');
          }
          ctx.globalAlpha = 1;
        }
      }
      const n = target.blocks;
      if (n === 7) return '7 blocks of aluminium: almost level with 1 block of gold.';
      return n < 7
        ? `${n} block${n > 1 ? 's' : ''} of aluminium: the gold is still heavier.`
        : '8 blocks of aluminium: now the aluminium is heavier.';
    },
  };

  // ---------- Squeezing and heating air and water ----------
  const air = Array.from({ length: 36 }, (_, i) => {
    const angle = i * 2.4 + 0.5;
    return { x: (i * 0.618 + 0.3) % 1, y: (i * 0.755 + 0.2) % 1, vx: Math.cos(angle), vy: Math.sin(angle) };
  });
  let airSeconds = 0;
  const squeeze = {
    caption: 'Both pistons are pushed with the same pressure, and nothing leaks out. Hotter molecules move faster.',
    animate: true,
    smooth: true,
    controls: [{ id: 'p', label: 'Pressure', min: 1, max: 10, step: 1, value: 1, unit: 'bar' }, { id: 'heat', label: 'Temperature', min: 20, max: 75, step: 5, value: 20, unit: '°C' }],
    draw(ctx, w, h, v, t, c, target) {
      const dt = Math.min(Math.max(t - airSeconds, 0), 0.1);
      airSeconds = t;
      const width = Math.min(w * 0.36, h * 0.6), full = h * 0.46, base = h * 0.88, rim = base - full * 1.28;
      const warm = T => (T + 273) / 293; // compared with 20 °C
      const tank = (x, name, level, fill) => {
        const height = full * level, y = base - height, push = h * (0.05 + 0.012 * v.p);
        fill(x, y, height);
        ctx.strokeStyle = c.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x - 2, rim);
        ctx.lineTo(x - 2, base + 2);
        ctx.lineTo(x + width + 2, base + 2);
        ctx.lineTo(x + width + 2, rim);
        ctx.stroke();
        ctx.fillStyle = c.soft;
        ctx.fillRect(x + 1, y - h * 0.035, width - 2, h * 0.035);
        for (const at of [0.25, 0.5, 0.75]) arrow(ctx, x + width * at, y - h * 0.045 - push, x + width * at, y - h * 0.045, c.accent, 3);
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(name, x + width / 2, base + h * 0.06);
      };
      tank(w * 0.27 - width / 2, 'Air', warm(v.heat) / v.p, (x, y, height) => {
        const r = Math.max(2.5, h * 0.011), step = dt * h * 0.3 * Math.sqrt(warm(v.heat)), iw = width - 2 * r, ih = Math.max(1, height - 2 * r);
        ctx.fillStyle = c.field;
        ctx.fillRect(x, y, width, height);
        ctx.fillStyle = c.second;
        for (const m of air) {
          m.x += (m.vx * step) / iw;
          m.y += (m.vy * step) / ih;
          if (m.x < 0 || m.x > 1) { m.vx = Math.abs(m.vx) * (m.x < 0 ? 1 : -1); m.x = Math.min(1, Math.max(0, m.x)); }
          if (m.y < 0 || m.y > 1) { m.vy = Math.abs(m.vy) * (m.y < 0 ? 1 : -1); m.y = Math.min(1, Math.max(0, m.y)); }
          dot(ctx, x + r + m.x * iw, y + r + m.y * ih, r);
        }
      });
      // Water: 998 kg/m³ at 20 °C and 1 bar, about 1003 at 100 bar, about 975 at 75 °C.
      const water = (p, T) => 998 + (5 / 99) * (p - 1) - 0.2374 * (T - 20) - 0.00329 * (T - 20) ** 2;
      tank(w * 0.73 - width / 2, 'Water', 998 / water(v.p, v.heat), (x, y, height) => {
        ctx.fillStyle = c.second;
        ctx.globalAlpha = 0.6;
        ctx.fillRect(x, y, width, height);
        ctx.globalAlpha = 1;
      });
      return `Air: ${((1.2 * target.p) / warm(target.heat)).toFixed(2)} kg/m³. Water: ${water(target.p, target.heat).toFixed(1)} kg/m³.`;
    },
  };

  // ---------- Float or sink ----------
  const floating = {
    caption: 'A solid block in water. The line at the top shows where some real materials are.',
    smooth: true,
    controls: [{ id: 'density', label: 'Density of the block', min: 100, max: 3000, step: 50, value: 550, unit: 'kg/m³' }],
    draw(ctx, w, h, v, t, c, target) {
      const surface = h * 0.45, floor = h * 0.93, size = h * 0.24;
      // Floating: the share under water is density ÷ 1000. Just above 1000 it goes all the way down.
      const fall = Math.min(1, Math.max(0, (v.density - 1000) / 50));
      const bottom = surface + size * Math.min(1, v.density / 1000) + (floor - surface - size) * fall ** 2;
      const left = w / 2 - size / 2;

      ctx.fillStyle = '#c99a5b';
      ctx.fillRect(left, bottom - size, size, size);
      ctx.fillStyle = `rgba(20,20,25,${0.75 * Math.min(1, v.density / 3000)})`; // darker means denser
      ctx.fillRect(left, bottom - size, size, size);
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(left, bottom - size, size, size);
      ctx.fillStyle = c.second;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(0, surface, w, floor - surface);
      ctx.globalAlpha = 1;
      ctx.fillRect(0, surface - 1, w, 3);
      ctx.fillStyle = c.soft;
      ctx.fillRect(0, floor, w, h - floor);
      ctx.fillStyle = c.ink;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText('Water', 16, surface + 10);

      // Density line, lined up with the slider below the picture.
      const X = n => 26 + ((n - 100) / 2900) * (w - 52), y = 34;
      ctx.font = ctx.font.replace('16px', w < 500 ? '13px' : '16px');
      ctx.fillRect(X(100), y - 1, X(3000) - X(100), 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const [name, n, below] of [['Pine', 550], ['Ice', 917], ['Water', 1000, true], ['Aluminium', 2700]]) {
        ctx.fillRect(X(n) - 1, below ? y : y - 9, 2, 9);
        ctx.fillText(name, X(n), below ? y + 19 : y - 18);
      }
      ctx.fillStyle = c.accent;
      dot(ctx, X(v.density), y, 6);

      const d = target.density;
      if (d < 1000) return `Less dense than water: it floats, with ${Math.round(d / 10)}% of it under the surface.`;
      if (d > 1000) return 'Denser than water: it sinks.';
      return 'The same density as water: it neither rises nor sinks.';
    },
  };

  addLesson({
    id: 'density',
    group: 'Fluid mechanics',
    title: 'Density',
    needs: ['proportion'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Imagine two blocks of exactly the same size, one of wood and one of iron. You pick up the wood without any trouble. Then you try the iron, and your arm drops. They fill the same amount of space, but there is much more “stuff” inside the iron block.' },
      { text: 'That amount of stuff is called <strong>mass</strong>. How tightly the stuff is packed into its space is called <strong>density</strong>. A suitcase is a good picture: you can put three shirts in it or thirty. The suitcase stays the same size, but it gets a lot heavier.' },
      { figure: scale },

      { heading: 'Equation' },
      { text: 'We need three letters. $m$ is the mass, $V$ is the volume (the space something fills), and $\\rho$ is the density. That last one looks like a p, but it is a Greek letter called “rho”. Press <strong>Next step</strong> and count the dots in the yellow square.' },
      { build: {
        figure: crowd,
        steps: [
          { maths: 'm\\ \\text{in}\\ V\\ \\text{gives}\\ \\rho', why: 'Start with some mass spread evenly through a space. Each square holds 2 dots.', set: { mass: 1, volume: 1 } },
          { maths: '\\rho \\propto m', why: 'Double the mass in the same space. Now each square holds 4 dots, so density grows in step with mass.', set: { mass: 2, volume: 1 } },
          { maths: '\\rho \\propto \\frac{1}{V}', why: 'Now double the space. The same mass spreads out, and each square is back to 2 dots. Twice the volume, half the density.', set: { mass: 2, volume: 2 } },
          { maths: '\\rho = \\frac{m}{V}', why: 'Put both together. No extra number is needed, because density is defined as exactly this.', set: { mass: 2, volume: 2 } },
          { maths: 'm = \\rho\\,V', why: 'Multiply both sides by $V$. In the picture: dots per square, times the number of squares, gives all the dots.', set: { mass: 2, volume: 2 } },
        ],
      } },
      { text: 'If you remember pressure, this will feel familiar. Pressure is a force shared over an area. Density is a mass shared over a volume. It is the same kind of sharing. And if the mass is not spread evenly, $m/V$ gives the average density.' },

      { heading: 'Units' },
      { equation: '\\text{unit of density} = \\frac{\\text{kg}}{\\text{m}^3}', note: 'A cubic metre is a big box, a little taller than a kitchen table. Filled with water, it holds about 1000 kg, as much as a small car.' },
      { text: 'A cubic metre is too big for daily life, so people often use grams and cubic centimetres instead. Going from one to the other looks like a trick with zeros, but it is really just counting small cubes. Press <strong>Next step</strong> and count with me.' },
      { build: {
        figure: unitCube,
        steps: [
          { maths: '1\\ \\text{cm}^3 \\ \\text{holds}\\ 1\\ \\text{g}', why: 'Start with one very small cube of water in the corner. Its density is 1 g/cm³.', set: { row: 0.02, layer: 0.02, stack: 0.02 } },
          { maths: '100\\ \\text{g}', why: '1 m is 100 cm, so 100 small cubes make one row.', set: { row: 1, layer: 0.02, stack: 0.02 } },
          { maths: '100 \\times 100\\ \\text{g} = 10\\ \\text{kg}', why: '100 rows cover the floor. That is 10 000 small cubes.', set: { row: 1, layer: 1, stack: 0.02 } },
          { maths: '100 \\times 100 \\times 100\\ \\text{g} = 1000\\ \\text{kg}', why: '100 layers fill the box. That is one million small cubes in 1 m³.', set: { row: 1, layer: 1, stack: 1 } },
          { maths: '1\\ \\frac{\\text{g}}{\\text{cm}^3} = 1000\\ \\frac{\\text{kg}}{\\text{m}^3}', why: 'It is the same water, so these are the same density. To go from g/cm³ to kg/m³, multiply by 1000.', set: { row: 1, layer: 1, stack: 1 } },
        ],
      } },

      { heading: 'Cutting a piece off' },
      { guess: {
        question: 'Guess first: you cut a block of iron in half. What is the density of one half?',
        options: ['Half as much', 'The same', 'Twice as much'],
        right: 1,
        explain: 'Half the block has half the mass, but it also fills half the space. The two halves cancel in $m/V$. Move the slider below to see it.',
      } },
      { figure: cutting },
      { text: 'So density does not depend on how much you have. It belongs to the <strong>material</strong>. One drop of water and a whole swimming pool have the same density, as long as they are equally warm. That is what makes it so useful: if you measure the density of an unknown metal, you can often tell which metal it is.' },

      { heading: 'Example: air in a room' },
      { guess: {
        question: 'Guess first: how much mass does the air in a normal room have? The room is 5 m long, 4 m wide and 3 m high.',
        options: ['About 70 g', 'About 7 kg', 'About 70 kg'],
        right: 2,
        explain: 'The volume is $V = 5 \\times 4 \\times 3 = 60\\ \\text{m}^3$, and air has a density of about $1.2\\ \\text{kg/m}^3$. So $m = \\rho V = 1.2 \\times 60 = 72\\ \\text{kg}$, as much as an adult.',
      } },
      { text: 'Let us check that surprising answer. Fill the room with boxes of air, one cubic metre each, and watch the mass grow.' },
      { figure: room },
      { text: 'Each box of air weighs almost nothing. But a room holds many boxes, and a small number added up sixty times is no longer small. You do not notice this weight because the air pushes on you equally from all sides.' },

      { heading: 'What makes something dense' },
      { text: 'Why is iron denser than wood, or water denser than air? There are two reasons. The first one is how close together the molecules are. Look at the same small space in three different states.' },
      { figure: states },
      { text: 'Water does something unusual. Almost every other material gets denser when it freezes. When water freezes, its molecules hold hands in a pattern that leaves holes in between, so ice needs <strong>more</strong> room than the water it came from. That is why a bottle of water can burst in the freezer. Choose “Ice” above to see the holes.' },
      { text: 'The second reason is how heavy each single atom is. Gold and aluminium pack their atoms almost equally close together, so two blocks of the same size hold almost the same number of atoms. But put them on a balance and see what happens. Add aluminium blocks until both sides are level.' },
      { figure: balance },
      { text: 'You need about seven blocks. One gold atom is about seven times heavier than one aluminium atom, and that is the whole reason why gold is about seven times denser.' },

      { heading: 'Squeezing and heating' },
      { text: 'Can the density of something change? Yes. The mass stays the same, but you can make it fill a smaller or a bigger space. Below there is air on the left and water on the right. Squeeze both of them equally hard. Then put the pressure back to 1 bar and warm them up.' },
      { figure: squeeze },
      { text: 'The air gives way easily, because a gas is mostly empty space and its molecules can move closer together. The water hardly moves. Its molecules already touch each other, so there is no free space left to squeeze out. For this reason we usually treat the density of a liquid as a fixed number, and most of the time that is good enough.' },
      { text: 'Heating works the other way. When things get warmer, their molecules move more and need more room, so the density goes down. From 20 °C to 75 °C, water loses only about 2% of its density, but air loses about 16%. This is why warm air rises above a heater.' },

      { heading: 'Floating and sinking' },
      { text: 'Will a solid block float or sink? You do not need to know how big it is or how heavy it is. You only need to compare its density with the density of the liquid. If it is less dense, it floats. If it is denser, it sinks. Move the slider to each material on the line and see.' },
      { figure: floating },
      { text: 'Remember the holes in ice. Because of them, ice has a density of about 917 kg/m³, a little less than water. So ice floats, but only just: about nine tenths of it stays under the surface. That is why the part of an iceberg you can see is only a small part of it.' },
      { text: 'People compare things with water so often that this comparison has its own name: <strong>specific gravity</strong>. A specific gravity of 0.8 simply means “0.8 times as dense as water”.' },
      { equation: '\\text{SG} = \\frac{\\rho}{\\rho_{\\text{water}}}', note: 'It has no unit, because it is one density divided by another. In water, below 1 floats and above 1 sinks.' },

      { heading: 'Practice' },
      { check: [
        { question: 'A block has a mass of 540 kg and a volume of 0.2 m³. What is its density?', answer: '$\\rho = m/V = 540/0.2 = 2700\\ \\text{kg/m}^3$. That matches aluminium.' },
        { question: 'You drink half of a bottle of water. What happens to the density of the water that is left?', answer: 'Nothing. Half the mass is left, and it fills half the space.' },
        { question: 'Iron is almost 8 times denser than water. How can an iron ship float?', answer: 'A ship is mostly air inside. Its total mass divided by its total volume, air included, is less than the density of water.' },
        { question: 'You push the piston of a closed syringe full of air. What happens to the density of the air?', answer: 'It rises. The mass is the same, but it fills a smaller volume.' },
      ] },
    ],
  });
}
