---
'@astrojs/runtime': patch
---

Fixes prerendered pages with server islands producing different HTML on every build. When `ASTRO_KEY` is set, server island URLs and IDs are now the same across builds of the same source
