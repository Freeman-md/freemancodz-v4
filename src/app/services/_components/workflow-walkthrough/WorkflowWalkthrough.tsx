import { ArrowUpRight, FileText, MousePointer2 } from "lucide-react";
import { DocumentIntakeScenes } from "../business-walkthrough/DocumentIntakeScenes";
import { DocumentReceiptScenes } from "../business-walkthrough/DocumentReceiptScenes";
import { DocumentReviewScenes } from "../business-walkthrough/DocumentReviewScenes";
import { AvailabilityScenes } from "../enquiry-walkthrough/AvailabilityScenes";
import { IntakeScenes } from "../enquiry-walkthrough/IntakeScenes";
import { SendScene } from "../enquiry-walkthrough/SendScene";
import { ShoppingScenes } from "../shopping-walkthrough/ShoppingScenes";
import { WorkflowFilmPlayer } from "./WorkflowFilmPlayer";

function FilmCues({ document = false }: { document?: boolean }) {
  return (
    <>
      <span className="workflow-film-flight" aria-hidden="true" hidden>
        {document ? <FileText /> : <ArrowUpRight />}
        <span data-flight-copy="" />
      </span>
      <span className="workflow-film-pointer" aria-hidden="true" hidden>
        <MousePointer2 />
      </span>
    </>
  );
}

export function WorkflowWalkthrough() {
  return (
    <section
      id="enquiry-processing-walkthrough"
      className="enquiry-walkthrough site-full-bleed"
      aria-labelledby="enquiry-walkthrough-title"
    >
      <div className="site-content">
        <WorkflowFilmPlayer
          scenes={{
            enquiry: (
              <>
                <IntakeScenes />
                <AvailabilityScenes />
                <SendScene />
                <FilmCues />
              </>
            ),
            business: (
              <>
                <DocumentIntakeScenes />
                <DocumentReceiptScenes />
                <DocumentReviewScenes />
                <FilmCues document />
              </>
            ),
            shopping: <ShoppingScenes />,
          }}
        />
      </div>
    </section>
  );
}
