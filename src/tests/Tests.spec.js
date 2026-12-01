import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

// API aberta: JSONPlaceholder (https://jsonplaceholder.typicode.com)
export const getPostsDuration = new Trend('get_posts', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  // Pipeline deve falhar quando qualquer threshold abaixo for violado
  thresholds: {
    get_posts: ['p(90)<6800'],
    http_req_failed: ['rate<0.25'],
    content_OK: ['rate>0.75']
  },
  // Rampa de 3min30s (210s): inicia em 7 VUs e chega ao pico de 92 VUs
  startVUs: 7,
  stages: [
    { duration: '40s', target: 30 },
    { duration: '50s', target: 60 },
    { duration: '50s', target: 92 },
    { duration: '40s', target: 92 },
    { duration: '30s', target: 0 }
  ]
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, { indent: ' ', enableColors: true })
  };
}

export default function () {
  const baseUrl = 'https://jsonplaceholder.typicode.com';

  const params = {
    headers: {
      'Content-Type': 'application/json'
    }
  };

  const OK = 200;

  const res = http.get(`${baseUrl}/posts`, params);

  getPostsDuration.add(res.timings.duration);

  let posts = [];
  try {
    posts = res.json();
  } catch (e) {
    posts = [];
  }

  const ok = check(res, {
    'GET Posts - Status 200': r => r.status === OK,
    'GET Posts - retorna 100 posts': () => Array.isArray(posts) && posts.length === 100,
    'GET Posts - post possui id e title': () =>
      posts.length > 0 && posts[0].id !== undefined && posts[0].title !== undefined
  });

  RateContentOK.add(ok);

  sleep(1);
}
