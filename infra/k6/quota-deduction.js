import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.VUS || 30),
  duration: __ENV.DURATION || '1m',
  thresholds: {
    http_req_failed: ['rate<0.10'],
    http_req_duration: ['p(95)<300']
  }
};

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:3000';
const tenantId = __ENV.TENANT_ID || '00000000-0000-0000-0000-000000000001';
const agentId = __ENV.AGENT_ID || 'agent-k6';
const amount = Number(__ENV.QUOTA_AMOUNT || 1);
const dailyLimit = Number(__ENV.AGENT_DAILY_LIMIT || 100000);

export default function () {
  const requestId = `k6-quota-${__VU}-${__ITER}-${Date.now()}`;
  const response = http.post(
    `${baseUrl}/api/quota/deduct`,
    JSON.stringify({
      tenantId,
      agentId,
      requestId,
      amount,
      dailyLimit
    }),
    { headers: { 'content-type': 'application/json', 'x-request-id': requestId } }
  );

  check(response, {
    'deduct status is 200': (res) => res.status === 200,
    'deduct returns code': (res) => Boolean(res.json('data.code'))
  });
  sleep(0.5);
}
