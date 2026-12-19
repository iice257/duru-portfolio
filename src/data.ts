import atlas from './atlas.json'
import rawLayers from './layers.json'

export type Layer = { f: string; label: string; x: number; y: number; w: number; h: number }
export const layers = rawLayers as Record<string, { w: number; h: number; layers: Layer[]; colors: string[] }>
export const cells = atlas.cells
export const atlasGrid = { cols: atlas.cols, rows: atlas.rows }

type Block = { title?: string; text?: string; list?: string[]; img?: string; wide?: boolean; swatches?: [string, string][] }
export type Project = {
  id: string
  name: string
  kind: string
  year?: string
  type?: string
  client?: string
  lead?: string
  intro?: string
  blocks?: Block[]
}

// Anything left empty here is simply not shown as a link. Fill these in when Duru sends them.
export const LINKS = { x: '', instagram: '', behance: '', linkedin: '', substack: '', youtube: '' }
export const EMAIL = 'christopherduru00@gmail.com'

export const PROJECTS: Project[] = [
  {
    id: 'getequity', name: 'GetEquity', kind: 'A brand refresh for the new social media visual identity.', year: '2026', client: 'GetEquity',
    lead: 'Making investing feel more accessible.',
    intro: 'GetEquity is changing how people discover, access, and participate in investment opportunities. As the brand continued to grow, the focus was on creating a visual experience that made finance feel less intimidating and more approachable. One that balanced the confidence and credibility of an investment platform with the clarity, simplicity, and energy of a brand built for a new generation of investors.',
    blocks: [
      { img: 'getequity-1' },
      { title: 'New Elements', text: 'To bring more depth and character to GetEquity’s visual identity, a new set of 3D elements was introduced. These forms add dimension, movement, and a more expressive feel to the brand, creating a flexible visual language that makes every touchpoint feel more engaging and recognizable.' },
      { img: 'getequity-2' },
      { title: 'Social Media', text: 'The social media identity was refreshed with an expanded background color palette and a new background pattern, bringing more variety and energy to GetEquity’s digital presence. Paired with the new 3D elements, the colors create a more dynamic and flexible visual system, allowing content to feel fresh and expressive while maintaining a consistent brand identity.' },
      { img: 'getequity-social' },
    ],
  },
  {
    id: 'gada', name: 'Gada', kind: 'A brand identity design for a new developing brand.', year: '2026', client: 'Tunde Onakoya',
    lead: 'From giving back to building forward.',
    intro: 'Gada is a collective giving platform connecting Africans and friends of Africa around the world to measurable progress across the continent.',
    blocks: [
      { img: 'gada-1' },
      { title: 'Brand Photography', text: 'The brand photography is cohesive and high quality, we rely on three guiding principles:', list: ['Dignity', 'Authenticity', 'Possibility'] },
      { img: 'gada-photos' },
      { title: 'Brand Elements', text: 'A representation of how the brand itself can be used and applied in various forms and mediums.' },
      { img: 'gada-2' },
      { img: 'gada-3' },
    ],
  },
  {
    id: 'wanderly', name: 'Wanderly', kind: 'A brand refresh for the new social media visual identity.', year: '2025', client: 'Wanderly',
    lead: 'Explore Freely, Travel Smart.',
    intro: 'Wanderly is a modern, digital-first travel brand designed for young African explorers who love affordable travel, cultural discovery, and unforgettable adventures. The brand offers curated travel experiences, affordable group trips, and an intuitive platform for booking and exploring new destinations across Africa and beyond.',
    blocks: [
      { img: 'wanderly-1' },
      { title: 'Brand Aim', text: 'To make travel accessible, affordable, culturally rich, and unforgettable for young African explorers.' },
      { title: 'Brand Elements', text: 'A glassmorphic representation of the logo itself that can be used on backgrounds or added as supporting elements.' },
      { img: 'wanderly-2' },
      { title: 'Logo Rationale', text: 'The W shape represents Wanderly’s name and stands for wandering, wonder, and world. The handwritten style adds a personal, human touch. The upward-pointing arrow signifies forward motion, progress, and aspiration.' },
      { img: 'wanderly-3' },
    ],
  },
  {
    id: 'acadai', name: 'AcadAI', kind: 'A brand refresh for the new social media visual identity.', year: '2025', client: 'AcadAI',
    lead: 'Smarter Grading. Brighter Future.',
    intro: 'To democratize access to fair, fast, and feedback-rich exam evaluation for students and educators using artificial intelligence, thereby driving better learning outcomes and restoring the joy of teaching.',
    blocks: [
      { img: 'acadai-1' },
      { title: 'Tone of Voice', list: ['Professional but friendly: We’re tech-savvy educators, not cold machines.', 'Empathetic: We speak with compassion for overworked teachers and underserved students.', 'Clear and simple: No jargon. No fluff. Just value.'] },
      { img: 'acadai-2' },
      { title: 'Logo Mark', list: ['Hexagon: structure, intelligence, and connectivity.', 'Capsule: upward growth and momentum.', 'Combined: resembles an “A” without being too literal.'] },
      { img: 'acadai-3' },
      { title: 'Social Media', text: 'The social media identity was created with an expanded color palette and a whole variety of energy. Using the logo as supporting elements where necessary.' },
      { img: 'acadai-social' },
    ],
  },
  {
    id: 'tedx', name: 'TEDx BabcockU', kind: 'Event identity', client: 'TEDx BabcockU', type: 'Event Identity',
    lead: 'Red light on a black stage.',
    intro: 'An event identity for TEDx BabcockU. The TEDx mark is left exactly as TED sets it. Everything around it is built from black and bands of red that close in from the edges, the way stage light frames a speaker before they say a word.',
    blocks: [
      { img: 'tedx-1' },
      { title: 'The Frame', text: 'Stacked red stripes run in from every corner and stop short of the centre. They fade from full red to near black, so the middle of every layout stays dark and quiet for the name, a speaker or a line from a talk.' },
      { img: 'tedx-2' },
      { title: 'The Lockup', text: 'TEDx in red, BabcockU in white, set on one line and given the whole stage. Nothing else competes with it.' },
      { title: 'Colour', swatches: [['#000000', 'Stage black'], ['#e00723', 'TED red'], ['#6e0511', 'Deep red'], ['#a7a7a7', 'Grey']] },
    ],
  },
  {
    id: 'beyond', name: 'Beyond the Canvas', kind: 'Untitled Designers Conference 2024', year: '2024', client: 'Untitled Designers Conference', type: 'Event Identity',
    lead: 'Drawing outside the lines.',
    intro: 'Beyond the Canvas was the theme of the Untitled Designers Conference 2024. The identity takes the theme literally: heavy, condensed lettering that sits like a block on the page, with a hand-drawn line that runs straight through it and keeps going.',
    blocks: [
      { title: 'The Lettering', text: 'Tall, tightly packed capitals with a turned Y that points forward. The words read as one solid shape before they read as letters.' },
      { img: 'beyond-2' },
      { title: 'The Line', text: 'A loose stroke in blues and greens weaves over and under the type, the way a pen leaves the page. The same curves drift in from the edges of every layout, so the line is never fully contained.' },
      { title: 'Colour', swatches: [['#f9f4e9', 'Canvas'], ['#040404', 'Ink'], ['#1d83c1', 'Blue'], ['#4bcbeb', 'Sky'], ['#1a9b5b', 'Green']] },
    ],
  },
  { id: 'spacers', name: 'Spacers', kind: 'Lettering' },
  {
    id: 'onchain', name: 'GetEquity Onchain', kind: 'Creation of the visual identity for the sub brand of GetEquity.', year: '2026', client: 'GetEquity',
    lead: 'More Connected, More Transparent.',
    intro: 'The visual identity of GetEquity Onchain is designed to introduce a new dimension of the GetEquity ecosystem while maintaining a strong connection to its established brand. As GetEquity expands into the onchain space, the identity reflects this evolution, creating a distinct visual presence that speaks to a new audience without compromising the recognition, trust, and credibility the parent brand has built.',
    blocks: [
      { img: 'onchain-1' },
      { title: 'Brand Application', text: 'Showing how the brand appears in different formats and on different backgrounds to ensure consistency across all touch points.' },
      { img: 'onchain-2' },
      { img: 'onchain-3' },
      { title: 'Gradients', text: 'Using a mixture of the brand colors to develop unique gradients/neon backgrounds to be used for social media and brand assets.' },
      { img: 'onchain-grad' },
    ],
  },
  { id: 'genz', name: 'GenZ Techies', kind: 'Logo' },
  { id: 'delight', name: 'Delight', kind: 'Support services' },
]
export const byId = (id: string) => PROJECTS.find(p => p.id === id)!

export const BOOKS = [
  { img: 'b1', title: 'Rework', c: '#0d0d0d', t: '#fff', h: 92 },
  { img: 'b2', title: 'Logo Modernism', c: '#e0352b', t: '#fff', h: 100 },
  { img: 'b3', title: 'Atomic Habits', c: '#f3ecdf', t: '#a8762d', h: 88 },
  { img: 'b4', title: 'The Art of Creative Thinking', c: '#f7f7f5', t: '#d0222f', h: 90 },
  { img: 'b5', title: 'The Brand Gap', c: '#ffffff', t: '#111', h: 85 },
  { img: 'b6', title: 'Steal Like an Artist', c: '#161616', t: '#fff', h: 80 },
]

export const POSTS = [
  { title: 'You’re Lowkey More Creative When You’re Broke', text: 'Now hear me out. I’m not saying being broke is a good thing.' },
  { title: 'The Unsexy Truth About Becoming Better', text: 'This quote hits different when you’re a designer.' },
  { title: 'If You’re Not a Nepo Baby', text: 'Let’s be honest.. Some people are born ten steps ahead.' },
]
