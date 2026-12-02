# vc_storybook_server

Render ViewComponents in Storybook (`@storybook/html-vite`) straight from Ruby, so you
don't need JS stand-ins (such as Lit components) just to produce story markup.

- **Ruby side:** a mountable Rails engine that renders [ViewComponent previews](https://viewcomponent.org/guide/previews.html) as HTML fragments.
- **Storybook side:** a `vcStory()` helper that fetches each story's HTML, and an export
  script that pre-renders stories so a static build (such as on Chromatic) works with no
  Rails server.

> Status: early. See [plans/vc_storybook_server_plan.md](plans/vc_storybook_server_plan.md).

## How it works

```
story args ──► vcStory loader ──► dev:    POST /vc_storybook_server/render ──► Rails mini app ──► preview example ──► HTML
                                  static: vc-renders/<hash>.html (pre-rendered by vc-storybook-export)
```

- A story names a preview, and its export name picks the example method: `Default` → `default`, `WithIcon` → `with_icon`.
- Storybook `args` become the example method's keyword arguments. Args the method doesn't declare are ignored.
- **Dev:** Storybook's Vite server proxies render requests to Rails, so controls are fully live.
- **Static build:** `vc-storybook-export` renders each story's args, plus each boolean, select or radio control set to each of its other values (one control at a time). Other combinations show a notice above the story's default render, unless a live server URL was set at build time.

## Setup

### 1. The Rails "mini app"

Create a small Rails app next to your Storybook. It only needs to render views, so it needs no database:

```ruby
# config/application.rb
require "rails"
require "action_controller/railtie"
require "action_view/railtie"
Bundler.require(*Rails.groups)
require "vc_storybook_server"

module StorybookServer
  class Application < Rails::Application
    config.load_defaults 8.0
    config.view_component.previews.paths = [Rails.root.join("previews").to_s]
    # Load components from your gem (add it to the Gemfile) or the parent app, e.g.
    # config.autoload_paths << Rails.root.join("../app/components").to_s
  end
end
```

```ruby
# config/routes.rb
Rails.application.routes.draw do
  mount VcStorybookServer::Engine => "/vc_storybook_server"
end
```

[test/dummy](test/dummy) is a working example.

### 2. Previews

```ruby
# previews/button_component_preview.rb
class ButtonComponentPreview < ViewComponent::Preview
  def default(label: "Click me")
    render ButtonComponent.new(label:)
  end
end
```

Slots, content blocks and helper calls all work, because the preview is plain Ruby.

### 3. Storybook

Supports Storybook 9+ (tested with 10 and 11). Install the JS package from git, plus its
`storybook` and `vite` peer dependencies, which html-vite projects already have:

```sh
npm install -D "git+https://github.com/<org>/vc_storybook_server.git#v0.1.0"
```

```js
// .storybook/main.js
export default {
  framework: { name: "@storybook/html-vite", options: {} },
  stories: ["../stories/**/*.stories.js"],
  staticDirs: [{ from: "../vc-renders", to: "/vc-renders" }], // only once exported
  async viteFinal(config) {
    config.server = { ...config.server, proxy: { "/vc_storybook_server": "http://localhost:3001" } };
    return config;
  },
};
```

```js
// .storybook/preview.js
import "../path/to/your/components.css"; // and start Stimulus here

export default {
  parameters: {
    vc: {
      mode: import.meta.env.DEV ? "live" : "static",
      serverUrl: import.meta.env.STORYBOOK_VC_SERVER_URL ?? "",
    },
  },
};
```

```js
// stories/button.stories.js
import { vcStory } from "vc_storybook_server";

export default {
  title: "Components/Button",
  ...vcStory("button_component"),
  args: { label: "Click me" },
};

export const Default = {};
```

Use `parameters: { vc: { example: "default" } }` on a story to render a different example
method than its export name implies.

`parameters.vc` options: `mode` (`"live"` or `"static"`), `serverUrl`, `endpoint`
(default `/vc_storybook_server/render`) and `staticPath` (default `vc-renders`).

### 4. Static builds / Chromatic

```sh
vc-storybook-export --start "bin/rails server -p 3100" --server http://localhost:3100
storybook build
```

`--start` boots the server, exports, then stops it. Leave `--start` out to use a server
that's already running. The export fails if any render returns an error.

## Render endpoint

```http
POST /vc_storybook_server/render
Content-Type: application/json

{ "preview": "button_component/default", "args": { "label": "Save" } }
```

`GET /vc_storybook_server/render?preview=button_component/default&args={"label":"Save"}` also works.
Errors come back as a readable HTML fragment: 404 for an unknown preview, 422 for bad args.

## Development

```sh
bundle exec rspec                      # engine specs
npm test                               # JS unit tests

cd test/dummy
npm install
npm run rails                          # Rails on :3001
npm run storybook                      # Storybook on :6006
npm run build-storybook                # export + static build
```

## License

MIT
