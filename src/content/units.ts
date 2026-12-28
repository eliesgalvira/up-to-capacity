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

export const PARTS: ReadonlyArray<Part> = [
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
]

export const UNITS: ReadonlyArray<Unit> = PARTS.flatMap((part) => part.units)

export function unitAt(path: string): Unit | undefined {
  return UNITS.find((unit) => unit.path === path)
}
