module VcStorybookServer
  # Renders a ViewComponent preview example as an HTML fragment for Storybook.
  #
  #   POST /render  { "preview": "button_component/default", "args": { "label": "Save" } }
  #   GET  /render?preview=button_component/default&args={"label":"Save"}
  #
  # Args are passed to the example method as keyword arguments; any the method
  # doesn't declare are ignored.
  class RenderController < ApplicationController
    skip_forgery_protection

    rescue_from Errors::InvalidArgs, with: :render_invalid_args
    rescue_from Errors::PreviewNotFound, with: :render_preview_not_found
    rescue_from ArgumentError, with: :render_argument_error

    def show
      preview_class, example = find_example(params.require(:preview))
      @render_args = preview_class.render_args(example, params: normalize_args(params[:args]).symbolize_keys)

      prepend_view_path ViewComponent::Base.previews.paths
      render :show, layout: VcStorybookServer.config.layout, formats: [:html], content_type: "text/html"
    end

    private

    def find_example(path)
      preview_name, _, example = path.to_s.rpartition("/")
      preview_class = ViewComponent::Preview.find(preview_name)

      unless preview_class&.examples&.include?(example)
        raise Errors::PreviewNotFound, "No preview example '#{path}'. Expected '<preview_name>/<example>', e.g. 'button_component/default'."
      end

      [preview_class, example]
    end

    def normalize_args(raw_args)
      case raw_args
      when nil then {}
      when ActionController::Parameters then raw_args.to_unsafe_h
      when String
        parsed = JSON.parse(raw_args)
        raise Errors::InvalidArgs, "args must be a JSON object" unless parsed.is_a?(Hash)

        parsed
      else
        raise Errors::InvalidArgs, "args must be an object or a JSON object string"
      end
    rescue JSON::ParserError => e
      raise Errors::InvalidArgs, "invalid JSON in args: #{e.message}"
    end

    def render_invalid_args(error)
      render_error_page(status: :unprocessable_entity, error_code: "invalid_args", message: error.message)
    end

    def render_preview_not_found(error)
      render_error_page(status: :not_found, error_code: "preview_not_found", message: error.message)
    end

    def render_argument_error(error)
      render_error_page(status: :unprocessable_entity, error_code: "argument_error", message: error.message)
    end

    def render_error_page(status:, error_code:, message:)
      html = <<~HTML
        <div class="vc-storybook-error" data-error-code="#{ERB::Util.html_escape(error_code)}">
          <h1>vc_storybook_server error</h1>
          <p><strong>error_code:</strong> #{ERB::Util.html_escape(error_code)}</p>
          <p><strong>message:</strong> #{ERB::Util.html_escape(message)}</p>
          <p><strong>request_id:</strong> #{ERB::Util.html_escape(request.request_id)}</p>
        </div>
      HTML

      render html: html.html_safe, status: status
    end
  end
end
