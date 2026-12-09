# Performance budgets

The initial targets are 150 KB gzip JavaScript, 100 KB gzip CSS, 250 KB
transferred assets for a normal initial page, and 250 KB gzip per search shard.
The current seed is small and does not require sharding. The scripts report
actual output size and fail a deployment above 500,000,000 bytes. Warnings start
at 250 MB and a critical warning starts at 400 MB.

The homepage uses static summaries. The directory and archive render record
rows at build time. Browser code enhances the existing rows. Avoid runtime
CDNs, analytics, large charts, and duplicate full data exports.

The 10,000 record goal is a capacity target, not a measured claim. Synthetic
fixtures for 100, 1,000, and 10,000 records are generated only in test temp
directories and are never published. Build and transfer measurements must be
recorded before claiming the target is demonstrated.

The Playwright lab check runs against the project-site artifact with Chromium
at a mobile viewport, 4x CPU throttling, and a 1.6 Mbps downlink. The targets
are 2.5 seconds for LCP, 0.1 for CLS, and 200 milliseconds for interaction
latency. Lab interaction samples cover only the exercised actions. Field INP
and other real-user percentiles require field data.
