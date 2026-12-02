import { vcStory } from "previewbook";

export default {
  title: "Components/Badge",
  ...vcStory("badge_component"),
  args: { label: "Draft", tone: "neutral" },
  argTypes: { tone: { control: "radio", options: ["neutral", "success"] } },
};

export const Default = {};
