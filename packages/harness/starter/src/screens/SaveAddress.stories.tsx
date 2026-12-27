import type { Meta, StoryObj } from "@storybook/react-vite";
import { SaveAddress } from "./SaveAddress";

const meta = { title: "Screens/Save address", component: SaveAddress, parameters: { layout: "fullscreen" } } satisfies Meta<typeof SaveAddress>;
export default meta;

export const Default: StoryObj<typeof meta> = {};
