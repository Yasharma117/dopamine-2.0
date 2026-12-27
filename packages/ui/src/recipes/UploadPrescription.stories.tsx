import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { UploadPrescription, RX_STEPS } from "./UploadPrescription";
import { Storyboard } from "./kit";
import doc from "../../../../guidelines/recipes/upload-prescription.md?raw";

const meta = {
  title: "Recipes/Upload prescription",
  component: UploadPrescription,
  tags: ["autodocs", "test", "recipe"],
  argTypes: { initialStep: { control: "select", options: RX_STEPS.map((s) => s.id), description: "Jump to any state of the flow." } },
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
} satisfies Meta<typeof UploadPrescription>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The interactive flow. The play function walks the happy path — a regression test for the recipe. */
export const Flow: Story = {
  render: (args) => <UploadPrescription key={args.initialStep ?? "start"} {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole("button", { name: "Upload prescription" }));
    await userEvent.click(c.getByRole("button", { name: /Take a photo/ }));
    await expect(await c.findByText(/Prescription attached ·/, undefined, { timeout: 2000 })).toBeVisible();
  }
};

/** Every state side by side — what a design review looks at. Also the MCP `preview_recipe` render. */
export const Storyboard_: Story = {
  name: "Storyboard",
  parameters: { layout: "padded" },
  render: () => <Storyboard frames={RX_STEPS.map((s) => ({ id: s.id, caption: s.caption, node: <UploadPrescription initialStep={s.id} still /> }))} />
};
