// expect: copy/vague-cta, copy/title-case, copy/tone, copy/tone, copy/blame, copy/currency, copy/placeholder, copy/placeholder, copy/placeholder, ux/snackbar-error-no-action, copy/cta-length
import { Button, Snackbar, InputField, ActionBar } from "@dopamine2.0/ui";

export function Checkout() {
  return (
    <>
      <InputField type="6 digit OTP" state="error" />
      <InputField state="error" />
      <Snackbar type="Error" message="Oops, invalid OTP entered" />
      <p>Total: Rs. 299</p>
      <ActionBar>
        <Button type="Outline" state="Primary">Submit</Button>
        <Button>Continue To Secure Payment Page</Button>
      </ActionBar>
      <Button type="Ghost" state="Primary">Proceed now and complete your order today!</Button>
    </>
  );
}
