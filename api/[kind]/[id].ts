import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { linkPreviewResponse } from '../../src/lib/server/link-preview.ts';

let shell: Promise<string> | undefined;

export default {
  async fetch(request: Request) {
    shell ??= readFile(join(process.cwd(), 'build/index.html'), 'utf8').catch(error => {
      shell = undefined;
      throw error;
    });
    return linkPreviewResponse(request, await shell);
  }
};
