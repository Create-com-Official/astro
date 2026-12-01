---
'astro': minor
---

Adds the `build.workers` option to prerender pages in parallel on several CPU cores

The experimental `parallelPrerender` flag introduced in Astro 7.4 is now stable as `build.workers`, the number of workers that prerender pages during `astro build`. Each worker loads your site separately and renders [`build.concurrency`](https://docs.astro.build/en/reference/configuration-reference/#buildconcurrency) pages at once, which can make builds of large sites much faster.

```js
// astro.config.mjs
import os from 'node:os';
import { defineConfig } from 'astro/config';

export default defineConfig({
  build: {
    workers: Math.max(1, os.availableParallelism() - 1),
  },
});
```

`build.workers` defaults to `1`, which renders every page in Astro's own process as before. Since every worker runs its own copy of your code, state stored in a module while pages render is not shared between pages rendered in different workers, nor with integration hooks such as `astro:build:done`. `getStaticPaths()` still runs once per route.

Adapters that prerender pages in their own runtime choose whether they support this option, by setting the new `workers` property of their prerenderer. Astro warns when `build.workers` is greater than `1` and the adapter's prerenderer does not support it. A prerenderer's `render()` method now also receives the `pathname` returned by `getStaticPaths()` for the page it renders.

#### Upgrading from `experimental.parallelPrerender`

If you were using the experimental flag, remove it from your Astro config and set `build.workers` instead:

```diff
// astro.config.mjs
import { defineConfig } from 'astro/config';

export default defineConfig({
-  experimental: {
-    parallelPrerender: { workers: 4 },
-  },
+  build: {
+    workers: 4,
+  },
});
```

`experimental.parallelPrerender: true` picked one worker less than the number of CPU cores available. `build.workers` has no automatic value: use `Math.max(1, os.availableParallelism() - 1)` as shown above to keep that behavior.
