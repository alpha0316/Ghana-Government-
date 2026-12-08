import React, { useCallback, useEffect, useRef, useState } from 'react';
import './PageFlip.css';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

/*
 * Page-curl carousel: the current photo lifts from its top-right corner,
 * rolls over a cylinder like a book page and reveals the next photo.
 * WebGL2 does the curl; plain <img> cross-fades are the fallback
 * (no WebGL2, or prefers-reduced-motion).
 */

const FLIP_MS = 1050;
const AUTOPLAY_MS = 4000; // rest between flips

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5); // top-left origin
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_front;   // page being turned
uniform sampler2D u_under;   // page revealed underneath
uniform float u_frontAspect;
uniform float u_underAspect;
uniform float u_aspect;      // canvas width / height
uniform vec2  u_dir;         // unit direction the page lifts towards
uniform float u_line;        // curl line position along u_dir
uniform float u_radius;      // curl cylinder radius (page-height units)

const float PI = 3.14159265;
const vec3 PAPER = vec3(0.965, 0.955, 0.93);

// object-fit: cover
vec3 cover(sampler2D tex, vec2 q, float texAspect) {
  vec2 uv = vec2(q.x / u_aspect, q.y);
  if (texAspect > u_aspect) uv.x = 0.5 + (uv.x - 0.5) * u_aspect / texAspect;
  else uv.y = 0.5 + (uv.y - 0.5) * texAspect / u_aspect;
  return texture(tex, uv).rgb;
}

bool inPage(vec2 q) {
  return q.x >= 0.0 && q.x <= u_aspect && q.y >= 0.0 && q.y <= 1.0;
}

void main() {
  vec2 p = vec2(v_uv.x * u_aspect, v_uv.y);
  float r = u_radius;
  float x = dot(p, u_dir) - u_line;   // signed distance from the curl line

  vec3 under = cover(u_under, p, u_underAspect);
  // Soft shadow the lifted page casts on the page below
  float shadow = 1.0 - 0.45 * (1.0 - smoothstep(0.0, r * 2.2, x - r * 0.2)) * step(0.0, x);
  vec3 color = under * shadow;

  if (x < 0.0) {
    // Flat, unlifted part of the front page...
    color = cover(u_front, p, u_frontAspect);
    // ...unless the folded-over back of the page lies on top of it
    float s = PI * r - x;
    vec2 q = p + u_dir * (s - x);
    if (inPage(q)) {
      vec3 img = cover(u_front, q, u_frontAspect);
      float lift = smoothstep(0.0, r * 3.0, -x);
      color = mix(PAPER, img, 0.18) * mix(0.92, 1.0, lift);
    } else {
      // Thin shadow just ahead of the fold
      float edge = PI * r - x;
      color *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, r * 0.9, -x)) * step(0.0, edge);
    }
  } else if (x < r) {
    float a = asin(clamp(x / r, 0.0, 1.0));
    // Upper half of the cylinder: back of the page, facing the viewer
    float sUp = r * (PI - a);
    vec2 qUp = p + u_dir * (sUp - x);
    if (inPage(qUp)) {
      vec3 img = cover(u_front, qUp, u_frontAspect);
      float light = 0.78 + 0.22 * sin(a);           // brighter towards the crest
      color = mix(PAPER, img, 0.18) * light;
    } else {
      // Lower half: front of the page curving up and away
      float sLo = r * a;
      vec2 qLo = p + u_dir * (sLo - x);
      if (inPage(qLo)) {
        vec3 img = cover(u_front, qLo, u_frontAspect);
        color = img * (1.0 - 0.45 * pow(x / r, 2.0));
      }
    }
  }

  outColor = vec4(color, 1.0);
}
`;

const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}

/* Creates the WebGL renderer. Returns null when WebGL2 isn't available. */
function createRenderer(canvas, slides, onReady) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true });
  if (!gl) return null;

  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (err) {
    console.warn('Page flip shader failed, using fade fallback.', err);
    return null;
  }
  gl.useProgram(program);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const u = name => gl.getUniformLocation(program, name);
  const U = {
    front: u('u_front'), under: u('u_under'), frontAspect: u('u_frontAspect'), underAspect: u('u_underAspect'),
    aspect: u('u_aspect'), dir: u('u_dir'), line: u('u_line'), radius: u('u_radius'),
  };
  gl.uniform1i(U.front, 0);
  gl.uniform1i(U.under, 1);

  // Lift towards the top-right corner, like a page being turned
  const dir = [1, -0.24];
  const len = Math.hypot(dir[0], dir[1]);
  dir[0] /= len; dir[1] /= len;
  gl.uniform2fv(U.dir, dir);

  const textures = slides.map(() => null);
  let loaded = 0;
  slides.forEach((slide, i) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      textures[i] = { tex, aspect: img.naturalWidth / img.naturalHeight };
      if (++loaded === slides.length) onReady();
    };
    img.src = slide.src;
  });

  let aspect = 1;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    aspect = Math.max(0.1, width / Math.max(1, height));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  /* progress 0 = front page flat, 1 = fully turned away */
  const draw = (frontIdx, underIdx, progress) => {
    const f = textures[frontIdx];
    const b = textures[underIdx] || f;
    if (!f) return;
    const corners = [[0, 0], [aspect, 0], [0, 1], [aspect, 1]].map(([x, y]) => x * dir[0] + y * dir[1]);
    const maxD = Math.max(...corners);
    const minD = Math.min(...corners);
    const radius = 0.07 + 0.11 * Math.sin(Math.PI * Math.min(1, progress * 1.15));
    const line = maxD + (minD - radius - 0.05 - maxD) * progress;

    gl.uniform1f(U.aspect, aspect);
    gl.uniform1f(U.line, line);
    gl.uniform1f(U.radius, radius);
    gl.uniform1f(U.frontAspect, f.aspect);
    gl.uniform1f(U.underAspect, b.aspect);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const dispose = () => gl.getExtension('WEBGL_lose_context')?.loseContext();
  return { resize, draw, dispose };
}

export default function PageFlip({ slides, label = 'Image carousel' }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const anim = useRef({ current: 0, raf: 0, busy: false, drag: null, frame: null });
  const [index, setIndex] = useState(0);
  const [glReady, setGlReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [retry, setRetry] = useState(0);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const useGL = glReady && !reduceMotion;

  const n = slides.length;
  const wrap = i => (i + n) % n;

  const render = (front, under, progress) => {
    anim.current.frame = [front, under, progress];
    rendererRef.current?.draw(front, under, progress);
  };

  /* Animate progress between two values, then settle on `finalIndex` */
  const run = (front, under, from, to, finalIndex, duration = FLIP_MS) => {
    const a = anim.current;
    cancelAnimationFrame(a.raf);
    a.busy = true;
    const start = performance.now();
    const span = Math.abs(to - from);
    const ms = Math.max(240, duration * span);
    const step = () => {
      const t = Math.min(1, Math.max(0, (performance.now() - start) / ms));
      render(front, under, from + (to - from) * easeInOut(t));
      if (t < 1) a.raf = requestAnimationFrame(step);
      else {
        a.busy = false;
        a.current = finalIndex;
        render(finalIndex, finalIndex, 0);
        setIndex(finalIndex);
      }
    };
    a.raf = requestAnimationFrame(step);
  };

  const go = useCallback(delta => {
    const a = anim.current;
    if (a.busy) return;
    const from = a.current;
    const to = wrap(from + delta);
    if (!useGL) { a.current = to; setIndex(to); return; }
    if (delta > 0) run(from, to, 0, 1, to);   // turn the current page away
    else run(to, from, 1, 0, to);             // bring the previous page back down
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useGL, n]);

  // Set up WebGL
  useEffect(() => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    const renderer = createRenderer(canvas, slides, () => {
      setGlReady(true);
      render(anim.current.current, anim.current.current, 0);
    });
    if (!renderer) return;
    rendererRef.current = renderer;
    const ro = new ResizeObserver(() => {
      renderer.resize();
      const f = anim.current.frame;
      if (f) renderer.draw(...f);
    });
    ro.observe(canvas);
    renderer.resize();
    return () => {
      cancelAnimationFrame(anim.current.raf);
      ro.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause autoplay when off-screen or the tab is hidden
  useEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    const vis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, []);

  // Autoplay (curl, or cross-fade under reduced motion). Only the pause button,
  // being off-screen or a hidden tab stops it.
  useEffect(() => {
    if (paused || !inView || !tabVisible) return;
    const id = setTimeout(() => {
      // Mid-drag or mid-flip: try again later instead of stalling autoplay
      if (anim.current.busy || anim.current.drag) setRetry(r => r + 1);
      else go(1);
    }, AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [index, paused, inView, tabVisible, go, retry]);

  /* Drag / swipe to turn: left = next page, right = previous */
  const onPointerDown = e => {
    if (!useGL || anim.current.busy || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    anim.current.drag = { x: e.clientX, width: e.currentTarget.clientWidth, dir: 0, progress: 0 };
  };
  const onPointerMove = e => {
    const d = anim.current.drag;
    if (!d) return;
    const dx = (d.x - e.clientX) / d.width;
    if (!d.dir && Math.abs(dx) > 0.01) d.dir = dx > 0 ? 1 : -1;
    if (!d.dir) return;
    const cur = anim.current.current;
    const amount = Math.min(1, Math.max(0, dx * d.dir * 1.3));
    if (d.dir > 0) { d.progress = amount; render(cur, wrap(cur + 1), amount); }
    else { d.progress = 1 - amount; render(wrap(cur - 1), cur, 1 - amount); }
  };
  const onPointerUp = () => {
    const d = anim.current.drag;
    anim.current.drag = null;
    if (!d || !d.dir) return;
    const cur = anim.current.current;
    if (d.dir > 0) {
      const next = wrap(cur + 1);
      if (d.progress > 0.28) run(cur, next, d.progress, 1, next);
      else run(cur, next, d.progress, 0, cur);
    } else {
      const prev = wrap(cur - 1);
      if (d.progress < 0.72) run(prev, cur, d.progress, 0, prev);
      else run(prev, cur, d.progress, 1, cur);
    }
  };

  const onKeyDown = e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };

  const slide = slides[index];

  return (
    <div
      className="page-flip"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      <div className="page-flip-stack" aria-hidden={useGL}>
        {slides.map((s, i) => (
          <img key={s.src} src={s.src} alt={s.alt} className={i === index ? 'is-current' : ''} draggable={false} />
        ))}
      </div>
      <canvas
        ref={canvasRef}
        className={`page-flip-canvas${useGL ? ' is-ready' : ''}`}
        role="img"
        aria-label={slide.alt}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />

      <div className="page-flip-controls">
        <button type="button" onClick={() => go(-1)} aria-label="Previous slide"><ChevronLeft size={16} strokeWidth={2} /></button>
        <p aria-live={paused ? 'polite' : 'off'}>
          <span className="page-flip-title">{slide.title}</span>
          <span className="page-flip-place">{slide.place}</span>
          <span className="page-flip-count">{String(index + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</span>
        </p>
        <button type="button" onClick={() => go(1)} aria-label="Next slide"><ChevronRight size={16} strokeWidth={2} /></button>
        <button type="button" className="page-flip-toggle" onClick={() => setPaused(p => !p)} aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} aria-pressed={paused}>
          {paused ? <Play size={14} strokeWidth={2} /> : <Pause size={14} strokeWidth={2} />}
        </button>
      </div>
    </div>
  );
}
