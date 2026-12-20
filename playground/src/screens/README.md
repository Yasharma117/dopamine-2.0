# Screens

Drop a prototype here as `<id>.tsx` exporting a component (default or named). It renders at
`http://localhost:5173/#/screen/<id>` (with code + live quality report) and bare at
`#/render/screens/<id>` (inside a 360px frame — what `npm run ds:measure -- --url …` measures).

Briefs in `evals/briefs/briefs.json` expect their screen at `playground/src/screens/<brief id>.tsx`;
`npm run ds:eval -- <id>` scores it. Start from a recipe (`guidelines/recipes/`) and the
`ds-design-screen` skill, not a blank file.
