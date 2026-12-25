import { useSyncExternalStore } from 'react'

export type Category = 'Dresses' | 'Tops' | 'Bottoms' | 'Co-ords' | 'Festive' | 'Extras'
export type Occasion = 'Brunch' | 'College' | 'Date night' | 'Wedding season' | 'Vacation' | 'Office' | 'Festivals'

export interface Product {
  /** The number shown in the video. Also the page address: /p/101 */
  code: string
  name: string
  note: string
  /** Rupees */
  price: number
  category: Category
  occasions: Occasion[]
  store: string
  /** Affiliate link. null until one is added. */
  link: string | null
  image: string
  thumb: string
  /** Where the garment hangs from, in an 800 x 1000 picture: half the gap between the hooks, and their height. */
  hook?: [number, number]
  /** photo: a full picture that fills the panel. Otherwise a cutout that sits on it. */
  fit?: 'cutout' | 'photo'
  ground: 'rose' | 'mint' | 'lemon' | 'sky'
  /** True for the made-up pieces that ship with the design. */
  sample?: boolean
}

export const CATEGORIES: Category[] = ['Dresses', 'Tops', 'Bottoms', 'Co-ords', 'Festive', 'Extras']
export const OCCASIONS: Occasion[] = ['College', 'Brunch', 'Vacation', 'Date night', 'Office', 'Festivals', 'Wedding season']

type Row = [art: string, name: string, price: number, Category, Occasion[], store: string, Product['ground'], note: string]
const rows: Row[] = [
  ['slip-cherry', 'Cherry slip dress', 1299, 'Dresses', ['Date night', 'Vacation'], 'Myntra', 'rose', 'A bias slip with a soft cowl neck. It does the work, you just add earrings.'],
  ['bag-pistachio', 'Pistachio bow bag', 999, 'Extras', ['Brunch', 'College'], 'Flipkart', 'mint', 'Quilted, structured, and big enough for a phone, a lipstick and a snack.'],
  ['sundress-butter', 'Butter garden sundress', 1499, 'Dresses', ['Brunch', 'Vacation'], 'Myntra', 'sky', 'Three swishy tiers and shoulder ties you can knot to your own height.'],
  ['blouse-dots', 'Polka puff blouse', 799, 'Tops', ['Office', 'College'], 'Ajio', 'rose', 'Puffed sleeves with a crisp white collar. Tuck it into anything high-waisted.'],
  ['lehenga-hotpink', 'Rani pink lehenga', 3499, 'Festive', ['Wedding season', 'Festivals'], 'Myntra', 'lemon', 'Rani pink with a marigold choli and a wide gold border. Made to be spun in.'],
  ['cardigan-powder', 'Three-bow cardigan', 1199, 'Tops', ['College', 'Brunch'], 'Ajio', 'mint', 'A chunky knit that ties shut with three little bows.'],
  ['skirt-pistachio', 'Pistachio pleated skirt', 899, 'Bottoms', ['College', 'Brunch'], 'Myntra', 'rose', 'Knife pleats, a flat waistband and one bow at the front.'],
  ['earrings-cherry', 'Bow and pearl drops', 349, 'Extras', ['Date night', 'Wedding season'], 'Flipkart', 'sky', 'A satin bow, a run of pearls, one big drop.'],
  ['coord-stripe', 'Riviera stripe co-ord', 1799, 'Co-ords', ['Vacation', 'Brunch'], 'Ajio', 'lemon', 'Camp-collar shirt and easy trousers. Wear them together or apart.'],
  ['anarkali-wine', 'Wine anarkali', 2299, 'Festive', ['Festivals', 'Wedding season'], 'Myntra', 'rose', 'Deep wine with gold at the cuffs, waist and hem. Full sleeves, fuller flare.'],
  ['corset-powder', 'Powder lace-up corset', 949, 'Tops', ['Date night'], 'Myntra', 'lemon', 'A boned bodice with a laced front and a dipped waist.'],
  ['flats-powder', 'Ballet flats in powder', 899, 'Extras', ['Office', 'College'], 'Flipkart', 'mint', 'Round toe, flat sole, cherry bow. The pair you can walk to class in.'],
  ['trousers-ivory', 'Ivory wide trousers', 1099, 'Bottoms', ['Office', 'Brunch'], 'Ajio', 'rose', 'High waist, wide leg, and a cherry tie to break up the ivory.'],
  ['slip-ice', 'Ice blue slip dress', 1299, 'Dresses', ['Date night', 'Wedding season'], 'Myntra', 'rose', 'The cherry slip in a cool, quiet blue.'],
  ['bag-cherry', 'Cherry bow bag', 999, 'Extras', ['Date night', 'Brunch'], 'Flipkart', 'rose', 'The same quilted shape in cherry, with a powder bow.'],
  ['blouse-ivory', 'Ivory puff blouse', 799, 'Tops', ['Office'], 'Ajio', 'sky', 'Buttoned down the front, with a cherry bow at the collar.'],
  ['sundress-cherry', 'Picnic check sundress', 1599, 'Dresses', ['Vacation', 'Brunch'], 'Myntra', 'mint', 'Cherry gingham in three tiers. Bring the picnic.'],
  ['lehenga-emerald', 'Emerald lehenga', 3799, 'Festive', ['Wedding season'], 'Myntra', 'rose', 'Emerald and powder pink, finished with a heavy gold border.'],
  ['coord-powder', 'Powder lounge co-ord', 1699, 'Co-ords', ['Vacation', 'College'], 'Ajio', 'mint', 'Airport-soft, but put together.'],
  ['skirt-gingham', 'Pink gingham skirt', 949, 'Bottoms', ['College', 'Vacation'], 'Myntra', 'lemon', 'Pleated pink checks with a plain waistband.'],
  ['earrings-ivory', 'Pink teardrop earrings', 399, 'Extras', ['Festivals', 'Date night'], 'Flipkart', 'mint', 'An ivory bow and pearls, ending in a hot pink drop.'],
  ['anarkali-pistachio', 'Garden anarkali', 2199, 'Festive', ['Festivals'], 'Myntra', 'lemon', 'Pistachio with tiny pink blossoms and a gold hem.'],
  ['corset-ivory', 'Blossom corset', 999, 'Tops', ['Vacation', 'Brunch'], 'Myntra', 'mint', 'Ivory, scattered with small pink flowers.'],
  ['trousers-cocoa', 'Cocoa wide trousers', 1099, 'Bottoms', ['Office'], 'Ajio', 'sky', 'A warm brown that goes with every pink you own.'],
  ['cardigan-ice', 'Ice blue bow cardigan', 1199, 'Tops', ['College', 'Office'], 'Ajio', 'lemon', 'The three-bow knit in pale blue and ivory.'],
  ['flats-cherry', 'Ballet flats in cherry', 899, 'Extras', ['Date night', 'Office'], 'Flipkart', 'sky', 'Cherry satin, ivory bows, flat sole.'],
]

const HOOKS: Record<string, [number, number]> = {
  slip: [48, 46], corset: [54, 112], sundress: [78, 80], skirt: [104, 208], coord: [58, 146], blouse: [60, 196], lehenga: [66, 148],
  anarkali: [60, 134], trousers: [88, 94], cardigan: [64, 188], bag: [0, 168], flats: [104, 252], earrings: [128, 226],
}
const samples: Product[] = rows.map(([art, name, price, category, occasions, store, ground, note], i) => ({
  code: String(101 + i), name, price, category, occasions, store, ground, note,
  link: null, image: `/garments/${art}.webp`, thumb: `/garments/${art}-sm.webp`, sample: true, hook: HOOKS[art.split('-')[0]],
}))

const project = import.meta.env.VITE_FIREBASE_PROJECT_ID
const host = import.meta.env.VITE_FIRESTORE_HOST || 'https://firestore.googleapis.com'

/**
 * The one place the site gets its pieces from.
 * With a Firebase project set in .env it reads the single document the admin publishes,
 * over plain HTTP so visitors never download the Firebase library. Without one, it shows the samples.
 */
export async function loadCatalog(): Promise<Product[]> {
  if (!project) return samples
  const res = await fetch(`${host}/v1/projects/${project}/databases/(default)/documents/site/catalog`, { cache: 'no-cache' })
  if (res.status === 404) return [] // nothing published yet
  if (!res.ok) throw new Error(`Catalogue: ${res.status}`)
  const items: Record<string, { stringValue?: string }> = (await res.json()).fields?.items?.mapValue?.fields ?? {}
  return Object.values(items)
    .flatMap((v) => { try { return [JSON.parse(v.stringValue ?? '') as Product & { order: number }] } catch { return [] } })
    .map((p) => ({ ...p, link: p.link?.startsWith('https://') ? p.link : null }))
    .sort((a, b) => b.order - a.order || Number(b.code) - Number(a.code))
}

type State = { status: 'loading' | 'ready' | 'error'; products: Product[] }
let state: State = { status: 'loading', products: [] }
const subs = new Set<() => void>()
const put = (s: State) => { state = s; subs.forEach((f) => f()) }
export function startCatalog() {
  put({ status: 'loading', products: [] })
  return loadCatalog().then((products) => put({ status: 'ready', products }), () => put({ status: 'error', products: [] }))
}
export const useCatalog = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state)
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN')
