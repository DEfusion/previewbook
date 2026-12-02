class BadgeComponentPreview < ViewComponent::Preview
  def default(label: "Draft", tone: "neutral")
    render BadgeComponent.new(label:, tone:)
  end
end
