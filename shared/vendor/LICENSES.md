# Third-party licenses — `/shared/vendor`

`hero-vendor.min.js` is a single esbuild output bundling the following libraries for the
hero scene. All three are free for commercial use and are served locally, so the page makes
no third-party network requests.

| Library | Version | License | Copyright |
|---|---|---|---|
| three.js | 0.187.0 | MIT | © 2010-2025 three.js authors |
| GSAP (+ ScrollTrigger) | 3.15.1 | GreenSock Standard "No Charge" License (free for commercial use since 3.13) | © 2008-2025 GreenSock, Inc. |
| Lenis | 1.3.30 | MIT | © 2023 darkroom.engineering |

Source license texts ship with the packages and in the upstream repositories:
- https://github.com/mrdoob/three.js/blob/dev/LICENSE
- https://gsap.com/community/standard-license/
- https://github.com/darkroomengineering/lenis/blob/main/LICENSE.md

Rebuild (tree-shaken, minified ESM):

```bash
esbuild src/vendor.js --bundle --format=esm --minify --target=es2020 \
  --legal-comments=none --outfile=shared/vendor/hero-vendor.min.js
```
