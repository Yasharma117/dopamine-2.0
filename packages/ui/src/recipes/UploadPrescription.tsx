import { useEffect, useState } from "react";
import { PageHeader, SavingStrip, OrderStrip, AmountWidget, ActionBar, Button, Bottomsheet, Snackbar } from "../index.js";
import { Phone, Stack, Text, Hairline, ListRow, Skeleton, SnackbarSlot } from "./kit.js";

/**
 * Recipe: Upload a prescription for an Rx cart, before address and payment.
 * Decisions applied: COM-02 (Rx gate surfaces in the cart, before pay), OVL-01 (3 sources → sheet),
 * FDB-08 (Rx status is persistent inline, never only a toast), FDB-02 (upload failure inline with
 * retry), ACT-04 (CTA says what's missing), ACT-06 (progress where it started), CPY-06 (precise term).
 */
export type RxStep = "cart" | "sources" | "uploading" | "failed" | "uploaded";

export const RX_STEPS: { id: RxStep; caption: string }[] = [
  { id: "cart", caption: "Rx cart — requirement inline, CTA asks for it" },
  { id: "sources", caption: "Sheet — 3 sources incl. a no-prescription path" },
  { id: "uploading", caption: "Uploading — progress in place" },
  { id: "failed", caption: "Failed — inline, with retry" },
  { id: "uploaded", caption: "Attached — status persists, CTA moves on" }
];

function RxStatus({ step, onRetry }: { step: RxStep; onRetry: () => void }) {
  if (step === "uploading") return <Skeleton height={56} />;
  if (step === "failed") {
    return (
      <Stack gap={8}>
        <Text variant="bodyStrong" tone="error" role="alert">Upload didn't finish</Text>
        <Text variant="meta" tone="secondary">Your photo is still on your phone. Check your connection and try again.</Text>
        <div>
          <Button type="Outline" state="Primary" size="Medium" onClick={onRetry}>Retry upload</Button>
        </div>
      </Stack>
    );
  }
  if (step === "uploaded") {
    return (
      <Stack gap={4}>
        <Text variant="bodyStrong" tone="success" role="status">Prescription attached · rx_dr_mehta.jpg</Text>
        <Text variant="meta" tone="secondary">A pharmacist will verify it before dispatch.</Text>
      </Stack>
    );
  }
  return (
    <Stack gap={4}>
      <Text variant="bodyStrong">Prescription (Rx) required</Text>
      <Text variant="meta" tone="secondary">1 item needs a valid prescription from a registered doctor.</Text>
    </Stack>
  );
}

export function UploadPrescription({ still = false, initialStep = "cart" }: { initialStep?: RxStep; /** Freeze timers — storyboards and visual review show the state as-is. */ still?: boolean }) {
  const [step, setStep] = useState<RxStep>(initialStep);

  useEffect(() => {
    if (still || step !== "uploading") return;
    const t = setTimeout(() => setStep("uploaded"), 700);
    return () => clearTimeout(t);
  }, [step, still]);

  const ready = step === "uploaded";

  return (
    <Phone
      label="Cart — prescription required"
      header={<PageHeader usage="Cart" locationName="Home" locationDetail="B-14, Saket, New Delhi" />}
      footer={
        <ActionBar>
          <Button type="Fill" state="Primary" size="Large" loading={step === "uploading"} onClick={() => setStep(ready ? "uploaded" : "sources")}>
            {ready ? "Continue to select address" : "Upload prescription"}
          </Button>
        </ActionBar>
      }
      overlay={
        step === "sources" ? (
          <Bottomsheet aria-label="Upload prescription" title="Upload prescription" subtitle="Clear photo of the full page, with doctor's signature" onClose={() => setStep("cart")}>
            <Stack gap={0}>
              <ListRow title="Take a photo" meta="Use your camera" onClick={() => setStep("uploading")} />
              <Hairline inset={false} />
              <ListRow title="Choose from gallery" meta="JPG, PNG or PDF, up to 10 MB" onClick={() => setStep("uploading")} />
              <Hairline inset={false} />
              <ListRow title="I don't have a prescription" meta="Free doctor consultation in 15 minutes" />
            </Stack>
          </Bottomsheet>
        ) : step === "uploaded" ? (
          <SnackbarSlot>
            <Snackbar type="Success" leadingIcon={false} message="Prescription attached" dismissible />
          </SnackbarSlot>
        ) : null
      }
    >
      <Stack gap={16}>
        <SavingStrip variant="default" amount="₹118" />
        <OrderStrip type="Pharma Rx" />
        <div style={{ padding: "0 var(--layout-grid-margin)" }}>
          <RxStatus step={step} onRetry={() => setStep("uploading")} />
        </div>
        <AmountWidget state="Collapsed" />
      </Stack>
    </Phone>
  );
}
