const uploadService = require('./upload.service');

const uploadController = {
  async upload(req, res) {
    const files = await uploadService.store(req.files);
    res.status(201).json({ message: `${files.length} file(s) uploaded`, files });
  },
};

module.exports = uploadController;
