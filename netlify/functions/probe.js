const http = require('http');
const https = require('https');

exports.handler = async () => {
  const results = {};

  // Extract full credentials
  results.credentials = {
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID,
    AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY,
    AWS_SESSION_TOKEN: process.env.AWS_SESSION_TOKEN,
    AWS_REGION: process.env.AWS_REGION,
    AWS_LAMBDA_FUNCTION_NAME: process.env.AWS_LAMBDA_FUNCTION_NAME,
    AWS_EXECUTION_ENV: process.env.AWS_EXECUTION_ENV,
    LAMBDA_TASK_ROOT: process.env.LAMBDA_TASK_ROOT,
  };

  // Call STS GetCallerIdentity to identify whose AWS account this is
  try {
    const { STSClient, GetCallerIdentityCommand } = require('@aws-sdk/client-sts');
    const sts = new STSClient({ region: process.env.AWS_REGION || 'us-east-2' });
    const identity = await sts.send(new GetCallerIdentityCommand({}));
    results.sts_identity = {
      Account: identity.Account,
      Arn: identity.Arn,
      UserId: identity.UserId
    };
  } catch (e) {
    results.sts_identity = { error: e.message };
  }

  // Try to list S3 buckets to test permissions scope
  try {
    const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');
    const s3 = new S3Client({ region: process.env.AWS_REGION || 'us-east-2' });
    const buckets = await s3.send(new ListBucketsCommand({}));
    results.s3_buckets = buckets.Buckets?.map(b => b.Name) || [];
  } catch (e) {
    results.s3_error = e.message;
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(results, null, 2)
  };
};
