require "rails_helper"

RSpec.describe "VcStorybookServer render endpoint", type: :request do
  let(:path) { "/vc_storybook_server/render" }

  it "renders a preview example via POST JSON" do
    post path, params: { preview: "button_component/default", args: { label: "Save" } }, as: :json

    expect(response).to have_http_status(:ok)
    expect(response.content_type).to include("text/html")
    expect(response.body.strip).to eq('<button class="vc-button" type="button">Save</button>')
  end

  it "renders a preview example via GET with JSON args" do
    get path, params: { preview: "badge_component/default", args: { label: "Published", tone: "success" }.to_json }

    expect(response).to have_http_status(:ok)
    expect(response.body).to include('<span class="vc-badge vc-badge--success">Published</span>')
  end

  it "uses the example's defaults when no args are given" do
    get path, params: { preview: "button_component/default" }

    expect(response.body).to include(">Click me</button>")
  end

  it "ignores args the example doesn't declare" do
    post path, params: { preview: "button_component/default", args: { label: "Hi", unknown: 1 } }, as: :json

    expect(response).to have_http_status(:ok)
    expect(response.body).to include(">Hi</button>")
  end

  it "returns 404 for an unknown preview" do
    get path, params: { preview: "does/not_exist" }

    expect(response).to have_http_status(:not_found)
    expect(response.body).to include("preview_not_found")
  end

  it "returns 404 for a method that isn't an example" do
    get path, params: { preview: "button_component/render_args" }

    expect(response).to have_http_status(:not_found)
  end

  it "returns 422 for invalid JSON args" do
    get path, params: { preview: "button_component/default", args: "{nope" }

    expect(response).to have_http_status(:unprocessable_entity)
    expect(response.body).to include("invalid_args")
  end

  it "returns 422 when args aren't an object" do
    get path, params: { preview: "button_component/default", args: "[1,2]" }

    expect(response).to have_http_status(:unprocessable_entity)
  end
end
