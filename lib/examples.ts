/**
 * Hand-written OpenUI Lang programs. They teach the model (few-shot), power
 * demo mode when no API key is set, and are parsed in the test suite.
 */
export interface Example {
  id: string;
  prompt: string;
  keywords: string[];
  program: string;
}

export const EXAMPLES: Example[] = [
  {
    id: "afford-laptop",
    prompt: "Can I afford a ₦1.2m laptop? I take home ₦450k, spend about ₦320k a month and have ₦600k saved.",
    keywords: ["afford", "laptop", "buy", "can i"],
    program: `root = Screen("Can you afford the laptop?", "NGN", [check, tip], ["Save for it instead?", "What if I pay over 6 months?", "How big should my emergency fund be?"])
check = AffordabilityCheck("laptop", 1200000, 450000, 320000, 600000)
tip = Note("Paying cash would wipe out your savings. Drag the price or switch to instalments to see what changes.", "Why it's tight")`,
  },
  {
    id: "save-japan",
    prompt: "I want to save $6,000 for a trip to Japan in 14 months. I have $1,200 so far.",
    keywords: ["save", "saving", "goal", "trip", "by", "target"],
    program: `root = Screen("Your Japan trip fund", "USD", [goal, note], ["Where should I keep this money?", "What if I leave 3 months later?"])
goal = SavingsGoal("Japan trip", 6000, 1200, 14, 4)
note = Note("I assumed 4% a year in a high-yield savings account. Set it to 0 if your money sits in a current account.")`,
  },
  {
    id: "loans-car",
    prompt: "Compare: bank loan $15,000 at 11.5% over 48 months with $300 fee, vs dealer finance $15,000 at 7.9% for 60 months with $950 fees.",
    keywords: ["loan", "finance", "compare", "interest", "mortgage", "credit"],
    program: `root = Screen("Bank loan or dealer finance?", "USD", [cmp, checks], ["What if I pay a bigger deposit?", "Can I pay it off early?"])
cmp = LoanCompare([bank, dealer])
bank = LoanOffer("Bank loan", 15000, 11.5, 48, 300)
dealer = LoanOffer("Dealer finance", 15000, 7.9, 60, 950)
checks = Checklist("Before you sign", ["Ask for the APR including all fees", "Check the early repayment penalty", "Confirm whether insurance is bundled in", "Get the final offer in writing"])`,
  },
  {
    id: "split-dinner",
    prompt: "Split dinner: jollof ₦9,000 and suya ₦6,000 shared by all, Tobi had chapman ₦2,500, Ada and Kemi shared wine ₦12,000. 10% service.",
    keywords: ["split", "bill", "dinner", "owe", "share", "restaurant"],
    program: `root = Screen("Splitting tonight's dinner", "NGN", [split], ["Who should pay the waiter?", "Split it evenly instead"])
split = BillSplit(["Ada", "Kemi", "Tobi"], [b1, b2, b3, b4], 10, 0)
b1 = BillItem("Jollof rice", 9000)
b2 = BillItem("Suya platter", 6000)
b3 = BillItem("Chapman", 2500, ["Tobi"])
b4 = BillItem("Bottle of wine", 12000, ["Ada", "Kemi"])`,
  },
  {
    id: "budget",
    prompt: "Help me budget £2,800 take-home: rent £1,100, bills £220, food £350, transport £140, I want to save and have some fun money.",
    keywords: ["budget", "salary", "income", "plan my month", "allocate", "50/30/20"],
    program: `root = Screen("A budget for £2,800 a month", "GBP", [plan, note], ["How do I stick to this?", "Where should the savings go?"])
plan = BudgetPlanner(2800, [rent, bills, food, transport, fun, save])
rent = Bucket("Rent", 1100, "needs")
bills = Bucket("Bills", 220, "needs")
food = Bucket("Food", 350, "needs")
transport = Bucket("Transport", 140, "needs")
fun = Bucket("Going out & fun", 400, "wants")
save = Bucket("Savings", 590, "savings")
note = Note("Needs come to 65% of your pay, above the usual 50% guide because of rent. Saving 21% is strong; drag any line and the totals update.")`,
  },
  {
    id: "debts",
    prompt: "I have a credit card $3,200 at 24% (min $90), a store card $900 at 29% (min $35) and a car loan $7,500 at 8% (min $210). I can put $600 a month to debt.",
    keywords: ["debt", "credit card", "pay off", "payoff", "owe", "snowball", "avalanche"],
    program: `root = Screen("Your plan to be debt-free", "USD", [plan, note], ["Should I consolidate these?", "What if I add $100 a month?"])
plan = DebtPayoff([cc, store, car], 600, "avalanche")
cc = Debt("Credit card", 3200, 24, 90)
store = Debt("Store card", 900, 29, 35)
car = Debt("Car loan", 7500, 8, 210)
note = Note("Pay the minimum on everything, then every spare dollar goes to the top of the list. Switch to smallest-first if quick wins keep you motivated.")`,
  },
  {
    id: "spending",
    prompt: "Where did my money go? 02/11 Uber 4,500; 02/11 Shoprite 38,200; 03/11 Netflix 4,400; 05/11 Chicken Republic 7,800; 06/11 Bolt 3,900; 08/11 IKEDC prepaid 20,000; 09/11 Jumia 52,000; 12/11 Uber 6,100",
    keywords: ["spent", "spending", "where did", "transactions", "statement", "went"],
    program: `root = Screen("Where your money went", "NGN", [sp, stats], ["How can I cut transport?", "Set me a budget from this"])
sp = SpendingBreakdown([t1, t2, t3, t4, t5, t6, t7, t8], "early November")
t1 = Txn("02/11", "Uber", 4500, "Transport")
t2 = Txn("02/11", "Shoprite", 38200, "Groceries")
t3 = Txn("03/11", "Netflix", 4400, "Subscriptions")
t4 = Txn("05/11", "Chicken Republic", 7800, "Eating out")
t5 = Txn("06/11", "Bolt", 3900, "Transport")
t6 = Txn("08/11", "IKEDC prepaid", 20000, "Bills")
t7 = Txn("09/11", "Jumia", 52000, "Shopping")
t8 = Txn("12/11", "Uber", 6100, "Transport")
stats = StatRow([s1, s2])
s1 = Stat("Rides this period", 14500, "money", "3 trips")
s2 = Stat("Shopping share", 38, "percent", "of everything you spent")`,
  },
  {
    id: "transfer",
    prompt: "Best way to send $500 to Lagos? A transfer app quoted me 1,512 NGN per $ with a $6.20 fee, my bank 1,455 with a $25 fee, and a cash-pickup service 1,530 with no fee but a $9 pickup charge.",
    keywords: ["send", "transfer", "remit", "abroad", "exchange", "rate", "home"],
    program: `root = Screen("Sending $500 to Lagos", "USD", [tx], ["How do I avoid hidden FX fees?", "Is it cheaper to send more at once?"])
tx = TransferCompare(500, "USD", "NGN", [q1, q2, q3])
q1 = Quote("Transfer app", 1512, 6.2, "Minutes to hours")
q2 = Quote("My bank", 1455, 25, "1-3 days")
q3 = Quote("Cash pickup", 1530, 9, "Same day")`,
  },
  {
    id: "invest",
    prompt: "If I invest ₹10,000 a month for 15 years, what could I end up with?",
    keywords: ["invest", "grow", "compound", "retire", "pension", "sip", "returns"],
    program: `root = Screen("What ₹10,000 a month could grow to", "INR", [g, note], ["Is 10% a realistic return?", "What if I start with a lump sum?"])
g = GrowthProjection(0, 10000, 10, 15, 5)
note = Note("I assumed 10% a year with 5% inflation. Returns are never guaranteed; drag the rate down to see a cautious case.", "These are assumptions")`,
  },
  {
    id: "runway",
    prompt: "If I lost my job tomorrow, how long would KSh 420,000 last? I spend about KSh 95,000 a month.",
    keywords: ["emergency", "lost my job", "runway", "last", "laid off", "buffer"],
    program: `root = Screen("How long your savings would last", "KES", [rw, steps], ["How do I build this up faster?", "Which costs could I pause?"])
rw = Runway(420000, 95000, 0, 6)
steps = Checklist("If income stops", ["List costs you can pause this week", "Call lenders early about payment breaks", "Keep the fund in an account you can reach in a day", "Update your CV and tell your network"])`,
  },
];

export function pickExample(question: string): Example | null {
  const q = question.toLowerCase();
  let best: Example | null = null;
  let bestScore = 0;
  for (const ex of EXAMPLES) {
    const score = ex.keywords.reduce((s, k) => s + (q.includes(k) ? k.length : 0), 0);
    if (score > bestScore) {
      best = ex;
      bestScore = score;
    }
  }
  return best;
}

export const DEMO_FALLBACK = `root = Screen("Sumwise is in demo mode", "USD", [v, n], ["Can I afford a $1,500 laptop?", "Split a dinner bill", "Compare two car loans"])
v = Verdict("info", "No AI key is set, so Sumwise is replaying sample screens", "Ask one of the questions below, or add an API key to ask anything.")
n = Note("Demo screens are fully interactive: every slider and number recalculates live in your browser.")`;
