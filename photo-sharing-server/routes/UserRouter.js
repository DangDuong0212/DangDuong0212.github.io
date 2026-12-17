const express = require('express');
module.exports = function createUserRouter(service) {
  const router = express.Router();
  const handle = (fn) => async (req, res) => res.json(await fn(req.params.id));
  router.get('/list', handle(service.listUsers));
  router.get('/counts', handle(service.userCounts));
  router.get('/:id/comments', handle(service.commentsOfUser));
  router.get('/:id', handle(service.userDetail));
  router.get('/', handle(service.listUsers));
  return router;
};
