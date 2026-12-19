# Multi-layer SVG implementation notes

Branch: `feat/multi-layer-svg-export`, created from updated `dev` at `749e5d9d1746b1838cf27399dba4ed09d64fcba3`.

## Baseline checks

The plan lists add-on commit `9ac4be1ed00c43bd1a3667d0feab1e18d8f1ad82`. Updated `origin/dev` was at `749e5d9d1746b1838cf27399dba4ed09d64fcba3` when this branch was created. Relevant exporter source differences from the plan baseline are existing ESM specifier and toolchain conventions; the package version remains `1.11.2`. The plan's core baseline is `v0.20.0-beta.1` at `c47da47fcde7e8c5a3fc7f4e15e362888fc56ab2`. Current core `origin/dev` was `f1518b7ada6e1e8e6a528d7dd1c73d6763d6aa0f` and reports version `0.19.0`; its compositor, layer geometry, and framebuffer sources match the beta tag. The latest npm peer allowed by this add-on's range is `textmode.js@0.20.0-beta.1`, which was installed for package verification.

SVG export now accepts only layers backed by `TextmodeFont`. Selected and full-stack SVG reject tileset layers, including hidden layers. JSON tileset export remains unchanged. The optional `create.textmode.art` migration remains out of scope and was not changed.

## Verification

The implementation adds exact selected-mode SVG snapshots for fill, stroke, and layer-backdrop output. The browser suite verifies full-stack composition, selected-layer pixels, backing-store dimensions at density 2, CSS blend modes, additive behavior, font-only rejection for SVG and ZIP with a real tileset, overlay keyboard and clipboard behavior, and ZIP contents and failure recovery.

The Inkscape check used version 1.3.2 and `/tmp/textmode-multilayer-smoke.svg`, exported from the Playwright browser fixture. Inkscape opened the SVG at 41×67 pixels. `--query-all` returned the `textmode-base` and `textmode-layer-1` group IDs and their bounds. Replacing the screen declaration with normal changed 384 pixels in Inkscape's PNG output, with a maximum channel change of 142. Inkscape imports these as SVG groups under the scene group; it does not convert them to native Inkscape layer objects.

## Fidelity notes and deviations

- The plan's baseline revisions differ from the current `dev` revisions above. The implementation uses the current add-on conventions and the verified renderer source shared with the beta peer.
- Chromium passes the strict canvas-to-SVG pixel checks, including the mapped blend-mode swatches. Firefox and WebKit pass structural, selected-layer, font-only rejection, overlay, and ZIP checks. Their standalone SVG-as-image raster samples differ from the canvas blend result, so strict blend-pixel comparisons are gated to Chromium. All three engines report CSS support for screen, HSL modes, and `plus-lighter` on inline SVG.
- The additive browser fixture matches opaque swatches. With translucent swatches, its SVG alpha is higher than the core canvas alpha, as expected from the `plus-lighter` alpha rule. This is a documented approximation, not an exact alpha match.
- At pixel density 2, the SVG root uses the expected 38×34 backing dimensions and selected output matches the source layer framebuffer. Full-stack output uses `asciiFramebuffer` layer pixels. A sample differed from the finalized canvas at `(13, 11)` (`[40, 100, 170]` in the layer source and SVG; `[34, 40, 44]` in the canvas). This follows the documented source-buffer boundary; use `saveCanvas()` when final presented pixels are required.
- Inkscape 1.3.2 opened and rasterized the file and honored screen blending. Its layer panel shows the scene as one group, while the exported layer groups remain in the SVG object tree with stable IDs. Other desktop editors can handle CSS blending differently.

The branch does not claim exact parity for final canvas transforms, plugin output filters, semitransparent glyph edges, or every SVG rasterizer. The SVG export remains synchronous and does not redraw or mutate layer buffers.
