# Operations Directory

A runnable, local-only operations workspace backed by 120 deterministic records.
It demonstrates asynchronous loading, a retryable failure, cancellation, stale
response protection, search, region filtering, sorting, and case selection.

From the repository root, build and preview it:

```sh
npm run build:examples
npm run preview:examples
```

Open <http://127.0.0.1:4173/async-data-console>. Use **Simulate next request
failure** to exercise retry, **Cancel load** to stop a request, or start a
scheduled request followed by **Load newest snapshot** to see a late older
response ignored. The app uses no external services or credentials.
