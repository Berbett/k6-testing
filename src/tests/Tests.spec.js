import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

// API aberta: JSONPlaceholder (https://jsonplaceholder.typicode.com)
export const getPostsDuration = new Trend('get_posts', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.30'],
    get_posts: ['p(95)<800'],
    content_OK: ['rate>0.95']
  },
  stages: [
    { duration: '10s', target: 5 },
    { duration: '20s', target: 10 },
    { duration: '10s', target: 0 }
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
