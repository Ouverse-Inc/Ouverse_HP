/* 現場の写真の代わりの絵（SVG・300×200）。同じ日の同じ外壁として、光は左上から、壁と足場の色をそろえる。
   絵は PhotoDefs に 1 回だけ描き、大きい枠と下書きの小さい枠の両方から use で出す */
import type { ReactElement, ReactNode } from 'react';

const ID = 'dxm-photo';
const ref = (name: string) => `url(#${ID}-${name})`;
const f = (n: number) => n.toFixed(1);

/** 線と面を、描く順に足していく */
type Add = (d: string, look: { fill?: string; stroke?: string; strokeWidth?: string | number; strokeDasharray?: string; opacity?: number; filter?: string }) => void;
function paths(draw: (add: Add) => void) {
  const out: ReactElement[] = [];
  draw((d, look) => out.push(<path key={out.length} d={d} {...look} />));
  return out;
}

/** ざらつきと、端の暗がり */
const Shot = ({ children }: { children: ReactNode }) => <>{children}<rect width="300" height="200" fill={ref('edge')} /><rect width="300" height="200" filter={ref('grain')} opacity=".16" /></>;

/** 足場の全景。左の壁が右奥へ退く 1 点透視 */
const facade = paths((add) => {
  const at = (u: number, h: number, out = 0): [number, number] => { const z = 1 + 1.7 * u; return [250 - (262 + out) / z, 128 - h / z]; };
  const p = (u: number, h: number, out?: number) => at(u, h, out).map(f).join(' ');
  const quad = (a: number, b: number, top: number, bottom: number, out?: number) => `M${p(a, top, out)}L${p(b, top, out)}L${p(b, bottom, out)}L${p(a, bottom, out)}z`;
  add('M150 128v-26h28v-9h24v14h22v-20h34v16h42v25z', { fill: '#8ea0b4' });
  add('M196 128v-12h20v-8h30v14h54v8z', { fill: '#73869c' });
  add('M0 126H300V200H0z', { fill: '#9b9a96' });
  add('M0 200 160 128h40l100 40v32z', { fill: '#b1afa9' });
  add(quad(0, 1, 190, -62), { fill: '#d6cfc3' });
  add(quad(0, 1, 190, 150), { fill: '#c3bbae' });
  for (let floor = 0; floor < 3; floor++) for (let k = 0; k < 6; k++) {
    const a = 0.055 + k * 0.166, b = a + 0.09, t = 132 - floor * 68, m = t - 36;
    add(quad(a, b, t, m), { fill: '#3a4d63' });
    add(`M${p(a, t)}L${p((a + b) / 2, t)}L${p(a, m + 8)}z`, { fill: '#8fa9c4', opacity: 0.75 });
    add(quad(a - 0.006, b + 0.006, m, m - 3.5), { fill: '#efeae0' });
  }
  const O = 26;
  for (let l = 0; l < 4; l++) {
    const h = 114 - l * 62;
    add(`M${p(0, h)}L${p(1, h)}L${p(1, h, O)}L${p(0, h, O)}z`, { fill: '#2c3440', opacity: 0.55 });
    add(quad(0, 1, h, h - 5, O), { fill: '#c9a24e' });
  }
  for (let k = 0; k <= 9; k++) {
    const u = k / 9, z = 1 + 1.7 * u, lit = (h: number) => { const [x, y] = at(u, h, O); return `${f(x)} ${f(y - 0.8 / z)}`; };
    add(`M${p(u, 190, O)}L${p(u, -62, O)}`, { stroke: '#565f69', strokeWidth: f(5 / z) });
    add(`M${lit(190)}L${lit(-62)}`, { stroke: '#dfe4e8', strokeWidth: f(1.8 / z) });
    if (k === 9) break;
    for (let l = 0; l < 4; l++) {
      const h = 168 - l * 62;
      for (const e of [h - 32, h - 14]) add(`M${p(u, e, O)}L${p(u + 1 / 9, e, O)}`, { stroke: '#aab2ba', strokeWidth: f(2.4 / z) });
      if ((k + l) % 2 === 0) add(`M${p(u, h - 54, O)}L${p(u + 1 / 9, h + 6, O)}`, { stroke: '#8f98a1', strokeWidth: f(1.7 / z) });
    }
  }
  add(quad(0.33, 1, 186, 52, O + 3), { fill: '#3f6fae', opacity: 0.42 });
  for (let k = 0; k < 12; k++) { const u = 0.33 + k * 0.0609; add(`M${p(u, 186, O + 3)}L${p(u, 52, O + 3)}`, { stroke: '#dbe7f5', strokeWidth: 0.5, opacity: 0.5 }); }
  add('M206 172l7-22 7 22z', { fill: '#d9531e' });
  add('M209.5 161h7l1.3 4h-9.6z', { fill: '#fff' });
  add('M203 172h20v3h-20z', { fill: '#a83d12' });
  add('M236 164l5-16 5 16z', { fill: '#d9531e' });
  add('M234 164h14v2.4h-14z', { fill: '#a83d12' });
  add('M200 175h40v4h-40z', { fill: '#1a1f26', opacity: 0.25, filter: ref('blur1') });
});

const WALL = (
  <>
    <rect width="300" height="200" fill="#c9c2b6" filter={ref('concrete')} />
    <path d="M0 62H300M0 150H300" stroke="#4d4a44" strokeWidth="1.6" opacity=".35" /><path d="M0 63.6H300M0 151.6H300" stroke="#fff" opacity=".35" />
  </>
);
const CRACK = 'M96-4 101 14 93 31 104 48 99 63 112 78 108 95 121 109 117 128 131 143 126 160 138 176 134 204';
/** ひび割れと、幅を測る物差し */
const before = (
  <>
    {WALL}
    <g fill="none">
      <path d={CRACK} stroke="#fff" strokeWidth="3.4" opacity=".35" transform="translate(1.5 1)" /><path d={CRACK} stroke="#2a2723" strokeWidth="2.3" />
      <path d="M104 48 122 54 131 66M121 109 140 112 151 104M117 128 101 137" stroke="#35312c" strokeWidth="1.1" />
      <path d="M76 34 90 30M118 98l14-8M86 70h11" stroke="#e9463a" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />
    </g>
    <g transform="translate(150 92) rotate(-13)">
      <rect x="3" y="5" width="128" height="46" fill="#10141a" opacity=".35" filter={ref('blur3')} /><rect width="128" height="46" rx="2" fill="#f6f7f4" /><path d="M0 0h128v9H0z" fill="#2b5fae" />
      {[1, 1.4, 1.9, 2.5, 3.2, 4, 5].map((w, i) => <path key={w} d={`M${12 + i * 16.5} 16v20`} stroke="#15181c" strokeWidth={w} />)}
      <path d={`M4 41h120${Array.from({ length: 25 }, (_, i) => `M${4 + i * 5} 41v${i % 5 ? -2 : -4}`).join('')}`} stroke="#15181c" strokeWidth=".65" />
    </g>
  </>
);

const PATCH = 'M78-6C84 12 74 30 82 48S78 78 90 94 92 122 106 142 100 176 112 206L160 206C150 186 158 170 146 150S146 118 134 102 128 74 124 56 128 26 118-6z';
/** 埋めた跡と、こて */
const repaired = (
  <>
    {WALL}
    <path d={PATCH} fill="#4a463f" opacity=".5" filter={ref('blur1')} transform="translate(1.8 1.8)" /><path d={PATCH} fill="#d9d4ca" /><path d={PATCH} fill="#fff" filter={ref('fine')} opacity=".5" />
    <path d="M90 8q16 7 30 2M86 40q20 8 36 2M92 74q18 7 36 0M104 108q18 6 34-2M112 142q18 6 34-1M116 176q16 6 34 0" stroke="#a9a295" strokeWidth="1.2" fill="none" opacity=".7" />
    <path d="M88 12q16 7 30 2M84 44q20 8 36 2M90 78q18 7 36 0M102 112q18 6 34-2M110 146q18 6 34-1" stroke="#fff" fill="none" opacity=".55" />
    <g transform="translate(196 96) rotate(28)">
      <path d="M-34 8 34-20 40 44z" fill="#0f1319" opacity=".4" filter={ref('blur3')} transform="translate(5 7)" />
      <path d="M-40 6 30-24 36 40z" fill="#c4ccd4" /><path d="M-40 6 30-24 32.5 4z" fill="#eef2f5" /><path d="M-30 6-2-6 0 14z" fill="#d9d3c7" opacity=".9" />
      <path d="M33 4c10-2 12-8 20-8" stroke="#8d96a0" strokeWidth="5" fill="none" /><rect x="50" y="-13" width="54" height="15" rx="7" fill="#a86f38" /><rect x="50" y="-12" width="54" height="5" rx="2.5" fill="#dca669" /><rect x="50" y="-13" width="7" height="15" rx="2" fill="#7d8791" />
    </g>
  </>
);

/** 目地に材料を打っている所 */
const sealing = (
  <>
    <rect width="300" height="200" fill="#d8d3c9" filter={ref('fine')} /><path d="M0 0h128v200H0z" fill="#fff" opacity=".16" />
    <g transform="rotate(4 140 100)">
      <path d="M121-20h11v240h-11zM150-20h11v240h-11z" fill="#2f6fd0" /><path d="M121-20h3v240h-3zM150-20h3v240h-3z" fill="#6fa2ee" />
      <path d="M132-20h18v240h-18z" fill="#26241f" /><path d="M132-20h5v240h-5z" fill="#0e0d0b" /><path d="M133-20h16v126q-8 9-16 0z" fill="#8d8f8e" /><path d="M135-20h5v124q-3 3-5 1z" fill="#c6c9c8" />
      <path d="M133 20q8 5 16 0M133 52q8 5 16 0M133 82q8 5 16 0" stroke="#74777a" fill="none" />
    </g>
    <path d="M150 118 214 158 300 214 300 236 200 172z" fill="#0d1218" opacity=".4" filter={ref('blur8')} />
    <g transform="translate(139 106) rotate(33)">
      <path d="M0-3 40-7V7L0 3z" fill="#efe9dc" /><path d="M0-3 40-7V-2L0-1z" fill="#fff" /><rect x="40" y="-9" width="9" height="18" rx="1.5" fill="#d9dee3" /><rect x="49" y="-15" width="112" height="30" rx="3" fill="#e4e7ea" />
      <path d="M49-15h112v9H49z" fill="#fff" opacity=".85" /><path d="M49 7h112v8H49z" fill="#99a2ab" /><path d="M70-15h40v30H70z" fill="#c8372b" /><path d="M70-15h40v8H70z" fill="#e9756a" />
      <path d="M49-17h6v34h-6zM155-18h7v36h-7zM52 16h108v5H52z" fill="#39424c" />
    </g>
  </>
);

const Pail = ({ x, y, size, label }: { x: number; y: number; size: number; label: string }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    <ellipse cx="3" cy="54" rx="27" ry="6" fill="#0d1218" opacity=".4" filter={ref('blur3')} /><path d="M-24 0-21 50a21 5.5 0 0 0 42 0L24 0z" fill="#eef0ee" /><path d="M-24 0-21 50a21 5.5 0 0 0 9 4L-13 5z" fill="#fff" opacity=".45" /><path d="M12 5 10 55a21 5.5 0 0 0 11-5L24 0z" fill="#0d1a2c" opacity=".28" />
    <path d="M-23 14-21.7 36a22 6 0 0 0 43.4 0L23 14a23 6 0 0 1-46 0z" fill={label} /><path d="M-12 25h24M-12 30h16" stroke="#fff" strokeWidth="2.4" opacity=".85" />
    <ellipse rx="25.5" ry="7" fill="#dfe3e6" /><ellipse rx="22" ry="5.4" fill="#c3cad0" /><path d="M-24 2a25 7 0 0 0 48 0" fill="none" stroke="#7b848d" strokeWidth="1.4" />
  </g>
);
const Bag = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 4q3-6 12-5h62q10-1 12 5l2 11q0 7-10 6h-70q-10 1-10-6z" fill="#d5c4a1" /><path d="M2 4q3-5 11-4h62q8-1 10 3-40 5-83 1z" fill="#efe4cb" /><path d="M0 17q42 6 88-2-1 7-10 6h-68q-9 1-10-4z" fill="#8f7d5a" opacity=".55" /><path d="M22 7h34v8h-34z" fill="#b5462f" opacity=".85" />
  </g>
);
const SLATS = Array.from({ length: 8 }, (_, i) => i * 13);
/** 届いた下地材の袋と、塗料の缶 */
const goods = (
  <>
    <rect width="300" height="110" fill="#cfc8bc" filter={ref('concrete')} /><path d="M0 104H300V200H0z" fill="#8f8f8c" filter={ref('fine')} /><path d="M0 104H300v5H0z" fill="#2c2f33" opacity=".5" />
    <path d="M196 0h104v104H196z" fill="#5a6b7e" stroke="#3a4655" strokeWidth="3" /><path d={SLATS.map((y) => `M196 ${y + 8}h104`).join('')} stroke="#465668" strokeWidth="2" /><path d={SLATS.map((y) => `M196 ${y + 10}h104`).join('')} stroke="#8193a6" />
    <path d="M18 176h112l14 10H8z" fill="#0d1218" opacity=".4" filter={ref('blur3')} /><path d="M14 168h112v7H14zM18 175h12v7H18zM64 175h12v7H64zM110 175h12v7h-12z" fill="#a27a49" /><path d="M14 168h112v2.4H14z" fill="#d9b27c" />
    <Bag x={20} y={148} /><Bag x={28} y={129} /><Bag x={19} y={110} /><Bag x={30} y={91} /><Bag x={24} y={72} />
    <Pail x={188} y={96} size={0.82} label="#2d6a57" /><Pail x={232} y={98} size={0.84} label="#2d6a57" /><Pail x={172} y={122} size={1} label="#2453a6" /><Pail x={224} y={124} size={1.02} label="#2453a6" /><Pail x={276} y={122} size={1} label="#2d6a57" />
  </>
);

/** 片付けた後の足場の通路。1 点透視 */
const lane = paths((add) => {
  const VX = 158, VY = 78, DEPTH = [1, 0.72, 0.54, 0.41, 0.32, 0.25, 0.2, 0.16];
  const to = (x: number, y: number, t: number) => `${f(VX + (x - VX) * t)} ${f(VY + (y - VY) * t)}`;
  const line = (x: number, y: number, a = 1, b = 0.1) => `M${to(x, y, a)}L${to(x, y, b)}`;
  add(`M${to(0, -60, 1)}L${to(0, -60, 0.12)}L${to(0, 240, 0.12)}L${to(0, 240, 1)}L-10 240V-60z`, { fill: '#d3ccc0' });
  for (let i = 0; i < DEPTH.length - 1; i++) {
    const a = DEPTH[i] * 0.94, b = DEPTH[i + 1] * 1.08;
    add(`M${to(0, 26, a)}L${to(0, 26, b)}L${to(0, 118, b)}L${to(0, 118, a)}z`, { fill: '#3a4d63' });
    add(`M${to(0, 26, a)}L${to(0, 26, b)}L${to(0, 90, a)}z`, { fill: '#8fa9c4', opacity: 0.6 });
  }
  add(`M${to(30, 214, 1)}L${to(30, 214, 0.1)}L${to(258, 214, 0.1)}L${to(258, 214, 1)}z`, { fill: '#b7bcc0' });
  for (let i = 0; i < 6; i++) add(line(30 + i * 38, 214), { stroke: '#5f666d', strokeWidth: 1.2 });
  for (let i = 0; i < 22; i++) { const t = 1 / (1 + i * 0.24); add(`M${to(34, 214, t)}L${to(254, 214, t)}`, { stroke: '#6b737a', strokeWidth: f(2 * t), strokeDasharray: `${f(9 * t)} ${f(5 * t)}`, opacity: 0.75 }); }
  add(`M${to(258, -40, 1)}L${to(258, -40, 0.1)}L${to(258, 214, 0.1)}L${to(258, 214, 1)}z`, { fill: '#3f6fae', opacity: 0.34 });
  for (let i = 1; i < 9; i++) add(line(258, i * 31 - 40), { stroke: '#dbe7f5', strokeWidth: 0.6, opacity: 0.6 });
  for (const y of [118, 160]) { add(line(250, y, 1.8), { stroke: '#d5dade', strokeWidth: 3.6 }); add(line(250, y + 2, 1.8), { stroke: '#4c535b', strokeWidth: 1.2 }); }
  for (const t of [...DEPTH].reverse()) {
    const x = VX + (250 - VX) * t, top = VY - (40 + VY) * t, bottom = VY + (214 - VY) * t;
    add(`M${f(x)} ${f(top)}h${f(9 * t)}V${f(bottom)}h${f(-9 * t)}z`, { fill: ref('pipe') });
    add(`M${to(30, -14, t)}L${to(256, -14, t)}`, { stroke: '#98a1a9', strokeWidth: f(6 * t) });
    add(`M${to(30, -16, t)}L${to(256, -16, t)}`, { stroke: '#eef1f3', strokeWidth: f(2 * t) });
  }
  add(`M30 214 L250 214 L${to(200, 214, 0.35)} L${to(70, 214, 0.35)}z`, { fill: '#fff', opacity: 0.12 });
});

const SKY = <rect width="300" height="200" fill={ref('sky')} />;
const CLOUDS = <g fill="#fff" filter={ref('blur8')}><ellipse cx="236" cy="34" rx="70" ry="13" opacity=".5" /><ellipse cx="190" cy="66" rx="46" ry="8" opacity=".45" /></g>;
const SHOTS = [<>{SKY}{CLOUDS}{facade}</>, before, repaired, sealing, goods, <>{SKY}{lane}</>];

/** 壁のざらつき。光は左上から */
const Rough = ({ name, frequency, octaves, seed, scale, light, elevation, k }: { name: string; frequency: string; octaves: number; seed: number; scale: number; light: string; elevation: number; k: [number, number, number] }) => (
  <filter id={`${ID}-${name}`} x="0" y="0" width="1" height="1">
    <feTurbulence type="fractalNoise" baseFrequency={frequency} numOctaves={octaves} seed={seed} result="n" />
    <feDiffuseLighting in="n" surfaceScale={scale} lightingColor={light} result="l"><feDistantLight azimuth={225} elevation={elevation} /></feDiffuseLighting>
    <feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1={k[0]} k2={0} k3={k[1]} k4={k[2]} />
  </filter>
);
const Blur = ({ size, by, pad }: { size: number; by: number; pad: [number, number] }) => <filter id={`${ID}-blur${size}`} x={-pad[0]} y={-pad[1]} width={1 + pad[0] * 2} height={1 + pad[1] * 2}><feGaussianBlur stdDeviation={by} /></filter>;

export const PhotoDefs = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <defs>
      <Rough name="concrete" frequency=".035 .05" octaves={5} seed={4} scale={2.6} light="#efece6" elevation={58} k={[1.18, 0.06, -0.04]} />
      <Rough name="fine" frequency=".5" octaves={3} seed={9} scale={1.1} light="#fff" elevation={60} k={[1.12, 0, 0]} />
      <filter id={`${ID}-grain`} x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves={2} seed={2} /><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 .9 0 0 0 -.38" /></filter>
      <Blur size={1} by={1} pad={[0.5, 0.5]} /><Blur size={3} by={3.2} pad={[0.5, 0.5]} /><Blur size={8} by={9} pad={[1, 3]} />
      <radialGradient id={`${ID}-edge`} cx=".45" cy=".42" r=".8"><stop offset=".45" stopColor="#0a1220" stopOpacity="0" /><stop offset="1" stopColor="#0a1220" stopOpacity=".42" /></radialGradient>
      <linearGradient id={`${ID}-sky`} x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stopColor="#7fa3cd" /><stop offset=".7" stopColor="#c9d9e8" /><stop offset="1" stopColor="#e9ece9" /></linearGradient>
      <linearGradient id={`${ID}-pipe`}><stop offset="0" stopColor="#7d858d" /><stop offset=".3" stopColor="#eef1f3" /><stop offset=".6" stopColor="#a5adb5" /><stop offset="1" stopColor="#4f565e" /></linearGradient>
      {SHOTS.map((shot, i) => <g key={i} id={`${ID}-${i}`}><Shot>{shot}</Shot></g>)}
    </defs>
  </svg>
);
export const Photo = ({ index }: { index: number }) => <svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href={`#${ID}-${index}`} /></svg>;
