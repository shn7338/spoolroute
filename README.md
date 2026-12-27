# SpoolRoute

[Open the filament planner](https://spoolroute.pages.dev/) · [Calculator catalog](https://spoolroute.pages.dev/tools.json) · [How assignment works](https://spoolroute.pages.dev/how-it-works)

**Which partial roll should I load for each print?** Weigh your spools, enter your slicer's whole-plate totals and get a loading list. The browser tool prints a work order and exports CSV. This repo contains the same assignment engine, a small command-line runner and independent tests.

## Use it with an agent

[Read the skill](skills/filament-planner/SKILL.md) · [Download version 1.1.0](https://spoolroute.pages.dev/filament-planner-1.1.0.zip) · [Discovery index](https://spoolroute.pages.dev/.well-known/agent-skills/index.json)

Unpack the ZIP into a `filament-planner` folder. Keep `scripts` alongside `SKILL.md`. Run `node scripts/run.mjs` there to check the manual example. The skill includes the planner and the local G-code reader. For price comparisons, use the separate module in this repository.

> I have interchangeable rolls weighing 328 g and 292 g. The empty reels weigh 210 g and 205 g respectively. Can I print a 95 g bin and a 70 g lid without swapping rolls? Use a 5% buffer and leave 3 g on each spool.

Both fit. Put the bin on the 328 g roll and the lid on the 292 g roll. With the listed allowances, the usable remainders are 15.2 g and 10.5 g.

### From slices to a printable work order

From the unpacked folder, run this example. The two included files contain only synthetic slicer comments. No commands go to a printer.

```sh
node scripts/run.mjs --single-material scripts/stock.json scripts/tray.gcode scripts/divider.gcode
```

The queue needs 68.5 g. The rolls have 3.7 and 3.8 g free after the reserve. Save the output as UTF-8 JSON. In [Open or export a batch](https://spoolroute.pages.dev/#batch), choose Open JSON and review the totals. The browser reads only the input batch, recalculates the assignment and lets you edit the weights, print or export CSV. A saved browser batch remains unchanged until you choose Save locally.

For your own run, copy `stock.json` and replace the weights. Pass one plain-text file per plate. Confirm they all use one compatible material and color before using this option. Multiple positive tools, missing weights or conflicting estimates stop the run. The output includes the original `reported` grams and generic labels in file order. Keep your measurements private.

## Try the repository offline

Use Node.js 18 or newer. There are no dependencies, installs, network calls or printer connections.

```sh
git clone https://github.com/shn7338/spoolroute.git
cd spoolroute
node run.mjs
node test.mjs
```

The [worked example](example.json) uses a 5% allowance per plate and reserves 3 g on each roll. Names are for people. Array positions identify spools and plates.

| Roll | Loaded − empty | Usable | Plate assignment | Free after reserve |
|---|---:|---:|---|---:|
| Ember | 328 − 210 g | 115 g | Bin, 99.8 g | 15.2 g |
| Lagoon | 292 − 205 g | 84 g | Lid, 73.5 g | 10.5 g |
| Cobalt | 241 − 190 g | 48 g | Two clip sets, 44.2 g | 3.8 g |

Four plates fit. The planned total is 217.5 g. Change the bin from 95 g to 156 g and it needs 163.8 g after the allowance. No roll can hold the bin. One additional roll with 166.8 g net would cover it with the same reserve.

## Inputs for people and agents

Save a copy of `example.json`, replace the example values and pass its path to `node run.mjs your-batch.json`. Or import `plan` in your own local script.

```js
import { plan } from './plan.mjs';

const result = plan({
  spools: [{gross: 80, tare: 0}, {gross: 70, tare: 0}],
  jobs: [{grams: 110, qty: 1}],
  margin: 0, reserve: 0
});
console.log(result.placed, result.unplaced, result.extraRoll);
// 0 [0] 110
```

| Field | Meaning |
|---|---|
| `spools` | 1–8 interchangeable rolls. Loaded weight `gross` and empty weight `tare` in grams, 0–50000. For known net grams use a tare of zero. |
| `jobs` | Slicer `grams` per whole plate, 0.1–50000, including supports and purge. Optional integer `qty` defaults to 1. Maximum 12 plates in total. |
| `margin` | Additional percent per plate, 0–100. Default 5. |
| `reserve` | Grams kept back per roll, 0–1000. Default 3. |

Use numbers with up to one decimal place. The solver rounds each adjusted plate up to 0.1 g. `plates` expands quantities in input order and `job` points back to the original job. `assigned` and `unplaced` contain zero-based **expanded plate indices**. `free` excludes held-back grams. `extraRoll` is the net material needed on one more roll for all unplaced plates, keeping the current assignment fixed. It is zero when all fit.

## Scope and limits

- The solver maximizes completed plates, then assigned adjusted grams. It cannot guarantee a successful print or prioritize deadlines.
- Do a separate run for each material, color or diameter that cannot substitute for another. It never splits a plate across spools or assumes automatic switching.
- Slicer accuracy and empty spool weights matter. The suggested allowances are examples. Check your measurements.
- The site has no submission API. Keep job data local. No model, credentials or cloud upload are needed.

## Related tasks

- [Unknown empty spool weight](https://spoolroute.pages.dev/empty-spool-weight) — test whether a range changes the decision.
- [Grams to meters](https://spoolroute.pages.dev/filament-grams-to-meters) — supply diameter and material density.
- [Prints per spool](https://spoolroute.pages.dev/prints-per-spool) — check how many identical plates fit and the gap to one more.
- [Refill vs spool cost](https://spoolroute.pages.dev/filament-refill-vs-spool) — compare checkout totals after shipping, extra reels and whole-plate limits.
- [Using leftover filament](https://spoolroute.pages.dev/leftover-filament) — plan short jobs around larger ones.

### Read a saved plate's weight from G-code

The [local G-code reader](https://spoolroute.pages.dev/#gcode) previews up to 12 plain-text files. Try the two sample files, then replace the queue to see where each plate fits. Each file gets one plate. The reader keeps the spool weights already in the planner. It never sends files to a printer or server.

For a local agent, run `node grams-test.mjs` or use the module directly. Give it only summary lines when available. The following example uses synthetic comments.

```js
import { parseGrams } from './grams.mjs';
import { plan } from './plan.mjs';

const plate = parseGrams('; filament used [g] = 0.00, 41.12\n; total filament used [g] = 41.12');
// Check that this is a single compatible material before assigning it.
if (plate.grams !== null) {
  const batch = plan({spools: [{gross: 246.3, tare: 200}], jobs: [{grams: plate.grams}]});
  console.log(plate.reported, plate.grams, batch.required, batch.placed);
  // 41.12 41.2 43.3 1
}
```

The optional `readGrams(blob)` checks the first and last 256 KiB only. Both functions return the reported weight, the queue grams rounded up to a tenth and the per-tool list when present. More than one positive tool returns `grams: null`. A total on its own cannot tell you the material count. Missing or conflicting summaries raise an error. The module reads explicit gram comments and ignores motion commands, binary G-code and 3MF archives. Verify stale or edited summaries with the original slicer. [See the worked example](https://spoolroute.pages.dev/slicer-estimate#file-grams).

### Compare two offers offline

Use a single currency, one shipment per offer and the net grams of material per pack. All examples are illustrative. The module returns costs in integer cents, and a positive `savingsCents` means refills cost less. With no feasible purchase for one side, savings are null. The refill price ceiling assumes shipping and hardware costs stay fixed. Run `node refill-test.mjs` to verify.

```js
import {compare} from './refill.mjs';
const result = compare({
  grams: 92, qty: 21, margin: 5, reserve: 3,
  refill: {net: 1000, unit: 15, hardware: 8, shipping: 5},
  spooled: {net: 1000, unit: 19, shipping: 5}
});
console.log(result.refill.packs, result.savingsCents, result.refillCeilingCents);
// 3 400 1633
```

For a reproducible error report, open an issue with synthetic measurements, expected output and actual output. Issues are public. Please leave out personal or customer data.

### Supporting the guides

The planner and offline examples are free. [Guide sponsorship terms](https://spoolroute.pages.dev/sponsor) cover a labeled note on the website. Placement has no effect on the solver, rankings or results.
