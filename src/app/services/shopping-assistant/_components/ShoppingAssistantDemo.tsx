import type { ShoppingAssistantMedia } from "../media";
import { ShoppingAssistantPlayer } from "./ShoppingAssistantPlayer";

export function ShoppingAssistantDemo({ media }: { media: ShoppingAssistantMedia | null }) {
  return (
    <section className="shopping-assistant-demo" aria-labelledby="shopping-demo">
      <h2 id="shopping-demo">From product question to confirmed basket</h2>
      <p>Sample catalogue</p>
      {media ? (
        <ShoppingAssistantPlayer media={media} />
      ) : (
        <div className="shopping-assistant-frame shopping-assistant-poster">
          <p>Video coming soon</p>
        </div>
      )}
      <div className="shopping-assistant-transcript">
        <h3>Demo transcript</h3>
        <ol>
          <li>A shopper asks a product question in their own words.</li>
          <li>The assistant shows relevant products, with prices and availability.</li>
          <li>The shopper selects a product and reviews the exact change to their basket.</li>
          <li>The shopper approves the change and sees their updated basket.</li>
        </ol>
      </div>
    </section>
  );
}
