# Where equations come from

A plain website with no build step. Double-click `index.html` to open it.
The equation renderer (KaTeX) loads from the internet; everything else is local.
The font is Palatino Linotype, set once as `--font` at the top of `style.css`.

- `index.html`: home page and the list of lesson files to load
- `style.css`: the look
- `app.js`: navigation, equations, moving pictures
- `lessons/`: one file per lesson
- `lessons/later/`: finished lessons that are not shown yet

## Adding a lesson

1. Create `lessons/my-lesson.js`:

```js
addLesson({
  id: 'my-lesson',            // used in the address: #my-lesson (home, lessons, lesson, main and menu are taken)
  group: 'Group name',        // heading it sits under in the lesson list
  title: 'Short name',        // one or two words; it goes in the bar at the top
  needs: ['integral'],          // maths lessons to point to
  blocks: [
    { heading: 'The idea' },
    { text: 'Plain words, with inline maths like $y = mx$.' },
    { equation: String.raw`y = mx + c`, note: 'What it says.' },
    { steps: [
      { maths: String.raw`a = b`, why: 'Reason for this line.' },
    ] },
    { figure: {
      caption: 'What to notice.',
      animate: true,          // adds Play/Pause and advances `seconds`
      smooth: true,           // values glide to a new setting
      controls: [{ id: 'm', label: 'Slope', min: 0, max: 5, step: 0.1, value: 1, unit: '' },
        { id: 'k', label: 'Kind', value: 0, options: [{ value: 0, label: 'One' }, { value: 1, label: 'Two' }] }],
      draw(ctx, w, h, values, seconds, colours, target) {
        // draw on the canvas; return a string to show a live readout
        // helper: arrow(ctx, x1, y1, x2, y2, colour, width)
      },
    } },
    // A 3-D picture the reader can turn. space() is explained in app.js.
    { figure: { caption: '', turn: { yaw: 0.5, pitch: 0.4 },
      draw(ctx, w, h, values, seconds, colours, target, view) {
        const s = space(ctx, view, w / 2, h / 2, h * 0.3); // centre and pixels per unit
        s.box([-1, -1, -1], [1, 1, 1], rockColour, { alpha: 0.4, edge: colours.ink });
        s.ball([0, 0, 0], 0.3, colours.accent); // also: face, tube, line, arrow, text
        s.render(colours.bg);
      } } },
    { guess: { question: 'What happens?', options: ['This', 'That'], right: 1, explain: 'Shown after a guess.' } },
    // A picture and a derivation that advance together; `set` changes the picture's values.
    { build: { figure: { caption: '', smooth: true, draw() {} },
      steps: [{ maths: 'a = b', why: 'Reason.', set: { a: 1 } }] } },
    { check: [{ question: 'A question?', answer: 'Hidden until clicked.' }] },
  ],
});
```

2. Add `<script src="lessons/my-lesson.js"></script>` between the lesson comments in `index.html`.

3. After changing any file, raise the number in `?v=6` everywhere in `index.html`. It makes browsers fetch the new files instead of mixing them with old saved ones.
