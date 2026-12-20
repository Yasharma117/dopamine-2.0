import { useState, type CSSProperties } from "react";
import { ActionBar, Button, Icon, PageHeader, SavingStrip, Snackbar, Stepper } from "@dopamine2.0/ui";

// A starting screen, not a demo: it follows the rules the design system's agents are held to —
// one primary action that names its outcome (ACT-01/03), Stepper once an item is in the cart
// (ACT-07), a quiet receipt instead of a dialog (FDB-03, OVL-07), tokens for every value (LAY-01/05).

type Item = { id: string; name: string; pack: string; price: number; mrp: number };
const ITEMS: Item[] = [
  { id: "dolo", name: "Dolo 650 tablet", pack: "Strip of 15 tablets", price: 30, mrp: 34 },
  { id: "d3", name: "Vitamin D3 60K capsule", pack: "Strip of 4 capsules", price: 132, mrp: 160 }
];
// GAP-18: Stepper ships without its ADD/−/+ glyphs. Pass them until the design system fixes it; copy
// the SVGs from the DS repo's public/assets/dopamine/ into this app's public/assets/dopamine/.
const stepperIcons = {
  addIcon: <Icon className="ds-stepper__add-icon" src="/assets/dopamine/stepper-add.svg" />,
  decrementIcon: <Icon className="ds-stepper__decrement-icon" src="/assets/dopamine/stepper-decrement.svg" />,
  incrementIcon: <Icon className="ds-stepper__increment-icon" src="/assets/dopamine/stepper-increment.svg" />
};
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const screen: CSSProperties = {
  background: "var(--semantic-color-background-primary)",
  display: "flex",
  flexDirection: "column",
  fontFamily: "var(--font-family-body), system-ui, sans-serif",
  margin: "0 auto",
  maxWidth: 480,
  minHeight: "100%"
};
const row: CSSProperties = {
  alignItems: "center",
  borderBottom: "1px solid var(--semantic-color-stroke-subtle)",
  display: "flex",
  gap: "var(--space-12)",
  justifyContent: "space-between",
  padding: "var(--space-16)"
};
// Type styles from tokens only — sizes, line heights and weights all exist in get_tokens("font").
const type = {
  heading: { fontSize: "var(--font-size-body-16)", lineHeight: "var(--font-line-height-24)", fontWeight: "var(--font-weight-bold)" },
  body: { fontSize: "var(--font-size-body-14)", lineHeight: "var(--font-line-height-20)", fontWeight: "var(--font-weight-bold)" },
  meta: { fontSize: "var(--font-size-body-12)", lineHeight: "var(--font-line-height-16)", fontWeight: "var(--font-weight-medium)" }
} as const;
const text = (style: keyof typeof type, color = "var(--semantic-color-content-primary)"): CSSProperties => ({ ...(type[style] as CSSProperties), color, margin: 0 });

export function App() {
  const [qty, setQty] = useState<Record<string, number>>({ dolo: 1 });
  const [receipt, setReceipt] = useState<string | null>(null);

  const setItem = (item: Item, n: number) => {
    if (!qty[item.id] && n > 0) setReceipt(`${item.name} added`);
    setQty((q) => ({ ...q, [item.id]: n }));
  };
  const total = ITEMS.reduce((sum, i) => sum + i.price * (qty[i.id] ?? 0), 0);
  const saved = ITEMS.reduce((sum, i) => sum + (i.mrp - i.price) * (qty[i.id] ?? 0), 0);
  const count = Object.values(qty).reduce((a, b) => a + b, 0);

  return (
    <div style={screen}>
      <PageHeader usage="Cart" locationName="Home" locationDetail="Saket, New Delhi" cartCount={count} />
      <main style={{ flex: "1 1 auto" }}>
        {saved > 0 ? <SavingStrip variant="default" amount={rupees(saved)} /> : null}
        {ITEMS.map((item) => (
          <div key={item.id} style={row}>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
              <h2 style={text("heading")}>{item.name}</h2>
              <p style={text("meta", "var(--semantic-color-content-secondary)")}>{item.pack}</p>
              <p style={text("body")}>{rupees(item.price)}</p>
            </div>
            <Stepper {...stepperIcons} quantity={qty[item.id] ?? 0} onQuantityChange={(n) => setItem(item, n)} helperText="" />
          </div>
        ))}
      </main>
      {receipt ? (
        <div style={{ padding: "0 var(--space-16) var(--space-8)" }}>
          <Snackbar type="Default" message={receipt} leadingIcon={false} dismissible onClose={() => setReceipt(null)} />
        </div>
      ) : null}
      <div style={{ bottom: 0, position: "sticky" }}>
        <ActionBar>
          <Button type="Fill" state={count ? "Primary" : "Disabled"} size="Large">
            {count ? `Pay ${rupees(total)}` : "Add an item to continue"}
          </Button>
        </ActionBar>
      </div>
    </div>
  );
}
