# Driver test: sword fern pinna angle against soil pH and climate (exploratory)

The first question the repo can ask of a driver (docs/DRIVERS.md): does the measured pinna insertion angle of the sword fern move with soil pH, temperature or rainfall at the place it grew? Run it with `python3 scripts/driver-test.py` (read-only on `core/canonical/`, standard library only, deterministic). Nothing was fetched and nothing is written back to any record.

## Result (2026-12-19)
Pinna insertion: 12 images, 12 occurrences, mean 77.3°, sd 9.7° (one image per occurrence, so the per-occurrence value is the image value). The environment records are grid-cell values (decision 0033) held for 17 occurrences (pH) and 5 (climate), mostly those of the frond-spread measurements.

| Driver | Pinna occurrences with a record | Pearson r (exact permutation p) | Spearman rho (p) |
|---|---|---|---|
| soil pH 0 to 30 cm | 5 of 12 | -0.05 (0.98) | -0.05 (1.00) |
| annual mean temperature | 4 of 12 | 0.42 (0.50) | 0.40 (0.75) |
| annual precipitation | 4 of 12 | 0.40 (0.58) | 0.60 (0.42) |

## How to read it
- **No association was tested in any meaningful sense.** The minimum n for reporting a reaction norm is 10 (DRIVERS.md section 8, answered 2026-12-19: report n, mark n < 10 exploratory). Every row is below it, so these are counts with a coefficient beside them, not findings about ferns. With n of 4 or 5 a correlation of 0.4 is what chance gives often (the p values say so).
- The pH range is narrow (5.2 to 6.3) and the climate values come from one model at 10 to 20 km, read at the occurrence's coordinates, not at the plant. The angle also carries measurement uncertainty (about 5° per image, #40) that this test ignores.
- Nothing is causal: photographs differ in season and life stage (DRIVERS.md section 6), neighbours are unknown, and images were chosen by availability.

## What would change it
The limit is covariate coverage, not measurements: only 4 to 5 of the 12 measured occurrences have an environment record, because covariates were fetched first for the frond-spread occurrences. Fetching pH and climate for the other 7 pinna occurrences (about 14 calls, inside decision 0033's approval of point queries) would give n = 12. That needs the owner's go-ahead for new calls and is filed as a follow-up. Reaching 10 for a second species needs measurements bracken and Douglas fir do not have (#155, #156).
