import {
  ArrowRight,
  ArrowUp,
  CircleCheck,
  ListFilter,
  ShoppingBag,
  Sparkles,
  Store,
} from "lucide-react";
import { ShopifyBar, StoreChatBar, TrainerPhoto } from "./ShoppingDetails";
import { shopperQuestion } from "./shopping-story";

export function ShoppingDiscoveryScenes() {
  return (
    <>
      <section className="sw-shot" data-shot="" aria-label="Ask in store chat">
        <div className="sw-pair sw-opening">
          <article className="sw-app sw-store">
            <header className="sw-app-bar">
              <Store aria-hidden="true" />
              <strong>Footwear</strong>
              <span className="sw-bar-extra">
                <ShoppingBag aria-hidden="true" /> <span aria-label="0 items in basket">0</span>
              </span>
            </header>
            <div className="sw-body">
              <h3>Walking shoes</h3>
              <div className="sw-products">
                <div className="sw-product">
                  <TrainerPhoto city described />
                  <div>
                    <strong>City Trainer</strong>
                    <span>£68</span>
                  </div>
                </div>
                <div className="sw-product">
                  <TrainerPhoto described />
                  <div>
                    <strong>Trail Trainer</strong>
                    <span>£82</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
          <article className="sw-app sw-chat" data-reveal=".12">
            <StoreChatBar />
            <div className="sw-body sw-chat-body">
              <div className="sw-chat-line sw-assistant">
                <Sparkles aria-hidden="true" />
                <p>How can I help?</p>
              </div>
              <div className="sw-message sw-shopper" data-reveal="3.20" data-ask-message="">
                {shopperQuestion}
              </div>
              <div className="sw-composer">
                <span data-draft="">Send a message</span>
                <span className="sw-send" data-press-target="ask" aria-hidden="true">
                  <ArrowUp aria-hidden="true" />
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section className="sw-shot" data-shot="" aria-label="Check product details" hidden>
        <div className="sw-pair">
          <article className="sw-app sw-chat">
            <StoreChatBar />
            <div className="sw-body">
              <div className="sw-message sw-shopper" data-origin="criteria">
                {shopperQuestion}
              </div>
            </div>
          </article>
          <div className="sw-connector" data-reveal=".25" aria-hidden="true">
            <ArrowRight aria-hidden="true" />
          </div>
          <article className="sw-app sw-shopify" data-reveal=".28">
            <ShopifyBar area="Products" />
            <div className="sw-body">
              <div className="sw-lookup">
                <ListFilter aria-hidden="true" />
                <span>Product detail</span>
                <strong data-destination="criteria" data-reveal="1.61">
                  Waterproofing
                </strong>
              </div>
              <ul className="sw-records" aria-label="Waterproofing by product">
                <li className="sw-record" data-reveal="1.68">
                  <TrainerPhoto city />
                  <div>
                    <strong>City Trainer</strong>
                    <span>Waterproofing not listed</span>
                  </div>
                </li>
                <li className="sw-record sw-match" data-reveal="2.30">
                  <TrainerPhoto />
                  <div>
                    <strong>Trail Trainer</strong>
                    <span>Waterproof membrane</span>
                  </div>
                  <CircleCheck aria-hidden="true" />
                </li>
              </ul>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
