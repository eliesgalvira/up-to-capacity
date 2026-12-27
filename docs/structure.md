# How the code is organised

| Folder           | What it holds                                                                   |
| ---------------- | ------------------------------------------------------------------------------- |
| `src/domain`     | The mathematics, without any interface. Every number on screen comes from here. |
| `src/figures`    | Interactive figures, one file per topic.                                        |
| `src/pages`      | The lessons, the problem pages and the formula sheet.                           |
| `src/content`    | The list of lessons and the problems.                                           |
| `src/components` | Charts, sliders, formulas and the page frame.                                   |
| `scripts`        | `walk.ts`, which drives the built site in a browser.                            |

## Conventions

- Logarithms are base 2 and rates are in bits. `F(p)` is the binary entropy.
- `gamma` is the mean SNR per antenna. `beta` is the channel energy, with mean 1 per branch.
- From lesson 7 on all channels are complex, so capacity is `log2(1 + SNR)`.
- Text accepts `$math$`, `**bold**`, `*emphasis*` and `[links](/path)`. See `src/components/Tex.tsx`.

## Adding a problem

A problem is a function from a number picker to a statement and its parts (`src/content/problem-types.ts`). Compute the answer with `src/domain` and give each picker a few values that keep the problem interesting. The first value of each list is the default.

The tests build every problem with 200 sets of numbers and check that the printed solution is accepted as an answer.

## What is approximate

- Packet error curves use the normal approximation for the best code of each length.
- Simulated figures say so in their note and use a fixed seed until you press the button.
- Fading traces add a finite number of paths, so they are only close to Rayleigh.
