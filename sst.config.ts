/// <reference path="./.sst/platform/config.d.ts" />
export default $config({
  app(input) {
    return { name: 'fortyevents', home: 'aws', removal: 'retain', protect: input?.stage === 'production', providers: { aws: { region: 'eu-west-1', profile: 'personal' } } };
  },
  async run() {
    const table = new sst.aws.Dynamo('FortyEventsData', {
      fields: { pk: 'string', sk: 'string' },
      primaryIndex: { hashKey: 'pk', rangeKey: 'sk' },
      ttl: 'ttl',
      transform: { table: { pointInTimeRecovery: { enabled: true }, serverSideEncryption: { enabled: true } } },
    });
    const adminHash = new sst.Secret('AdminPasswordHash');
    const sessionSecret = new sst.Secret('SessionSecret');
    const site = new sst.aws.Nextjs('FortyEventsSite', {
      environment: {
        DYNAMODB_TABLE: table.name,
        ADMIN_PASSWORD_HASH: adminHash.value,
        SESSION_SECRET: sessionSecret.value,
        SITE_URL: process.env.SITE_URL || '',
      },
      link: [table],
      openNextVersion: '4.3.1',
      server: { runtime: 'nodejs22.x' },
    });
    return { url: site.url, table: table.name };
  },
});
