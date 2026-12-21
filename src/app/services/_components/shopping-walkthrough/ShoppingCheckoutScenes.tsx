import { ArrowRight, Check, ShoppingBag, Sparkles } from "lucide-react";
import { StoreChatBar, TrainerPhoto } from "./ShoppingDetails";

export function ShoppingCheckoutScenes() {
  return (
    <>
      <section className="sw-shot" data-shot="" aria-label="Add to basket" hidden>
        <div className="sw-pair">
          <article className="sw-app sw-chat">
            <StoreChatBar />
            <div className="sw-body sw-chat-body">
              <div className="sw-chat-line sw-assistant">
                <Sparkles aria-hidden="true" />
                <p>UK 8 is in stock.</p>
              </div>
              <div className="sw-selection" data-origin="basket" data-reveal=".20">
                <TrainerPhoto described />
                <div>
                  <strong>Trail Trainer</strong>
                  <span>Olive · UK 8</span>
                  <strong>£82</strong>
                </div>
              </div>
              <div className="sw-action-slot">
                <span className="sw-action" data-press-target="basket">
                  Add to basket
                </span>
                <span className="sw-status" data-added="" hidden>
                  <Check aria-hidden="true" /> Added to basket
                </span>
              </div>
            </div>
          </article>
          <div className="sw-connector" data-reveal="2.47" aria-hidden="true">
            <ArrowRight aria-hidden="true" />
          </div>
          <article className="sw-app sw-basket" data-reveal=".30">
            <header className="sw-app-bar">
              <ShoppingBag aria-hidden="true" />
              <strong>Your basket</strong>
              <span className="sw-bar-extra" data-basket-count="">
                0 items
              </span>
            </header>
            <div className="sw-body sw-basket-body" data-destination="basket">
              <div className="sw-empty" data-basket-empty="">
                <ShoppingBag aria-hidden="true" />
                <span>Your basket is empty.</span>
              </div>
              <div className="sw-basket-fill" data-basket-fill="" hidden>
                <div className="sw-selection">
                  <TrainerPhoto />
                  <div>
                    <strong>Trail Trainer × 1</strong>
                    <span>Olive · UK 8</span>
                  </div>
                </div>
                <div className="sw-total">
                  <span>Subtotal</span>
                  <strong>£82</strong>
                </div>
                <span className="sw-action sw-basket-checkout" data-press-target="checkout">
                  Checkout
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section className="sw-shot" data-shot="" aria-label="Complete checkout" hidden>
        <article className="sw-app sw-checkout">
          <header className="sw-app-bar">
            <ShoppingBag aria-hidden="true" />
            <strong>Checkout</strong>
          </header>
          <div className="sw-body sw-order-body">
            <div className="sw-order-state">
              <div className="sw-order-label" data-unpaid="">
                <h3>Review your order</h3>
              </div>
              <div className="sw-confirmed" data-confirmation="" hidden>
                <span className="sw-confirmed-icon">
                  <Check aria-hidden="true" />
                </span>
                <h3>Order confirmed</h3>
              </div>
            </div>
            <div className="sw-selection sw-order-item">
              <TrainerPhoto described />
              <div>
                <strong>Trail Trainer × 1</strong>
                <span>Olive · UK 8</span>
              </div>
            </div>
            <div className="sw-total">
              <span>Order total</span>
              <strong>£82</strong>
            </div>
            <div className="sw-action-slot">
              <span className="sw-action" data-press-target="pay">
                Pay £82
              </span>
              <span className="sw-status" data-paid="" hidden>
                <Check aria-hidden="true" /> Paid
              </span>
            </div>
          </div>
        </article>
      </section>
    </>
  );
}
