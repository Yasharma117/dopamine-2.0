import type { Meta, StoryObj } from "@storybook/react-vite";
import { Dialog } from "./Dialog";

const meta = {
  title: "Components/Dialog",
  component: Dialog,
  args: { open: true, heading: "Remove this address?", description: "You can add it again later.", primaryLabel: "Remove address", secondaryLabel: "Keep it", onPrimary: () => {}, onSecondary: () => {}, tone: "destructive" }
} satisfies Meta<typeof Dialog>;
export default meta;

export const Destructive: StoryObj<typeof meta> = {};
