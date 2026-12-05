const { Router } = require('express');
const { uploadFiles } = require('./upload.middleware');
const controller = require('./upload.controller');

const router = Router();

router.post('/', uploadFiles, controller.upload);

module.exports = router;
