import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '1m',
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<500']
  }
};

const baseUrl = __ENV.BASE_URL || 'http://127.0.0.1:3000';
const username = __ENV.LOGIN_USERNAME || 'admin';
const password = __ENV.LOGIN_PASSWORD || 'Password123';

export default function () {
  const response = http.post(
    `${baseUrl}/api/auth/login/password`,
    JSON.stringify({ username, password }),
    { headers: { 'content-type': 'application/json', 'x-request-id': `k6-login-${__VU}-${__ITER}` } }
  );

  check(response, {
    'login status is 200': (res) => res.status === 200,
    'login response has token': (res) => Boolean(res.json('data.accessToken'))
  });
  sleep(1);
}
