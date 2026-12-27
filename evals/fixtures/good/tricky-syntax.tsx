// expect: none
// Parser torture test: apostrophes in JSX text, generics, comparisons, regex literals, templates,
// nested ternaries — none of which may produce findings or a partial parse.
import { useState } from "react";
import { Button, Snackbar } from "@dopamine2.0/ui";

type Step = "a" | "b";
const pick = <T,>(xs: T[]) => xs[0];
const clean = (s: string) => s.replace(/["<>{}]/g, "");

export function Tricky({ n }: { n: number }) {
  const [step] = useState<Step>("a");
  const label = `Pay ₹${n > 2 ? n * 10 : 0}`;
  return (
    <div style={{ padding: "0 var(--layout-grid-margin)", gap: n < 4 ? "var(--space-8)" : "var(--space-16)" }}>
      <p>We'll send a code. Don't share it — it's yours.</p>
      {step === "a" ? <Button type="Fill" state="Primary">{clean(label)}</Button> : <Button type="Outline" state="Primary">Back to cart</Button>}
      {n > 1 && n < 9 ? <Snackbar type="Success" message={`${n} items in cart`} action="View cart" /> : null}
      {pick([1, 2]) >= 1 && <p>{"Arrives by 9 PM today"}</p>}
    </div>
  );
}
