const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../app');
const { memoryStore } = require('../store');

test('authentication, registration, comments and uploads follow the API contract', async () => {
  const server = createApp(memoryStore()).listen(0);
  const base = 'http://127.0.0.1:' + server.address().port;
  let cookie = '';
  async function request(path, options = {}) {
    const response = await fetch(base + path, {
      ...options,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...options.headers }
    });
    return { response, data: await response.json() };
  }
  const jsonPost = (path, body) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  try {
    assert.equal((await request('/api/user/list')).response.status, 401);
    assert.equal((await request('/api/photosOfUser/111111111111111111111111')).response.status, 401);
    assert.equal((await jsonPost('/user', { login_name: 'newuser' })).response.status, 400);
    const registration = await jsonPost('/user', {
      login_name: 'newuser', password: 'secret123', first_name: 'New', last_name: 'User'
    });
    assert.equal(registration.response.status, 200);
    assert.equal(registration.data.login_name, 'newuser');
    assert.equal(registration.data.password, undefined);
    assert.equal((await jsonPost('/user', {
      login_name: 'newuser', password: 'secret123', first_name: 'New', last_name: 'User'
    })).response.status, 400);
    assert.equal((await jsonPost('/admin/login', { login_name: 'newuser', password: 'wrong' })).response.status, 400);
    const login = await jsonPost('/admin/login', { login_name: 'newuser', password: 'secret123' });
    assert.equal(login.response.status, 200);
    cookie = login.response.headers.get('set-cookie').split(';')[0];
    assert.equal((await request('/api/admin/me')).data.login_name, 'newuser');
    assert.equal((await jsonPost('/commentsOfPhoto/aaaaaaaaaaaaaaaaaaaaaaaa', { comment: '   ' })).response.status, 400);
    assert.equal((await jsonPost('/commentsOfPhoto/aaaaaaaaaaaaaaaaaaaaaaaa', { comment: 'Great photo!' })).response.status, 200);
    const photos = await request('/photosOfUser/111111111111111111111111');
    assert.equal(photos.data[0].comments[0].comment, 'Great photo!');
    assert.equal(photos.data[0].comments[0].user.login_name, 'newuser');
    assert.equal((await request('/photos/new', { method: 'POST' })).response.status, 400);
    const form = new FormData();
    form.set('photo', new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082', 'hex')], { type: 'image/png' }), 'tiny.png');
    assert.equal((await request('/photos/new', { method: 'POST', body: form })).response.status, 200);
    assert.equal((await request('/photosOfUser/' + registration.data._id)).data.length, 1);
    assert.equal((await request('/admin/logout', { method: 'POST' })).response.status, 200);
    assert.equal((await request('/user/list')).response.status, 401);
    assert.equal((await request('/admin/logout', { method: 'POST' })).response.status, 400);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

