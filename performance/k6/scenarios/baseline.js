import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, PROVISIONAL_THRESHOLDS } from "../config.js";

export const options = {
  vus: 10,
  duration: "30s",
  thresholds: PROVISIONAL_THRESHOLDS,
};

export default function () {
  const live = http.get(`${BASE_URL}/health/live`);
  check(live, { "health live 200": (r) => r.status === 200 });
  const ready = http.get(`${BASE_URL}/health/ready`);
  check(ready, { "health ready 200": (r) => r.status === 200 });
  sleep(0.5);
}
