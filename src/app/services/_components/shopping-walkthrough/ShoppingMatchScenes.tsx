import { ArrowRight, ArrowUp, Check, CircleCheck, Sparkles } from "lucide-react";
import { ShopifyBar, StoreChatBar, TrainerPhoto } from "./ShoppingDetails";
import { shopperQuestion, shopperReply } from "./shopping-story";

export function ShoppingMatchScenes() {
  return (
    <>
      <section className="sw-shot" data-shot="" aria-label="Recommend the match" hidden>
        <div className="sw-pair">
          <article className="sw-app sw-shopify">
            <ShopifyBar area="Products" />
            <div className="sw-body">
              <div className="sw-record sw-match" data-origin="product">
                <TrainerPhoto />
                <div>
                  <strong>Trail Trainer</strong>
                  <span>Waterproof membrane</span>
                </div>
                <CircleCheck aria-hidden="true" />
              </div>
            </div>
          </article>
          <div className="sw-connector" data-reveal=".22" aria-hidden="true">
            <ArrowRight aria-hidden="true" />
          </div>
          <article className="sw-app sw-chat" data-reveal=".28">
            <StoreChatBar />
            <div className="sw-body sw-chat-body">
              <div className="sw-message sw-shopper">{shopperQuestion}</div>
              <div className="sw-chat-line sw-assistant" data-reveal="1.66">
                <Sparkles aria-hidden="true" />
                <p>{shopperReply}</p>
              </div>
              <div className="sw-recommendation" data-destination="product" data-reveal="1.94">
                <TrainerPhoto described />
                <div>
                  <strong>Trail Trainer</strong>
                  <span>£82</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>
      <section className="sw-shot" data-shot="" aria-label="Check the shopper’s size" hidden>
        <div className="sw-pair">
          <article className="sw-app sw-chat">
            <StoreChatBar />
            <div className="sw-body sw-chat-body">
              <div className="sw-chat-line sw-assistant">
                <Sparkles aria-hidden="true" />
                <p>What size do you wear?</p>
              </div>
              <div className="sw-message sw-shopper" data-reveal="2.04" data-origin="size">
                UK 8
              </div>
              <div className="sw-composer">
                <span data-draft="">Send a message</span>
                <span className="sw-send" data-press-target="size" aria-hidden="true">
                  <ArrowUp aria-hidden="true" />
                </span>
              </div>
            </div>
          </article>
          <div className="sw-connector" data-reveal="2.10" aria-hidden="true">
            <ArrowRight aria-hidden="true" />
          </div>
          <article className="sw-app sw-shopify" data-reveal="2.12">
            <ShopifyBar area="Inventory" />
            <div className="sw-body">
              <div className="sw-record">
                <TrainerPhoto />
                <div>
                  <strong>Trail Trainer</strong>
                  <span>Olive</span>
                </div>
              </div>
              <div className="sw-variant">
                <span>Size</span>
                <strong data-destination="size" data-reveal="3.39">
                  UK 8
                </strong>
                <span className="sw-status" data-reveal="3.83">
                  <Check aria-hidden="true" /> In stock
                </span>
              </div>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
