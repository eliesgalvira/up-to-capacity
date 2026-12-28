# Up to Capacity

Interactive lessons on channel capacity and wireless systems, from single-symbol entropy to multiuser fading.

Live site: [up-to-capacity.elies.site](https://up-to-capacity.elies.site)

- 12 lessons with interactive figures, quick checks, and expandable derivations
- 27 multi-part problems with hints, checked answers, worked solutions, and randomized parameters
- Practice exam generator (4 random problems)
- Formula sheet

| Part                 | Lessons                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| 1. Capacity          | Entropy, compression, noisy channels, the coding theorem, the Gaussian channel, parallel channels, MIMO |
| 2. Wireless channels | Fading and outage, antenna diversity, fast fading, channel knowledge, OFDM                              |
| 3. Several users     | Uplink, downlink, multiuser diversity, and fair scheduling                                              |

Prerequisites: basic probability and complex numbers.

## Local setup

Requires Node 24 and pnpm 10.

```bash
pnpm install
pnpm dev
```

## Verification

```bash
pnpm check   # typecheck, lint, format, and tests
pnpm build
pnpm walk    # walks every built page in Chromium and exercises figure controls and problem answers
```

`pnpm walk` requires `pnpm exec playwright install chromium` once, or `CHROMIUM_PATH` pointing to an existing browser binary.

See [docs/structure.md](docs/structure.md) for codebase layout.

## License

Code under [MIT](LICENSE). Text, figures, and problems under [CC BY 4.0](LICENSE-CONTENT.md). Atkinson Hyperlegible fonts under the [Open Font License](public/fonts).
