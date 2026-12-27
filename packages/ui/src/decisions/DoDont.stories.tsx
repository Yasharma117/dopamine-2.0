// ds-quality-ignore-file: anti-pattern gallery — every "Don't" panel breaks a rule on purpose.
import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { ActionBar, Bottomsheet, Button, Dialog, InputField, PageHeader, Radio, Snackbar, OrderStrip } from "../index.js";
import { Stack, Text, Row, ListRow, Hairline, SnackbarSlot } from "../recipes/kit.js";

/**
 * Decisions, rendered. Each story puts a ✅ Do next to a ❌ Don't using real components, so the
 * difference is seen, not read. Rule IDs link to guidelines/decisions/*.md.
 */

function Mini({ children, overlay, footer, header }: { children?: ReactNode; overlay?: ReactNode; footer?: ReactNode; header?: ReactNode }) {
  return (
    <div
      aria-label="Example screen"
      role="group"
      style={{
        background: "var(--semantic-color-background-primary)",
        border: "1px solid var(--semantic-color-stroke-subtle)",
        borderRadius: "var(--radius-16)",
        display: "flex",
        flexDirection: "column",
        height: 640,
        overflow: "hidden",
        position: "relative",
        width: 360
      }}
    >
      {header}
      <div style={{ flex: "1 1 auto", minHeight: 0, overflowY: "auto" }}>{children}</div>
      {footer}
      {overlay}
    </div>
  );
}

function Pair({ rule, title, doNote, dontNote, good, bad }: { rule: string; title: string; doNote: string; dontNote: string; good: ReactNode; bad: ReactNode }) {
  const col = (ok: boolean, note: string, node: ReactNode) => (
    <div data-frame={`${rule} ${ok ? "Do" : "Don't"}`}>
      <Stack gap={8} style={{ width: 360 }}>
        <Text variant="bodyStrong" tone={ok ? "success" : "error"}>{ok ? "✅ Do" : "❌ Don't"}</Text>
        <Text variant="meta" tone="secondary">{note}</Text>
        {node}
      </Stack>
    </div>
  );
  return (
    <Stack gap={16}>
      <Stack gap={4}>
        <Text variant="meta" tone="tertiary">{rule}</Text>
        <Text as="h2" variant="title">{title}</Text>
      </Stack>
      <Row gap={32} style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
        {col(true, doNote, good)}
        {col(false, dontNote, bad)}
      </Row>
    </Stack>
  );
}

const meta = {
  title: "Decisions/Do & Don't gallery",
  tags: ["test"],
  parameters: { layout: "padded", a11y: {
      config: {
        rules: [
          { id: "color-contrast", enabled: false },
          // GAP-15: InputField renders its label as a <span> not associated with the <input>. That is a
          // component bug (its own stories fail the same rule). Re-enable when the DS fixes it.
          { id: "label", enabled: false }
        ]
      }
    } }
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const addresses = ["Home · B-14, Saket, New Delhi", "Office · Motorola building, Gurugram", "Parents · Civil Lines, Jaipur"];

export const SheetOnSheet: Story = {
  name: "OVL-02 · Never stack a sheet on a sheet",
  render: () => (
    <Pair
      rule="OVL-02 · severity: error"
      title="Need more UI from a sheet? Replace its content, or promote to a page."
      doNote="The sheet swaps to the next step and shows a back button. One scrim, one close."
      dontNote="A second sheet over the first: two scrims, two close buttons, back closes the wrong one."
      good={
        <Mini overlay={<Bottomsheet aria-label="Add address" title="Add address" subtitle="Step 2 of 2" backButton><InputField type="Field with CTA text" label="Pincode" value="110017" ctaLabel="CHECK" helperText="New Delhi, Delhi" /></Bottomsheet>} />
      }
      bad={
        <Mini
          overlay={
            <>
              <Bottomsheet aria-label="Deliver to" title="Deliver to" subtitle="Choose a saved address">
                {addresses.map((a) => <Radio key={a} label={a} />)}
              </Bottomsheet>
              <Bottomsheet aria-label="Add address" title="Add address" height={260}><InputField type="Field with CTA text" label="Pincode" value="110017" ctaLabel="CHECK" helperText="" /></Bottomsheet>
            </>
          }
        />
      }
    />
  )
};

const coupons = ["FIRST25 · 25% off up to ₹180", "HEALTH10 · 10% off wellness", "BIG500 · ₹500 off above ₹2,500", "PAYDAY · ₹100 off above ₹999", "LABS20 · 20% off lab tests", "CARE15 · 15% off with Care Plan"];

export const SheetVsPage: Story = {
  name: "OVL-01 · A long, searchable list is a page, not a sheet",
  render: () => (
    <Pair
      rule="OVL-01 / OVL-04 / OVL-05"
      title="Scrolls, needs the keyboard, or can grow? It's a page."
      doNote="Full page: the list scrolls naturally, the keyboard has room, back is predictable."
      dontNote="Sheet capped at 600px: the list scrolls inside the sheet and the keyboard hides the field."
      good={
        <Mini header={<PageHeader usage="Dropdown" heading="Apply coupon" subtitle="Cart value ₹1,240" />}>
          <div style={{ padding: "var(--space-16)" }}><InputField type="Field with CTA text" label="Coupon code" value="" placeholder="e.g. FIRST25" ctaLabel="APPLY" helperText="" /></div>
          {coupons.map((c, i) => <div key={c}>{i > 0 ? <Hairline /> : null}<ListRow title={c.split(" · ")[0]} meta={c.split(" · ")[1]} /></div>)}
        </Mini>
      }
      bad={
        <Mini overlay={
          <Bottomsheet aria-label="Apply coupon" title="Apply coupon" height={600}>
            <InputField type="Field with CTA text" label="Coupon code" value="" placeholder="e.g. FIRST25" ctaLabel="APPLY" helperText="" />
            {[...coupons, ...coupons].map((c, i) => <ListRow key={i} title={c.split(" · ")[0]} meta={c.split(" · ")[1]} />)}
          </Bottomsheet>
        } />
      }
    />
  )
};

export const SuccessSurface: Story = {
  name: "OVL-06 · Success is a snackbar, not a dialog",
  render: () => (
    <Pair
      rule="OVL-06 / OVL-07 / FDB-03"
      title="Confirm what the user just did, quietly, with one follow-up."
      doNote="Snackbar receipt with one useful action. The user keeps shopping."
      dontNote="A blocking dialog with 'OK'. Every add costs an extra tap."
      good={<Mini overlay={<SnackbarSlot bottom={16}><Snackbar type="Default" message="1 item in cart" action="View cart" /></SnackbarSlot>}><OrderStrip type="Pharma non Rx" /></Mini>}
      bad={<Mini overlay={<Dialog variant="cta" aria-label="Success!" heading="Success!" description="Item added to cart successfully!" primaryLabel="OK" />}><OrderStrip type="Pharma non Rx" /></Mini>}
    />
  )
};

export const ErrorPlacement: Story = {
  name: "FDB-02 · Errors live next to their cause",
  render: () => (
    <Pair
      rule="FDB-02 / FRM-02 / FDB-06"
      title="A field error belongs on the field, in words that say how to fix it."
      doNote="Cells turn red, the reason sits under them, focus stays where the fix is."
      dontNote="A toast at the bottom, cells look fine, copy blames the user."
      good={
        <Mini header={<PageHeader usage="Dropdown" heading="Verify your number" subtitle="+91 98765 43210" />}>
          <Stack gap={8} inset top={24}>
            <div data-ds-bleed="GAP-07: DS OTP is 344px wide" style={{ margin: "0 calc(-1 * var(--space-8))" }}><InputField type="6 digit OTP" state="error" digits={["4", "8", "2", "9", "1", "7"]} /></div>
            <Text variant="meta" tone="error">{"That code didn't match. Check the SMS and try again."}</Text>
          </Stack>
        </Mini>
      }
      bad={
        <Mini
          header={<PageHeader usage="Dropdown" heading="Verify your number" subtitle="+91 98765 43210" />}
          overlay={<SnackbarSlot bottom={16}><Snackbar type="Error" message="Invalid OTP!" /></SnackbarSlot>}
        >
          <Stack gap={8} inset top={24}><div data-ds-bleed="GAP-07: DS OTP is 344px wide" style={{ margin: "0 calc(-1 * var(--space-8))" }}><InputField type="6 digit OTP" digits={["4", "8", "2", "9", "1", "7"]} /></div></Stack>
        </Mini>
      }
    />
  )
};

export const OnePrimary: Story = {
  name: "ACT-01 · One primary action per decision area",
  render: () => (
    <Pair
      rule="ACT-01"
      title="One coral button. Everything else steps down."
      doNote="Outline for the alternative, Fill for the path we want."
      dontNote="Two equal Fill buttons split attention 50/50."
      good={<Mini footer={<ActionBar><Button type="Outline" state="Primary">Save for later</Button><Button type="Fill" state="Primary">Proceed to pay</Button></ActionBar>}><OrderStrip type="Pharma non Rx" /></Mini>}
      bad={<Mini footer={<ActionBar><Button>Save for later</Button><Button>Proceed to pay</Button></ActionBar>}><OrderStrip type="Pharma non Rx" /></Mini>}
    />
  )
};

export const Destructive: Story = {
  name: "ACT-05 · Destructive actions are never the primary path",
  render: () => (
    <Pair
      rule="ACT-05 / ACT-03"
      title="The safe choice is the prominent one, and both say what they do."
      doNote="'Keep items' is Fill; 'Remove all' is Outline. No re-reading the question."
      dontNote="'Yes' / 'No' — users must re-read the heading to know which one empties the cart."
      good={<Mini overlay={<Dialog variant="image-2cta" aria-label="Remove all 4 items?" heading="Remove all 4 items?" description="Your cart will be emptied. Applied coupons will be released." primaryLabel="Keep items" secondaryLabel="Remove all" />} />}
      bad={<Mini overlay={<Dialog variant="image-2cta" aria-label="Are you sure?" heading="Are you sure?" description="This action cannot be undone." primaryLabel="Yes" secondaryLabel="No" />} />}
    />
  )
};

export const DisabledReason: Story = {
  name: "ACT-04 · A disabled CTA says why",
  render: () => (
    <Pair
      rule="ACT-04"
      title="If the button can't be pressed yet, say what's missing right next to it."
      doNote="The action bar names the missing step."
      dontNote="A grey button and silence. Users tap it repeatedly and assume a bug."
      good={<Mini footer={<ActionBar billing={<Text variant="meta" tone="secondary">Select a time slot to continue</Text>}><Button state="Disabled">Book test</Button></ActionBar>} />}
      bad={<Mini footer={<ActionBar><Button state="Disabled">Continue</Button></ActionBar>} />}
    />
  )
};

export const CtaLabels: Story = {
  name: "ACT-03 · Labels say the outcome",
  render: () => (
    <Pair
      rule="ACT-03 / CPY-01 / CPY-04"
      title="A verb and an object. Sentence case. No filler."
      doNote="The user knows what happens before tapping."
      dontNote="Mechanism words, Title Case and shouting."
      good={<Stack gap={8}>{["Proceed to pay", "Verify and continue", "Upload prescription", "Book for tomorrow, 9–10 AM"].map((l) => <Button key={l} type="Outline" state="Primary">{l}</Button>)}</Stack>}
      bad={<Stack gap={8}>{["Submit", "OK", "Click Here", "PROCEED NOW!"].map((l) => <Button key={l} type="Outline" state="Primary">{l}</Button>)}</Stack>}
    />
  )
};
