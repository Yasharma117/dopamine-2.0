import { useEffect, useState } from "react";
import { SearchBar, SuggestionChip, Stepper, Snackbar, Tag, PageHeader, ActionBar, Button, SavingStrip, OrderStrip } from "../index.js";
import { Phone, Stack, Row, Text, Hairline, ListRow, Skeleton, EmptyState, SnackbarSlot, stepperIcons } from "./kit.js";

/**
 * Recipe: Search → add to cart → view cart.
 * Decisions applied: FDB-01 (loading/empty/ideal), FDB-04 (skeletons hold the layout),
 * ACT-07 (Add becomes a Stepper), OVL-07 (snackbar receipt with one follow-up action),
 * COM-05 (out-of-stock stays visible), COM-02 (Rx flagged in results), FDB-05 (empty = what + one action).
 */
export type SearchStep = "suggest" | "loading" | "results" | "added" | "no-results" | "cart";

export const SEARCH_STEPS: { id: SearchStep; caption: string }[] = [
  { id: "suggest", caption: "Typing — recent searches + suggestions" },
  { id: "loading", caption: "Loading — skeletons hold the layout" },
  { id: "results", caption: "Results — Rx flagged, out-of-stock kept" },
  { id: "added", caption: "Added — Stepper + receipt snackbar" },
  { id: "no-results", caption: "No results — explain + one next step" },
  { id: "cart", caption: "View cart — the snackbar's action" }
];

type Item = { id: string; name: string; pack: string; price: string; rx?: boolean; outOfStock?: boolean };

const RESULTS: Item[] = [
  { id: "dolo", name: "Dolo 650 Tablet", pack: "Strip of 15 tablets", price: "₹31" },
  { id: "dolo-dt", name: "Dolo 650 DT Tablet", pack: "Strip of 10 tablets", price: "₹28", outOfStock: true },
  { id: "pacimol", name: "Pacimol 650 Tablet", pack: "Strip of 15 tablets · alternative", price: "₹26" },
  { id: "dolo-k", name: "Dolokind Plus Tablet", pack: "Strip of 10 tablets", price: "₹64", rx: true }
];

export function SearchToCart({ still = false, initialStep = "suggest" }: { initialStep?: SearchStep; /** Freeze timers — storyboards and visual review show the state as-is. */ still?: boolean }) {
  const [step, setStep] = useState<SearchStep>(initialStep);
  const [qty, setQty] = useState<Record<string, number>>(initialStep === "added" || initialStep === "cart" ? { dolo: 1 } : {});

  useEffect(() => {
    if (still || step !== "loading") return;
    const t = setTimeout(() => setStep("results"), 700);
    return () => clearTimeout(t);
  }, [step, still]);

  if (step === "cart") {
    return (
      <Phone
        label="Cart"
        header={<PageHeader usage="Cart" locationName="Home" locationDetail="Saket, New Delhi" onBack={() => setStep("added")} />}
        footer={
          <ActionBar>
            <Button type="Fill" state="Primary" size="Large">Proceed to pay</Button>
          </ActionBar>
        }
      >
        <SavingStrip variant="default" amount="₹12" />
        <OrderStrip type="Pharma non Rx" />
      </Phone>
    );
  }

  const header = (
    <div style={{ padding: "var(--space-8) var(--layout-grid-margin)" }}>
      <SearchBar state="typing" value={step === "no-results" ? "dolo 6500" : "dolo 650"} onBack={() => setStep("suggest")} onClear={() => setStep("suggest")} />
    </div>
  );

  if (step === "suggest") {
    return (
      <Phone label="Search — suggestions" header={header}>
        <Stack gap={8} inset top={16}>
          <Text variant="meta" tone="tertiary" as="h2">Recent searches</Text>
          <Row gap={8} style={{ flexWrap: "wrap" }}>
            <SuggestionChip size="small" state="Primary" showLeadingIcon={false} onClick={() => setStep("loading")}>Dolo 650</SuggestionChip>
            <SuggestionChip size="small" state="Primary" showLeadingIcon={false} onClick={() => setStep("loading")}>Vitamin D3</SuggestionChip>
            <SuggestionChip size="small" state="Primary" showLeadingIcon={false} onClick={() => setStep("loading")}>Thyroid test</SuggestionChip>
          </Row>
        </Stack>
        <Stack gap={0} top={16}>
          <ListRow title="Dolo 650 Tablet" meta="in Medicines" onClick={() => setStep("loading")} />
          <Hairline />
          <ListRow title="Dolo 650 DT Tablet" meta="in Medicines" onClick={() => setStep("loading")} />
          <Hairline />
          <ListRow title="Paracetamol 650mg" meta="Salt · 38 products" onClick={() => setStep("loading")} />
        </Stack>
      </Phone>
    );
  }

  if (step === "loading") {
    return (
      <Phone label="Search — loading" header={header}>
        <Stack gap={16} inset top={16}>
          {RESULTS.map((r) => <Skeleton key={r.id} height={64} />)}
        </Stack>
      </Phone>
    );
  }

  if (step === "no-results") {
    return (
      <Phone label="Search — no results" header={header}>
        <EmptyState
          title={"No results for “dolo 6500”"}
          body="Check the spelling, or try the closest match:"
          action={<SuggestionChip size="small" state="Primary" showLeadingIcon={false} onClick={() => setStep("loading")}>Dolo 650</SuggestionChip>}
        />
      </Phone>
    );
  }

  const cartCount = Object.values(qty).reduce((a, b) => a + b, 0);

  return (
    <Phone
      label="Search — results"
      header={header}
      overlay={
        step === "added" && cartCount > 0 ? (
          <SnackbarSlot bottom={16}>
            <Snackbar type="Default" leadingIcon={false} message={`${cartCount} item${cartCount > 1 ? "s" : ""} in cart`} action="View cart" onAction={() => setStep("cart")} />
          </SnackbarSlot>
        ) : null
      }
    >
      <Stack gap={4} inset top={16}>
        <Text variant="meta" tone="tertiary">{`${RESULTS.length} results for “dolo 650”`}</Text>
      </Stack>
      <Stack gap={0} top={8}>
        {RESULTS.map((r, i) => (
          <div key={r.id}>
            {i > 0 ? <Hairline /> : null}
            <Row gap={12} between style={{ padding: "var(--space-12) var(--layout-grid-margin)" }}>
              <Stack gap={4} style={{ minWidth: 0 }}>
                <Text variant="bodyStrong">{r.name}</Text>
                <Text variant="meta" tone="tertiary">{r.pack}</Text>
                <Row gap={8}>
                  <Text variant="bodyStrong">{r.price}</Text>
                  {r.rx ? <Tag type="info" color="Orange">Rx required</Tag> : null}
                  {r.outOfStock ? <Text as="span" variant="meta" tone="error">Out of stock</Text> : null}
                </Row>
              </Stack>
              <Stepper
                {...stepperIcons /* GAP-18 */}
                size="Medium"
                type="Outline"
                quantity={qty[r.id] ?? 0}
                outOfStock={r.outOfStock}
                helperText=""
                onQuantityChange={(n) => {
                  setQty((q) => ({ ...q, [r.id]: n }));
                  setStep("added");
                }}
              />
            </Row>
          </div>
        ))}
      </Stack>
    </Phone>
  );
}
