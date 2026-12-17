module.exports = process.env.DB_URL
  ? require('./mongoService').createMongoService()
  : require('./demoService').createDemoService();
