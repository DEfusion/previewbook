class ButtonComponentPreview < ViewComponent::Preview
  def default(label: "Click me")
    render ButtonComponent.new(label:)
  end
end
