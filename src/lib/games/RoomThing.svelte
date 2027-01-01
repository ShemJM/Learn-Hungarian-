<script>
  /** One drawn thing. Origin: the middle of its bottom edge, so callers place its feet. */
  import { BOXES } from './room.js';

  /** name: an item or box id, or 'nagymama' | 'peti' | 'player' */
  let { name } = $props();
  const box = $derived(BOXES[name]);
  const DEPTH = 30;
  const LOOK = {
    szekreny: { front: '#9a6238', top: '#b97c4b', edge: '#6e4324', hole: '#3d2413' },
    huto: { front: '#dfeaf0', top: '#f6fbfd', edge: '#8fa5b1', hole: '#9fc4d6' },
    lada: { front: '#a5502f', top: '#c26a43', edge: '#6b2f19', hole: '#3a170b' },
    doboz: { front: '#d3a468', top: '#e6bf88', edge: '#9b7340', hole: '#6f4d24' },
    kosar: { front: '#c99645', top: '#ddb064', edge: '#8a6124', hole: '#5a3c12' },
    borond: { front: '#3f7f86', top: '#5b9da3', edge: '#265459', hole: '#15363a' }
  };
  const look = $derived(LOOK[name]);
</script>

{#if box}
  <ellipse cx="0" cy="2" rx={box.w / 2 + 8} ry="9" fill="#000" opacity="0.14" />
  <g stroke={look.edge} stroke-width="3" stroke-linejoin="round">
    <path d="M{-box.w / 2} {-box.h} l9 {-DEPTH} h{box.w - 18} l9 {DEPTH} z" fill={look.top} />
    <rect x={-box.w / 2} y={-box.h} width={box.w} height={box.h} rx="4" fill={look.front} />
    <rect x={-box.w / 2 + 14} y={-box.h + 11} width={box.w - 28} height={box.h - 20} rx="4" fill={look.hole} />
  </g>
  {#if name === 'szekreny'}
    <g fill={look.top} stroke={look.edge} stroke-width="3">
      <path d="M-51 -101 l-22 10 v90 l22 -10 z" /><path d="M51 -101 l22 10 v90 l-22 -10 z" />
    </g>
    <circle cx="-66" cy="-48" r="3" fill="#f0d9a0" /><circle cx="66" cy="-48" r="3" fill="#f0d9a0" />
  {:else if name === 'huto'}
    <path d="M42 -101 l26 10 v90 l-26 -10 z" fill="#f6fbfd" stroke={look.edge} stroke-width="3" />
    <path d="M62 -62 v24" stroke={look.edge} stroke-width="4" stroke-linecap="round" />
    <path d="M-36 -94 h72" stroke="#fff" stroke-width="3" opacity="0.7" />
  {:else if name === 'lada'}
    <g fill="none" stroke="#e8c15a" stroke-width="5">
      <path d="M-62 -78 v76 M62 -78 v76" /><path d="M-55 -106 l-6 26 M55 -106 l6 26" />
    </g>
    <rect x="-8" y="-82" width="16" height="13" rx="3" fill="#e8c15a" stroke={look.edge} stroke-width="2" />
  {:else if name === 'doboz'}
    <path d="M-48 -67 l-20 12 v36 l20 -8 z M48 -67 l20 12 v36 l-20 -8 z" fill={look.top} stroke={look.edge} stroke-width="3" stroke-linejoin="round" />
    <path d="M-9 -107 h18 l3 29 h-24 z" fill="#f4e3b8" opacity="0.8" />
  {:else if name === 'kosar'}
    <g stroke={look.edge} stroke-width="2" opacity="0.75">
      <path d="M-60 -60 h12 M-60 -46 h12 M-60 -32 h12 M-60 -18 h12 M48 -60 h12 M48 -46 h12 M48 -32 h12 M48 -18 h12" />
      <path d="M-40 -104 l-8 27 M-20 -104 l-4 27 M0 -104 v27 M20 -104 l4 27 M40 -104 l8 27 M-56 -91 h112" />
    </g>
  {:else if name === 'borond'}
    <path d="M-16 -106 v-8 q0 -6 6 -6 h20 q6 0 6 6 v8" fill="none" stroke={look.edge} stroke-width="5" />
    <rect x="-64" y="-46" width="9" height="16" rx="2" fill="#e8c15a" /><rect x="55" y="-46" width="9" height="16" rx="2" fill="#e8c15a" />
  {/if}
{:else if name === 'alma'}
  <path d="M0 -29 C-10 -37 -22 -29 -19 -15 C-17 -3 -8 1 0 -2 C8 1 17 -3 19 -15 C22 -29 10 -37 0 -29z" fill="#d8262f" stroke="#8c1219" stroke-width="2.5" />
  <path d="M0 -29 q0 -8 4 -12" stroke="#6b431f" stroke-width="3" fill="none" /><path d="M3 -36 q10 -8 15 0 q-8 6 -15 0z" fill="#4c9a3b" />
  <path d="M-12 -23 q-3 5 -1 10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.6" fill="none" />
{:else if name === 'kenyer'}
  <path d="M-27 -3 v-15 q-3 -15 15 -15 h25 q17 0 14 15 v15 q0 3 -4 3 h-46 q-4 0 -4 -3z" fill="#cf8b3e" stroke="#7d4c17" stroke-width="2.5" />
  <path d="M-13 -29 l6 11 M1 -29 l6 11 M15 -29 l5 10" stroke="#f7dca6" stroke-width="4" stroke-linecap="round" />
{:else if name === 'kulcs'}
  <g stroke="#8a6410" stroke-width="2.5" fill="#f2c230">
    <path d="M-6 -20 h31 v17 h-7 v-8 h-5 v6 h-6 v-6 h-13z" /><circle cx="-14" cy="-16" r="13" />
  </g>
  <circle cx="-15" cy="-16" r="5" fill="#8a6410" />
{:else if name === 'konyv'}
  <path d="M-22 -5 l5 -29 h37 l-4 29z" fill="#2f5fb3" stroke="#1a3568" stroke-width="2.5" stroke-linejoin="round" />
  <path d="M-22 -5 q-2 6 4 6 h34 l1 -6z" fill="#fff8e6" stroke="#1a3568" stroke-width="2.5" stroke-linejoin="round" />
  <path d="M-6 -26 h17 M-8 -19 h17" stroke="#f2d479" stroke-width="3" />
{:else if name === 'sapka'}
  <path d="M-22 -9 q0 -25 22 -25 q22 0 22 25z" fill="#8b3fa0" stroke="#4f1f5d" stroke-width="2.5" />
  <rect x="-25" y="-12" width="50" height="12" rx="6" fill="#d9a7e6" stroke="#4f1f5d" stroke-width="2.5" /><circle cx="0" cy="-36" r="7" fill="#fff" stroke="#4f1f5d" stroke-width="2.5" />
{:else if name === 'macska'}
  <path d="M19 -5 q15 -5 9 -20" fill="none" stroke="#33313a" stroke-width="6" stroke-linecap="round" />
  <path d="M-16 0 q-3 -22 16 -22 q21 0 19 22z" fill="#4a4754" />
  <path d="M-21 -25 l1 -17 l10 7 h9 l10 -7 l1 17 q-3 12 -15 12 q-13 0 -16 -12z" fill="#4a4754" stroke="#33313a" stroke-width="2" stroke-linejoin="round" />
  <circle cx="-12" cy="-26" r="3" fill="#ffe27a" /><circle cx="1" cy="-26" r="3" fill="#ffe27a" /><path d="M-8 -21 h5 l-2.500 3z" fill="#f2a0a8" />
{:else if name === 'nagymama'}
  <ellipse cx="0" cy="1" rx="30" ry="8" opacity="0.15" />
  <path d="M-28 0 q0 -52 28 -52 q28 0 28 52z" fill="#5c6f9c" stroke="#35436a" stroke-width="2.5" />
  <path d="M-14 0 l3 -42 h22 l3 42z" fill="#fff" /><path d="M-9 -12 q9 -12 18 0 q-9 9 -18 0z" fill="#c8102e" /><path d="M0 -12 v10" stroke="#00843d" stroke-width="3" />
  <circle cx="0" cy="-88" r="11" fill="#d9d9de" stroke="#9a9aa5" stroke-width="2" />
  <circle cx="0" cy="-66" r="20" fill="#f3cba8" stroke="#a87650" stroke-width="2" /><path d="M-20 -68 q2 -20 20 -20 q18 0 20 20 q-10 -10 -20 -10 q-10 0 -20 10z" fill="#d9d9de" />
  <g fill="none" stroke="#3b3b46" stroke-width="2"><circle cx="-7" cy="-64" r="5" /><circle cx="7" cy="-64" r="5" /><path d="M-2 -64 h4 M-6 -54 q6 5 12 0" /></g>
{:else if name === 'peti'}
  <ellipse cx="0" cy="1" rx="22" ry="7" opacity="0.15" />
  <path d="M-10 0 v-16 M10 0 v-16" stroke="#3b4a66" stroke-width="11" />
  <path d="M-18 -12 q0 -32 18 -32 q18 0 18 32z" fill="#e8892b" stroke="#96510f" stroke-width="2.5" /><path d="M-17 -23 h34" stroke="#fff" stroke-width="5" />
  <circle cx="0" cy="-58" r="18" fill="#f6d3b3" stroke="#a87650" stroke-width="2" /><path d="M-18 -59 q-2 -21 18 -21 q20 0 18 21 q-5 -9 -13 -9 q-12 2 -23 9z" fill="#7a4420" />
  <circle cx="-6" cy="-56" r="2.500" /><circle cx="6" cy="-56" r="2.500" /><path d="M-5 -49 q5 5 10 0" fill="none" stroke="#5a2b14" stroke-width="2" />
{:else if name === 'player'}
  <ellipse cx="0" cy="1" rx="24" ry="7" opacity="0.15" />
  <path d="M-10 0 v-22 M10 0 v-22" stroke="#4a3b2c" stroke-width="12" />
  <path d="M-21 -18 q0 -38 21 -38 q21 0 21 38z" fill="#00843d" stroke="#00532a" stroke-width="2.5" />
  <circle cx="0" cy="-71" r="19" fill="#e9b98f" stroke="#9a6a42" stroke-width="2" /><path d="M-19 -71 q-1 -22 19 -22 q20 0 19 22 q-7 -11 -19 -11 q-12 0 -19 11z" fill="#2f241d" />
  <circle cx="-6" cy="-69" r="2.500" /><circle cx="6" cy="-69" r="2.500" /><path d="M-5 -61 q5 4 10 0" fill="none" stroke="#5a2b14" stroke-width="2" />
{/if}
