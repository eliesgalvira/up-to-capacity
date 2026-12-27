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
        asks: 'How many bits does one symbol really hold?',
      },
      {
        number: 2,
        path: '/compression',
        title: 'Compression and typical sequences',
        asks: 'How short can a file get before something is lost?',
      },
      {
        number: 3,
        path: '/channels',
        title: 'Noisy channels and mutual information',
        asks: 'How much of what you send is still there at the other end?',
      },
      {
        number: 4,
        path: '/coding-theorem',
        title: 'The channel coding theorem',
        asks: 'Why can errors vanish while the rate stays the same?',
      },
      {
        number: 5,
        path: '/gaussian',
        title: 'The Gaussian channel',
        asks: 'What do more power and more bandwidth each buy?',
      },
      {
        number: 6,
        path: '/parallel',
        title: 'Parallel channels and MIMO',
        asks: 'Where should the next milliwatt go?',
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
        asks: 'What rate is safe when the channel may vanish?',
      },
      {
        number: 8,
        path: '/diversity',
        title: 'Antenna diversity',
        asks: 'Why is a second antenna worth far more than twice the power?',
      },
      {
        number: 9,
        path: '/fast-fading',
        title: 'Fast fading and channel knowledge',
        asks: 'Does it help to know the channel before you transmit?',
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
        asks: 'Can two phones talk at once on the same band?',
      },
      {
        number: 11,
        path: '/downlink',
        title: 'Downlink',
        asks: 'How can one signal serve a near user and a far one?',
      },
      {
        number: 12,
        path: '/many-users',
        title: 'Many users in fading',
        asks: 'When does fading become an advantage?',
      },
    ],
  },
]

export const UNITS: ReadonlyArray<Unit> = PARTS.flatMap((part) => part.units)

export function unitAt(path: string): Unit | undefined {
  return UNITS.find((unit) => unit.path === path)
}
