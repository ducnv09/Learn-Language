const Minio = require('minio');
const { minio: cfg } = require('../config/env');

const client = new Minio.Client({
  endPoint: cfg.endPoint,
  port: cfg.port,
  useSSL: cfg.useSSL,
  accessKey: cfg.accessKey,
  secretKey: cfg.secretKey,
});

async function ensureBucket() {
  if (!(await client.bucketExists(cfg.bucket))) await client.makeBucket(cfg.bucket);
}

const putObject = (key, buffer, size, meta) => client.putObject(cfg.bucket, key, buffer, size, meta);

async function getObject(key) {
  const chunks = [];
  for await (const chunk of await client.getObject(cfg.bucket, key)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

module.exports = { ensureBucket, putObject, getObject };
