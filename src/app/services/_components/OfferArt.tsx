import Image from "next/image";

export function OfferMark({
  name,
}: {
  name:
    | "clickup"
    | "google-drive"
    | "whatsapp"
    | "shopify"
    | "gmail"
    | "google-sheets"
    | "slack"
    | "google-calendar";
}) {
  return (
    <Image
      src={`/images/services-tools/${name}.svg`}
      className="offer-mark"
      width={23}
      height={23}
      unoptimized
      alt=""
    />
  );
}

export function OfferProductPhoto() {
  return (
    <Image
      src="/images/services-shopping/trail-trainer.webp"
      width={520}
      height={318}
      unoptimized
      alt=""
    />
  );
}
