import { MapPin } from "lucide-react";
import { orbitProspects, outreachExample } from "./outreach-example";
import { ProspectIdentity } from "./ProspectIllustration";

export function ProspectOrbit() {
  return (
    <div className="outreach-hero-visual site-full-bleed" aria-hidden="true">
      <div className="outreach-hero-orbit" />
      <div className="outreach-orbit-track">
        {orbitProspects.map((prospect, index) => (
          <div
            className="outreach-orbit-item"
            data-desktop-only={index >= outreachExample.prospects.length || undefined}
            key={prospect.portrait}
          >
            <div className="outreach-orbit-card">
              <ProspectIdentity prospect={prospect} />
              <span className="outreach-orbit-location">
                <MapPin size={13} /> {prospect.location}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
