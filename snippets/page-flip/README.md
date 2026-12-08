# PageFlip

WebGL2 page-curl image carousel for React. The current image lifts from its top-right corner and rolls over like a book page to show the next one. If WebGL2 isn't available, or the user has `prefers-reduced-motion` turned on, it cross-fades instead.

## Install

```bash
npm i lucide-react   # icons for the controls
```

Copy `PageFlip.jsx` and `PageFlip.css` into your project. The component imports the CSS itself.

## Use

```jsx
import PageFlip from './PageFlip.jsx';

const slides = [
  { src: '/img/one.jpg', alt: 'Describe image one', title: 'Title one', place: 'Subtitle one' },
  { src: '/img/two.jpg', alt: 'Describe image two', title: 'Title two', place: 'Subtitle two' },
];

<div style={{ maxWidth: 900 }}>
  <PageFlip slides={slides} label="Featured places" />
</div>
```

- `slides`: needs at least 2. Images must be same-origin or CORS-enabled, because WebGL can't use cross-origin images as textures otherwise.
- `label`: the carousel's accessible name.
- Size: 16:10 by default. Change `aspect-ratio`, or set a height on `.page-flip`.
- Tuning (top of `PageFlip.jsx`): `FLIP_MS` sets how long a flip takes, `AUTOPLAY_MS` sets the pause between flips, and `dir` in `createRenderer` sets the corner the page lifts from.
- Interaction: arrow keys, drag or swipe (left for next, right for previous), the prev/next buttons, and pause/play. Autoplay pauses when the carousel is off-screen or the tab is hidden.
