const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';

const createApp = require('../src/app');
const { Incident } = require('../src/models/Incident');

let mongoServer;
let app;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = createApp();
});

after(async () => {
  await mongoose.connection.close();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Incident.deleteMany({});
});

describe('CloudPulse API', () => {
  it('GET /api/health returns healthy status when MongoDB is connected', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/incidents creates an incident with initial timeline entry and severityRank', async () => {
    const payload = {
      title: 'Checkout API latency spike in production',
      service: 'checkout-api',
      environment: 'production',
      severity: 'SEV-1',
      owner: 'Sagala Vaishnavi',
      description: 'p99 latency jumped above 2.5 seconds after release v3.2.0.',
    };

    const res = await request(app).post('/api/incidents').send(payload);
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'Open');
    assert.equal(res.body.data.severityRank, 1);
    assert.equal(res.body.data.timeline.length, 1);
    assert.equal(res.body.data.timeline[0].type, 'created');
  });

  it('POST /api/incidents rejects invalid payloads with field-level details', async () => {
    const res = await request(app).post('/api/incidents').send({
      title: 'Bad',
      service: 'a',
      severity: 'SEV-9',
      environment: 'mars',
      description: 'Too short',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.error.details));
    assert.ok(res.body.error.details.length >= 4);
  });

  it('GET /api/incidents supports filtering, safe regex search, sorting, and pagination', async () => {
    await Incident.insertMany([
      {
        title: 'Redis cache timeout (cluster-a)',
        service: 'session-cache',
        environment: 'production',
        severity: 'SEV-2',
        status: 'Open',
        description: 'Redis read timeout alerts triggered in primary region.',
      },
      {
        title: 'Payment webhook 500 spike',
        service: 'billing-service',
        environment: 'production',
        severity: 'SEV-1',
        status: 'Investigating',
        description: 'Stripe webhook endpoint returning HTTP 500 responses.',
      },
      {
        title: 'Staging deploy stalled',
        service: 'ci-pipeline',
        environment: 'staging',
        severity: 'SEV-4',
        status: 'Resolved',
        resolvedAt: new Date(),
        description: 'Container build runner ran out of local disk space.',
      },
    ]);

    const sorted = await request(app).get('/api/incidents?sort=severity');
    assert.equal(sorted.status, 200);
    assert.equal(sorted.body.data[0].severity, 'SEV-1');
    assert.equal(sorted.body.data[1].severity, 'SEV-2');
    assert.equal(sorted.body.data[2].severity, 'SEV-4');

    // Special regex characters must be escaped safely
    const searched = await request(app).get('/api/incidents?search=(cluster-a)');
    assert.equal(searched.status, 200);
    assert.equal(searched.body.pagination.total, 1);
    assert.equal(searched.body.data[0].service, 'session-cache');

    const paged = await request(app).get('/api/incidents?page=1&limit=2');
    assert.equal(paged.status, 200);
    assert.equal(paged.body.data.length, 2);
    assert.equal(paged.body.pagination.totalPages, 2);

    const active = await request(app).get('/api/incidents?status=active');
    assert.equal(active.status, 200);
    assert.equal(active.body.pagination.total, 2);
  });

  it('PATCH /api/incidents/:id tracks status transitions, resolvedAt, and reopening', async () => {
    const created = await request(app).post('/api/incidents').send({
      title: 'DNS resolution flapping on worker nodes',
      service: 'coredns',
      environment: 'production',
      severity: 'SEV-2',
      description: 'Intermittent SERVFAIL responses observed in kube-system logs.',
    });

    const id = created.body.data._id;

    const resolved = await request(app)
      .patch(`/api/incidents/${id}`)
      .send({
        status: 'Resolved',
        rootCause: 'Upstream DNS rate limit reached',
        resolutionSummary: 'Enabled NodeLocal DNSCache daemonset',
        note: 'Verified zero SERVFAIL errors for 15 minutes',
      });

    assert.equal(resolved.status, 200);
    assert.equal(resolved.body.data.status, 'Resolved');
    assert.ok(resolved.body.data.resolvedAt);
    assert.ok(resolved.body.data.durationMinutes >= 1);
    assert.equal(resolved.body.data.timeline.length, 2);
    assert.match(resolved.body.data.timeline[1].message, /Open to Resolved/);

    // Reopening clears resolvedAt
    const reopened = await request(app)
      .patch(`/api/incidents/${id}`)
      .send({ status: 'Investigating', note: 'Issue reoccurred after pod restart' });

    assert.equal(reopened.status, 200);
    assert.equal(reopened.body.data.resolvedAt, null);
    assert.equal(reopened.body.data.timeline.length, 3);
  });

  it('supports adding timeline notes and full action-item lifecycle', async () => {
    const created = await request(app).post('/api/incidents').send({
      title: 'Object storage upload failures',
      service: 'media-uploader',
      environment: 'staging',
      severity: 'SEV-3',
      description: 'Uploads over 10MB return HTTP 413 from reverse proxy.',
    });

    const id = created.body.data._id;

    const noteRes = await request(app)
      .post(`/api/incidents/${id}/timeline`)
      .send({ message: 'Checked nginx client_max_body_size setting.', author: 'Priya' });
    assert.equal(noteRes.status, 201);
    assert.equal(noteRes.body.data.timeline.length, 2);

    const addItemRes = await request(app)
      .post(`/api/incidents/${id}/action-items`)
      .send({ title: 'Increase proxy upload limit to 50MB', owner: 'Priya' });
    assert.equal(addItemRes.status, 201);
    assert.equal(addItemRes.body.data.actionItems.length, 1);

    const itemId = addItemRes.body.data.actionItems[0]._id;

    const toggleRes = await request(app)
      .patch(`/api/incidents/${id}/action-items/${itemId}`)
      .send({ completed: true });
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.data.actionItems[0].completed, true);
    assert.ok(toggleRes.body.data.actionItems[0].completedAt);

    const deleteItemRes = await request(app)
      .delete(`/api/incidents/${id}/action-items/${itemId}`);
    assert.equal(deleteItemRes.status, 200);
    assert.equal(deleteItemRes.body.data.actionItems.length, 0);
  });

  it('GET /api/incidents/stats aggregates counts, MTTR, services, and pending action items', async () => {
    const twoHoursAgo = new Date(Date.now() - 120 * 60 * 1000);
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);

    await Incident.insertMany([
      {
        title: 'Critical auth outage',
        service: 'auth-service',
        environment: 'production',
        severity: 'SEV-1',
        status: 'Open',
        description: 'Users cannot sign in due to JWKS fetch timeout.',
        actionItems: [{ title: 'Cache JWKS keys locally', owner: 'On-Call', completed: false }],
      },
      {
        title: 'Auth rate limiter misconfigured',
        service: 'auth-service',
        environment: 'production',
        severity: 'SEV-2',
        status: 'Resolved',
        createdAt: twoHoursAgo,
        resolvedAt: oneHourAgo,
        description: 'Legitimate mobile traffic throttled for 60 minutes.',
        actionItems: [{ title: 'Add regression test', owner: 'QA', completed: true }],
      },
    ]);

    const res = await request(app).get('/api/incidents/stats');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.total, 2);
    assert.equal(res.body.data.openCount, 1);
    assert.equal(res.body.data.criticalActiveCount, 1);
    assert.equal(res.body.data.resolvedCount, 1);
    assert.equal(res.body.data.avgMttrMinutes, 60);
    assert.equal(res.body.data.openActionItems, 1);
    assert.equal(res.body.data.topServices[0].service, 'auth-service');
    assert.equal(res.body.data.topServices[0].total, 2);
  });

  it('handles invalid ObjectId, missing resources, DELETE, and unknown routes cleanly', async () => {
    const invalidId = await request(app).get('/api/incidents/not-an-object-id');
    assert.equal(invalidId.status, 400);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const missing = await request(app).get(`/api/incidents/${fakeId}`);
    assert.equal(missing.status, 404);

    const unknown = await request(app).get('/api/does-not-exist');
    assert.equal(unknown.status, 404);

    const created = await request(app).post('/api/incidents').send({
      title: 'Temporary test incident for delete',
      service: 'test-svc',
      environment: 'development',
      severity: 'SEV-4',
      description: 'Created specifically to verify delete route behavior.',
    });

    const del = await request(app).delete(`/api/incidents/${created.body.data._id}`);
    assert.equal(del.status, 200);

    const afterDel = await request(app).get(`/api/incidents/${created.body.data._id}`);
    assert.equal(afterDel.status, 404);
  });
});
