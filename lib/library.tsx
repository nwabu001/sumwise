import { createLibrary } from "@openuidev/react-lang";
import { Checklist, Note, Screen, Stat, StatRow, Verdict } from "@/components/screens/core";
import { AffordabilityCheck, GrowthProjection, Runway, SavingsGoal } from "@/components/screens/plan";
import { BillItem, BillSplit, Bucket, BudgetPlanner, Debt, DebtPayoff, LoanCompare, LoanOffer, Quote, SpendingBreakdown, TransferCompare, Txn } from "@/components/screens/money";

export const library = createLibrary({
  root: "Screen",
  components: [
    Screen,
    Verdict,
    Note,
    StatRow,
    Stat,
    Checklist,
    AffordabilityCheck,
    SavingsGoal,
    GrowthProjection,
    Runway,
    LoanCompare,
    LoanOffer,
    DebtPayoff,
    Debt,
    BillSplit,
    BillItem,
    BudgetPlanner,
    Bucket,
    SpendingBreakdown,
    Txn,
    TransferCompare,
    Quote,
  ],
});
