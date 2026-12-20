import type { Meta, StoryObj } from "@storybook/react-vite";
import { Sheet } from "./Sheet";
import { Button } from "./Button";

const meta = { title: "Components/Sheet", component: Sheet, args: { open: true, title: "Deliver to", onClose: () => {}, children: <Button fullWidth>Use this address</Button> } } satisfies Meta<typeof Sheet>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
