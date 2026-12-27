import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { SearchToCart, SEARCH_STEPS } from "./SearchToCart";
import { Storyboard } from "./kit";
import doc from "../../../../guidelines/recipes/search-to-cart.md?raw";

const meta = {
  title: "Recipes/Search to cart",
  component: SearchToCart,
  tags: ["autodocs", "test", "recipe"],
  argTypes: { initialStep: { control: "select", options: SEARCH_STEPS.map((s) => s.id), description: "Jump to any state of the flow." } },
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
} satisfies Meta<typeof SearchToCart>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The interactive flow. The play function walks the happy path — a regression test for the recipe. */
export const Flow: Story = {
  render: (args) => <SearchToCart key={args.initialStep ?? "start"} {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole("button", { name: "Dolo 650" }));
    await expect(await c.findByText(/4 results/, undefined, { timeout: 2000 })).toBeVisible();
    await userEvent.click(c.getAllByRole("button", { name: /ADD/ })[0]);
    await userEvent.click(await c.findByRole("button", { name: "View cart" }));
    await expect(c.getByRole("button", { name: "Proceed to pay" })).toBeVisible();
  }
};

/** Every state side by side — what a design review looks at. Also the MCP `preview_recipe` render. */
export const Storyboard_: Story = {
  name: "Storyboard",
  parameters: { layout: "padded" },
  render: () => <Storyboard frames={SEARCH_STEPS.map((s) => ({ id: s.id, caption: s.caption, node: <SearchToCart initialStep={s.id} still /> }))} />
};
