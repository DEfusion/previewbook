class BadgeComponent < ViewComponent::Base
  def initialize(label:, tone: "neutral")
    @label = label
    @tone = tone
  end
end