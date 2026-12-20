import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./Button";

const meta = { title: "Components/Button", component: Button, args: { children: "Pay $42" } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: "secondary", children: "Add to list" } };
export const Ghost: Story = { args: { variant: "ghost", children: "Not now" } };
export const Disabled: Story = { args: { disabled: true } };
