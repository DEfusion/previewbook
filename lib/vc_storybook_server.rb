require "vc_storybook_server/version"
require "vc_storybook_server/engine"
require "vc_storybook_server/config"
require "vc_storybook_server/errors"
require "view_component"

module VcStorybookServer
  class << self
    def configure
      yield(config)
    end

    def config
      @config ||= Config.new
    end
  end
end
