import { MessagesSquare } from "lucide-react";

export function StoreChatBar() {
  return (
    <header className="sw-app-bar">
      <MessagesSquare aria-hidden="true" />
      <strong>Store chat</strong>
    </header>
  );
}

export function ShopifyBar({ area }: { area: "Products" | "Inventory" }) {
  return (
    <header className="sw-app-bar">
      <span className="sw-shopify-mark" aria-hidden="true" />
      <strong>Shopify</strong>
      <span className="sw-bar-extra">{area}</span>
    </header>
  );
}

export function TrainerPhoto({
  city = false,
  described = false,
}: {
  city?: boolean;
  described?: boolean;
}) {
  return (
    <div
      className={`sw-photo ${city ? "sw-city" : "sw-trail"}`}
      role={described ? "img" : undefined}
      aria-label={described ? (city ? "Charcoal City Trainer" : "Olive Trail Trainer") : undefined}
      aria-hidden={!described || undefined}
    />
  );
}
