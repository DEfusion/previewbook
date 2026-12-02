# vc_storybook_server — Plan

## Goal

Let Storybook (`@storybook/html-vite`) stories render real ViewComponents (and legacy
helper markup) straight from Ruby, replacing the Lit components that currently exist
only to produce story markup. It must work with Chromatic for visual regression *and*
hosted docs, without requiring a deployed Rails server.

## Decisions

| Topic | Decision |
| --- | --- |
| Where Rails runs | A tiny, dedicated "storybook server" Rails app per project (not the host app). It loads only components, helpers and previews — from the project's gem, or from the parent app via autoload paths. Boots fast, no DB. |
| Reusable core | This gem: a mountable engine plus a JS loader for Storybook. Later: a generator for the mini app. |
| Ruby-side story definition | ViewComponent previews (`ViewComponent::Preview`). Handles slots, content blocks, helpers, and helper-based legacy markup. Also usable in Lookbook / VC's preview pages. |
| Story → Ruby mapping | A story names a preview example, e.g. `button_component/default`. Storybook `args` are passed as the example method's keyword args. |
| Transport | `POST /render` with JSON `{ preview, args }` (GET kept for debugging). Returns an HTML fragment. |
| Chromatic | **Static by default, live when available.** Before `build-storybook`, an export script renders every story's args (plus each finite control varied one at a time) to static HTML files bundled into the build. At runtime the loader uses the live server in dev; in a static build it uses the exported file, falls back to a live server if one is configured, else shows a "needs live server" notice. |
| Assets (CSS, Stimulus) | Bundled by Storybook (`preview.js` imports the gem's CSS and starts Stimulus). Rails serves markup only. Stimulus connects to injected HTML automatically. |
| Dev wiring | Storybook's Vite dev server proxies the render path to the mini app — no CORS needed locally. CORS only matters if a project later deploys a server for hosted live controls. |
| Versions | Ruby 3.3+, Rails 7.1–8.x, ViewComponent 3+/4, Storybook 9+ (projects are on 10). |
| JS distribution | Git dependency for now: the npm package manifest lives at the repo root (npm can't install from a subfolder). |
| Scope cuts | Direct `component` + JSON-args rendering is dropped in favour of previews only (one path, and only preview classes are reachable). Ready marker dropped — the loader knows when the fetch resolves. |

## Story authoring (target DX)

```ruby
# previews/button_component_preview.rb
class ButtonComponentPreview < ViewComponent::Preview
  def default(label: "Click me", tone: "neutral")
    render ButtonComponent.new(tone:) do |c|
      c.with_icon(name: "check")
      label
    end
  end
end
```

```js
// button.stories.js
import { vcStory } from "vc_storybook_server";

export default {
  title: "Button",
  ...vcStory("button_component"),
  argTypes: { tone: { control: "select", options: ["neutral", "success"] } },
};

export const Default = { args: { label: "Click me", tone: "neutral" } };
// story name → example method (Default → default) unless parameters.vc.example is set
```

## Phases

1. **Thin vertical slice** *(next)*
   - Engine renders preview examples with args; specs.
   - Gemspec allows Rails 8; dummy app on Rails 8.
   - JS loader (`js/`) + example html-vite Storybook in the dummy app, one Button story live via Vite proxy.
   - Export script + static loader mode; verify a `build-storybook` output renders with Rails stopped.
2. **Real-world components**
   - Slots/blocks preview, Stimulus controller in the example, CSS from a "gem".
   - Try it against the real gem project; replace one Lit story.
3. **Mini app ergonomics**
   - Generator for the storybook server app (Rails 8, minimal railties, no DB).
   - Config: preview paths, layout/wrapper, helpers, autoload of parent app code.
4. **Chromatic hardening**
   - Deterministic mode (frozen time, stable IDs), export in CI, error display in canvas.
   - Optional live server URL + CORS + token for hosted live controls.
5. **Packaging** — publish JS package / gem, README.

## Open questions

- How the real projects compute IDs / timestamps in components (affects deterministic mode).
