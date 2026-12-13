import { library } from "@/lib/library";
import { PREAMBLE, PROMPT_EXAMPLES, RULES } from "@/lib/prompt-options";
export const buildPromptForTest = () => library.prompt({ preamble: PREAMBLE, additionalRules: RULES, examples: PROMPT_EXAMPLES });
