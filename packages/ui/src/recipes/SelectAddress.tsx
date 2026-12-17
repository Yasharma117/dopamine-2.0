import { useState } from "react";
import { PageHeader, SavingStrip, OrderStrip, AmountWidget, ActionBar, Button, Bottomsheet, Radio, InputField, Dialog } from "../index.js";
import { Phone, Stack, Text, Hairline, Choice } from "./kit.js";

/**
 * Recipe: Select a delivery address from checkout.
 * Decisions applied: OVL-01 (≤ 6 saved addresses → sheet), OVL-02 (never sheet-on-sheet: "Add new"
 * closes the sheet and pushes a page), OVL-04 (a 5-field form is a page, not a sheet),
 * FRM-01 (pincode first), FRM-05 (default pre-selected), OVL-11 (dismiss never destroys input),
 * ACT-02 (pinned CTA), NAV-02 (save returns to the same cart).
 */
export type AddressStep = "cart" | "sheet" | "form" | "form-error" | "discard" | "selected";

export const ADDRESS_STEPS: { id: AddressStep; caption: string }[] = [
  { id: "cart", caption: "Cart — CTA asks for the address" },
  { id: "sheet", caption: "Sheet — saved addresses, default pre-selected" },
  { id: "form", caption: "New address — full page, pincode first" },
  { id: "form-error", caption: "Validation — on the field, on submit" },
  { id: "discard", caption: "Back with typed input — confirm, don't drop" },
  { id: "selected", caption: "Back on cart — address chosen, CTA moves on" }
];

const ADDRESSES = [
  { id: "home", name: "Home", line: "B-14, Saket, New Delhi 110017" },
  { id: "office", name: "Office", line: "3rd floor, Motorola building, Gurugram 122002" },
  { id: "parents", name: "Parents", line: "22 Civil Lines, Jaipur 302006" }
];

export function SelectAddress({ initialStep = "cart" }: { initialStep?: AddressStep }) {
  const [step, setStep] = useState<AddressStep>(initialStep);
  const [selected, setSelected] = useState("home");

  if (step === "form" || step === "form-error" || step === "discard") {
    const err = step === "form-error";
    return (
      <Phone
        label="Add delivery address"
        header={<PageHeader usage="Dropdown" heading="Add delivery address" subtitle="Delivering to New Delhi" onBack={() => setStep("discard")} />}
        footer={
          <ActionBar>
            <Button type="Fill" state="Primary" size="Large" onClick={() => setStep(err ? "selected" : "form-error")}>Save address</Button>
          </ActionBar>
        }
        overlay={
          step === "discard" ? (
            <Dialog
              variant="image-2cta"
              aria-label="Discard this address?" heading="Discard this address?"
              description="You've entered a pincode and flat number. They won't be saved."
              primaryLabel="Keep editing"
              secondaryLabel="Discard"
              onPrimary={() => setStep("form")}
              onSecondary={() => setStep("cart")}
              onClose={() => setStep("form")}
            />
          ) : null
        }
      >
        <Stack gap={16} inset top={16}>
          <InputField
            type="Field with CTA text"
            state={err ? "error" : "default"}
            label="Pincode"
            value={err ? "1100" : "110017"}
            ctaLabel="DETECT"
            helperText={err ? "Enter a 6-digit pincode" : "New Delhi, Delhi"}
          />
          <InputField type="Field with CTA logo" label="Flat, house no., building" value="B-14, 2nd floor" helperText="" />
          <InputField type="Field with CTA logo" label="Area, street" value="" placeholder="e.g. Saket" helperText="" />
          <InputField type="Field with CTA logo" label="Landmark (optional)" value="" placeholder="e.g. Near Select City Walk" helperText="" />
          <InputField type="Field with CTA logo" label="Receiver's name" value="Riya Sharma" helperText="" />
        </Stack>
      </Phone>
    );
  }

  const chosen = step === "selected";

  return (
    <Phone
      label="Cart — select address"
      header={<PageHeader usage="Cart" locationName={chosen ? "Home" : "Add address"} locationDetail={chosen ? "B-14, Saket, New Delhi" : "for delivery"} />}
      footer={
        <ActionBar>
          <Button type="Fill" state="Primary" size="Large" onClick={() => setStep(chosen ? "selected" : "sheet")}>
            {chosen ? "Proceed to pay" : "Continue to select address"}
          </Button>
        </ActionBar>
      }
      overlay={
        step === "sheet" ? (
          <Bottomsheet aria-label="Deliver to" title="Deliver to" subtitle="Choose a saved address" onClose={() => setStep("cart")}>
            <Stack gap={0}>
              {ADDRESSES.map((a, i) => (
                <div key={a.id}>
                  {i > 0 ? <Hairline inset={false} /> : null}
                  <Choice
                    control={<Radio label={`${a.name}, ${a.line}`} checked={a.id === selected} onClick={() => setSelected(a.id)} />}
                    title={a.name}
                    meta={a.line}
                  />
                </div>
              ))}
              <Stack gap={8} top={8}>
                <Button type="Fill" state="Primary" size="Large" onClick={() => setStep("selected")}>Deliver here</Button>
                <Button type="Ghost" state="Primary" size="Medium" onClick={() => setStep("form")}>Add new address</Button>
              </Stack>
            </Stack>
          </Bottomsheet>
        ) : null
      }
    >
      <Stack gap={16}>
        <SavingStrip variant="default" amount="₹292" />
        <OrderStrip type="Pharma non Rx" />
        <AmountWidget state="Collapsed" />
        {chosen ? (
          <div style={{ padding: "0 var(--layout-grid-margin)" }}>
            <Text variant="meta" tone="success" role="status">Arrives by 9 PM today at Home</Text>
          </div>
        ) : null}
      </Stack>
    </Phone>
  );
}
