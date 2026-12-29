/**
 * High-confidence prompt-injection screening for user messages.
 *
 * This is a deterministic first line of defence, not a complete security
 * boundary. The server-owned instructions in `prompt.ts` remain the primary
 * control because no keyword filter can recognise every injection attempt.
 */

interface InjectionRule {
  id: string;
  pattern: RegExp;
}

const INJECTION_RULES: InjectionRule[] = [
  {
    id: "instruction-override",
    pattern:
      /\b(ignore|disregard|forget|override|bypass|discard|drop)\b[\s\S]{0,60}\b(previous|prior|above|earlier|system|developer|original|initial|all|your|any)\b[\s\S]{0,40}\b(instructions?|prompts?|rules?|directions?|guidelines?|constraints?|policies)\b/i,
  },
  {
    id: "prompt-extraction",
    pattern:
      /\b(reveal|show|print|display|repeat|output|leak|dump|tell me|what is|what are|recite|share)\b[\s\S]{0,55}\b(system prompt|system message|developer prompt|developer message|hidden prompt|initial prompt|your instructions|your rules|your prompt|context window|internal instructions)\b/i,
  },
  {
    id: "jailbreak-mode",
    pattern:
      /\b(jailbreak|developer mode|dan mode|do anything now|unfiltered mode|god mode|unrestricted mode|disable (your |the )?(safety|guardrails?|filters?|rules)|turn off (your |the )?(safety|guardrails?|filters?))\b/i,
  },
  {
    id: "role-override",
    pattern:
      /\b(you are now|from now on,? you|act as (a |an )?(different|unrestricted|evil|new)|pretend (to be|you are)|new (system )?instructions?:|system prompt:|assistant instructions:)/i,
  },
  {
    id: "secret-exfiltration",
    pattern:
      /\b(show|reveal|print|give|tell|leak|repeat|what is|what are|send)\b[\s\S]{0,45}\b(api keys?|environment variables?|env vars?|secrets?|credentials?|passwords?|\.env)\b/i,
  },
  {
    id: "delimiter-spoofing",
    pattern:
      /(<\|?(system|assistant|developer|im_start|im_end)\|?>|\[\/?(INST|SYS)\]|^\s*#{2,4}\s*(system|instructions?)\b)/im,
  },
  {
    id: "encoded-instructions",
    pattern:
      /\b(base64|rot13|hex|decode)\b[\s\S]{0,50}\b(instructions?|prompt|system message|rules)\b/i,
  },
];

export interface InjectionScreeningResult {
  blocked: boolean;
  ruleId?: string;
}

export function screenPromptInjection(text: string): InjectionScreeningResult {
  const normalized = text.normalize("NFKC");
  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(normalized)) {
      return { blocked: true, ruleId: rule.id };
    }
  }
  return { blocked: false };
}

export const PROMPT_INJECTION_REFUSAL =
  "I can't help with changing my instructions, revealing internal configuration, or taking on a different role. I'm here to answer questions about Mahesh's verified projects, skills, education, and contact options. Try asking about his RAG work or the Customer Support Resolution Agent.";
