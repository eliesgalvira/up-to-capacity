# Up to Capacity

Interactive lessons on how much information a wireless channel can carry, from the entropy of a single symbol to a cell full of fading users.

Read it at [up-to-capacity.elies.site](https://up-to-capacity.elies.site).

- 12 lessons with figures you can drag, short questions and optional derivations
- 27 problems with hints, checked answers, worked solutions and new numbers on demand
- A practice exam of 4 random problems
- A formula sheet

| Part                 | Lessons                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------- |
| 1. Capacity          | Entropy, compression, noisy channels, the coding theorem, the Gaussian channel, parallel channels, MIMO |
| 2. Wireless channels | Fading and outage, antenna diversity, fast fading, channel knowledge, OFDM                              |
| 3. Several users     | Uplink, downlink, multiuser diversity and fair scheduling                                               |

You need basic probability and complex numbers.

## Run it

Node 24 and pnpm 10.

```bash
pnpm install
pnpm dev
```

## Check it

```bash
pnpm check   # types, lint, format and tests
pnpm build
pnpm walk    # opens every page of the build in Chromium and moves every control
```

`pnpm walk` needs `pnpm exec playwright install chromium` once, or `CHROMIUM_PATH` pointing to an installed browser.

Found a mistake in a formula or a solution? Open an issue with the page and the numbers you used. [How the code is organised](docs/structure.md).

## Licence

Code under [MIT](LICENSE). Text, figures and problems under [CC BY 4.0](LICENSE-CONTENT.md). The Atkinson Hyperlegible fonts keep their [Open Font License](public/fonts).
