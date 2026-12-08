import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CaretLeftIcon as ChevronLeft, CaretRightIcon as ChevronRight, PauseIcon as Pause, PlayIcon as Play, ArrowCounterClockwiseIcon as RotateCcw, XIcon as X } from '@phosphor-icons/react';
import './sector-story.css';

/*
 * "Arrange" story: an animated flowchart narrating how ministries depend on
 * one another — who funds whom, who shares information, who gives counsel.
 * The floating sector tiles glide out of the cloud into a flow layout for
 * each chapter, then return to the cloud for a final whole-of-government view.
 *
 * Relationships are illustrative for this portfolio concept, not an official
 * organisational chart.
 */

const CHAPTER_MS = 6500;

const TYPES = {
  fund: { label: 'Funding' },
  info: { label: 'Information' },
  counsel: { label: 'Counsel' },
  coord: { label: 'Coordination' },
};

/* Ministries are matched by a keyword in their name, so the order of the list
   in main.jsx can change freely. */
const SHORT_NAMES = [
  ['Finance', 'Finance'], ['Trade', 'Trade & Industry'], ['Labour', 'Labour & Jobs'], ['Health', 'Health'],
  ['Education', 'Education'], ['Gender', 'Gender & Social Protection'], ['Youth', 'Youth Development'],
  ['Food and Agriculture', 'Food & Agriculture'], ['Fisheries', 'Fisheries'], ['Lands', 'Lands & Natural Resources'],
  ['Environment', 'Environment & Science'], ['Energy', 'Energy'], ['Roads', 'Roads & Highways'], ['Transport', 'Transport'],
  ['Works', 'Works, Housing & Water'], ['Defence', 'Defence'], ['Interior', 'Interior'], ['Attorney', 'Attorney-General & Justice'],
  ['Foreign', 'Foreign Affairs'], ['Communication', 'Digital & Communication'], ['Local Government', 'Local Government'],
  ['Tourism', 'Tourism & Culture'], ['Sports', 'Sports & Recreation'],
];

const CHAPTERS = [
  {
    title: 'Every cedi starts at Finance',
    text: 'Finance prepares the national budget and releases the funds other ministries use to deliver services.',
    edges: [
      ['Finance', 'Health', 'fund', 'Health budget'],
      ['Finance', 'Education', 'fund', 'Education budget'],
      ['Finance', 'Roads', 'fund', 'Capital projects'],
      ['Finance', 'Local Government', 'fund', 'District transfers'],
    ],
  },
  {
    title: 'From classroom to career',
    text: 'Schools and youth programmes prepare people for work; Labour connects that workforce to industry.',
    edges: [
      ['Education', 'Labour', 'info', 'Skilled graduates'],
      ['Youth', 'Labour', 'coord', 'Youth employment'],
      ['Communication', 'Education', 'info', 'Digital learning'],
      ['Labour', 'Trade', 'info', 'Workforce data'],
    ],
  },
  {
    title: 'From farm to market',
    text: 'Land, farms and fisheries feed trade — and roads carry the harvest to the markets.',
    edges: [
      ['Lands', 'Food and Agriculture', 'coord', 'Land & water access'],
      ['Food and Agriculture', 'Trade', 'info', 'Produce for processing'],
      ['Fisheries', 'Trade', 'info', 'Fish exports'],
      ['Roads', 'Trade', 'coord', 'Market access'],
    ],
  },
  {
    title: 'Counsel from the Attorney-General',
    text: 'Government’s principal legal adviser counsels ministries on agreements, treaties and the law.',
    edges: [
      ['Attorney', 'Finance', 'counsel', 'Advice on agreements'],
      ['Attorney', 'Foreign', 'counsel', 'Treaty advice'],
      ['Attorney', 'Lands', 'counsel', 'Land law advice'],
      ['Interior', 'Attorney', 'info', 'Case files'],
    ],
  },
  {
    title: 'Keeping Ghana safe',
    text: 'Internal and national security work together, informed by diplomacy across the region.',
    edges: [
      ['Foreign', 'Defence', 'info', 'Regional security'],
      ['Defence', 'Interior', 'coord', 'Joint operations'],
      ['Interior', 'Local Government', 'coord', 'Community safety'],
    ],
  },
  {
    title: 'Powering homes and industry',
    text: 'Energy keeps factories, water systems and networks running — within environmental standards.',
    edges: [
      ['Environment', 'Energy', 'counsel', 'Environmental standards'],
      ['Energy', 'Trade', 'coord', 'Power for industry'],
      ['Energy', 'Works', 'coord', 'Power for water'],
      ['Energy', 'Communication', 'coord', 'Power for networks'],
    ],
  },
  {
    title: 'Health starts before the hospital',
    text: 'Safe water, good food and social protection keep people well long before they need a clinic.',
    edges: [
      ['Works', 'Health', 'coord', 'Safe water'],
      ['Food and Agriculture', 'Health', 'info', 'Nutrition'],
      ['Gender', 'Health', 'info', 'Social protection'],
    ],
  },
  {
    title: 'Welcoming the world',
    text: 'Diplomacy, travel, culture and sport bring visitors in and carry Ghana’s story outward.',
    edges: [
      ['Foreign', 'Tourism', 'info', 'Visas & diplomacy'],
      ['Transport', 'Tourism', 'coord', 'Arrivals & travel'],
      ['Sports', 'Tourism', 'coord', 'Major events'],
      ['Tourism', 'Trade', 'info', 'Creative economy'],
    ],
  },
  {
    title: 'The whole of government, connected',
    text: 'Every portfolio relies on others. One starting point helps you find the right one.',
    finale: true,
    edges: [],
  },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function SectorStory({ ministries, positions, mobilePositions, onClose, onFocusSector, initialChapter = 0 }) {
  const layerRef = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [chapter, setChapter] = useState(initialChapter);
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [entered, setEntered] = useState(false);
  const reduced = prefersReducedMotion();

  const find = useMemo(() => {
    const cache = {};
    return key => {
      if (!(key in cache)) cache[key] = ministries.findIndex(m => m.name.includes(key));
      return cache[key];
    };
  }, [ministries]);

  const shortName = i => {
    const hit = SHORT_NAMES.find(([key]) => ministries[i].name.includes(key));
    return hit ? hit[1] : ministries[i].name.replace(/^Ministry of (the )?/, '');
  };

  // Resolve chapter edges to ministry indices, dropping any that don't match
  const chapters = useMemo(() => {
    const resolved = CHAPTERS.map(c => ({
      ...c,
      edges: c.edges
        .map(([from, to, type, label]) => ({ from: find(from), to: find(to), type, label }))
        .filter(e => e.from >= 0 && e.to >= 0),
    }));
    const all = resolved.flatMap(c => c.edges);
    return resolved.map(c => (c.finale ? { ...c, edges: all } : c));
  }, [find]);

  const current = chapters[chapter];
  const isLast = chapter === chapters.length - 1;

  // Track the layer size for pixel-accurate links
  useLayoutEffect(() => {
    const el = layerRef.current;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Start in the cloud, then glide into the first chapter
  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntered(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  // Auto-advance; stops on the finale
  useEffect(() => {
    if (paused || leaving || isLast) return;
    const id = setTimeout(() => setChapter(c => c + 1), CHAPTER_MS);
    return () => clearTimeout(id);
  }, [chapter, paused, leaving, isLast]);

  // Highlight the chapter's lead ministry in the panel's "Selected sector"
  useEffect(() => {
    const lead = current.edges[0]?.from;
    if (!current.finale && lead >= 0) onFocusSector?.(lead);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter]);

  const close = () => {
    setLeaving(true);
    setTimeout(onClose, reduced ? 0 : 620);
  };

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight' && !isLast) setChapter(c => c + 1);
      if (e.key === 'ArrowLeft' && chapter > 0) setChapter(c => c - 1);
    };
    const el = layerRef.current;
    el.addEventListener('keydown', onKey);
    return () => el.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, isLast]);

  /* ---------- Layout ---------- */
  const { w, h } = size;
  const compact = w < 560;
  const cloudPos = compact && mobilePositions ? mobilePositions.map(([x, y]) => ({ x, y })) : positions;
  const home = i => ({ x: (cloudPos[i].x / 100) * w, y: (cloudPos[i].y / 100) * h });

  const flow = useMemo(() => {
    if (!w || !h || current.finale) return null;
    const nodes = [...new Set(current.edges.flatMap(e => [e.from, e.to]))];
    // Layer = longest path from a source
    const layer = Object.fromEntries(nodes.map(n => [n, 0]));
    for (let pass = 0; pass < nodes.length; pass++) {
      current.edges.forEach(e => { layer[e.to] = Math.max(layer[e.to], layer[e.from] + 1); });
    }
    const layers = [];
    nodes.forEach(n => { (layers[layer[n]] ||= []).push(n); });

    const top = compact ? 96 : 74;
    const bottom = h - 14;
    const pos = {};
    let cardW;
    let cardH;
    if (!compact) {
      const colW = w / layers.length;
      cardW = Math.min(188, colW - 118); // leave room for the link pills
      cardH = 50;
      layers.forEach((col, c) => col.forEach((n, r) => {
        pos[n] = { x: colW * (c + 0.5), y: top + ((bottom - top) * (r + 0.5)) / col.length };
      }));
    } else {
      const rowH = (bottom - top) / layers.length;
      const widest = Math.max(...layers.map(l => l.length));
      cardW = Math.min(150, w / widest - 10);
      cardH = 40;
      layers.forEach((row, r) => row.forEach((n, c) => {
        pos[n] = { x: (w * (c + 0.5)) / row.length, y: top + rowH * (r + 0.5) };
      }));
    }
    return { pos, cardW, cardH };
  }, [w, h, current, compact]);

  const placeOf = i => {
    if (!entered || leaving || !flow || !(i in flow.pos)) return home(i);
    return flow.pos[i];
  };
  const isCard = i => entered && !leaving && flow && i in flow.pos;

  /* ---------- Links ---------- */
  const links = !w || !entered || leaving ? [] : current.edges.map((e, k) => {
    const a = placeOf(e.from);
    const b = placeOf(e.to);
    let d;
    let mid;
    if (current.finale) {
      // Gentle arcs between tiles in the cloud
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const nx = -(b.y - a.y) * 0.18;
      const ny = (b.x - a.x) * 0.18;
      d = `M${a.x},${a.y} Q${mx + nx},${my + ny} ${b.x},${b.y}`;
      mid = { x: mx + nx / 2, y: my + ny / 2 };
    } else if (!compact) {
      const half = flow.cardW / 2;
      const sx = a.x + half;
      const tx = b.x - half;
      const cx = (sx + tx) / 2;
      d = `M${sx},${a.y} C${cx},${a.y} ${cx},${b.y} ${tx},${b.y}`;
      mid = { x: cx, y: (a.y + b.y) / 2 };
    } else {
      const half = flow.cardH / 2;
      const sy = a.y + half;
      const ty = b.y - half;
      const cy = (sy + ty) / 2;
      d = `M${a.x},${sy} C${a.x},${cy} ${b.x},${cy} ${b.x},${ty}`;
      // Pills sit by whichever end is unique, so fan-outs and fan-ins don't stack
      const sharedTarget = current.edges.filter(x => x.to === e.to).length > 1;
      mid = sharedTarget ? { x: a.x, y: sy + 15 } : { x: b.x, y: ty - 15 };
    }
    return { ...e, d, mid, key: `${chapter}-${k}` };
  });

  const nodeStyle = i => {
    const p = placeOf(i);
    const card = isCard(i);
    return {
      left: p.x,
      top: p.y,
      width: card ? flow.cardW : undefined,
      '--delay': `${(i % 7) * 18}ms`,
    };
  };

  const involved = new Set(current.edges.flatMap(e => [e.from, e.to]));

  return (
    <div
      ref={layerRef}
      className={`story-layer${entered && !leaving ? ' is-in' : ''}${current.finale ? ' is-finale' : ''}${compact ? ' is-compact' : ''}${reduced ? ' is-reduced' : ''}`}
      role="region"
      aria-roledescription="story"
      aria-label="How government sectors work together"
      tabIndex={-1}
    >
      {/* Caption + controls */}
      <div className="story-caption">
        <div className="story-copy" aria-live="polite">
          <span className="story-step">{String(chapter + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}</span>
          <strong key={`t${chapter}`}>{current.title}</strong>
          <p key={`p${chapter}`}>{current.text}</p>
        </div>
        <div className="story-tools">
          <div className="story-legend" aria-hidden="true">
            {Object.entries(TYPES).map(([k, v]) => <span key={k} className={`legend-${k}`}><i />{v.label}</span>)}
          </div>
          <div className="story-buttons">
            <button type="button" onClick={() => setChapter(c => Math.max(0, c - 1))} disabled={chapter === 0} aria-label="Previous chapter"><ChevronLeft size={14} /></button>
            {isLast
              ? <button type="button" onClick={() => setChapter(0)} aria-label="Replay story"><RotateCcw size={13} /></button>
              : <button type="button" onClick={() => setPaused(p => !p)} aria-label={paused ? 'Play story' : 'Pause story'} aria-pressed={paused}>{paused ? <Play size={13} /> : <Pause size={13} />}</button>}
            <button type="button" onClick={() => setChapter(c => Math.min(chapters.length - 1, c + 1))} disabled={isLast} aria-label="Next chapter"><ChevronRight size={14} /></button>
            <button type="button" className="story-close" onClick={close} aria-label="Close story"><X size={14} /></button>
          </div>
        </div>
        <div className="story-progress" aria-hidden="true">
          {chapters.map((_, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              className={i < chapter ? 'is-done' : i === chapter ? 'is-now' : ''}
              style={i === chapter && !paused && !isLast ? { '--dur': `${CHAPTER_MS}ms` } : undefined}
              onClick={() => setChapter(i)}
            ><i /></button>
          ))}
        </div>
      </div>

      {/* Links */}
      <svg className="story-links" width={w} height={h} aria-hidden="true">
        {links.map(l => (
          <g key={l.key} className={`story-link link-${l.type}`}>
            <path className="link-base" d={l.d} />
            <path className="link-flow" d={l.d} />
            {l.type === 'fund' && !reduced && !current.finale && [0, 1, 2].map(n => (
              <rect key={n} className="link-packet" x="-2.5" y="-2.5" width="5" height="5" rx="1">
                <animateMotion dur="2.4s" begin={`${-n * 0.8}s`} repeatCount="indefinite" path={l.d} />
              </rect>
            ))}
          </g>
        ))}
      </svg>

      {/* Relationship pills */}
      {!current.finale && links.map(l => (
        <span key={`pill-${l.key}`} className={`story-pill pill-${l.type}`} style={{ left: l.mid.x, top: l.mid.y }}>
          <i />{l.label}
        </span>
      ))}

      {/* Moving ministry tiles / cards */}
      <div className="story-nodes" aria-hidden="true">
        {ministries.map((m, i) => {
          const Icon = m.Icon;
          const card = isCard(i);
          const dim = entered && !leaving && !current.finale && !involved.has(i);
          return (
            <div key={m.name} className={`story-node${card ? ' is-card' : ''}${dim ? ' is-dim' : ''}`} style={nodeStyle(i)}>
              <span className="story-tile"><Icon size={card ? 17 : 21} /></span>
              <span className="story-text">
                <b>{shortName(i)}</b>
                {!compact && <small>{m.category}</small>}
              </span>
            </div>
          );
        })}
      </div>

      {/* Screen-reader version of the chapter */}
      <ul className="visually-hidden">
        {!current.finale && current.edges.map((e, k) => (
          <li key={k}>{shortName(e.from)} → {shortName(e.to)}: {e.label} ({TYPES[e.type].label.toLowerCase()})</li>
        ))}
      </ul>

      <p className="story-note">Illustrative relationships for this concept</p>
    </div>
  );
}
