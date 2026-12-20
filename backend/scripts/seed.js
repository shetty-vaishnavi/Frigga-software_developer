const { connectDB, disconnectDB } = require('../src/config/db');
const { Incident } = require('../src/models/Incident');

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

function buildSampleIncidents() {
  return [
    {
      title: 'API Gateway returning intermittent 502 errors in ap-south-1',
      service: 'api-gateway',
      environment: 'production',
      severity: 'SEV-1',
      status: 'Investigating',
      owner: 'Priya Nair',
      description:
        'Upstream health checks flagged 14% failed requests across two availability zones after the ingress controller rolling update.',
      rootCause:
        'Keep-alive timeout mismatch between the ingress proxy (60s) and Node.js HTTP server (5s) appears to be dropping idle sockets.',
      resolutionSummary: '',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(0.4),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on api-gateway (production) with severity SEV-1.',
          author: 'Priya Nair',
          createdAt: hoursAgo(2),
        },
        {
          type: 'status_change',
          message: 'Status changed from Open to Investigating — correlating ingress logs with deploy v2.18.4.',
          author: 'Priya Nair',
          createdAt: hoursAgo(1.6),
        },
        {
          type: 'note',
          message: 'Traffic shifted to secondary node pool; 502 rate dropped from 14% to 2.1%.',
          author: 'Rohan Mehta',
          createdAt: hoursAgo(0.7),
        },
      ],
      actionItems: [
        {
          title: 'Align Node keepAliveTimeout above ingress idle timeout (65s)',
          owner: 'Priya Nair',
          completed: false,
        },
        {
          title: 'Add canary 5xx error-rate gate to deployment pipeline',
          owner: 'DevOps Team',
          completed: false,
        },
      ],
    },
    {
      title: 'Redis cache memory saturation triggering eviction spike',
      service: 'session-cache',
      environment: 'production',
      severity: 'SEV-2',
      status: 'Mitigated',
      owner: 'Rohan Mehta',
      description:
        'Primary Redis node reached 96% memory utilization during peak traffic, causing elevated checkout latency (p95 rose from 110ms to 890ms).',
      rootCause:
        'A batch analytics job stored unexpiring session snapshots without a TTL prefix.',
      resolutionSummary:
        'Manually purged orphaned keys and applied a 24-hour default TTL guardrail in the cache client wrapper.',
      createdAt: hoursAgo(10),
      updatedAt: hoursAgo(5),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on session-cache (production) with severity SEV-2.',
          author: 'Rohan Mehta',
          createdAt: hoursAgo(10),
        },
        {
          type: 'status_change',
          message: 'Status changed from Open to Investigating — inspecting keyspace distribution.',
          author: 'Rohan Mehta',
          createdAt: hoursAgo(9.5),
        },
        {
          type: 'status_change',
          message: 'Status changed from Investigating to Mitigated — memory usage back down to 54%.',
          author: 'Rohan Mehta',
          createdAt: hoursAgo(5.5),
        },
      ],
      actionItems: [
        {
          title: 'Enforce mandatory TTL assertion in Redis helper module',
          owner: 'Rohan Mehta',
          completed: true,
          completedAt: hoursAgo(5),
        },
        {
          title: 'Configure PagerDuty warning alert at 80% Redis memory usage',
          owner: 'SRE On-Call',
          completed: false,
        },
      ],
    },
    {
      title: 'PostgreSQL read replica connection pool exhaustion',
      service: 'billing-service',
      environment: 'production',
      severity: 'SEV-1',
      status: 'Resolved',
      owner: 'Ananya Rao',
      description:
        'Invoice export requests timed out for 48 minutes due to all 100 read-replica pool connections remaining occupied.',
      rootCause:
        'A missing index on invoice_events(account_id, created_at) caused full table scans during monthly report generation.',
      resolutionSummary:
        'Terminated long-running queries, added composite index concurrently, and capped report query timeout at 15s.',
      createdAt: hoursAgo(38),
      resolvedAt: hoursAgo(37.2),
      updatedAt: hoursAgo(36.5),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on billing-service (production) with severity SEV-1.',
          author: 'Ananya Rao',
          createdAt: hoursAgo(38),
        },
        {
          type: 'status_change',
          message: 'Status changed from Open to Investigating — checking pg_stat_activity locks.',
          author: 'Ananya Rao',
          createdAt: hoursAgo(37.8),
        },
        {
          type: 'status_change',
          message: 'Status changed from Investigating to Resolved — index deployed and pool healthy.',
          author: 'Ananya Rao',
          createdAt: hoursAgo(37.2),
        },
      ],
      actionItems: [
        {
          title: 'Add statement_timeout guard on analytics read queries',
          owner: 'Ananya Rao',
          completed: true,
          completedAt: hoursAgo(36.5),
        },
        {
          title: 'Add EXPLAIN query plan review step to DB migration checklist',
          owner: 'Backend Guild',
          completed: true,
          completedAt: hoursAgo(36),
        },
      ],
    },
    {
      title: 'TLS certificate auto-renewal failing on staging wildcard domain',
      service: 'edge-proxy',
      environment: 'staging',
      severity: 'SEV-3',
      status: 'Open',
      owner: 'Kabir Sharma',
      description:
        'Cert-manager logged repeated HTTP-01 challenge failures for *.staging.cloudpulse.internal; certificate expires in 11 days.',
      rootCause: '',
      resolutionSummary: '',
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(6),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on edge-proxy (staging) with severity SEV-3.',
          author: 'Kabir Sharma',
          createdAt: hoursAgo(6),
        },
      ],
      actionItems: [
        {
          title: 'Verify DNS-01 IAM policy permissions for cert-manager role',
          owner: 'Kabir Sharma',
          completed: false,
        },
      ],
    },
    {
      title: 'GitHub Actions deployment runner intermittently timing out',
      service: 'ci-pipeline',
      environment: 'development',
      severity: 'SEV-4',
      status: 'Resolved',
      owner: 'Sagala Vaishnavi',
      description:
        'Docker layer builds stalled while pulling base images on self-hosted runner-03, adding 12 minutes to PR feedback.',
      rootCause:
        'Local disk cache on runner-03 reached 98% capacity, triggering aggressive prune cycles mid-build.',
      resolutionSummary:
        'Cleared stale Docker buildx cache and scheduled a weekly disk cleanup cron job.',
      createdAt: hoursAgo(72),
      resolvedAt: hoursAgo(70.5),
      updatedAt: hoursAgo(70.5),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on ci-pipeline (development) with severity SEV-4.',
          author: 'Sagala Vaishnavi',
          createdAt: hoursAgo(72),
        },
        {
          type: 'status_change',
          message: 'Status changed from Open to Resolved — runner cache cleaned and cron enabled.',
          author: 'Sagala Vaishnavi',
          createdAt: hoursAgo(70.5),
        },
      ],
      actionItems: [
        {
          title: 'Add disk usage alert (>85%) for self-hosted CI runners',
          owner: 'DevOps Team',
          completed: true,
          completedAt: hoursAgo(70),
        },
      ],
    },
    {
      title: 'Webhook delivery retries duplicating notification emails',
      service: 'notifier',
      environment: 'staging',
      severity: 'SEV-2',
      status: 'Resolved',
      owner: 'Sagala Vaishnavi',
      description:
        'Email provider latency above 4 seconds caused queue workers to retry already-accepted webhook payloads.',
      rootCause:
        'Worker lacked an idempotency key check before dispatching outbound SMTP requests.',
      resolutionSummary:
        'Introduced MongoDB unique index on deliveryKey and increased worker HTTP timeout to 10s.',
      createdAt: hoursAgo(26),
      resolvedAt: hoursAgo(23.75),
      updatedAt: hoursAgo(23.75),
      timeline: [
        {
          type: 'created',
          message: 'Incident reported on notifier (staging) with severity SEV-2.',
          author: 'Sagala Vaishnavi',
          createdAt: hoursAgo(26),
        },
        {
          type: 'status_change',
          message: 'Status changed from Open to Investigating — reproducing slow SMTP responses.',
          author: 'Sagala Vaishnavi',
          createdAt: hoursAgo(25.2),
        },
        {
          type: 'status_change',
          message: 'Status changed from Investigating to Resolved — idempotency key live.',
          author: 'Sagala Vaishnavi',
          createdAt: hoursAgo(23.75),
        },
      ],
      actionItems: [
        {
          title: 'Add integration test simulating provider timeout and retry',
          owner: 'Sagala Vaishnavi',
          completed: true,
          completedAt: hoursAgo(23.5),
        },
      ],
    },
  ];
}

async function seedIncidents({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Incident.deleteMany({});
  } else {
    const existingCount = await Incident.countDocuments();
    if (existingCount > 0) {
      console.log(`[seed] Skipped — database already contains ${existingCount} incident(s).`);
      return;
    }
  }

  const docs = buildSampleIncidents();
  await Incident.insertMany(docs);
  console.log(`[seed] Inserted ${docs.length} sample incidents.`);
}

if (require.main === module) {
  const clearFlag = process.argv.includes('--reset');
  connectDB()
    .then(() => seedIncidents({ clearExisting: clearFlag }))
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed] Failed:', err.message);
      process.exit(1);
    });
}

module.exports = { seedIncidents, buildSampleIncidents };
