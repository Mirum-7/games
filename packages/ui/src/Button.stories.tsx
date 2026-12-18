import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./index";

const meta = {
  title: "Igroteka/Button",
  component: Button,
  args: { children: "Начать игру" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;
export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary", children: "Назад" } };
export const Confirm: Story = { args: { variant: "confirm", children: "Да, угадал" } };
export const Waiting: Story = { args: { disabled: true, children: "Ждём игроков…" } };
