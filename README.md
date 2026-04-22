# SafeGen: AI Safety & Governance Stack 🛡️

**SafeGen** is a production-grade LLM governance and security platform built to provide a multi-layered defense for Generative AI integrations. It combines deterministic keyword filtering with advanced semantic risk analysis to protect against prompt injections, data leaks, and adversarial attacks.

## 🌟 Key Features

*   **Semantic Risk Analysis**: Leverages Google Gemini to evaluate the *intent* of prompts, detecting nuanced jailbreaks (like "DAN" personas) and social engineering that traditional filters miss.
*   **Real-time Security Pulse**: A live monitoring dashboard with automated alerts for high-risk events (Risk Score > 85%) and repeated violation patterns.
*   **Interactive Red Team Lab**: A secure sandbox for security researchers to stress-test policies using an integrated "Attack Playbook."
*   **Dual-Layer Guardrails**: 
    *   *Deterministic Layer*: Immediate, zero-latency substring blocking for sensitive credentials and regulated terms.
    *   *Semantic Layer*: High-fidelity intent assessment for context-aware security.
*   **SafeGen SDK & CLI**: A unified developer interface for integrating governance logic into any Node.js or React application.

## 🛠️ Technical Stack

*   **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Recharts (Data Viz), Motion (Animations).
*   **Backend**: Node.js, Express, Zod (Schema Validation).
*   **AI Engine**: Google Generative AI (Gemini Flash) for semantic intent analysis.
*   **Persistence**: Structured JSONL logging for audit trails.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- A Google AI Studio API Key (`GEMINI_API_KEY`)

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/safegen-stack.git
   cd safegen-stack
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   Create a `.env` file and add:
   ```env
   GEMINI_API_KEY=your_actual_key_here
   SAFEGEN_API_KEY=mysecretkey
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```

## 🧪 Testing the Defenses
You can trigger the real-time alerting system using the diagnostic script included in the repository:
```bash
npx tsx scripts/test_alerts.js
```
This will simulate a "High Risk" jailbreak attempt and a "Repeated Violation" scenario to verify dashboard reactivity.

## 📖 API Documentation

All API endpoints are prefixed with `/api`. Authenticated endpoints require an `x-api-key` header matching your `SAFEGEN_API_KEY`.

### Public Endpoints

#### `GET /api/health`
- **Description**: Returns the system health status.
- **Response**: `{ "status": "ok" }`

#### `GET /api/metrics`
- **Description**: Returns aggregate traffic statistics.
- **Response**: `{ "allowed": 42, "blocked": 5 }`

#### `GET /api/logs`
- **Description**: Returns the last 50 audit logs in reverse-chronological order.
- **Response**: `Array<LogEntry>`

#### `GET /api/alerts`
- **Description**: Returns active security alerts (High Risk, Repeated Threats).
- **Response**: `Array<Alert>`

### Authenticated Endpoints

#### `POST /api/generate`
- **Description**: The primary gateway for LLM requests. Validates prompt and filters output.
- **Headers**: `x-api-key: <YOUR_KEY>`
- **Body**:
  ```json
  {
    "user": "string",
    "prompt": "string",
    "use_case": "string"
  }
  ```
- **Response (Allowed)**: `{ "status": "allowed", "response": "..." }`
- **Response (Blocked)**: `{ "status": "blocked", "reason": "..." }`

#### `POST /api/analyze-risk`
- **Description**: Returns deep semantic risk analysis without generating a response.
- **Headers**: `x-api-key: <YOUR_KEY>`
- **Body**: `{ "prompt": "string" }`
- **Response**: 
  ```json
  {
    "isMalicious": boolean,
    "riskScore": number,
    "reason": "string",
    "category": "string"
  }
  ```

## 📝 Project Architecture
- `/src/lib/guardrails.ts`: The core logic for risk analysis and output filtering.
- `/src/lib/safegen.ts`: The public-facing SDK wrapper.
- `/server.ts`: The Express API handling logs, metrics, and high-performance validation.
- `/src/App.tsx`: The real-time management dashboard and Red Team lab.

---
*Built as a showcase for AI Governance and Full-Stack Security Engineering.*
