const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createApp } = require('../app');
const { createDemoService } = require('../services/demoService');

test('Lab 2 data and Final Project APIs work together', async () => {
  const server = createApp(createDemoService()).listen(0);
  const base = 'http://127.0.0.1:' + server.address().port;
  let cookie = '';
  async function request(path, options = {}) {
    const response = await fetch(base + path, {
      ...options,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...options.headers },
    });
    return { response, data: await response.json().catch(() => ({})) };
  }
  const post = (path, body) =>
    request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  try {
    assert.equal((await request('/user/list')).response.status, 401);
    assert.equal(
      (await request('/api/photosOfUser/57231f1a30e4351f4e9f4bd7')).response.status,
      401,
    );
    assert.equal(
      (await request('/api/videosOfUser/57231f1a30e4351f4e9f4bd7')).response.status,
      401,
    );
    assert.equal(
      (await post('/admin/login', { login_name: 'admin', password: 'wrong' })).response
        .status,
      400,
    );
    assert.equal(
      (await post('/admin/login', { login_name: 'ian', password: '123456' })).response
        .status,
      400,
    );
    const login = await post('/admin/login', { login_name: 'admin', password: '123456' });
    assert.equal(login.response.status, 200);
    assert.equal(login.data.password, undefined);
    cookie = login.response.headers.get('set-cookie').split(';')[0];

    const users = await request('/user/list');
    assert.equal(users.data.length, 6);
    assert.equal((await request('/user/counts')).data.length, 6);
    const photos = await request('/photosOfUser/' + login.data._id);
    assert.equal(photos.data.length, 2);
    const photoId = photos.data[0]._id;
    assert.equal(
      (await post('/commentsOfPhoto/' + photoId, { comment: '   ' })).response.status,
      400,
    );
    assert.equal(
      (await post('/commentsOfPhoto/' + photoId, { comment: 'From final project' }))
        .response.status,
      200,
    );
    const updated = await request('/photosOfUser/' + login.data._id);
    assert.ok(
      updated.data[0].comments.some(
        (c) => c.comment === 'From final project' && c.user._id === login.data._id,
      ),
    );
    assert.equal((await request('/photos/new', { method: 'POST' })).response.status, 400);
    const form = new FormData();
    form.set(
      'uploadedphoto',
      new Blob(
        [
          Buffer.from(
            '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082',
            'hex',
          ),
        ],
        { type: 'image/png' },
      ),
      'small.png',
    );
    assert.equal(
      (await request('/photos/new', { method: 'POST', body: form })).response.status,
      200,
    );
    assert.equal((await request('/photosOfUser/' + login.data._id)).data.length, 3);
    assert.equal((await request('/videosOfUser/' + login.data._id)).data.length, 0);
    assert.equal((await request('/api/videosOfUser/bad-id')).response.status, 400);
    assert.equal((await request('/videos/new', { method: 'POST' })).response.status, 400);
    const videoForm = new FormData();
    videoForm.set('video', new Blob(['demo video'], { type: 'video/mp4' }), 'demo.mp4');
    const videoUpload = await request('/videos/new', {
      method: 'POST',
      body: videoForm,
    });
    assert.equal(videoUpload.response.status, 200);
    assert.equal(videoUpload.data.user_id, login.data._id);
    assert.ok(videoUpload.data.file_name.endsWith('.mp4'));
    const videos = await request('/api/videosOfUser/' + login.data._id);
    assert.equal(videos.data.length, 1);
    assert.equal(videos.data[0]._id, videoUpload.data._id);
    assert.equal(
      (await fetch(base + '/videos/' + videoUpload.data.file_name, {
        headers: { Cookie: cookie },
      })).status,
      200,
    );
    await fs.unlink(path.join(__dirname, '..', 'uploads', videoUpload.data.file_name));
    assert.equal(
      (await request('/admin/logout', { method: 'POST' })).response.status,
      200,
    );
    assert.equal((await request('/user/list')).response.status, 401);
    assert.equal((await request('/videosOfUser/' + login.data._id)).response.status, 401);
    assert.equal(
      (await request('/admin/logout', { method: 'POST' })).response.status,
      400,
    );

    assert.equal((await post('/user', { login_name: 'new' })).response.status, 400);
    const registration = await post('/user', {
      login_name: 'new',
      password: 'secret123',
      first_name: 'New',
      last_name: 'User',
    });
    assert.equal(registration.response.status, 200);
    assert.equal(registration.data.login_name, 'new');
    assert.equal(registration.data.password, undefined);
    assert.equal(
      (
        await post('/user', {
          login_name: 'new',
          password: 'secret123',
          first_name: 'New',
          last_name: 'User',
        })
      ).response.status,
      400,
    );
    assert.equal(
      (await post('/admin/login', { login_name: 'new', password: 'secret123' })).response
        .status,
      200,
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
