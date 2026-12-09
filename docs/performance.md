# Performance budgets

The initial targets are 150 KB gzip JavaScript, 100 KB gzip CSS, 250 KB
transferred assets for a normal initial page, and 250 KB gzip per search shard.
The current seed is small and does not require sharding. The scripts report
actual output size and fail a deployment above 500,000,000 bytes. Warnings start
at 250 MB and a critical warning starts at 400 MB.

The homepage does not fetch the full dataset. Static HTML holds summary content.
Search only downloads a compact index when needed. Avoid runtime CDNs, analytics,
large charts, unoptimized images, and duplicate full data exports.

The 10,000 record goal is a capacity target, not a measured claim. Synthetic
fixtures for 100, 1,000, and 10,000 records are generated only in test temp
directories and are never published. Build and transfer measurements must be
recorded before claiming the target is demonstrated.
