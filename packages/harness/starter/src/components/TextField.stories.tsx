import type { Meta, StoryObj } from "@storybook/react-vite";
import { TextField } from "./TextField";

const meta = { title: "Components/TextField", component: TextField, args: { label: "PIN code", value: "", onChange: () => {} } } satisfies Meta<typeof TextField>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithError: Story = { args: { value: "1100", error: "Enter a 6-digit PIN code" } };
