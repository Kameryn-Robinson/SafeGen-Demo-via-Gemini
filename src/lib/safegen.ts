/**
 * SafeGen SDK - Internal Library
 * Provides a clean interface to the SafeGen Governance API
 */

export interface SafeGenConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface GenerateOptions {
  type: "safe-content" | "standard";
  input: string;
  user?: string;
}

export interface GenerateResult {
  status: "allowed" | "blocked" | "error";
  response?: string;
  reason?: string;
}

export class SafeGen {
  private apiKey: string;
  private baseUrl: string;

  constructor(config: SafeGenConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || (typeof window !== "undefined" ? window.location.origin : "http://localhost:3000");
  }

  async generate(options: GenerateOptions): Promise<GenerateResult> {
    try {
      const payload = {
        user: options.user || "sdk_user",
        prompt: options.input,
        use_case: options.type,
      };

      const response = await fetch(`${this.baseUrl}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        return { status: "error", reason: errorData.detail || "API Request Failed" };
      }

      return await response.json();
    } catch (error) {
      console.error("SafeGen SDK Error:", error);
      return { status: "error", reason: "Connection failed" };
    }
  }

  async analyzeRisk(prompt: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/api/analyze-risk`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
        },
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) {
        throw new Error("Analysis failed");
      }

      return await response.json();
    } catch (error) {
      console.error("SafeGen SDK Analysis Error:", error);
      throw error;
    }
  }
}
