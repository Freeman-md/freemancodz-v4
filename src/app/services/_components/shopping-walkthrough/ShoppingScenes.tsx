import { MousePointer2 } from "lucide-react";
import { ShoppingCheckoutScenes } from "./ShoppingCheckoutScenes";
import { ShoppingDiscoveryScenes } from "./ShoppingDiscoveryScenes";
import { ShoppingMatchScenes } from "./ShoppingMatchScenes";

export function ShoppingScenes() {
  return (
    <>
      <ShoppingDiscoveryScenes />
      <ShoppingMatchScenes />
      <ShoppingCheckoutScenes />
      <span className="sw-flight" aria-hidden="true" hidden>
        <span className="sw-flight-photo sw-photo sw-trail" hidden />
        <span data-flight-label="" />
      </span>
      <span className="sw-pointer" aria-hidden="true" hidden>
        <MousePointer2 />
      </span>
    </>
  );
}
