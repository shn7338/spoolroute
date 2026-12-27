---
name: filament-planner
description: Plan whole 3D prints on partial filament spools. Read slicer grams from local plain-text G-code or a JSON queue, then identify compatible rolls that can finish each plate without a swap.
---

Use [SpoolRoute](https://spoolroute.pages.dev/) for an interactive plan or the bundled runner for structured output. No printer access, network services or package installation are required. Use Node.js 18 or newer.

1. Collect weights in grams and group rolls that can substitute for each other. Check [empty spool ranges](https://spoolroute.pages.dev/empty-spool-weight) when needed. If grams are net, set tare to zero.
2. Collect sliced total grams per plate including waste. Treat quantities as repeated complete plates. Confirm the margin and reserve, or label 5% and 3 g as example assumptions.
3. Use the JSON shape in [example.json](scripts/example.json). From the folder containing this file run `node scripts/run.mjs path-to-batch.json`. Omit the file argument for a sample. The expected result is 4 placed plates and 217.5 g planned.
4. Translate zero-based expanded plate indices through `plates[i].job`. Present loaded roll, assigned plates, adjusted grams and remaining free grams. State every unplaced plate and the additional single roll's net requirement for this plan.

## Saved G-code files

Use this mode only for local files selected for this task. Confirm that each file represents one plate using the same interchangeable material and color. If unsure, check the slicer first. Never run printer instructions. A total by itself cannot prove material compatibility.

Prepare a copy of [stock.json](scripts/stock.json) with the user's spools and allowances. It has no jobs. Each file supplies one new job in the order given. Try this offline example with the included comments.

~~~sh
node scripts/run.mjs --single-material scripts/stock.json scripts/tray.gcode scripts/divider.gcode
~~~

Both plates fit. The 41.12 g estimate rounds to 41.2 g, then 43.3 g with 5% extra. The 24 g plate needs 25.2 g. Each roll has 3 g reserved. The output gives 68.5 g required, 3.7 g free on the first roll and 3.8 g free on the second.

The reader checks explicit gram comments in the first and last 256 KiB. Missing or conflicting values and multiple positive tools stop the batch. Use manual mode for binary G-code, 3MF or unsupported files. Read [the slicer example](https://spoolroute.pages.dev/slicer-estimate#file-grams) for rounding and measurement details.

For a printable or editable version, keep the JSON output locally as UTF-8 and select it in [Open a batch](https://spoolroute.pages.dev/#batch). This optional step only reads the batch inputs. The browser recalculates the plan. File names and paths are left out of the result. Do not put customer details or measurements into URLs or public issues.

The limit is 8 rolls and 12 plates per batch. The solver maximizes completed plates and breaks ties by planned grams. No splitting or automatic roll swaps. See [the calculation method](https://spoolroute.pages.dev/how-it-works) and [machine-readable catalog](https://spoolroute.pages.dev/tools.json).
