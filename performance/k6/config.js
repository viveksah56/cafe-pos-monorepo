export const BASE_URL = __ENV.CAFE_POS_API_ORIGIN || "http://127.0.0.1:3001/api/v2";

export const PROVISIONAL_THRESHOLDS = {
  http_req_duration: ["p(95)<500", "p(99)<1500"],
  http_req_failed: ["rate<0.01"],
};
