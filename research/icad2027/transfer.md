# Transfer to a second decoder

Run `node research/icad2027/experiment.cjs` from the repository root.
The original mapping choices are finalized before this evaluation runs.
A five-nearest-neighbors regressor averages the color shares of the five closest
baseline training renders using Euclidean distance on the 128 square-root
spectral power features. It uses the same 96 training and 48 test images as ridge.
The choice of five neighbors was fixed before running this follow-up.

| Mapping | KNN mean absolute error (percentage points) |
|---|---:|
| baseline | 6.5256 |
| fixed | 6.4855 |
| adaptive | 6.4366 |

Adaptive versus baseline across images: 12 lower errors, 14 higher, 22 tied (tolerance 1e-12 in fractions).

Compare mappings within this decoder. The assessment is exploratory because
the original results were already known. It shares inputs and FFT frames with
the first analysis. No new test population or human listening data were collected.
A tie can occur when both renders have the same nearest neighbors.

| Test image | Baseline MAE | Fixed MAE | Adaptive MAE |
|---|---:|---:|---:|
| test-001 | 8.80208 | 8.80208 | 8.80208 |
| test-002 | 5.41667 | 5.05208 | 5.41667 |
| test-003 | 7.03125 | 7.86458 | 8.64583 |
| test-004 | 7.18750 | 7.18750 | 7.18750 |
| test-005 | 6.19792 | 6.19792 | 6.19792 |
| test-006 | 9.58333 | 13.17708 | 13.17708 |
| test-007 | 4.32292 | 4.32292 | 4.32292 |
| test-008 | 3.12500 | 3.85417 | 3.85417 |
| test-009 | 7.03125 | 7.29167 | 7.29167 |
| test-010 | 5.83333 | 5.36458 | 5.83333 |
| test-011 | 5.52083 | 5.52083 | 6.30208 |
| test-012 | 7.70833 | 5.26042 | 5.26042 |
| test-013 | 3.43750 | 3.02083 | 3.02083 |
| test-014 | 11.51042 | 8.17708 | 8.17708 |
| test-015 | 7.39583 | 7.39583 | 7.39583 |
| test-016 | 10.72917 | 7.65625 | 7.65625 |
| test-017 | 6.56250 | 6.35417 | 6.35417 |
| test-018 | 5.88542 | 5.88542 | 5.88542 |
| test-019 | 6.51042 | 7.34375 | 7.34375 |
| test-020 | 2.08333 | 2.08333 | 2.08333 |
| test-021 | 4.63542 | 4.63542 | 5.57292 |
| test-022 | 2.08333 | 2.08333 | 2.08333 |
| test-023 | 5.15625 | 5.15625 | 5.15625 |
| test-024 | 10.98958 | 9.21875 | 7.39583 |
| test-025 | 6.19792 | 5.93750 | 5.93750 |
| test-026 | 5.31250 | 5.31250 | 5.31250 |
| test-027 | 8.22917 | 6.97917 | 8.22917 |
| test-028 | 11.97917 | 9.68750 | 9.68750 |
| test-029 | 4.63542 | 4.63542 | 5.36458 |
| test-030 | 7.55208 | 8.90625 | 10.10417 |
| test-031 | 3.02083 | 3.02083 | 3.02083 |
| test-032 | 5.36458 | 5.36458 | 5.36458 |
| test-033 | 7.39583 | 7.39583 | 8.64583 |
| test-034 | 6.45833 | 6.45833 | 6.45833 |
| test-035 | 6.09375 | 6.09375 | 6.09375 |
| test-036 | 4.73958 | 6.30208 | 5.15625 |
| test-037 | 8.33333 | 8.33333 | 8.33333 |
| test-038 | 8.43750 | 8.85417 | 8.43750 |
| test-039 | 9.27083 | 9.84375 | 7.44792 |
| test-040 | 4.84375 | 4.84375 | 4.84375 |
| test-041 | 9.73958 | 10.93750 | 9.37500 |
| test-042 | 5.52083 | 5.52083 | 5.52083 |
| test-043 | 5.20833 | 6.19792 | 5.57292 |
| test-044 | 4.68750 | 4.68750 | 4.68750 |
| test-045 | 6.09375 | 7.18750 | 5.05208 |
| test-046 | 3.85417 | 3.75000 | 3.75000 |
| test-047 | 9.11458 | 9.63542 | 9.63542 |
| test-048 | 6.40625 | 6.51042 | 6.51042 |
