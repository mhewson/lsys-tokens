# Worked example: sword fern, part first

Design sketch for #54 part 1, **not wired into the build**: nothing here is read by `npm run all`, and no canonical record exists for any of it. It shows how the current sword fern (`polystichum-munitum` in `core/sources/hand/lsystem.json`) would be authored part first. Every id that starts `structure.`, `quality.`, `state.` or `lsystem.` is a real canonical id; `part.*` ids are proposed. Read [../../PART-FIRST.md](../../PART-FIRST.md) first. A one-off script checked that every real id resolves and that the values match `lsystem.json` (2026-12-16).

```
parts/crown/        part.json  api.json  slots.json
parts/frond/        part.json  api.json  slots.json  variants.json  examples/
parts/pinna/        part.json  api.json  slots.json
plants/polystichum-munitum/plant.json    taxon claim: values + grammar, selects parts
bindings/lsystem.json                    symbols and turn bindings, kept out of the parts
```
Parts named but not written out (`part.rachis-axis`, `part.pinnule`, `part.sorus`) are the same shape as the ones shown. Every file here would be `status: unverified` with `iss: hand-mapping`, like the data it restates.
