require('dotenv').config({ path: require('node:path').join(__dirname, '.env') });
const dbConnect = require('./db/dbConnect');
const service = require('./services');
const { createApp } = require('./app');

async function start() {
  if (process.env.DB_URL) await dbConnect();
  const port = Number(process.env.PORT || 8081);
  createApp(service).listen(port, '0.0.0.0', () => {
    console.log(
      `PhotoShare server on port ${port} (${process.env.DB_URL ? 'MongoDB' : 'Lab 2 demo data'})`,
    );
  });
}
if (require.main === module)
  start().catch((err) => {
    console.error('Cannot start server:', err);
    process.exitCode = 1;
  });
module.exports = { start };
