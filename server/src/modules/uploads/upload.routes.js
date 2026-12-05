const { Router } = require('express');
const { restoreRequestContext } = require('../../core/logger');
const { uploadFiles } = require('./upload.middleware');
const controller = require('./upload.controller');

const router = Router();

router.post('/', uploadFiles, restoreRequestContext, controller.upload);

module.exports = router;
