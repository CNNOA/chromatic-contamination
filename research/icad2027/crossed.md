# Decoder and feature comparison

Mean absolute color-share error in percentage points on the same 48 synthetic images.
Positive gain means lower error with adaptive mapping. Counts compare adaptive with baseline.

| Decoder | Baseline | Fixed | Adaptive | Gain (pp) | Better / tied / worse |
|---|---:|---:|---:|---:|---:|
| Ridge36 | 2.5193 | 2.2871 | 2.1418 | 0.3775 | 41 / 7 / 0 |
| Ridge128 | 3.8384 | 3.7035 | 3.8156 | 0.0228 | 26 / 7 / 15 |
| KNN36 | 6.1013 | 6.1393 | 6.1990 | -0.0977 | 13 / 19 / 16 |
| KNN128 | 6.5256 | 6.4855 | 6.4366 | 0.0890 | 12 / 22 / 14 |

All cells use the same 96 baseline training renders. The fixed and adaptive choices
remain frozen from Ridge36. Only Ridge36 participates in selection, so its gain
is favored by design. This exploratory comparison cannot isolate a causal algorithm effect.
The 36 features are log powers in log-spaced bands. The 128 are square roots of
linear-band powers. Ridge uses training standardization and lambda 0.1 for both.
KNN uses Euclidean distance on each unstandardized representation with five neighbors.
Feature sets differ in more than dimension. No new test sample or listener data.

[Paired errors](results/crossed.csv) · Regenerate with the README command.
