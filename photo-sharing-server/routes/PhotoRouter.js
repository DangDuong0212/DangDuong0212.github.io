const express = require('express');
module.exports = function createPhotoRouter(service) {
  const router = express.Router();
  const photos = async (req, res) => res.json(await service.photosOfUser(req.params.id));
  router.get('/photosOfUser/:id', photos);
  router.get('/:id', photos);
  return router;
};
