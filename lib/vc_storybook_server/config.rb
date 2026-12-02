module VcStorybookServer
  class Config
    # Layout to wrap each rendered fragment in. Must produce a fragment, not a full
    # HTML document, because the result is injected into the Storybook canvas.
    attr_accessor :layout

    def initialize
      @layout = false
    end
  end
end
