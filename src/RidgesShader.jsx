import React, { useEffect, useRef } from 'react';

/*
 * "Azure flowing ridges" background shader — a direct GLSL port of the
 * Figma shader (WGSL), using the values from the Figma shader panel.
 */
const DEFAULTS = {
  blueColor: '#E6B93E',     // Blue color (100%)
  backgroundColor: '#FFFFFF', // Background (100%)
  motionSpeed: 0.35,
  waveSpacing: 3.4,         // %
  waveStrength: 0.55,
  ridgeAngle: -22,          // degrees
  softness: 0.45,
  fadePosition: [50, 24],   // %, x / y from top-left
};

const VERT = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  // uv origin top-left, matching Figma
  v_uv = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
out vec4 outColor;

uniform vec2  ptDims;
uniform float time;
uniform vec4  blueColor;
uniform vec4  backgroundColor;
uniform float motionSpeed;
uniform float waveSpacing;
uniform float waveStrength;
uniform float ridgeAngle;
uniform float softness;
uniform vec2  fadePosition;

void main() {
  vec2 uv = v_uv;
  float shortSide = min(ptDims.x, ptDims.y);
  vec2 p = (uv - vec2(0.5)) * ptDims / shortSide;
  float theta = ridgeAngle * 0.01745329252;

  float along  = cos(theta) * p.x - sin(theta) * p.y;
  float across = sin(theta) * p.x + cos(theta) * p.y;
  float t = time * motionSpeed;

  float bend =
      0.045 * sin(along * 6.0 - t * 0.55 + across * 1.4)
    + 0.017 * sin(along * 11.0 + t * 0.32 + across * 2.0)
    + 0.012 * sin(along * 3.1 + across * 5.0 - t * 0.23);

  float spacing = max(waveSpacing * 0.01, 0.001);
  float phase = (across + bend - t * 0.009) / spacing;

  float cell = fract(phase);
  float distanceToRidge = min(cell, 1.0 - cell);
  float aa = min(fwidth(phase), 0.16);

  float crestWidth = mix(0.045, 0.13, softness);
  float crest = 1.0 - smoothstep(
    crestWidth,
    crestWidth + mix(0.045, 0.17, softness) + aa,
    distanceToRidge
  );

  float shoulder = exp(-distanceToRidge * distanceToRidge / 0.065);
  float relief = mix(0.76, 1.0, 0.5 + 0.5 * sin(phase * 6.2831853 + 0.7));

  vec2 fadeOrigin = fadePosition / 100.0;
  float fadeAxis = uv.y - fadeOrigin.y + 0.18 * (uv.x - fadeOrigin.x);
  float envelope = smoothstep(0.0, 0.65, fadeAxis);

  float ink = clamp(
    envelope * waveStrength
    * (crest * 0.82 + shoulder * 0.18)
    * relief * blueColor.a,
    0.0, 1.0
  );

  vec3 rgb = mix(backgroundColor.rgb, blueColor.rgb, ink);
  float alpha = mix(backgroundColor.a, 1.0, ink);
  outColor = vec4(rgb * alpha, alpha); // premultiplied for the canvas
}
`;

const hexToRgba = (hex, a = 1) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a];
};

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}

export default function RidgesShader(props) {
  const canvasRef = useRef(null);
  const opts = { ...DEFAULTS, ...props };

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl2', { antialias: false });
    if (!gl) { canvas.remove(); return; } // CSS stripes stay visible as a fallback

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    } catch (err) {
      console.warn('Ridges shader failed, using CSS fallback.', err);
      canvas.remove();
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = name => gl.getUniformLocation(program, name);
    gl.uniform4fv(u('blueColor'), hexToRgba(opts.blueColor));
    gl.uniform4fv(u('backgroundColor'), hexToRgba(opts.backgroundColor));
    gl.uniform1f(u('motionSpeed'), opts.motionSpeed);
    gl.uniform1f(u('waveSpacing'), opts.waveSpacing);
    gl.uniform1f(u('waveStrength'), opts.waveStrength);
    gl.uniform1f(u('ridgeAngle'), opts.ridgeAngle);
    gl.uniform1f(u('softness'), opts.softness);
    gl.uniform2fv(u('fadePosition'), opts.fadePosition);
    const uDims = u('ptDims');
    const uTime = u('time');

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uDims, Math.max(1, width), Math.max(1, height)); // CSS points, like Figma
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let visible = true;
    const start = performance.now();
    const draw = now => {
      gl.uniform1f(uTime, reduceMotion.matches ? 0 : (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const loop = now => {
      draw(now);
      raf = visible && !reduceMotion.matches ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

    const ro = new ResizeObserver(() => { resize(); draw(performance.now()); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) kick(); });
    io.observe(canvas);
    reduceMotion.addEventListener?.('change', kick);

    resize();
    kick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      reduceMotion.removeEventListener?.('change', kick);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
    // Parameters are static for this page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={canvasRef} className="ridges-shader" aria-hidden="true" />;
}
