import { Check, MessageSquare, MessagesSquare } from "lucide-react";
import { OfferMark, OfferProductPhoto } from "./OfferArt";

export function OfferShopping() {
  return (
    <article className="offer-flow offer-shopping" aria-labelledby="offer-shopping-title">
      <h3 id="offer-shopping-title">Shopping</h3>
      <p className="sr-only">
        A shopper asks for a waterproof pair in the store chat. A match from the Shopify catalogue
        returns to the chat.
      </p>
      <div className="offer-shopping-loop">
        <div className="offer-shop-terminal">
          <div className="offer-shop-label">
            <span className="offer-neutral-mark">
              <MessagesSquare aria-hidden="true" />
            </span>
            <strong>Store chat</strong>
          </div>
          <span className="offer-query">Waterproof pair?</span>
        </div>
        <div className="offer-roundtrip" aria-hidden="true">
          <span className="offer-link" />
          <span className="offer-link offer-link-back" />
        </div>
        <div className="offer-shop-terminal offer-catalogue">
          <div className="offer-shop-label">
            <OfferMark name="shopify" />
            <strong>Shopify</strong>
          </div>
          <div className="offer-product">
            <OfferProductPhoto />
            <span>Waterproof</span>
          </div>
        </div>
      </div>
      <p className="offer-outcome">
        <Check aria-hidden="true" /> Match in chat
      </p>
      <span className="offer-flight" aria-hidden="true" hidden>
        <span data-packet="question" hidden>
          <MessageSquare aria-hidden="true" />
        </span>
        <span data-packet="product" className="offer-flight-product" hidden>
          <OfferProductPhoto />
        </span>
      </span>
    </article>
  );
}
