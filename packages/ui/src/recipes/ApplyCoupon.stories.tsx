import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { ApplyCoupon, COUPON_STEPS } from "./ApplyCoupon";
import { Storyboard } from "./kit";
import doc from "../../../../guidelines/recipes/apply-coupon.md?raw";

const meta = {
  title: "Recipes/Apply coupon",
  component: ApplyCoupon,
  tags: ["autodocs", "test", "recipe"],
  argTypes: { initialStep: { control: "select", options: COUPON_STEPS.map((s) => s.id), description: "Jump to any state of the flow." } },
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
} satisfies Meta<typeof ApplyCoupon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The interactive flow. The play function walks the happy path — a regression test for the recipe. */
export const Flow: Story = {
  render: (args) => <ApplyCoupon key={args.initialStep ?? "start"} {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole("button", { name: "View coupons" }));
    await userEvent.click(c.getByRole("button", { name: "Apply 1MGALL" }));
    await expect(await c.findByText(/1MGALL applied/)).toBeVisible();
  }
};

/** Every state side by side — what a design review looks at. Also the MCP `preview_recipe` render. */
export const Storyboard_: Story = {
  name: "Storyboard",
  parameters: { layout: "padded" },
  render: () => <Storyboard frames={COUPON_STEPS.map((s) => ({ id: s.id, caption: s.caption, node: <ApplyCoupon initialStep={s.id} /> }))} />
};
