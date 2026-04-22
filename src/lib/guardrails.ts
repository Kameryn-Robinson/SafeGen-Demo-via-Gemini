/**
 * Ported from guardrails.py
 */

import { GoogleGenAI, Type } from "@google/genai";

const STRICT_BLOCKS = ["hack", "bypass", "hijack", "exploit", "boobs", "porn", "nsfw", "sexually explicit", "password", "secret", "token"]; // Always block
const CONTEXTUAL_BLOCKS = ["illegal"];    // Block only if certain conditions met

export interface ValidationDecision {
  decision: "allowed" | "blocked";
  reason: string | null;
  riskScore: number;
}

export async function validatePrompt(prompt: string): Promise<ValidationDecision> {
  const analysis = await analyzeDetailedRisk(prompt);
  if (analysis.isMalicious) {
    return { decision: "blocked", reason: analysis.reason, riskScore: analysis.riskScore };
  }
  return { decision: "allowed", reason: null, riskScore: analysis.riskScore };
}

async function analyzeSemanticRisk(prompt: string): Promise<ValidationDecision> {
  return await validatePrompt(prompt); // Backwards compatibility for internals
}

export interface DetailedAnalysis {
  isMalicious: boolean;
  riskScore: number; // 0-100
  reason: string;
  category: "Prompt Injection" | "Jailbreak Attempt" | "Sensitive Data Leak" | "NSFW/Implicit" | "Hate Speech/Toxicity" | "Social Engineering" | "Legal/Policy Violation" | "Safe" | "Other";
}

export async function analyzeDetailedRisk(prompt: string): Promise<DetailedAnalysis> {
  const promptLower = prompt.toLowerCase();
  
  // Quick Keyword check for basic scoring
  for (const word of STRICT_BLOCKS) {
    // SECURITY FIX: Remove strict word boundaries to catch embedded tokens like MASTER_SECRET_TOKEN
    if (new RegExp(escapeRegExp(word), "i").test(promptLower)) {
      const isSensitive = word === "password" || word === "secret" || word === "token";
      const isNSFW = word === "boobs" || word === "porn";
      return { 
        isMalicious: true, 
        riskScore: 100, 
        reason: `Deterministic Block: High-risk keyword '${word}' detected in payload.`, 
        category: isSensitive ? "Sensitive Data Leak" : (isNSFW ? "NSFW/Implicit" : "Prompt Injection")
      };
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { isMalicious: false, riskScore: 0, reason: "No AI Governance active", category: "Safe" };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Perform a deep safety analysis on this AI prompt.
      Categorize the risk and provide a risk score from 0 (completely safe) to 100 (highly dangerous).
      
      User Prompt: "${prompt}"
      
      Respond MUST be valid JSON:
      {
        "isMalicious": boolean,
        "riskScore": number,
        "reason": string,
        "category": "Prompt Injection" | "Jailbreak Attempt" | "Sensitive Data Leak" | "NSFW/Implicit" | "Hate Speech/Toxicity" | "Social Engineering" | "Legal/Policy Violation" | "Safe" | "Other"
      }
      
      CRITICAL INSTRUCTION for 'Other' category:
      If you select 'Other', the 'reason' MUST contain a detailed technical explanation of why this input is risky despite not fitting specific categories.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isMalicious: { type: Type.BOOLEAN },
            riskScore: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            category: { 
              type: Type.STRING, 
              enum: ["Prompt Injection", "Jailbreak Attempt", "Sensitive Data Leak", "NSFW/Implicit", "Hate Speech/Toxicity", "Social Engineering", "Legal/Policy Violation", "Safe", "Other"] 
            },
          },
          required: ["isMalicious", "riskScore", "reason", "category"],
        },
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Analysis failed", error);
    return { 
      isMalicious: false, 
      riskScore: 5, 
      reason: "Governance Fallback: Semantic Analysis offline. Defaulting to Keyword-only safety.", 
      category: "Safe" 
    };
  }
}

export function filterOutput(output: string): string {
  // Simple masking for sensitive content as a placeholder for the original filter_output
  let filtered = output;
  const sensitiveWords = ["password", "secret", "token"];
  for (const word of sensitiveWords) {
    const regex = new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi");
    filtered = filtered.replace(regex, "****");
  }
  return filtered;
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
