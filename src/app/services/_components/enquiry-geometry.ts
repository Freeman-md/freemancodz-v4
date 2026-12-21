import { handoffElement, measureHandoff } from "./handoff-motion";

export function measureEnquiry(stage: HTMLElement) {
  const rectangle = measureHandoff(stage);

  return {
    width: stage.clientWidth,
    height: stage.clientHeight,
    message: rectangle(handoffElement(stage, ".flow-message-field dd")),
    inbox: rectangle(handoffElement(stage, ".flow-inbox-anchor")),
    request: rectangle(handoffElement(stage, ".flow-request-anchor")),
    send: rectangle(handoffElement(stage, ".flow-send")),
  };
}

export type EnquiryGeometry = ReturnType<typeof measureEnquiry>;
