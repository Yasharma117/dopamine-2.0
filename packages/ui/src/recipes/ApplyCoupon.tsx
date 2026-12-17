import { useState } from "react";
import { PageHeader, SavingStrip, OrderStrip, CouponWidget, AmountWidget, ActionBar, Button, InputField, Snackbar } from "../index.js";
import { Phone, Stack, Row, Text, Band, Hairline, SnackbarSlot, Tappable } from "./kit.js";

/**
 * Recipe: Apply a coupon from the cart.
 * Decisions applied: OVL-01/OVL-05 (scrolling list + keyboard → full page, not a sheet),
 * COM-07 (inapplicable coupons stay, with the exact gap), FRM-02 (code error on the field),
 * NAV-02 (return to the same cart, not a new one), FDB-03 + OVL-07 (quiet success),
 * COM-04 (savings shown once, at the top).
 */
export type CouponStep = "cart" | "list" | "code-error" | "applied";

export const COUPON_STEPS: { id: CouponStep; caption: string }[] = [
  { id: "cart", caption: "Cart — coupon row is the entry" },
  { id: "list", caption: "Coupons page — inapplicable ones explain the gap" },
  { id: "code-error", caption: "Typed code fails — error on the field" },
  { id: "applied", caption: "Back on the same cart — applied, quiet receipt" }
];

const COUPONS = [
  { code: "1MGALL", line: "Flat ₹150 off on orders above ₹999", applicable: true },
  { code: "HEALTH10", line: "10% off on all wellness products", applicable: true },
  { code: "BIG500", line: "Flat ₹500 off on orders above ₹2,500", applicable: false, gap: "Add ₹1,260 more to use this" }
];

function Cart({ applied, onCoupons }: { applied: boolean; onCoupons: () => void }) {
  return (
    <>
      <SavingStrip variant="default" amount={applied ? "₹442" : "₹292"} />
      <OrderStrip type="Pharma non Rx" />
      <div>
        <Band />
        <Tappable label={applied ? "Coupon 1MGALL applied. Change coupon" : "View coupons"} onClick={onCoupons}>
          <CouponWidget state={applied ? "Applied" : "No Coupon"} />
        </Tappable>
        <Band />
      </div>
      <AmountWidget state="Collapsed" />
    </>
  );
}

export function ApplyCoupon({ initialStep = "cart" }: { initialStep?: CouponStep }) {
  const [step, setStep] = useState<CouponStep>(initialStep);

  if (step === "cart" || step === "applied") {
    const applied = step === "applied";
    return (
      <Phone
        label="Cart"
        header={<PageHeader usage="Cart" locationName="Home" locationDetail="B-14, Saket, New Delhi" />}
        footer={
          <ActionBar>
            <Button type="Fill" state="Primary" size="Large">Proceed to pay</Button>
          </ActionBar>
        }
        overlay={
          applied ? (
            <SnackbarSlot>
              <Snackbar type="Success" leadingIcon={false} message="1MGALL applied. You save ₹150." dismissible />
            </SnackbarSlot>
          ) : null
        }
      >
        <Stack gap={16}>
          <Cart applied={applied} onCoupons={() => setStep("list")} />
        </Stack>
      </Phone>
    );
  }

  const error = step === "code-error";

  return (
    <Phone
      label="Apply coupon"
      header={<PageHeader usage="Dropdown" heading="Apply coupon" subtitle="Cart value ₹1,240" onBack={() => setStep("cart")} />}
    >
      <Stack gap={8} inset top={16}>
        <InputField
          type="Field with CTA text"
          state={error ? "error" : "default"}
          label="Coupon code"
          value={error ? "SUMMER50" : ""}
          placeholder="e.g. 1MGALL"
          ctaLabel="APPLY"
          helperText={error ? "SUMMER50 has expired. Try one of the coupons below." : ""}
          onCtaClick={() => setStep("code-error")}
        />
      </Stack>
      <Stack gap={0} top={24}>
        <div style={{ padding: "0 var(--layout-grid-margin) var(--space-8)" }}>
          <Text as="h2" variant="heading">Available coupons</Text>
        </div>
        {COUPONS.map((c, i) => (
          <div key={c.code}>
            {i > 0 ? <Hairline /> : null}
            <Row gap={12} between style={{ padding: "var(--space-12) var(--layout-grid-margin)", opacity: c.applicable ? 1 : 0.6 }}>
              <Stack gap={4} style={{ minWidth: 0 }}>
                <Text variant="bodyStrong">{c.code}</Text>
                <Text variant="meta" tone="secondary">{c.line}</Text>
                {c.gap ? <Text variant="meta" tone="error">{c.gap}</Text> : null}
              </Stack>
              <Button
                type="Ghost"
                state={c.applicable ? "Primary" : "Disabled"}
                size="Medium"
                aria-label={`Apply ${c.code}`}
                onClick={c.applicable ? () => setStep("applied") : undefined}
              >
                Apply
              </Button>
            </Row>
          </div>
        ))}
      </Stack>
    </Phone>
  );
}
