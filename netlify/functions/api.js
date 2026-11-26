const serverless = require('serverless-http');
const app = require('../../server/app');
const connect = require('../../server/db');

const handle = serverless(app);

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false; // connection reuse
  await connect();
  return handle(event, context);
};
