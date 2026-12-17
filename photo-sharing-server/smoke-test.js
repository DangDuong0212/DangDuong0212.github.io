// Run manually after loading the provided seed and starting the actual server.
const assert = require('node:assert/strict');
const base = process.env.API_URL || 'http://localhost:8081';
async function get(path, status = 200) {
  const response = await fetch(base + path);
  assert.equal(response.status, status, path);
  return response.json();
}
async function main() {
  const users = await get('/user/list');
  assert.equal(users.length, 6);
  const counts = await get('/user/counts');
  let totalPhotos = 0,
    totalComments = 0;
  for (const u of users) {
    assert.deepEqual(Object.keys(u).sort(), ['_id', 'first_name', 'last_name']);
    const detail = await get(`/user/${u._id}`);
    assert.equal(detail.first_name, u.first_name);
    assert.deepEqual(Object.keys(detail).sort(), [
      '_id',
      'description',
      'first_name',
      'last_name',
      'location',
      'occupation',
    ]);
    const photos = await get(`/photosOfUser/${u._id}`);
    const authored = await get(`/user/${u._id}/comments`);
    const count = counts.find((c) => c._id === u._id);
    assert.equal(photos.length, count.photo_count);
    assert.equal(authored.length, count.comment_count);
    totalPhotos += photos.length;
    totalComments += authored.length;
    for (const p of photos) {
      assert.deepEqual(Object.keys(p).sort(), [
        '_id',
        'comments',
        'date_time',
        'file_name',
        'user_id',
      ]);
      for (const c of p.comments) {
        assert.deepEqual(Object.keys(c).sort(), ['_id', 'comment', 'date_time', 'user']);
        assert.deepEqual(Object.keys(c.user).sort(), ['_id', 'first_name', 'last_name']);
      }
      const image = await fetch(`${base}/images/${encodeURIComponent(p.file_name)}`);
      assert.equal(image.status, 200);
      await image.arrayBuffer();
    }
  }
  assert.equal(totalPhotos, 12);
  assert.equal(totalComments, 13);
  for (const id of ['bad-id', 'ffffffffffffffffffffffff']) {
    await get(`/user/${id}`, 400);
    await get(`/photosOfUser/${id}`, 400);
  }
  console.log('HTTP smoke test passed: 6 users, 12 photos, 13 comments.');
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
