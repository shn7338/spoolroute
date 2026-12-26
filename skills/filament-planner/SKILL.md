---
name: filament-planner
description: Assign whole 3D print plates to partial interchangeable filament rolls using loaded and empty weights, slicer grams, a percentage allowance and a per-spool reserve.
---

Use [SpoolRoute](https://spoolroute.pages.dev/) for an interactive plan or the repository's local runner for structured output.

1. Collect weights in grams and group rolls that can substitute for each other. Ask about unknown empty weights. If grams are net, set tare to zero.
2. Collect sliced total grams per plate including waste. Treat quantities as repeated complete plates. Confirm the margin and reserve, or label 5% and 3 g as example assumptions.
3. Use the JSON shape in [example.json](../../example.json). From the repository root run `node run.mjs path-to-batch.json`. No install, credentials, printer access or upload are needed.
4. Translate zero-based expanded plate indices through `plates[i].job`. Present loaded roll, assigned plates, adjusted grams and remaining free grams. State every unplaced plate and the additional single roll's net requirement for this plan.

The limit is 8 rolls and 12 plates per batch. The solver maximizes completed plates and breaks ties by planned grams. No splitting or automatic roll swaps. Do not send user data to the site or issue tracker. See [the calculation method](https://spoolroute.pages.dev/how-it-works) and [machine-readable catalog](https://spoolroute.pages.dev/tools.json).
