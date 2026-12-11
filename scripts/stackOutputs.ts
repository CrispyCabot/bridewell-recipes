import { execFileSync } from 'node:child_process';

export function stackOutputs(stack = process.env.STACK_NAME ?? 'BridewellRecipes'): Record<string, string> {
  try {
    const raw = execFileSync(
      'aws',
      ['cloudformation', 'describe-stacks', '--stack-name', stack, '--query', 'Stacks[0].Outputs', '--output', 'json'],
      { encoding: 'utf8' },
    );
    return Object.fromEntries((JSON.parse(raw) as { OutputKey: string; OutputValue: string }[]).map((o) => [o.OutputKey, o.OutputValue]));
  } catch {
    console.error('Could not read the stack outputs. Run `aws login`, then retry.');
    process.exit(1);
  }
}

// Points the API code at the live site, so links it prints open the real site.
export function useLiveStack(): void {
  const o = stackOutputs();
  Object.assign(process.env, {
    TABLE_NAME: o.TableName,
    PHOTOS_BUCKET: o.PhotosBucketName,
    WEB_ORIGIN: o.WebUrl,
    API_ORIGIN: o.ApiUrl,
  });
}
