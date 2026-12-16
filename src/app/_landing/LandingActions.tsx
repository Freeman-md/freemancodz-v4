import { motion } from "framer-motion";
import Image from "next/image";
import { buttonSpring } from "./motion";

const contact = "mailto:freemanmadudili@gmail.com";

const callsToAction = [
  {
    href: "/work",
    label: "Browse case studies",
    overline: "Explore my",
    title: "Case studies",
    icon: "work",
    width: 186.5,
  },
  {
    href: contact,
    label: "Email Freeman Madudili",
    overline: "Get in touch",
    title: "Email Me",
    icon: "mail",
    width: 181,
  },
];

export function LandingActions() {
  return (
    <div className="flex flex-col items-center gap-3 md:flex-row md:items-center">
      {callsToAction.map(({ href, label, overline, title, icon, width }) => (
        <motion.a
          key={href}
          href={href}
          target={href === contact ? "_blank" : undefined}
          rel={href === contact ? "noopener noreferrer" : undefined}
          aria-label={label}
          className="group inline-flex items-center justify-center gap-3 h-14 px-6 rounded-full cursor-pointer hover:shadow-soft transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-blue/60 bg-black text-white hover:bg-grey-600"
          style={{ width }}
          initial="rest"
          animate="rest"
          whileHover="hover"
          whileTap="tap"
          variants={{
            rest: { y: 0, scale: 1 },
            hover: { y: -2, scale: 1.02 },
            tap: { scale: 0.98 },
          }}
          transition={buttonSpring}
        >
          <Image
            unoptimized
            src={"/images/landing/" + icon + ".svg"}
            alt=""
            aria-hidden="true"
            width="28"
            height="28"
            className="h-7 w-7 shrink-0"
          />
          <span className="text-left">
            <motion.span
              className="block text-body-s leading-none opacity-80"
              variants={{ rest: { y: 0 }, hover: { y: -1 } }}
            >
              {overline}
            </motion.span>
            <motion.span
              className="block text-label-l leading-none mt-1"
              variants={{ rest: { y: 0 }, hover: { y: -2 } }}
            >
              {title}
            </motion.span>
          </span>
        </motion.a>
      ))}
    </div>
  );
}
