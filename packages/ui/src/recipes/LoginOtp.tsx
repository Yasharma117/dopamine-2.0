import { useEffect, useState } from "react";
import { PageHeader, InputField, ActionBar, Button, Dialog, Snackbar, SavingStrip, OrderStrip } from "../index.js";
import { Phone, Stack, Text, SnackbarSlot } from "./kit.js";

/**
 * Recipe: Login with OTP — phone → code → back to where the user came from.
 * Decisions applied: OVL-03 (multi-step → pages, not a sheet), FRM-02/FDB-02 (errors on the field),
 * FRM-03 (resend timer, show destination), ACT-06 (loading on the CTA), FDB-06 (no blame),
 * FDB-07 (offline keeps input), NAV-02 (return to origin), OVL-06 (Dialog only for the blocking lockout).
 */
export type LoginStep = "phone" | "phone-error" | "offline" | "otp" | "otp-verifying" | "otp-error" | "otp-locked" | "done";

export const LOGIN_STEPS: { id: LoginStep; caption: string }[] = [
  { id: "phone", caption: "Enter number" },
  { id: "phone-error", caption: "Number incomplete — error on the field" },
  { id: "offline", caption: "Offline — input kept, Retry" },
  { id: "otp", caption: "Enter code — destination + resend timer" },
  { id: "otp-verifying", caption: "Verifying — loading on the CTA" },
  { id: "otp-error", caption: "Wrong code — inline, no blame" },
  { id: "otp-locked", caption: "Locked out — the one blocking dialog" },
  { id: "done", caption: "Back at origin — quiet success" }
];

const NUMBER = "98765 43210";

export function LoginOtp({ still = false, initialStep = "phone" }: { initialStep?: LoginStep; /** Freeze timers — storyboards and visual review show the state as-is. */ still?: boolean }) {
  const [step, setStep] = useState<LoginStep>(initialStep);
  const [seconds, setSeconds] = useState(24);

  useEffect(() => {
    if (still || step !== "otp-verifying") return;
    const t = setTimeout(() => setStep("done"), 600);
    return () => clearTimeout(t);
  }, [step, still]);

  useEffect(() => {
    if (still || step !== "otp" || seconds === 0) return;
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, seconds, still]);

  if (step === "done") {
    return (
      <Phone
        label="Cart — logged in"
        header={<PageHeader usage="Cart" locationName="Home" locationDetail="Saket, New Delhi" />}
        footer={
          <ActionBar>
            <Button type="Fill" state="Primary" size="Large">Proceed to pay</Button>
          </ActionBar>
        }
        overlay={
          <SnackbarSlot>
            <Snackbar type="Success" leadingIcon={false} message={`Logged in as +91 ${NUMBER}`} dismissible />
          </SnackbarSlot>
        }
      >
        <SavingStrip variant="default" amount="₹292" />
        <OrderStrip type="Pharma non Rx" />
      </Phone>
    );
  }

  const isPhone = step === "phone" || step === "phone-error" || step === "offline";

  if (isPhone) {
    return (
      <Phone
        label="Login — enter mobile number"
        header={<PageHeader usage="Dropdown" heading="Log in or sign up" subtitle="Tata 1mg" />}
        footer={
          <ActionBar>
            <Button type="Fill" state="Primary" size="Large" onClick={() => setStep("otp")}>Get OTP</Button>
          </ActionBar>
        }
        overlay={
          step === "offline" ? (
            <SnackbarSlot>
              <Snackbar type="Error" message="You're offline. Your number is saved." action="Retry" onAction={() => setStep("phone")} />
            </SnackbarSlot>
          ) : null
        }
      >
        <Stack gap={24} inset top={24}>
          <Stack gap={4}>
            <Text as="h1" variant="title">Enter your mobile number</Text>
            <Text tone="secondary">{"We'll send a 6-digit code by SMS."}</Text>
          </Stack>
          <InputField
            type="Field with CTA logo"
            state={step === "phone-error" ? "error" : "default"}
            label="Mobile number"
            value={step === "phone-error" ? "98765 432" : NUMBER}
            placeholder="e.g. 98765 43210"
            helperText={step === "phone-error" ? "Enter a 10-digit mobile number" : ""}
          />
          <Text variant="meta" tone="tertiary">By continuing you agree to our Terms and Privacy policy.</Text>
        </Stack>
      </Phone>
    );
  }

  const otpState = step === "otp-error" || step === "otp-locked" ? "error" : "default";
  const digits = step === "otp" ? ["4", "8", "2", "", "", ""] : ["4", "8", "2", "9", "1", "7"];

  return (
    <Phone
      label="Login — verify code"
      header={<PageHeader usage="Dropdown" heading="Verify your number" subtitle={`+91 ${NUMBER}`} onBack={() => setStep("phone")} />}
      footer={
        <ActionBar>
          <Button type="Fill" state="Primary" size="Large" loading={step === "otp-verifying"} onClick={() => setStep("otp-verifying")}>
            Verify and continue
          </Button>
        </ActionBar>
      }
      overlay={
        step === "otp-locked" ? (
          <Dialog
            variant="cta"
            aria-label="Too many attempts" heading="Too many attempts"
            description="For your security, wait 15 minutes before requesting a new code."
            primaryLabel="Back to cart"
          />
        ) : null
      }
    >
      <Stack gap={24} inset top={24}>
        <Stack gap={4}>
          <Text as="h1" variant="title">Enter the code</Text>
          <Text tone="secondary">{`Sent by SMS to +91 ${NUMBER}`}</Text>
        </Stack>
        <Stack gap={8}>
          {/* Re-mount per step: the OTP cells are uncontrolled (see GAP-02 in the recipe doc). */}
          {/* GAP-07: 6 cells × 44 + 5 × 16 gap = 344px > the 328px content box; the row takes 8px margins until the DS fixes it. */}
          <div data-ds-bleed="GAP-07: DS OTP is 344px wide" style={{ margin: "0 calc(-1 * var(--space-8))" }}>
            <InputField key={step} type="6 digit OTP" state={otpState} digits={digits} />
          </div>
          {otpState === "error" ? (
            <Text variant="meta" tone="error" role="alert">{"That code didn't match. Check the SMS and try again."}</Text>
          ) : null}
        </Stack>
        {seconds > 0 ? (
          <Text variant="meta" tone="tertiary">{`Resend code in 0:${String(seconds).padStart(2, "0")}`}</Text>
        ) : (
          <div>
            <Button type="Ghost" state="Primary" size="Medium" style="Underline" onClick={() => setSeconds(30)}>Resend code</Button>
          </div>
        )}
      </Stack>
    </Phone>
  );
}
