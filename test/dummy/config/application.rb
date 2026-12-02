require_relative "boot"

# A storybook "mini app" only needs to render views: no DB, mailers, jobs or asset pipeline.
require "rails"
require "action_controller/railtie"
require "action_view/railtie"

Bundler.require(*Rails.groups)
require "vc_storybook_server"

module Dummy
  class Application < Rails::Application
    config.load_defaults Rails::VERSION::STRING.to_f

    config.autoload_lib(ignore: %w[tasks])

    # Previews are the Ruby side of each Storybook story.
    config.view_component.previews.paths = [Rails.root.join("previews").to_s]
  end
end
