import type { StorybookConfig } from "@storybook/react-vite";

export default {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx", "../../../games/*/src/client.stories.tsx"],
  addons: ["@storybook/addon-mcp"],
} satisfies StorybookConfig;
