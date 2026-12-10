# React API integration

Axios calls /api/v2. Its response interceptor validates envelope structure and preserves the Axios response. Unpaged feature services generally return `response.data.data`. Paged results and features that depend on metadata return the full typed envelope. Download services request blobs.

The shared error class exposes the HTTP status, application code, request ID and field details. Feature handlers own messages and use the stable code for recovery. Session handling uses HTTP 401. Cancellations remain cancellations. Financial mutations stay configured without automatic retry.

Sign-in and merchant settings map applicable field errors to the inputs. The shared parser rejects malformed pagination rather than following an invalid cursor.
