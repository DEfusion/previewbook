import { vcStory } from "vc_storybook_server";

export default {
  title: "Components/Button",
  ...vcStory("button_component"),
  args: { label: "Click me" },
};

// Renders ButtonComponentPreview#default with these args.
export const Default = {};

export const LongLabel = {
  args: { label: "A much longer button label" },
  parameters: { vc: { example: "default" } },
};
