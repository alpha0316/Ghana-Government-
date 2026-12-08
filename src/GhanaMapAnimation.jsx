import { useEffect, useRef } from 'react';

/* Animated West Africa map (Figma Play-Ground 32525:54).
   Border lights run toward Ghana, its edge flashes, then the flag is revealed band by band.
   Loops every 5s as in the Figma timeline.

   Smoothness notes:
   - The rAF loop writes SVG attributes directly (no React re-render per frame).
   - The map PNG is a separate <img> layer, so only the small vector overlay repaints.
   - Glow is a wide translucent under-stroke instead of an SVG blur filter (blur per frame is costly).
   - Routes are smoothed into curves, and head/tail motion is eased.

   Coordinates are in the 720 × 504 Figma frame; our PNG is 2880 × 1998 (720 × 499.5),
   so the overlay viewBox starts at y = 4.25 to line up with it. */

const LOOP = 5;
const INTRO_AT = 3.95;   // first flag reveal finished: the hero content can appear

// [start s, arrival s, route points]
const ROUTES = [
  [0.58, 2.50, '153,169 165,166 174,164 181,165 187,171 195,173 199,180 204,184 210,187 213,193 212,201 216,207 220,210 222,216 220,220 224,223 230,224 234,221 239,224 245,220 250,219 255,222 258,229 262,232 262,238 265,242 264,246 267,248 272,244 276,248 281,247 286,244 290,247 298,242 303,245 306,247 310,251 316,253 323,251 333,251 338,254'],
  [0.36, 2.19, '259,3 259,23 280,35 308,53 333,69 357,84 379,98 392,106 394,111 400,113 403,117 410,119 416,121 421,124 422,134 434,132 434,172 430,177 424,182 393,182 389,185 378,186 369,188 359,193 349,200 341,205 328,208 324,212 320,222 314,226 310,234 308,241 306,247'],
  [1.72, 2.50, '574,209 570,210 566,207 560,204 557,204 552,209 545,210 538,207 530,207 521,207 513,211 506,214 497,215 489,212 481,208 474,207 468,212 464,212 459,205 451,202 442,202 435,205 432,212 428,216 426,225 421,225 416,222 412,221 408,225 407,229 403,232 396,232 392,236 388,239 380,240'],
  [0.22, 1.72, '511,3 510,31 505,35 506,41 512,47 514,56 520,59 529,60 534,64 539,73 562,73 572,76 581,81 585,80 584,99 589,109 596,114 594,120 591,133 589,158 585,164 576,175 569,181 566,187 560,192 559,197 562,202 567,206 574,209'],
  [0.14, 1.39, '718,120 709,120 708,126 708,175 704,177 694,177 690,187 685,191 684,198 681,202 682,206 679,214 684,214 686,226 694,237 690,240 681,241 675,251 669,253 666,257 657,260 643,262 639,267 640,271 630,274 621,276 615,279 608,278 602,281 594,283 588,283'],
  [0.10, 1.39, '679,499 677,475 673,465 667,465 663,461 658,465 647,463 644,475 626,478 616,476 609,468 606,456 602,450 548,450 548,441 555,435 562,438 568,433 575,437 583,433 593,427 598,420 601,404 606,394 615,388 621,381 622,366 627,346 632,335 636,331 627,331 620,333 615,335 608,330 603,334 599,340 593,337 588,333 582,323 578,315 577,305 582,295 586,291 588,283'],
  [1.39, 1.72, '588,283 585,272 582,266 577,264 573,262 571,257 574,252 587,250 586,245 582,239 581,233 583,226 581,220 578,216 574,209'],
  [0.10, 0.46, '149,102 200,102 200,92 198,85 200,78 206,75 214,74 215,38 260,38 260,23 259,23'],
];

const GHANA_EDGE = '334,256 334,248 336,243 338,239 343,237 351,237 359,238 369,239 373,236 377,236 379,240 382,246 385,257 386,272 387,287 389,297';

// Land-coloured covers fade away to reveal the flag already in the PNG (red, yellow + star, green).
const REVEALS = [
  [2.65, 2.97, '339.1,240.5 345.1,239.3 367.6,240.7 371.8,238.4 373.5,238.1 374.1,238.8 375,243.3 380.6,249.5 383.8,262.7 366.2,262.6 361.5,263.6 360.3,262 343.5,262.5 341.2,245.5'],
  [3.10, 3.43, '343.5,262.5 360.3,262 361.5,263.6 366.2,262.6 383.8,262.7 384.9,290.8 374,291.1 370.5,290.3 359.9,291 352.8,290.5 336.1,291 341.7,278.3 346.6,273.3'],
  [3.56, 3.91, '336.1,291 352.8,290.5 359.9,291 370.5,290.3 374,291.1 384.9,290.8 386.5,295.2 390.8,299.7 391.3,301.7 389.9,302.7 382.4,303.1 379.6,303.9 366.8,310.2 359.7,311.5 350.4,316 342.7,313.4 342.4,306.8 337.3,299.6 336.2,295.5'],
];

// The map's land is ~20% opaque #e0e0d6; this is that colour composited over the white page.
const COVER = '#f9f9f7';
const GOLD = '#fbbf24';

/* Turn a point list into a smooth cubic path. Control points are scaled by neighbouring
   segment lengths so short wiggles next to long straights don't overshoot. */
function smoothPath(pointList, smoothing = 0.5) {
  const p = pointList.split(' ').map(pair => pair.split(',').map(Number));
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6;
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const d01 = dist(p0, p1), d12 = dist(p1, p2), d23 = dist(p2, p3);
    const k1 = (smoothing * d12) / (d01 + d12), k2 = (smoothing * d12) / (d12 + d23);
    const c1 = [p1[0] + (p2[0] - p0[0]) * k1, p1[1] + (p2[1] - p0[1]) * k1];
    const c2 = [p2[0] - (p3[0] - p1[0]) * k2, p2[1] - (p3[1] - p1[1]) * k2];
    d += `C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

const ROUTE_PATHS = ROUTES.map(([start, end, points]) => ({
  start, end, d: smoothPath(points), tailDelay: Math.min(0.31, (end - start) * 0.66),
}));
const EDGE_PATH = smoothPath(GHANA_EDGE);

const clamp01 = x => Math.max(0, Math.min(1, x));
const progress = (t, start, end) => clamp01((t - start) / (end - start));
const smooth = x => x * x * (3 - 2 * x);              // smoothstep, for fades
const glide = x => (1 - Math.cos(Math.PI * x)) / 2;   // gentle ease-in-out, for the travelling lights
const easeOutCubic = x => 1 - (1 - x) ** 3;

// Portrait frame inside Ghana (viewBox units). Its top sits a little below Ghana's northern
// border so faces stay clear of the ask box that overlaps the top of the country at 1440px.
const PORTRAIT = { x: 336.6, y: 248, width: 51.4, height: 70 };

export default function GhanaMapAnimation({ mapSrc, className, onIntroDone, portraits = [], active = -1, leaving = -1 }) {
  const svgRef = useRef(null);
  const introRef = useRef(onIntroDone);
  introRef.current = onIntroDone;
  const coverRefs = useRef([]);
  const routeRefs = useRef([]);   // [halo, core] per route
  const edgeRefs = useRef([]);    // [halo, core]

  useEffect(() => {
    const setDash = (el, visible, offset, opacity) => {
      el.setAttribute('stroke-dasharray', `${visible.toFixed(4)} 2`);
      el.setAttribute('stroke-dashoffset', (-offset).toFixed(4));
      el.setAttribute('opacity', opacity.toFixed(3));
    };

    const render = t => {
      REVEALS.forEach(([start, end], i) => {
        coverRefs.current[i].setAttribute('opacity', (1 - smooth(progress(t, start, end))).toFixed(3));
      });

      ROUTE_PATHS.forEach(({ start, end, tailDelay }, i) => {
        const head = glide(progress(t, start, end));
        const tail = glide(progress(t, start + tailDelay, end + tailDelay));
        const opacity = head > tail
          ? smooth(progress(t, start, start + 0.12)) * (1 - smooth(progress(t, end, end + tailDelay)))
          : 0;
        const [halo, core] = routeRefs.current[i];
        setDash(halo, Math.max(0, head - tail), tail, opacity * 0.28);
        setDash(core, Math.max(0, head - tail), tail, opacity);
      });

      const draw = easeOutCubic(progress(t, 2.40, 2.68));
      const edgeOpacity = smooth(progress(t, 2.40, 2.60)) * (1 - smooth(progress(t, 2.76, 3.94)));
      const [edgeHalo, edgeCore] = edgeRefs.current;
      setDash(edgeHalo, draw, 0, edgeOpacity * 0.3);
      setDash(edgeCore, draw, 0, edgeOpacity);
    };

    let introDone = false;
    const finishIntro = () => { if (!introDone) { introDone = true; introRef.current?.(); } };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { render(LOOP); finishIntro(); return undefined; }
    // Safety net: never hold the hero hidden for long if the map can't play (e.g. scrolled away on load).
    const fallback = window.setTimeout(finishIntro, (INTRO_AT + 1.5) * 1000);

    render(0);
    let frame = 0;
    let origin = null;   // timeline start, shifted on resume so the loop continues where it paused
    let pausedAt = 0;
    const tick = now => {
      if (origin === null) origin = now - pausedAt * 1000;
      const elapsed = (now - origin) / 1000;
      render(elapsed % LOOP);
      if (elapsed >= INTRO_AT) finishIntro();
      frame = requestAnimationFrame(tick);
    };
    const start = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const stop = () => {
      if (!frame) return;
      cancelAnimationFrame(frame); frame = 0;
      if (origin !== null) pausedAt = ((performance.now() - origin) / 1000) % LOOP;
      origin = null;
    };

    // Only run while the map is on screen.
    const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    observer.observe(svgRef.current);
    return () => { observer.disconnect(); stop(); window.clearTimeout(fallback); };
  }, []);

  return (
    <div className={className} aria-hidden="true">
      <img className="hero-map-image" src={mapSrc} alt="" />
      <svg ref={svgRef} className="hero-map-overlay" viewBox="0 4.25 720 499.5">
        {REVEALS.map(([start, , points], i) => (
          <polygon key={start} ref={el => { coverRefs.current[i] = el; }} points={points}
            fill={COVER} stroke={COVER} strokeWidth="0.8" strokeLinejoin="round" />
        ))}

        {/* Scene portraits, clipped to Ghana's outline (the union of the three flag bands). */}
        <defs>
          <clipPath id="ghana-outline">
            {REVEALS.map(([start, , points]) => <polygon key={start} points={points} />)}
          </clipPath>
          <linearGradient id="ghana-portrait-bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6efdf" />
            <stop offset="1" stopColor="#e6d8b8" />
          </linearGradient>
        </defs>
        <g clipPath="url(#ghana-outline)">
          {portraits.map((src, i) => src && (
            <g key={src} className={`ghana-portrait${i === active ? ' is-active' : ''}${i === leaving && i !== active ? ' is-leaving' : ''}`}>
              <rect x="330" y="232" width="66" height="90" fill="url(#ghana-portrait-bg)" />
              <image href={src} {...PORTRAIT} preserveAspectRatio="xMidYMax slice" />
            </g>
          ))}
        </g>

        <g fill="none" stroke={GOLD} strokeLinecap="round" strokeLinejoin="round">
          {ROUTE_PATHS.map(({ d }, i) => (
            <g key={i}>
              <path ref={el => { (routeRefs.current[i] ||= [])[0] = el; }} d={d} pathLength="1" strokeWidth="2.6" opacity="0" />
              <path ref={el => { (routeRefs.current[i] ||= [])[1] = el; }} d={d} pathLength="1" strokeWidth="0.8" opacity="0" />
            </g>
          ))}
          <path ref={el => { edgeRefs.current[0] = el; }} d={EDGE_PATH} pathLength="1" strokeWidth="3" opacity="0" />
          <path ref={el => { edgeRefs.current[1] = el; }} d={EDGE_PATH} pathLength="1" strokeWidth="1.1" opacity="0" />
        </g>
      </svg>
    </div>
  );
}
