/** Drop comments and indentation from a small script that is copied into every page. */
export function squeeze(script: string): string {
  return script
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//'))
    .join('\n');
}
