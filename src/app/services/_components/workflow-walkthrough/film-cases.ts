import { createBusinessCues } from "../business-walkthrough/business-cues";
import { createEnquiryCues } from "../enquiry-walkthrough/paint-walkthrough";
import { enquirySteps } from "../enquiry-walkthrough/story";
import { createShoppingCues } from "../shopping-walkthrough/shopping-cues";
import { shoppingSteps } from "../shopping-walkthrough/shopping-story";
import type { FilmSteps, FilmTiming, SceneCues } from "./film-painter";

export const filmOrder = ["enquiry", "business", "shopping"] as const;
export type FilmStory = (typeof filmOrder)[number];

type Film = {
  title: string;
  phrase: string;
  stageClass: string;
  steps: FilmSteps;
  cues: SceneCues;
  result: string;
  timing?: FilmTiming;
};

export const films: Record<FilmStory, Film> = {
  enquiry: {
    title: "Enquiry processing",
    phrase: "enquiry processing.",
    stageClass: "ea-stage",
    steps: enquirySteps,
    cues: createEnquiryCues,
    result: "Enquiry replied. Next action is to await Sam’s reply.",
  },
  business: {
    title: "Business operations",
    phrase: "business operations.",
    stageClass: "business-walkthrough",
    steps: [
      { label: "Receive the document", end: 4 },
      { label: "Match the application", end: 9 },
      { label: "File the attachment", end: 14 },
      { label: "Record receipt", end: 20 },
      { label: "Check the document", end: 26 },
      { label: "Move the case to review", end: 33 },
    ],
    cues: createBusinessCues,
    result: "Document confirmed. The application is ready for review.",
  },
  shopping: {
    title: "Shopping assistance",
    phrase: "shopping assistance.",
    stageClass: "shopping-walkthrough",
    steps: shoppingSteps,
    cues: createShoppingCues,
    result: "Order confirmed. Trail Trainer, olive, UK 8. £82 paid.",
    timing: {
      enter: 0.19,
      exit: 0.15,
      sceneRise: 5,
      reveal: 0.29,
      revealRise: 6,
      openOnFirst: true,
    },
  },
};
