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

## `/shared/vendor/motion` — page motion for the demos and the 3D showcase

| Library | Version | License | Copyright |
|---|---|---|---|
| GSAP (+ ScrollTrigger) | 3.15.1 | GreenSock Standard "No Charge" License (free for commercial use since 3.13) | © 2008-2025 GreenSock, Inc. |
| Lenis | 1.3.30 | MIT | © 2023 darkroom.engineering |

`/3d-showcase/vendor` additionally ships three.js 0.187.0 (MIT, © 2010-2025 three.js authors)
as `three.module.min.js` + `three.core.min.js`; the module re-export points at the minified
core (`./three.core.min.js`) so both files must stay side by side.

All of the above are served locally: the pages make no third-party network requests.
Source license texts:
- https://gsap.com/community/standard-license/
- https://github.com/darkroomengineering/lenis/blob/main/LICENSE.md
- https://github.com/mrdoob/three.js/blob/dev/LICENSE
