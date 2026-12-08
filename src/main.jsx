import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IconContext, ArrowRightIcon as ArrowRight, BriefcaseIcon as BriefcaseBusiness, CalendarBlankIcon as Calendar, WarningCircleIcon as CircleAlert, HouseIcon as House, PlusIcon as Plus, UsersIcon as Users, BankIcon as Landmark, CoinsIcon as Coins, StethoscopeIcon as Stethoscope, ShieldIcon as Shield, BookOpenIcon as BookOpen, LightningIcon as Zap, PathIcon as Route, BusIcon as Bus, TrophyIcon as Trophy, ScalesIcon as Scale, GlobeHemisphereWestIcon as Globe2, CpuIcon as Cpu, LeafIcon as Leaf, HouseLineIcon as Home, PlantIcon as Sprout, FishIcon as Fish, StorefrontIcon as Store, PaletteIcon as Palette, SparkleIcon as Sparkles } from '@phosphor-icons/react';
import RidgesShader from './RidgesShader.jsx';
import PageFlip from './PageFlip.jsx';
import SectorStory from './SectorStory.jsx';
import GhanaMapAnimation from './GhanaMapAnimation.jsx';
import './styles.css';

const places = [
  { src: '/images/places/black-star-square.jpg', alt: 'Black Star Square in Accra, Ghana', title: 'Black Star Square', place: 'Accra · Greater Accra' },
  { src: '/images/places/independence-arch.jpg', alt: 'Independence Arch in Accra, Ghana', title: 'Independence Arch', place: 'Accra · Greater Accra' },
  { src: '/images/places/cape-coast-castle.jpg', alt: 'Cape Coast Castle on the Gulf of Guinea', title: 'Cape Coast Castle', place: 'Cape Coast · Central Region' },
  { src: '/images/places/coast-sunset.jpg', alt: 'Sunset on the Ghanaian coast', title: 'Ghana’s Coastline', place: 'Gulf of Guinea' },
];

/* Round Ghana flag used in the wordmark, tour chip and search prompt */
function GhanaFlag({ size = 18 }) {
  return (
    <svg className="ghana-flag" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs><clipPath id="flag-circle"><circle cx="12" cy="12" r="12" /></clipPath></defs>
      <g clipPath="url(#flag-circle)">
        <rect width="24" height="8" fill="#CE1126" />
        <rect y="8" width="24" height="8" fill="#FCD116" />
        <rect y="16" width="24" height="8" fill="#006B3F" />
        <path d="m12 8.6 1 2.9h3l-2.4 1.8.9 2.9-2.5-1.8-2.5 1.8.9-2.9L8 11.5h3z" fill="#000" />
      </g>
    </svg>
  );
}

/* Calendar icon with the "12" date shown in the design */
function CalendarTwelve({ size = 18 }) {
  return (
    <span className="calendar-12" style={{ width: size, height: size }} aria-hidden="true">
      <Calendar size={size} />
      <b>12</b>
    </span>
  );
}

const navItems = [
  { label: 'Home', href: '#top', Icon: House },
  { label: 'Jobs', href: '#jobs', Icon: BriefcaseBusiness },
  { label: 'Event', href: '#events', Icon: CalendarTwelve },
  { label: 'Networks', href: '#networks', Icon: Users },
];

const ministryLogoUrls = {
  'Ministry of Finance': 'https://neip.gov.gh/assets/images/logos/MoF.png',
  'Ministry of Trade, Agribusiness and Industry': 'https://pbs.twimg.com/profile_images/1930628803874684928/MNXmB98q_400x400.jpg',
  'Ministry of Labour, Jobs and Employment': '/images/ministries/labour-jobs-employment.webp',
  'Ministry of Health': 'https://moh.gov.gh/wp-content/uploads/2023/09/moh.png',
  'Ministry of Education': 'https://nofeesstress.sltf.gov.gh/assets/Ministry-of-Education-BITjzg-n.png',
  'Ministry of Gender, Children and Social Protection': 'https://pbs.twimg.com/profile_images/1380560243806105600/DQa96Fq3_400x400.jpg',
  'Ministry of Youth Development and Empowerment': 'https://pbs.twimg.com/profile_images/1900584087376609280/ZtH945Ig_400x400.jpg',
  'Ministry of Food and Agriculture': 'https://mofa.gov.gh/site/images/logo-mofa-banner.png',
  'Ministry of Fisheries and Aquaculture': 'https://pbs.twimg.com/profile_images/1429751003839148033/9aaIkTIw.jpg',
  'Ministry of Lands and Natural Resources': 'https://www.earlgold.com/_astro/mlnr.YwDKVTmW_6SFh6.webp',
  'Ministry of Environment, Science and Technology': '/images/ministries/environment-science-technology.webp',
  'Ministry of Energy and Green Transition': 'https://pbs.twimg.com/profile_images/1948739825982484480/OIihBBRb.jpg',
  'Ministry of Roads and Highways': '/images/ministries/roads-highways.webp',
  'Ministry of Transport': 'https://transportghana.com.gh/images/mot.png',
  'Ministry of Works, Housing and Water Resources': 'https://pbs.twimg.com/profile_images/1882547907804512256/ibWzdaup.jpg',
  'Ministry of Defence': 'https://ghanaremembers.com/images/http/article_images/public/mod.png/7aad8351468b28003267c992a02e4964/mod.webp',
  'Ministry of the Interior': 'https://cdn.brandfetch.io/idwvBeC_TM/w/1500/h/500/id_IiTkBy4.jpeg?c=1bxid64Mup7aczewSAYMX&t=1768622574068',
  'Office of the Attorney-General and Ministry of Justice': 'https://www.ghanayello.com/img/gh/r/1724405642-52-law-reform-commission.jpg',
  'Ministry of Foreign Affairs': 'https://scholarships.gov.gh/images/img/Ministry-of-Foreign-Affairs.png',
  'Ministry of Communication, Digital Technology and Innovations': 'https://bestforum.mesti.gov.gh/static/media/moc.d14755cdefffb3898bed.jpg',
  'Ministry of Local Government, Chieftaincy and Religious Affairs': 'https://pbs.twimg.com/profile_images/1906377925756129280/GEt5yMpN.jpg',
  'Ministry of Tourism, Culture and Creative Arts': '/images/ministries/tourism-culture-creative-arts.webp',
  'Ministry of Sports and Recreation': 'https://pbs.twimg.com/profile_images/1895035737956925440/dqT96wtW.jpg',
};

const ministryOffices = [
  ['Finance', 'Economy', Coins], ['Trade, Agribusiness and Industry', 'Economy', Store], ['Labour, Jobs and Employment', 'Economy', BriefcaseBusiness],
  ['Health', 'People & public services', Stethoscope], ['Education', 'People & public services', BookOpen], ['Gender, Children and Social Protection', 'People & public services', Users], ['Youth Development and Empowerment', 'People & public services', Sparkles],
  ['Food and Agriculture', 'Food & natural resources', Sprout], ['Fisheries and Aquaculture', 'Food & natural resources', Fish], ['Lands and Natural Resources', 'Food & natural resources', Leaf], ['Environment, Science and Technology', 'Food & natural resources', Zap],
  ['Energy and Green Transition', 'Infrastructure & energy', Zap], ['Roads and Highways', 'Infrastructure & energy', Route], ['Transport', 'Infrastructure & energy', Bus], ['Works, Housing and Water Resources', 'Infrastructure & energy', Home],
  ['Defence', 'Security & justice', Shield], ['the Interior', 'Security & justice', Shield], ['Attorney-General and Ministry of Justice', 'Security & justice', Scale],
  ['Foreign Affairs', 'Governance & diplomacy', Globe2], ['Communication, Digital Technology and Innovations', 'Governance & diplomacy', Cpu], ['Local Government, Chieftaincy and Religious Affairs', 'Governance & diplomacy', Landmark],
  ['Tourism, Culture and Creative Arts', 'Culture & recreation', Palette], ['Sports and Recreation', 'Culture & recreation', Trophy],
].map(([name, category, Icon]) => {
  const fullName = name === 'Attorney-General and Ministry of Justice' ? 'Office of the Attorney-General and Ministry of Justice' : `Ministry of ${name}`;
  return { name: fullName, category, Icon, logoUrl: ministryLogoUrls[fullName] };
});

const sectorPositions = ministryOffices.map((_, index) => ({
  x: 7 + (index % 6) * 17 + [1, -2, 3, -1, 2, -3][index % 6],
  y: 13 + Math.floor(index / 6) * 25 + [0, 3, -2, 2, -1, 1][index % 6],
}));
const mobileSectorPositions = [
  [12, 9], [38, 12], [64, 8], [90, 11], [22, 27], [49, 25], [76, 29], [94, 26],
  [11, 45], [39, 42], [66, 47], [88, 44], [22, 63], [50, 60], [77, 65], [95, 62],
  [11, 81], [39, 78], [66, 83], [89, 80], [24, 94], [54, 91], [84, 95],
];

/* Arrange: cluster ministries by sector group (centres in % of the cloud) */
const GROUP_LABELS = {
  'Economy': 'Economy', 'People & public services': 'People', 'Food & natural resources': 'Food & Land',
  'Infrastructure & energy': 'Infrastructure', 'Security & justice': 'Security & Justice',
  'Governance & diplomacy': 'Governance', 'Culture & recreation': 'Culture',
};
const sectorGroups = [...new Set(ministryOffices.map(m => m.category))];
const GROUP_CENTRES = [[13, 28], [38, 28], [63, 28], [88, 28], [25, 79], [50, 79], [75, 79]];
const GROUP_CENTRES_MOBILE = [[18, 17], [50, 17], [82, 17], [18, 51], [50, 51], [82, 51], [50, 85]];
const groupLayout = ministryOffices.map((ministry, index) => {
  const group = sectorGroups.indexOf(ministry.category);
  const members = ministryOffices.filter(m => m.category === ministry.category);
  const k = members.indexOf(ministry);
  const cols = members.length === 1 ? 1 : 2;
  const rows = Math.ceil(members.length / cols);
  const row = Math.floor(k / cols);
  const lonely = cols === 2 && row === rows - 1 && members.length % 2 === 1;
  return { group, gc: lonely ? 0 : (k % cols) - (cols - 1) / 2, gr: row - (rows - 1) / 2, index };
});
const groupRows = sectorGroups.map(g => Math.ceil(ministryOffices.filter(m => m.category === g).length / 2));

function SectorsPanel() {
  const [arranged, setArranged] = useState(false);
  const [storyOpen, setStoryOpen] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [picked, setPicked] = useState(3);
  const selectedSector = ministryOffices[picked];
  const controls = [
    { label: 'Connect', Icon: House, active: storyOpen, onClick: () => { setArranged(false); setStoryOpen(value => !value); } },
    { label: 'Arrange', Icon: BriefcaseBusiness, active: arranged, onClick: () => { setStoryOpen(false); setArranged(value => !value); } },
    { label: 'Shake', Icon: CalendarTwelve, active: shaking, onClick: () => {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 520);
    } },
    { label: 'Pick By Random', Icon: Users, onClick: () => {
      const choices = ministryOffices.map((_, index) => index).filter(index => index !== picked);
      setPicked(choices[Math.floor(Math.random() * choices.length)]);
    } },
  ];

  return (
    <section className="sectors-panel" id="networks" aria-labelledby="sectors-title">
      <div className="sectors-heading"><div><h2 id="sectors-title">Government sectors and offices</h2><p>One floating mark for every ministry portfolio.</p></div><span className="office-count">23 SECTORS</span></div>
      <div className={`sector-cloud${arranged ? ' is-grouped' : ''}${storyOpen ? ' is-story' : ''}${shaking ? ' is-shaking' : ''}`} role="group" aria-label="All 23 government ministry sectors">
        <span className="sector-orbit" aria-hidden="true" />
        {sectorGroups.map((group, g) => (
          <span key={group} className="sector-group-label" aria-hidden="true" style={{ '--group-x': `${GROUP_CENTRES[g][0]}%`, '--group-y': `${GROUP_CENTRES[g][1]}%`, '--group-mobile-x': `${GROUP_CENTRES_MOBILE[g][0]}%`, '--group-mobile-y': `${GROUP_CENTRES_MOBILE[g][1]}%`, '--rows': groupRows[g] }}>{GROUP_LABELS[group] || group}</span>
        ))}
        {storyOpen && <SectorStory ministries={ministryOffices} positions={sectorPositions} mobilePositions={mobileSectorPositions} onClose={() => setStoryOpen(false)} onFocusSector={setPicked} />}
        {ministryOffices.map((ministry, index) => {
          const Icon = ministry.Icon;
          const position = sectorPositions[index];
          const mobilePosition = mobileSectorPositions[index];
          const gridX = 8 + (index % 6) * 16.8;
          const gridY = 13 + Math.floor(index / 6) * 24.5;
          const grouped = groupLayout[index];
          return <button
            key={ministry.name}
            className={`sector-node${picked === index ? ' is-picked' : ''}${ministry.logoUrl ? ' has-logo' : ''}`}
            style={{ '--scatter-x': `${position.x}%`, '--scatter-y': `${position.y}%`, '--grid-x': `${gridX}%`, '--grid-y': `${gridY}%`, '--mobile-x': `${mobilePosition[0]}%`, '--mobile-y': `${mobilePosition[1]}%`, '--grid-mobile-x': `${12 + (index % 4) * 25}%`, '--grid-mobile-y': `${7 + Math.floor(index / 4) * 17}%`, '--group-x': `${GROUP_CENTRES[grouped.group][0]}%`, '--group-y': `${GROUP_CENTRES[grouped.group][1]}%`, '--group-mobile-x': `${GROUP_CENTRES_MOBILE[grouped.group][0]}%`, '--group-mobile-y': `${GROUP_CENTRES_MOBILE[grouped.group][1]}%`, '--gc': grouped.gc, '--gr': grouped.gr, '--i': index }}
            onClick={() => setPicked(index)}
            title={ministry.name}
            aria-label={ministry.name}
            aria-pressed={picked === index}
          >
            {ministry.logoUrl && <img className="sector-node-logo" src={ministry.logoUrl} alt="" aria-hidden="true" loading="lazy" onError={event => { event.currentTarget.hidden = true; event.currentTarget.nextElementSibling.style.display = 'block'; }} />}
            <Icon className="sector-node-fallback" size={21} aria-hidden="true" />
            <span className="sector-node-tooltip" role="tooltip">{ministry.name}</span>
          </button>;
        })}
      </div>
      <div className="sector-selection" aria-live="polite"><span className="selection-mark"><selectedSector.Icon size={17} /></span><span><small>Selected sector</small><strong>{selectedSector.name}</strong></span><a href="https://www.ghana.gov.gh/search/?filterBy=ministry" target="_blank" rel="noreferrer">Explore <ArrowRight size={13} /></a></div>
      <div className="pill-bar sectors-controls" role="toolbar" aria-label="Explore government sectors">
        {controls.map(({ label, Icon, active, onClick }) => <button key={label} className={`pill-item${active ? ' is-active' : ''}${label === 'Pick By Random' ? ' is-strong' : ''}`} onClick={onClick} aria-pressed={label === 'Pick By Random' ? undefined : Boolean(active)}><Icon size={17} /><span>{label}</span></button>)}
      </div>
    </section>
  );
}

const featuredPeople = [
  {
    name: 'Dr. Kwame Nkrumah',
    shortName: 'Kwame Nkrumah',
    role: 'Independence leader · 1909–1972',
    intro: 'Ghana’s first President and a leading voice for African independence and Pan-African unity.',
    sourceLabel: 'The Presidency of Ghana',
    sourceUrl: 'https://presidency.gov.gh/statement-nkrumah-relentlessly-pursued-liberty-pan-african-unity-and-self-reliance/',
    image: '/images/nkrumah-statue-sticker.png',
    theme: 'nkrumah',
    coverLine: 'The freedom to shape our own future.',
  },
  {
    name: 'Nana Yaa Asantewaa',
    shortName: 'Yaa Asantewaa',
    role: 'Queen Mother of Ejisu · c. 1840–1921',
    intro: 'In 1900, Yaa Asantewaa led Asante resistance during the War of the Golden Stool.',
    sourceLabel: 'Visit Ghana · Manhyia Palace Museum',
    sourceUrl: 'https://visitghana.com/manhyia-palace-museum-2/',
    image: '/images/nkrumah-statue-sticker.png', // placeholder — replace with Yaa Asantewaa cut-out
    theme: 'asantewaa',
    monogram: 'YAA',
    coverLine: 'A voice that would not be silenced.',
  },
  {
    name: 'Efua T. Sutherland',
    shortName: 'Efua Sutherland',
    role: 'Playwright · cultural activist · 1924–1996',
    intro: 'A pioneering Ghanaian playwright and cultural activist who helped shape modern Ghanaian theatre.',
    sourceLabel: 'University of Ghana · Institute of African Studies',
    sourceUrl: 'https://ias.ug.edu.gh/node/272',
    image: '/images/nkrumah-statue-sticker.png', // placeholder — replace with Efua Sutherland cut-out
    theme: 'sutherland',
    monogram: 'STAGE',
    coverLine: 'Stories belong to everyone.',
  },
  {
    name: 'Ama Ata Aidoo',
    shortName: 'Ama Ata Aidoo',
    role: 'Writer · poet · playwright · 1942–2023',
    intro: 'A celebrated Ghanaian writer whose work made room for African women’s voices and experiences.',
    sourceLabel: 'Ghana News Agency',
    sourceUrl: 'https://gna.org.gh/2023/07/president-akufo-addo-others-pay-last-respect-to-ama-ata-aidoo/',
    image: '/images/nkrumah-statue-sticker.png', // placeholder — replace with Ama Ata Aidoo cut-out
    theme: 'aidoo',
    monogram: 'WORDS',
    coverLine: 'Literature is a way of seeing.',
  },
];

function PeopleCardStack() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [readingIndex, setReadingIndex] = useState(null);
  const readingPerson = readingIndex === null ? null : featuredPeople[readingIndex];

  useEffect(() => {
    if (readingIndex === null) return undefined;
    const onKeyDown = event => {
      if (event.key === 'Escape') setReadingIndex(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [readingIndex]);

  return (
    <section className="people-panel" aria-label="Featured Ghanaian people">
      <div className="people-panel-heading">
        <span>PEOPLE WHO SHAPED GHANA</span>
        <span className="people-counter">{String(activeIndex + 1).padStart(2, '0')} / {String(featuredPeople.length).padStart(2, '0')}</span>
      </div>
      <div className="people-card-stage" aria-label="Stack of featured people cards">
        {featuredPeople.map((person, index) => {
          const depth = (index - activeIndex + featuredPeople.length) % featuredPeople.length;
          return (
            <article
              key={person.name}
              className={`paper-card${depth === 0 ? ' is-active' : ''}`}
              style={{ '--card-depth': depth, '--card-tilt': `${(depth % 2 === 0 ? 1 : -1) * (depth * 1.2)}deg` }}
              aria-label={person.name}
            >
              <button className={`paper-card-face paper-${person.theme}`} type="button" onClick={() => setActiveIndex(index)} aria-label={`Bring ${person.name} to the front`}>
                <span className="paper-card-grain" aria-hidden="true" />
                <span className="paper-card-index">GHANA · {String(index + 1).padStart(2, '0')}</span>
                {person.image ? (
                  <img className="paper-card-portrait paper-card-sticker" src={person.image} alt="" aria-hidden="true" />
                ) : (
                  <span className="paper-card-art" aria-hidden="true"><span>{person.monogram}</span><i /></span>
                )}
                <span className="paper-card-type">{person.role.split(' · ')[0]}</span>
                <span className="paper-card-name">{person.shortName}</span>
                <span className="paper-card-caption">{person.coverLine}</span>
                <span className="paper-card-edge-label">{person.shortName}<span>↗</span></span>
                {depth === 0 && <span className="paper-card-hover">
                  <span className="paper-hover-name">{person.name}</span>
                  <span className="paper-hover-role">{person.role}</span>
                  <span className="paper-read-visual">Read about them <ArrowRight size={14} /></span>
                </span>}
              </button>
              {depth === 0 && <button className="paper-card-read" type="button" onClick={() => setReadingIndex(index)} aria-label={`Read about ${person.name}`}>Read about them</button>}
            </article>
          );
        })}
      </div>
      <p className="people-panel-hint">Hover to discover · tap a card to bring it forward</p>

      {readingPerson && <div className="person-dialog-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) setReadingIndex(null); }}>
        <section className="person-dialog" role="dialog" aria-modal="true" aria-labelledby="person-dialog-title">
          <button className="person-dialog-close" type="button" onClick={() => setReadingIndex(null)} aria-label="Close biography">×</button>
          <span className="person-dialog-kicker">A GHANAIAN STORY</span>
          <h2 id="person-dialog-title">{readingPerson.name}</h2>
          <p className="person-dialog-role">{readingPerson.role}</p>
          <p>{readingPerson.intro}</p>
          <a href={readingPerson.sourceUrl} target="_blank" rel="noreferrer">Read from {readingPerson.sourceLabel} <ArrowRight size={15} /></a>
        </section>
      </div>}
    </section>
  );
}

/* Hero scenes, in order. Scene 0 is the map on its own (Ghana shows its flag); the others pair a sample
   question with a head-and-shoulders portrait that fills the Ghana shape on the map. */
const heroScenes = [
  { prompt: 'Take A Tour About Ghana' },
  { prompt: 'How Do I Register My New Business?', agency: 'Office of the Registrar of Companies', image: '/images/hero/ghana/business.webp' },
  { prompt: 'How Do I Renew My Driver’s License?', agency: 'Driver and Vehicle Licensing Authority', image: '/images/hero/ghana/drivers-license.webp' },
  { prompt: 'How Do I Apply For National Service?', agency: 'National Service Authority', image: '/images/hero/ghana/national-service.webp' },
  { prompt: 'How Do I File My Taxes?', agency: 'Ghana Revenue Authority', image: '/images/hero/ghana/taxes.webp' },
];
const HERO_INTERVAL = 6000;
const TYPE_MS = 52;     // per character typed
const ERASE_MS = 22;    // per character erased

/* Types `text` one character at a time, erasing the previous text first. */
function useTypewriter(text, enabled) {
  const [shown, setShown] = useState('');
  const shownRef = useRef('');
  useEffect(() => {
    if (!enabled) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { shownRef.current = text; setShown(text); return undefined; }
    let timer;
    const step = () => {
      const current = shownRef.current;
      let next;
      if (!text.startsWith(current)) next = current.slice(0, -1);       // erase until it's a prefix of the new text
      else if (current.length < text.length) next = text.slice(0, current.length + 1);
      else return;
      shownRef.current = next;
      setShown(next);
      const erasing = next.length < current.length;
      timer = window.setTimeout(step, erasing ? ERASE_MS : TYPE_MS + Math.random() * 30);
    };
    timer = window.setTimeout(step, 120);
    return () => window.clearTimeout(timer);
  }, [text, enabled]);
  return shown;
}

function App() {
  const [query, setQuery] = useState('');
  const [{ scene, leaving }, setSceneState] = useState({ scene: 0, leaving: null });
  const [askFocused, setAskFocused] = useState(false);
  const [ready, setReady] = useState(false);   // false while the map intro plays as the loading state
  const submit = e => { e.preventDefault(); };
  const paused = !ready || askFocused || query.length > 0;
  const typed = useTypewriter(heroScenes[scene].prompt, ready);

  useEffect(() => {
    if (paused) return undefined;
    const id = window.setInterval(() => setSceneState(({ scene: current }) => ({ scene: (current + 1) % heroScenes.length, leaving: current })), HERO_INTERVAL);
    return () => window.clearInterval(id);
  }, [paused]);

  // Preload the cut-outs during the intro so the first swap doesn't pop in.
  useEffect(() => { heroScenes.forEach(({ image }) => { if (image) new Image().src = image; }); }, []);

  return (
    <div className={`page${ready ? ' is-ready' : ' is-loading'}`} id="top" aria-busy={!ready}>
      <GhanaMapAnimation
        className="hero-map"
        mapSrc="/images/west-africa-map.png"
        onIntroDone={() => setReady(true)}
        portraits={heroScenes.map(s => s.image)}
        active={ready ? scene : -1}
        leaving={leaving ?? -1}
      />


      <header className="site-header">
        <a className="wordmark" href="#top"><GhanaFlag size={18} /><span>Ghana.gov</span></a>

        <nav className="pill-bar main-nav" aria-label="Main">
          {navItems.map(({ label, href, Icon }, i) => (
            <a key={label} href={href} className={`pill-item${i === 0 ? ' is-current' : ''}`} aria-current={i === 0 ? 'page' : undefined}>
              <Icon size={18} />
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <div className="header-actions">
          <a className="btn btn-emergency" href="#emergency"><CircleAlert size={16} /><span>Emergency</span></a>
          <a className="btn btn-services" href="#services"><Plus size={16} /><span>Services</span></a>
        </div>
      </header>

      <main>
        <section className="hero" aria-labelledby="hero-title">
          <a className="tour-chip" href="#tour">
            <GhanaFlag size={18} />
            <span>Take A Tour About <b>Ghana</b></span>
            <ArrowRight size={18} />
          </a>

          <h1 id="hero-title">Akwaaba, Gh<span className="textured">ana</span>.</h1>
          <p className="hero-subtitle">A clear path to the services you need</p>

          <form className="ask-box" onSubmit={submit} role="search">
            <GhanaFlag size={16} />
            <div className="ask-field">
              <textarea
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) submit(e); }}
                onFocus={() => setAskFocused(true)}
                onBlur={() => setAskFocused(false)}
                aria-label={`Ask about a government service, for example: ${heroScenes[scene].prompt}`}
                rows={3}
              />
              {!query && <span className="ask-placeholder" aria-hidden="true">{typed && `“${typed}`}{typed === heroScenes[scene].prompt && '”'}<i className="ask-caret" /></span>}
            </div>
            <button type="submit" className="ask-submit" aria-label="Submit question"><ArrowRight size={20} /></button>
          </form>
        </section>

        <section className="feature-card" aria-label="Featured places in Ghana">
          <RidgesShader />
          <PageFlip slides={places} />
        </section>

        <div className="lower-grid">
          <PeopleCardStack />
          <SectorsPanel />
        </div>
      </main>
    </div>
  );
}

/* Phosphor Icons, duotone by default to match the Figma icon kit */
createRoot(document.getElementById('root')).render(
  <IconContext.Provider value={{ weight: 'duotone' }}>
    <App />
  </IconContext.Provider>
);
