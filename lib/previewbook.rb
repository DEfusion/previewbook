require "previewbook/version"
require "previewbook/engine"
require "previewbook/config"
require "previewbook/errors"
require "view_component"

module Previewbook
  class << self
    def configure
      yield(config)
    end

    def config
      @config ||= Config.new
    end
  end
end
