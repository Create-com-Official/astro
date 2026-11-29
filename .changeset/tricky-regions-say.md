---
'@astrojs/react-renderer': patch
---

Fixes a bug where the result of a `useActionState()` form submitted without JavaScript was shown in every island of the same React component on the page, instead of only the island that submitted it
