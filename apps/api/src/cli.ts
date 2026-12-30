import { parseArgs } from 'node:util';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { serve } from './http.ts';
import { Jobs } from './jobs.ts';
import { mcpServer } from './mcp.ts';

const SITE = 'https://kt-shashi.github.io/khidki';
const HELP = `Search Khidki from your own tools and AI agents. Everything runs on this computer.

  npm run api                       answer at http://localhost:4100
  npm run api -- --port 5000        use another port
  npm run api -- --mcp              talk to an AI agent over MCP
  npm run api -- --site <address>   read another copy of Khidki

See docs/api.md.`;

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      port: { type: 'string', default: '4100' },
      site: { type: 'string', default: SITE },
      mcp: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log(HELP);
    return;
  }
  const jobs = new Jobs(new URL(values.site).href);
  if (values.mcp) {
    // An agent reads everything printed here as part of the conversation, so nothing else may be.
    await mcpServer(jobs).connect(new StdioServerTransport());
    return;
  }
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 1 || port > 65_535)
    throw new Error('--port takes a number up to 65535.');
  // Only this computer can reach 127.0.0.1.
  const server = serve(jobs).listen(port, '127.0.0.1', () => {
    console.log(`Khidki answers at http://localhost:${port}. Try http://localhost:${port}/jobs?role=backend`);
  });
  server.on('error', (error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
