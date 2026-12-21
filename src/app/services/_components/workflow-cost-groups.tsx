import {
  ArrowRightLeft,
  CalendarCheck,
  CalendarX,
  Check,
  Frown,
  Hourglass,
  Meh,
  Minus,
  ShoppingBag,
  Smile,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";

function SaleBag({ lost }: { lost?: boolean }) {
  const Mark = lost ? X : Check;

  return (
    <span className="workflow-cost-bag">
      <ShoppingBag />
      <span className="workflow-cost-bag-mark">
        <Mark />
      </span>
    </span>
  );
}

export const workflowCostGroups = [
  {
    name: "Enquiries",
    costs: [
      {
        title: "Delay",
        detail: "24 hours later · No reply",
        illustration: "clock",
        before: null,
        after: (
          <span className="workflow-cost-clock">
            <span />
            <span />
          </span>
        ),
      },
      {
        title: "Customer satisfaction",
        detail: "Dissatisfied",
        illustration: "mood",
        before: <Meh />,
        after: <Frown />,
      },
      {
        title: "Lower conversion",
        detail: null,
        illustration: "conversion",
        before: <Minus />,
        after: <TrendingDown />,
      },
    ],
  },
  {
    name: "Operations",
    costs: [
      {
        title: "Slower handoffs",
        detail: null,
        illustration: "handoff",
        before: <ArrowRightLeft />,
        after: <Hourglass />,
      },
      {
        title: "Costly rework",
        detail: null,
        illustration: "rework",
        before: <Wallet />,
        after: <TrendingDown />,
      },
      {
        title: "Scheduling conflicts",
        detail: null,
        illustration: "scheduling",
        before: <CalendarCheck />,
        after: <CalendarX />,
      },
    ],
  },
  {
    name: "Shopping",
    costs: [
      {
        title: "Poor shopping experience",
        detail: null,
        illustration: "experience",
        before: <Smile />,
        after: <Frown />,
      },
      {
        title: "Fewer sales",
        detail: null,
        illustration: "sales",
        before: <SaleBag />,
        after: <SaleBag lost />,
      },
      {
        title: "Lower revenue",
        detail: null,
        illustration: "revenue",
        before: <TrendingUp />,
        after: <TrendingDown />,
      },
    ],
  },
] as const;
