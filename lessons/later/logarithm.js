{
  const tex = String.raw;

  // ---------- Two kinds of ruler (2-D) ----------
  const marks = [1, 10, 100, 1000];
  const rulers = {
    caption: 'The same four numbers on two rulers.',
    smooth: true,
    controls: [{ id: 'power', label: 'Number', value: 1, options: marks.map((m, i) => ({ value: i, label: String(m) })) }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * 0.08, right = w * 0.92, n = 10 ** v.power;
      ctx.font = ctx.font.replace('16px', small ? '13px' : '17px');
      ctx.textBaseline = 'middle';
      const ruler = (y, title, place, shown) => {
        ctx.fillStyle = c.ink;
        ctx.textAlign = 'left';
        ctx.fillText(title, left, y - h * 0.17);
        ctx.fillRect(left, y, right - left, 3);
        ctx.textAlign = 'center';
        for (const m of shown) {
          const x = left + place(m) * (right - left);
          ctx.fillRect(x - 1, y - 9, 3, 20);
          ctx.fillText(m, x, y + 25);
        }
        const x = left + place(n) * (right - left);
        arrow(ctx, x, y - h * 0.13, x, y - 8, c.accent, 5);
      };
      ruler(h * 0.32, 'Normal ruler: every step adds the same', m => m / 1000, [0, 250, 500, 750, 1000]);
      ruler(h * 0.78, 'Logarithm ruler: every step multiplies by 10', m => Math.log10(m) / 3, marks);
      return `${marks[target.power]} is ${target.power} step${target.power === 1 ? '' : 's'} of “times 10” away from 1`;
    },
  };

  // ---------- Equal areas under 1/x (2-D) ----------
  const areas = {
    caption: 'The curve is 1/x. The coloured area from 1 up to x is the natural logarithm of x.',
    smooth: true,
    controls: [{ id: 'k', label: 'From 1 to', value: 1, options: [{ value: 1, label: '2' }, { value: 2, label: '4' }, { value: 3, label: '8' }] }],
    draw(ctx, w, h, v, t, c, target) {
      const small = w < 500, left = w * 0.08, right = w * 0.96, base = h * 0.87, top = h * 0.08, X = x => left + (x / 8.6) * (right - left), Y = y => base - (y / 1.35) * (base - top);
      ctx.font = ctx.font.replace('16px', small ? '13px' : '16px');
      ctx.textBaseline = 'middle';
      const end = 2 ** v.k, shades = ['#f7c600', '#5cb3c4', '#e08a3c'];
      for (let k = 0; k < 3; k++) {
        const a = 2 ** k, b = Math.min(end, 2 ** (k + 1));
        if (b <= a) continue;
        ctx.fillStyle = shades[k];
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.moveTo(X(a), base);
        for (let i = 0; i <= 40; i++) { const x = a + ((b - a) * i) / 40; ctx.lineTo(X(x), Y(1 / x)); }
        ctx.lineTo(X(b), base); ctx.fill();
        ctx.globalAlpha = 1;
        if (target.k > k) {
          ctx.fillStyle = c.ink;
          ctx.textAlign = 'center';
          const mid = (a + 2 ** (k + 1)) / 2;
          ctx.fillText('0.69', X(mid), k === 2 ? Y(1 / mid) - 14 : base - (base - Y(1 / mid)) * 0.45);
        }
      }
      ctx.strokeStyle = c.accent; ctx.lineWidth = 4;
      ctx.beginPath(); for (let i = 0; i <= 120; i++) { const x = 0.77 + (i / 120) * 7.7; ctx.lineTo(X(x), Y(1 / x)); } ctx.stroke();
      ctx.fillStyle = c.ink;
      ctx.fillRect(left, base, right - left, 2); ctx.fillRect(left, top, 2, base - top);
      ctx.textAlign = 'center';
      for (const m of [1, 2, 4, 8]) { ctx.fillRect(X(m) - 1, base - 4, 2, 9); ctx.fillText(m, X(m), base + 16); }
      return `ln ${2 ** target.k} = ${Array(target.k).fill('0.69').join(' + ')}${target.k > 1 ? ' = ' + (target.k * Math.LN2).toFixed(2) : ''}`;
    },
  };

  addLesson({
    id: 'logarithm',
    group: 'Maths',
    title: 'Logarithm',
    needs: ['integral'],
    blocks: [
      { heading: 'The idea' },
      { text: 'Start with 1 and multiply by 10. You get 10. Do it again and you get 100. Once more, and you have 1000. How many times did you multiply? Three times. This count is the <strong>logarithm</strong> of 1000. So a logarithm does not ask “how big is this number?”. It asks <strong>“how many times did I have to multiply to get here?”</strong>' },
      { equation: tex`\begin{gathered} 10 \times 10 \times 10 = 1000 \\ \log 1000 = 3 \end{gathered}`, note: 'Here we multiplied by 10 each time.' },
      { figure: rulers },
      { text: 'On the normal ruler, 1 and 10 are almost on top of each other, and you cannot see anything. On the logarithm ruler there is the same distance between 1 and 10 as between 100 and 1000, because each time you multiply by 10. That makes it perfect for things that go from very small to very large.' },

      { heading: 'The natural logarithm' },
      { text: 'We do not have to multiply by 10. We could use any number. In physics people nearly always use a special one, $e \\approx 2.718$, and they write $\\ln$ for it. Why such an odd number? Because then the slope of the curve is as simple as it can be: exactly $1/x$. No other number does that.' },
      { text: 'If you turn this around, it says: the area under the curve $1/x$ is the logarithm. And this area has a strange and beautiful property. Look.' },
      { figure: areas },
      { text: 'From 1 to 2 the area is 0.69. From 2 to 4 it is also 0.69, although that piece is twice as wide. From 4 to 8 it is 0.69 again. The piece gets wider, but the curve gets lower, and the two cancel perfectly. Every time you <strong>double</strong>, you <strong>add</strong> the same amount.' },

      { heading: 'Where you meet it' },
      { text: 'This is exactly what happens around a <a href="#well">well</a>. The pressure drop over each ring of rock depends on $1/r$, so the total is a logarithm. Every time you double your distance from the well, the pressure goes up by the same amount. The first doubling is only a few centimetres long. The last one is hundreds of metres long. Both cost the same.' },

      { heading: 'Three rules' },
      { steps: [
        { maths: tex`\ln 1 = 0`, why: 'You are already at 1. You did not have to multiply at all.' },
        { maths: tex`\ln(a\,b) = \ln a + \ln b`, why: 'Logarithms turn multiplying into adding. First you do the steps for $a$, then the steps for $b$.' },
        { maths: tex`\ln\frac{a}{b} = \ln a - \ln b`, why: 'Dividing takes steps away. That is why we can write $\\ln r_e - \\ln r_w$ as $\\ln(r_e/r_w)$.' },
      ] },
      { guess: {
        question: 'Guess first: $\\ln 1000$ is about 6.9. How big is $\\ln 1\\,000\\,000$?',
        options: ['About 13.8', 'About 69', 'About 6900'],
        right: 0,
        explain: 'A million is $1000 \\times 1000$, so you add: $6.9 + 6.9 = 13.8$. The number became a thousand times larger, but its logarithm only doubled.',
      } },

      { heading: 'Practice' },
      { check: [
        { question: 'What is $\\log 100\\,000$, if you multiply by 10 each time?', answer: '5. That is the number of zeros.' },
        { question: '$\\ln 2 = 0.69$. What is $\\ln 8$?', answer: '$8 = 2 \\times 2 \\times 2$, so $\\ln 8 = 3 \\times 0.69 = 2.08$ (with a little more precision for $\\ln 2$).' },
        { question: 'Why does a slightly wider well give only a little more oil?', answer: 'The radius of the well sits inside a logarithm, and a logarithm changes very slowly.' },
      ] },
    ],
  });
}
