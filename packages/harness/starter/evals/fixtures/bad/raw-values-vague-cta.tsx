// expect: tokens/raw-color, copy/vague-cta, copy/tone
// Hard-coded colour, a CTA that names the mechanism, and an exclamation in system copy.
import { Button, Toast } from "@acme/ui";

export const Screen = () => (
  <div style={{ background: "#ff5443" }}>
    <Button variant="primary">Submit</Button>
    <Toast message="Oops! Something went wrong" />
  </div>
);
