import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { BookLabTest, LAB_STEPS } from "./BookLabTest";
import { Storyboard } from "./kit";
import doc from "../../../../guidelines/recipes/book-lab-test.md?raw";

const meta = {
  title: "Recipes/Book lab test",
  component: BookLabTest,
  tags: ["autodocs", "test", "recipe"],
  argTypes: { initialStep: { control: "select", options: LAB_STEPS.map((s) => s.id), description: "Jump to any state of the flow." } },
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
} satisfies Meta<typeof BookLabTest>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The interactive flow. The play function walks the happy path — a regression test for the recipe. */
export const Flow: Story = {
  render: (args) => <BookLabTest key={args.initialStep ?? "start"} {...args} />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole("button", { name: "Book test" })).toBeDisabled();
    await userEvent.click(c.getByRole("button", { name: "9–10 AM" }));
    await expect(c.getByRole("button", { name: /Book for tomorrow, 9–10 AM/ })).toBeEnabled();
  }
};

/** Every state side by side — what a design review looks at. Also the MCP `preview_recipe` render. */
export const Storyboard_: Story = {
  name: "Storyboard",
  parameters: { layout: "padded" },
  render: () => <Storyboard frames={LAB_STEPS.map((s) => ({ id: s.id, caption: s.caption, node: <BookLabTest initialStep={s.id} /> }))} />
};
