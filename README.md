# textmode.export.js

<div align="center">

<img alt="textmode.export.js — save textmode in every format" src=".github/assets/readme-og.png" />

| [![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/) | [![API](https://img.shields.io/badge/API-typedoc-3178c6?logo=typescript&logoColor=white)](https://code.textmode.art/api/textmode.export.js/) [![docs](https://img.shields.io/badge/docs-vitepress-646cff?logo=vitepress&logoColor=white)](https://code.textmode.art/docs/exporting.html) [![Discord](https://img.shields.io/discord/1357070706181017691?color=5865F2&label=Discord&logo=discord&logoColor=white)](https://discord.gg/sjrw8QXNks) | [![ko-fi](https://shields.io/badge/ko--fi-donate-ff5f5f?logo=ko-fi)](https://ko-fi.com/V7V8JG2FY) [![GitHub-sponsors](https://img.shields.io/badge/sponsor-30363D?logo=GitHub-Sponsors&logoColor=#EA4AAA)](https://github.com/sponsors/humanbydefinition) |
|:---|:---|:---|

</div>

`textmode.export.js` is an export add-on for [`textmode.js`](https://github.com/humanbydefinition/textmode.js) that turns a sketch into shareable files and data. Through one consistent browser-based API, it produces plain text and JSON, raster images, animated GIFs, WebM and MP4 video, scalable vector graphics, and ZIP frame sequences.

Choose a compact still, structured document data, or a complete animation to suit the way your work will be used. `textmode.export.js` offers programmatic controls for automated workflows and an optional overlay UI for people saving and sharing directly from a sketch.

## Features

- **Six output families** - TXT, structured JSON, SVG, PNG/JPEG/WebP, animated GIF, and MP4/WebM video
- **Exact canvas capture** - Preserve the final presented result, including compositing, shaders, filters, and post-processing
- **Layer-aware documents** - Export selected layers to TXT and JSON, or export the managed SVG stack by default
- **Programmatic exports** - Return text, SVG, and JSON in memory or save them directly as files
- **Interactive overlay** - Built-in format controls, live layer selectors, runtime defaults, visibility controls, and remembered placement
- **Clipboard workflows** - Copy text, JSON, SVG, and raster output without downloading files
- **Controlled animation capture** - Configure frames, frame rate, scale, GIF repetition, video encoding, transparency, progress, and more
- **ZIP frame sequences** - Archive deterministic PNG, JPEG, WebP, SVG, or TXT frames with a versioned manifest

## SVG export

`toSVG()` and `saveSVG()` include the base layer and every managed layer by default. SVG export supports only layers with a `TextmodeFont`; a tileset layer causes an actionable error in selected mode, and any tileset layer causes an error in full-stack mode, including hidden layers. The SVG uses the canvas backing-store dimensions and keeps font glyphs as editable paths. Supported blend modes use SVG CSS blending; additive uses the `plus-lighter` approximation. It matches opaque swatches, but its alpha can differ from the renderer for translucent layers. Visible subtract, divide, and unknown blend modes return an actionable error. Use `saveCanvas()` when you need the final presented pixels or need to include tileset layers.

```js
t.saveSVG({ filename: 'artwork', background: 'layer' });

// Keep the legacy single-layer crop and styling.
t.saveSVG({ target: 'selected', layer: detailLayer });
```

Hidden layers keep metadata but do not include cached pixels. Glyph path coordinates are rounded to two decimal places. Some viewers do not support SVG CSS blending. Font outlines and transformed semitransparent cell fills can differ from the live canvas because SVG uses vector path edges.

For `background: 'layer'`, full-stack export uses the backdrop from the most recent completed layer composite. This requires `textmode.js` 0.20.0-beta.2 or newer and at least one completed composite.

## Try it online first

Open [editor.textmode.art](https://editor.textmode.art/), a browser-based live-coding environment for the
complete official `textmode.js` ecosystem. Sketches run as you edit, with no local toolchain required.

The editor includes `textmode.js` and all four official add-ons: `textmode.export.js`, `textmode.filters.js`,
`textmode.figlet.js`, and `textmode.synth.js`.

- Write with Monaco-powered completions, hover documentation, and diagnostics.
- Start with a blank sketch, an included example, or a community gallery sketch.
- Keep code and preferences saved in the browser, then share sketches through URL-based links.
- Use microphone or line-input analysis for audio-reactive work, and create on desktop or mobile.

Use it to experiment with export functionality while your sketch is running.

## Installation

Follow the [official installation guide](https://code.textmode.art/docs/installation) to install
`textmode.export.js` alongside `textmode.js` with npm or browser-ready UMD bundles.

### Migrating script tags

Load the core UMD bundle first and the add-on second. Replace the former bare
`ExportPlugin` global with the namespace export. Adjust these paths to your local bundles.

```html
<script src="./textmode.umd.js"></script>
<script src="./textmode.export.umd.js"></script>
<script>
  const t = textmode.create({ plugins: [TextmodeExport.ExportPlugin] });
  t.draw(() => t.print('A', 0, 0));
</script>
```

For ES modules, keep using `import { ExportPlugin } from 'textmode.export.js'`.

## Next steps

- **[Read the exporting documentation](https://code.textmode.art/docs/exporting.html)** for supported formats and workflows.
- **[Browse the API reference](https://code.textmode.art/api/textmode.export.js/)** for the complete typed API.
- **[Explore the examples](./examples/)** to see export plugins and options in action.
- **[Try the live editor](https://editor.textmode.art/)** to experiment with exports in the browser.

## Contributing

Thank you for considering contributing to this project! (✿◠‿◠)

Please read the [Contributing Guide](./CONTRIBUTING.md) to get started.

<!-- TEXTMODE-CONTRIBUTORS:START -->
<!-- prettier-ignore-start -->
<!-- Generated from https://github.com/humanbydefinition/code.textmode.art/blob/main/.vitepress/data/contributors.json and https://github.com/humanbydefinition/code.textmode.art/blob/main/.vitepress/data/contribution-types.json. Do not edit this section directly. -->
## Contributors

Thanks to the people who contribute code, documentation, design, examples, ideas, infrastructure, and care
across the textmode.js ecosystem.

<!-- markdownlint-disable MD033 -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%">
        <a href="https://github.com/humanbydefinition">
          <img src="https://github.com/humanbydefinition.png?s=100" width="100px" alt="humanbydefinition avatar" />
          <br /><sub><b>humanbydefinition</b></sub>
        </a>
        <br /><span title="Code: Commits and pull requests" aria-label="Code: Commits and pull requests">💻</span> <span title="Documentation: README, guides, and API documentation" aria-label="Documentation: README, guides, and API documentation">📖</span> <span title="Design: User experience, branding, and visual design" aria-label="Design: User experience, branding, and visual design">🎨</span> <span title="Examples: Usage examples and creative sketches" aria-label="Examples: Usage examples and creative sketches">💡</span> <span title="Ideas and planning: Feature proposals, planning, and feedback" aria-label="Ideas and planning: Feature proposals, planning, and feedback">🤔</span> <span title="Maintenance: Refactoring and project upkeep" aria-label="Maintenance: Refactoring and project upkeep">🚧</span> <span title="Infrastructure: Continuous integration, hosting, and build systems" aria-label="Infrastructure: Continuous integration, hosting, and build systems">🚇</span> <span title="Tools: Developer and community tooling" aria-label="Tools: Developer and community tooling">🔧</span> <span title="Plugins and libraries: Plugin and utility library development" aria-label="Plugins and libraries: Plugin and utility library development">🔌</span> <span title="Code review: Reviewing pull requests" aria-label="Code review: Reviewing pull requests">👀</span>
      </td>
      <td align="center" valign="top" width="14.28%">
        <a href="https://github.com/trintlermint">
          <img src="https://github.com/trintlermint.png?s=100" width="100px" alt="trintlermint avatar" />
          <br /><sub><b>trintlermint</b></sub>
        </a>
        <br /><span title="Design: User experience, branding, and visual design" aria-label="Design: User experience, branding, and visual design">🎨</span> <span title="Examples: Usage examples and creative sketches" aria-label="Examples: Usage examples and creative sketches">💡</span>
      </td>
    </tr>
  </tbody>
</table>
<!-- markdownlint-enable MD033 -->

Contribution details and profile links are maintained on the [textmode.js contributors page](https://code.textmode.art/docs/contributors).
<!-- prettier-ignore-end -->
<!-- TEXTMODE-CONTRIBUTORS:END -->

## License

`textmode.export.js` is licensed under the [MIT License](./LICENSE).

## Acknowledgements

- **[mediabunny](https://github.com/Vanilagy/mediabunny)**
  - WebM and MP4 video export support via WebCodecs, by [Vanilagy](https://github.com/Vanilagy).
  - License: [MPL-2.0](https://github.com/Vanilagy/mediabunny/blob/main/LICENSE).

- **[gifenc](https://github.com/mattdesl/gifenc)**
  - Animated GIF encoding by [Matt DesLauriers](https://github.com/mattdesl).
  - License: [MIT License](https://github.com/mattdesl/gifenc/blob/main/LICENSE.md).

- **[fflate](https://github.com/101arrowz/fflate)**
  - Streaming ZIP archive creation by [101arrowz](https://github.com/101arrowz).
  - License: [MIT License](https://github.com/101arrowz/fflate/blob/master/LICENSE).
