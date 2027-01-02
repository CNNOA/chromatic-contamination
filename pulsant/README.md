# Machine Tides (working title)
**Chromatic Contamination — Pulsant 2027 / Category D review prototype**

This branch is independent of main and the ICAD research branch. Do not merge or submit it before the artist reviews the implementation, sound, artistic statement, rights and eligibility.

## Run
Check out `art/pulsant2027` and run `python3 -m http.server 8000` from the repository root. Open http://localhost:8000/pulsant/ in a current browser. The existing documentary photographs are in the parent assets folder. No added dependencies or online model service. Use headphones at low volume. Select an image, listen in Human mapping and ML-guided mapping, seek, loop or export a 30-second WAV. Open a local photograph or develop a synthetic field. Files are processed locally. Export uses the instrument's original 48 kHz/16-bit stereo engine; if required for competition audio, resample to 44.1 kHz/16-bit before submission.

## Proposed artistic statement — AI-assisted draft for artist review
A polluted environment can be looked at without being fully understood. Machine Tides translates the visual traces of oil contamination into an eight-voice sonic landscape using the existing Chromatic Contamination color-to-sound vocabulary. The photograph is scanned horizontally and color distributions control textures, envelopes and stereo positions. The second interpretation introduces a learned listening model: it attempts to recover the color proportions from sound, and its prediction error informs a bounded change to the voice gains. The audience can move between the artist's initial mapping and the model-guided interpretation. The contrast is not a claim that one interpretation is more truthful; it invites listeners to consider the difference between what a machine can decode and what a person experiences. A silent image becomes a site of listening, mediation and uncertainty.

## Technical proposal — draft
- Format: browser-based sound artwork for one display/projection, stereo speakers or headphones, keyboard/mouse or accessible controls; alternatively an exhibited browser kiosk.
- Inputs: three previously used documentary photographs and optionally local participant images; browser image decoding and original color grouping. Synthetic study is explicitly non-environmental.
- Baseline: original eight-color sound vocabulary, deterministic procedural synthesis, 96 horizontal scan strips, envelopes, equal-power stereo placement.
- ML: frozen multi-output ridge decoder from the ICAD computational pilot (research branch head 16a97e4e70da87e978780201f1cf857c03f35408). Training: 96 synthetic color-bar images and corresponding two-second controlled baseline renders. 36 normalized log spectral features, training-only standardization and lambda 0.1. For each image, evaluate gamma 1, .65, 1.35, .85, 1.15; choose smallest model-proxy MAE + .002 * abs(gamma - 1). Apply to artistic 30-second scan; the baseline is always available. No new training, human data or environmental concentration labels.
- Audience: select image and alternate interpretation. Cursor and score overview expose the scan; shares and selected gain multipliers make machine decisions legible. Local upload is optional and not transmitted.
- Installation: laptop with current browser, display/projector, stereo audio interface or headphone output, two loudspeakers or headphones, low listening level, power and local web server. Test actual venue and browser before showing.
- Limitations: optimizer operates on area-only centered short previews; application to spatial/temporal artistic scan is not independently validated. In-loop proxy error cannot establish perceptual accuracy, environmental seriousness or artistic quality. Display is a two-channel work, not measured immersive rendering. No third-party AI engine invoked at runtime.
- Sources/rights: see each photo link in the interface; shore photo ARLIS Reference CC BY-SA 2.0, surface photo Michael B. Watkins/U.S. Navy public domain, NASA satellite photo U.S. public domain (as credited in original repository). Verify actual license terms, attribution, any adaptations and event rights before signing. Keep any participant uploads out of exhibition material unless properly authorized.

## AI usage disclosure — draft
Existing artist-provided color grouping, sonification concepts and sound design are retained. The previous computational pilot supplied a trained ridge-regression decoder. Its output substantively selects gain mappings; it does not generate sound directly. ChatGPT assisted software implementation, adaptation, documentation, and drafting. The artist should personally listen, curate, revise and approve all materials and accurately describe their contribution. No human participant results or environmental concentration measurements are asserted.

## Stage of completion
- Implemented separate interactive HTML prototype; no change to main, original assets, or ICAD branch.
- Node-based execution checked real JPEG pixel data for all three photographs, finite in-loop errors, baseline candidate invariant and correct non-silent 30-second 48kHz stereo PCM WAV structure. Results (gamma, baseline/ML error pp): shore 1.35, 4.5807/3.6043; surface 1.00, 4.7584/4.7584; satellite 1.35, 4.0863/3.9471. These are computational checks, not new evidence of auditory perception.
- JavaScript syntax checked. Full browser interaction and visual inspection not completed: local Chromium executable unavailable. Artist review and live test required.
- Not yet a final submission: review artistic concept/title, record actual interaction and audio in a working browser, check video and attachment requirements, finalize artwork and signed declarations (1–4; 5 if team), verify festival eligibility, and submit personally.

## Competition
Official call: https://amc.hkust.edu.hk/index.php/events/call-submissions-1st-hkust-ai-music-festival-pulsant
Rules and portal: https://filmfreeway.com/HKUST-AI-Music
Deadline: 14 February 2027 23:59 HKT (10:59 EST).
