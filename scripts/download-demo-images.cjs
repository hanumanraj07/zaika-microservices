const fs = require('node:fs/promises');
const path = require('node:path');
const photos = ['photo-1589302168068-964664d93dc0','photo-1579751626657-72bc17010498','photo-1568901346375-23c9450c58cd','photo-1546833999-b9f581a1996d','photo-1585937421612-70a008356fbe','photo-1626700051175-6818013e1d4f','photo-1589301760014-d929f3979dbc','photo-1551024506-0bccd828d307','photo-1546069901-ba9599a7e63c'];
async function run() {
  const directory = path.resolve(__dirname, '../apps/web/public/images');
  await fs.mkdir(directory, { recursive: true });
  await Promise.all(photos.map(async id => {
    const response = await fetch(`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`, { signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error(`Image unavailable: ${id}`);
    await fs.writeFile(path.join(directory, id + '.jpg'), Buffer.from(await response.arrayBuffer()));
  }));
  console.log(`Saved ${photos.length} demonstration images`);
}
run().catch(err => { console.error(err.message); process.exitCode = 1; });
