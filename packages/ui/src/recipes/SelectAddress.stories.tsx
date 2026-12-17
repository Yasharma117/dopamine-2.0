import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { SelectAddress, ADDRESS_STEPS } from "./SelectAddress";
import { Storyboard } from "./kit";
import doc from "../../../../guidelines/recipes/select-address.md?raw";

const meta = {
  title: "Recipes/Select delivery address",
  component: SelectAddress,
  tags: ["autodocs", "test", "recipe"],
  argTypes: { initialStep: { control: "select", options: ADDRESS_STEPS.map((s) => s.id), description: "Jump to any state of the flow." } },
  parameters: {
    layout: "centered",
    docs: { description: { component: doc } },
    a11y: {
      config: {
        rules: [
          { id: "color-contrast", enabled: false },
          // GAP-15: InputField renders its label as a <span> not associated with the <input>. That is a
          // component bug (its own stories fail the same rule). Re-enable when the DS fixes it.
          { id: "label", enabled: false }
        ]
      }
    }
  }
} satisfies Meta<typeof SelectAddress>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The interactive flow. The play function walks the happy path — a regression test for the recipe. */
export const Flow: Story = {
  render: (args) => <SelectAddress key={args.initialStep ?? "start"} {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole("button", { name: "Continue to select address" }));
    await expect(c.getByRole("dialog")).toBeVisible();
    await userEvent.click(c.getByRole("button", { name: "Deliver here" }));
    await expect(await c.findByText(/Arrives by 9 PM/)).toBeVisible();
  }
};

/** Every state side by side — what a design review looks at. Also the MCP `preview_recipe` render. */
export const Storyboard_: Story = {
  name: "Storyboard",
  parameters: { layout: "padded" },
  render: () => <Storyboard frames={ADDRESS_STEPS.map((s) => ({ id: s.id, caption: s.caption, node: <SelectAddress initialStep={s.id} /> }))} />
};
