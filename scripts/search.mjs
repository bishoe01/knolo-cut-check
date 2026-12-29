import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function openMount(root, release, work) {
  const pin = JSON.parse(await readFile(join(release, 'pin.json'), 'utf8'));
  const config = join(work, 'mount.json');
  await writeFile(config, JSON.stringify({
    agentId: 'box', auditDir: join(work, 'audit'),
    mounts: [{
      id: 'cuts', path: join(release, 'files.v5'), ...pin, agents: ['box'],
      principal: 'box:reader', policyPath: join(release, 'policy.json'),
    }],
  }));
  const client = new Client({ name: 'cut-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(root, 'node_modules/@knolo/mcp/bin/knolo-mcp.mjs'), '--config', config],
    cwd: work, env: { HOME: work, USERPROFILE: work },
  });
  try {
    await client.connect(transport);
  } catch (error) {
    await client.close();
    throw error;
  }
  return {
    config,
    close: () => client.close(),
    async search(query) {
      const result = await client.callTool({
        name: 'knolo_search', arguments: { query, imageIds: ['cuts'] },
      });
      if (result.isError) throw new Error(JSON.stringify(result.content));
      return result.structuredContent;
    },
  };
}
