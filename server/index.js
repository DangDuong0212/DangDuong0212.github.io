require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const { createStore } = require('./store');
const { createApp } = require('./app');

createStore().then(store => {
  const port = Number(process.env.PORT || 8081);
  createApp(store).listen(port, '0.0.0.0', () => {
    console.log(`PhotoShare API running on port ${port} (${process.env.MONGODB_URI ? 'MongoDB' : 'demo data'})`);
  });
}).catch(error => {
  console.error('Could not start PhotoShare:', error);
  process.exitCode = 1;
});

