# Start here: plant measurements you can download

*For researchers who want the numbers. You do not need GitHub, a terminal or any install: a web browser and a spreadsheet, R or Python are enough.*

## What this is

A small, openly licensed set of plant measurements, with the plant descriptions and growth models (L-systems, which are simple rules that draw a plant) that go with them. Every number says where it came from, in what unit, and whether someone measured it or someone guessed it.

## What is in it (December 2026)

- **3 species:** sword fern (*Polystichum munitum*), Douglas-fir (*Pseudotsuga menziesii*) and bracken (*Pteridium aquilinum*).
- **35 specimen and field records** from the public GBIF database (26 sword fern, 4 Douglas-fir, 5 bracken).
- **21 angle measurements, all sword fern**, taken from 21 openly licensed photographs: 16 of the angle between fronds (frond spread) and 5 of the angle at which leaflets join the frond (pinna insertion). Angles are in degrees.
- **Environment for each measured record:** mean annual temperature, annual rainfall and soil pH. These are values for the surrounding map cell (about 250 m for soil, about 10 km for climate, 1991 to 2020 averages from a climate model). They are not measured at the plant.
- **Plant descriptions and growth rules** for all three species.

This is a small start, not a survey. Do not treat 21 photographs as a population sample.

## Measured or guessed?

Every row has a `status` column.

| `status` | Means | Use in a paper? |
|---|---|---|
| `active` | Taken from a public source (GBIF, the Plant Ontology) or computed from at least 5 photo measurements. | Yes, with the citation and credits below. |
| `unverified` | Set by hand as an estimate or judgement call, such as the growth-rule settings, the angles for Douglas-fir and bracken, and the plant descriptors. | No. These are placeholders until they are measured. Treat them as assumptions and say so. |

Today only the two sword fern angles (frond spread 33.7°, from 16 photos; pinna insertion 76°, from 5) are measured. The measuring method is written down in [MEASUREMENT](MEASUREMENT.md). The photos were measured by an AI assistant (Claude) working for the project owner, under that protocol; the `annotator` column says who placed the landmarks on each photo.

## Download

These links download a file straight from your browser. Spreadsheets (Excel, Numbers, Google Sheets) open `.csv` files directly; in R use `read.csv()` or `readr::read_csv()`, in Python `pandas.read_csv()`.

| I want… | File |
|---|---|
| **One table, one row per measurement** (best first download: each measurement with its photo, species, location, date, temperature, rainfall, soil pH and the parameter it feeds) | [observations.csv](https://github.com/mhewson/lsys-tokens/raw/main/core/dist/analysis/observations.csv) and its [column descriptions with units](https://github.com/mhewson/lsys-tokens/raw/main/core/dist/analysis/datapackage.json) |
| The 35 records in Darwin Core form (for biodiversity tools) | [archive.zip](https://github.com/mhewson/lsys-tokens/raw/main/core/dist/darwin-core/archive.zip) |
| The fitted parameters, with number of photos, range and quartiles | [parameter.csv](https://github.com/mhewson/lsys-tokens/raw/main/core/dist/tables/parameter.csv) |
| Environment values per record | [covariates.csv](https://github.com/mhewson/lsys-tokens/raw/main/core/dist/tables/covariates.csv) |
| **Who to credit for each photo** (required when you reuse a measurement) | [CREDITS.md](https://github.com/mhewson/lsys-tokens/blob/main/core/dist/credits/CREDITS.md) |

There is no Excel (`.xlsx`) file yet; open the `.csv` in Excel instead. A hosted download page and a version with a permanent DOI are planned ([#123](https://github.com/mhewson/lsys-tokens/issues/123), [#122](https://github.com/mhewson/lsys-tokens/issues/122)).

## See it

The viewer draws each plant from its angles and rules. Locally it runs with `npm run viewer:dev`; a hosted copy is published to the project's GitHub Pages site once that is switched on (see the [pages workflow](https://github.com/mhewson/lsys-tokens/blob/main/.github/workflows/pages.yml)).

## Licence

The data this project adds is **CC BY 4.0**: reuse it freely and credit it. Records and photos from other people keep their own licence and rights holder, listed in the credits file. Records marked non-commercial (CC BY-NC) are left out, so everything here can be reused with credit. Details: [LICENCES](LICENCES.md).

## How to cite

There is no DOI yet (Zenodo archiving is set up; the first release will mint one). Until then, cite the version you downloaded:

> Hewson, M. (2026). *lsys-tokens: semantic design tokens for L-system plant models, built from plant vocabularies and measured specimens* (version 0.6.0) [Data set]. https://github.com/mhewson/lsys-tokens

[CITATION.cff](https://github.com/mhewson/lsys-tokens/blob/main/CITATION.cff) has the same in machine-readable form. If you reuse a measurement, also credit the photographers listed in the credits file.

## For your methods section

"Leaf-angle values were taken from lsys-tokens v0.6.0 (Hewson 2026), computed by landmark measurement on openly licensed GBIF-linked photographs (n = 16 and 5); environment values are model grid-cell values, not site measurements."

## Questions and problems

Open an issue at <https://github.com/mhewson/lsys-tokens/issues> (a free GitHub account is needed), or contact the author through the address on the repository page. Developers: start at the [README](../README.md).
