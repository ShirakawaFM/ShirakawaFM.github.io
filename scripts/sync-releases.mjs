// Run with Node 20+ before publishing. No API requests in the visitor's browser.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export async function refresh(html, request = fetch) {
  for (const repo of ['douyin-auto-hd', 'ClassIsland.SleepWatch', 'family-lan-printer']) {
    const response = await request('https://api.github.com/repos/ShirakawaFM/' + repo + '/releases/latest', {
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error(repo + ' HTTP ' + response.status);
    const { tag_name: tag, published_at: date } = await response.json();
    if (typeof tag !== 'string' || !/^v?\d[\w.+-]*$/.test(tag) || !Number.isFinite(Date.parse(date))) {
      throw new Error('Invalid release for ' + repo);
    }
    const marker = 'data-release="' + repo + '"';
    if (!html.includes(marker)) throw new Error('Missing release field for ' + repo);
    html = html.replace(/data-release="[^"]+"(?: datetime="[^"]*")?>[^<]*/g, field => {
      if (!field.startsWith(marker)) return field;
      const stamp = field.includes(' datetime=') ? ' datetime="' + date.slice(0, 10) + '"' : '';
      return marker + stamp + '>' + tag;
    });
  }
  return html;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = new URL('../index.html', import.meta.url);
  const before = await readFile(file, 'utf8');
  const after = await refresh(before);
  if (after !== before) await writeFile(file, after);
}
