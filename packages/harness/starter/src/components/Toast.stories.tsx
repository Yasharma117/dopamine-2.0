import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toast } from "./Toast";

const meta = { title: "Components/Toast", component: Toast, args: { message: "Address saved" } } satisfies Meta<typeof Toast>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = { args: { tone: "success" } };
export const ErrorWithAction: Story = { args: { tone: "error", message: "Couldn't save. Check your connection.", action: "Retry" } };
