// expect: api/unknown-component, api/unknown-prop, api/invalid-value, api/invalid-value, api/missing-required, api/missing-required, ux/restyled-component, copy/placeholder
import { Button, Card, Snackbar, Stepper } from "@dopamine2.0/ui";

export function Promo() {
  return (
    <div>
      <Button variant="primary" size="lg">Proceed to pay</Button>
      <Snackbar type="Danger" message="Payment failed" action="Retry" />
      <Stepper type="Outline" />
      <Button type="Outline" state="Primary" style={{ borderRadius: 4 }}>Save for later</Button>
    </div>
  );
}
