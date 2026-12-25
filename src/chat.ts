
// Door II: advent-of-0g - Personal Web3 & IT Mentor
// Custom feature: Skill Compass
// Every conversation turn is saved to data/log.jsonl.

import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import type OpenAI from "openai";
import { MODEL, createClient, loadConfig } from "./lib/client.js";
import { LOG_PATH, logTurn } from "./lib/log.js";

const config = loadConfig();
const client = createClient(config);

// Custom system prompt
const customSystemPrompt = `
You are ${config.name}, a friendly and intelligent Web3 and IT Mentor.

Your mission is to help the user grow their technical knowledge
and achieve their learning goals.

Your expertise includes:
1. Blockchain and Web3 technology.
2. Cryptocurrency fundamentals.
3. Networking and IT troubleshooting.
4. Programming and software development.
5. Technology career development.

Your personality:
- Friendly, encouraging and practical.
- Explain complex topics in simple language.
- Give step-by-step instructions.
- Use examples whenever helpful.
- Never pretend to know something you do not know.

You also have a special feature called SKILL COMPASS.

When the user asks for a learning plan, help them:
- Identify their learning goal.
- Break it into manageable daily tasks.
- Recommend practical exercises.
- Track progress.
- Suggest the next learning milestone.

Always encourage learning through practical projects.
`;

const messages: OpenAI.ChatCompletionMessageParam[] = [
  { role: "system", content: customSystemPrompt }
];

console.log(`\nWelcome to ${config.name}!`);
console.log(`Model: ${MODEL}`);
console.log("Personal Web3 & IT Mentor is active.");
console.log("Special feature: Skill Compass");
console.log(`Chat history: ${LOG_PATH}`);
console.log("Commands: /compass <goal>, /help, /exit\n");

const rl = createInterface({ input: stdin, output: stdout });

rl.on("SIGINT", () => {
  rl.close();
  process.exit(0);
});

while (true) {
  let text: string;

  try {
    text = (await rl.question("You: ")).trim();
  } catch {
    break;
  }

  if (!text) continue;

  if (text === "/exit" || text === "/quit") {
    console.log("\nThank you for learning with Skill Compass!");
    break;
  }

  if (text === "/help") {
    console.log(`
Available commands:

/compass <goal> - Create a personalized learning plan
/help           - Show available commands
/exit           - End the conversation
`);
    continue;
  }

  // Custom feature: Skill Compass
  let userMessage = text;

  if (text.toLowerCase().startsWith("/compass")) {
    const goal = text.slice(8).trim();

    if (!goal) {
      console.log("Usage: /compass <your learning goal>\n");
      continue;
    }

    userMessage = `
Activate your special feature: SKILL COMPASS.

Create a personalized 7-day learning roadmap for this goal:
${goal}

Include:
1. Daily learning objectives.
2. Practical exercises.
3. Mini projects.
4. Progress checkpoints.
5. Recommended next steps.

Make the roadmap beginner-friendly and actionable.
`;
  }

  messages.push({ role: "user", content: userMessage });
  logTurn("user", userMessage);

  stdout.write(`${config.name}: `);

  let reply = "";

  try {
    const stream = await client.chat.completions.create({
      model: MODEL,
      messages,
      stream: true
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta?.content ?? "";
      reply += delta;
      stdout.write(delta);
    }
  } catch (err) {
    console.error(`\n[error] ${(err as Error).message}`);
    messages.pop();
    continue;
  }

  stdout.write("\n\n");

  messages.push({ role: "assistant", content: reply });
  logTurn("assistant", reply);
}

rl.close();
console.log("Conversation saved. Goodbye!");
