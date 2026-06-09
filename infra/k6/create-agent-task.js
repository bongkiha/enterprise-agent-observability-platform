import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '1m',
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<800']
  }
};

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:3000';
const tenantId = __ENV.TENANT_ID || '00000000-0000-0000-0000-000000000001';
const agentId = __ENV.AGENT_ID || 'agent-k6';
const operatorId = __ENV.OPERATOR_ID || 'k6-user';

export default function () {
  const requestId = `k6-agent-task-${__VU}-${__ITER}`;
  const response = http.post(
    `${baseUrl}/api/agent-tasks`,
    JSON.stringify({
      tenantId,
      agentId,
      operatorId,
      prompt: `k6 create agent task ${requestId}`,
      traceId: requestId
    }),
    { headers: { 'content-type': 'application/json', 'x-request-id': requestId } }
  );

  check(response, {
    'create task status is 200': (res) => res.status === 200,
    'create task returns id': (res) => Boolean(res.json('data.id'))
  });
  sleep(1);
}
