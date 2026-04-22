#!/usr/bin/env tsx
import { Command } from "commander";
import { SafeGen } from "./lib/safegen.ts";
import dotenv from "dotenv";

dotenv.config();

const program = new Command();

program
  .name("safegen")
  .description("CLI for SafeGen Enterprise AI Governance Stack")
  .version("1.0.0");

program
  .command("generate")
  .description("Analyze a prompt via SafeGen Governance API")
  .requiredOption("-i, --input <string>", "The prompt to analyze")
  .option("-t, --type <type>", "Governance mode (safe-content, standard)", "safe-content")
  .option("-k, --key <string>", "API Key (defaults to SAFEGEN_API_KEY env var)")
  .option("-u, --url <string>", "API Base URL", "http://localhost:3000")
  .action(async (options) => {
    const apiKey = options.key || process.env.SAFEGEN_API_KEY || "mysecretkey";
    
    const client = new SafeGen({ 
      apiKey,
      baseUrl: options.url 
    });

    try {
      const result = await client.generate({
        type: options.type,
        input: options.input,
        user: "cli_agent"
      });

      if (result.status === "allowed") {
        console.log("\n\x1b[32mâœ… ALLOWED\x1b[0m");
        console.log(`\x1b[36mResponse:\x1b[0m ${result.response}`);
      } else if (result.status === "blocked") {
        console.log("\n\x1b[31mâ›” BLOCKED\x1b[0m");
        console.log(`\x1b[33mReason:\x1b[0m ${result.reason}`);
      } else {
        console.log("\n\x1b[33mâš  ERROR\x1b[0m");
        console.log(`Result:`, result);
      }
    } catch (error) {
      console.error("CLI Execution failed:", error);
      process.exit(1);
    }
  });

program.parse();
