module VcStorybookServer
  module Errors
    class Error < StandardError; end
    class PreviewNotFound < Error; end
    class InvalidArgs < Error; end
  end
end
