import type { Locale } from '@/lib/locale-context.ts'

export interface Unit {
  readonly number: number
  readonly path: string
  readonly title: string
  readonly asks: string
}

export interface Part {
  readonly name: string
  readonly units: ReadonlyArray<Unit>
}

const PARTS_BY_LOCALE: Record<Locale, ReadonlyArray<Part>> = {
  es: [
    {
      name: 'Parte 1. Capacidad',
      units: [
        {
          number: 1,
          path: '/entropy',
          title: 'Información y entropía',
          asks: 'Sorpresa, entropía, divergencia KL e información mutua',
        },
        {
          number: 2,
          path: '/compression',
          title: 'Compresión y secuencias típicas',
          asks: 'Códigos prefijo, codificación de Huffman y secuencias típicas',
        },
        {
          number: 3,
          path: '/channels',
          title: 'Canales ruidosos e información mutua',
          asks: 'Canales discretos, capacidad, simetría y relés',
        },
        {
          number: 4,
          path: '/coding-theorem',
          title: 'El teorema de codificación de canal',
          asks: 'Empaquetado de grupos, códigos aleatorios y recíproco de Fano',
        },
        {
          number: 5,
          path: '/gaussian',
          title: 'El canal gaussiano',
          asks: 'Capacidad AWGN, potencia frente a ancho de banda y constelaciones',
        },
        {
          number: 6,
          path: '/parallel',
          title: 'Canales paralelos y MIMO',
          asks: 'Llenado de agua, grados de libertad y MIMO mediante SVD',
        },
      ],
    },
    {
      name: 'Parte 2. Canales inalámbricos',
      units: [
        {
          number: 7,
          path: '/fading',
          title: 'Desvanecimiento y corte',
          asks: 'Multitrayecto, Doppler, Rayleigh y capacidad de corte',
        },
        {
          number: 8,
          path: '/diversity',
          title: 'Diversidad de antenas',
          asks: 'MRC, código de Alamouti, inversión de canal y endurecimiento',
        },
        {
          number: 9,
          path: '/fast-fading',
          title: 'Desvanecimiento rápido y conocimiento del canal',
          asks: 'Entrelazado, capacidad ergódica, adaptación de potencia y OFDM',
        },
      ],
    },
    {
      name: 'Parte 3. Múltiples usuarios',
      units: [
        {
          number: 10,
          path: '/uplink',
          title: 'Enlace ascendente',
          asks: 'Regiones de capacidad, cancelación de interferencia y límites de CDMA',
        },
        {
          number: 11,
          path: '/downlink',
          title: 'Enlace descendente',
          asks: 'Codificación por superposición y constelaciones jerárquicas',
        },
        {
          number: 12,
          path: '/many-users',
          title: 'Muchos usuarios con desvanecimiento',
          asks: 'Diversidad multiusuario, canales ON/OFF y planificación justa',
        },
      ],
    },
  ],
  en: [
    {
      name: 'Part 1. Capacity',
      units: [
        {
          number: 1,
          path: '/entropy',
          title: 'Information and entropy',
          asks: 'Surprise, entropy, KL divergence, and mutual information',
        },
        {
          number: 2,
          path: '/compression',
          title: 'Compression and typical sequences',
          asks: 'Prefix codes, Huffman coding, and typical sequences',
        },
        {
          number: 3,
          path: '/channels',
          title: 'Noisy channels and mutual information',
          asks: 'Discrete channels, capacity, symmetry, and relays',
        },
        {
          number: 4,
          path: '/coding-theorem',
          title: 'The channel coding theorem',
          asks: "Cluster packing, random coding, and Fano's converse",
        },
        {
          number: 5,
          path: '/gaussian',
          title: 'The Gaussian channel',
          asks: 'AWGN capacity, power vs. bandwidth, and constellation limits',
        },
        {
          number: 6,
          path: '/parallel',
          title: 'Parallel channels and MIMO',
          asks: 'Water-filling, degrees of freedom, and MIMO via SVD',
        },
      ],
    },
    {
      name: 'Part 2. Wireless channels',
      units: [
        {
          number: 7,
          path: '/fading',
          title: 'Fading and outage',
          asks: 'Multipath, Doppler, Rayleigh fading, and outage capacity',
        },
        {
          number: 8,
          path: '/diversity',
          title: 'Antenna diversity',
          asks: 'MRC, Alamouti coding, channel inversion, and array hardening',
        },
        {
          number: 9,
          path: '/fast-fading',
          title: 'Fast fading and channel knowledge',
          asks: 'Interleaving, ergodic capacity, power adaptation, and OFDM',
        },
      ],
    },
    {
      name: 'Part 3. Several users',
      units: [
        {
          number: 10,
          path: '/uplink',
          title: 'Uplink',
          asks: 'Capacity regions, interference cancellation, and CDMA limits',
        },
        {
          number: 11,
          path: '/downlink',
          title: 'Downlink',
          asks: 'Superposition coding and hierarchical constellations',
        },
        {
          number: 12,
          path: '/many-users',
          title: 'Many users in fading',
          asks: 'Multiuser diversity, ON/OFF channels, and fair scheduling',
        },
      ],
    },
  ],
}

export function partsFor(locale: Locale): ReadonlyArray<Part> {
  return PARTS_BY_LOCALE[locale]
}

export function unitsFor(locale: Locale): ReadonlyArray<Unit> {
  return PARTS_BY_LOCALE[locale].flatMap((part) => part.units)
}

export const PARTS: ReadonlyArray<Part> = PARTS_BY_LOCALE.es

export const UNITS: ReadonlyArray<Unit> = unitsFor('es')

export function unitAt(path: string, locale: Locale = 'es'): Unit | undefined {
  return unitsFor(locale).find((unit) => unit.path === path)
}
