# T66 — separate mask / quality / quantity ablation
Clean-only zero initialization, same architecture and optimizer. Mask-only: identical 2,329 seed with task-specific short/long masks; quality-only: third adjudication same seed; quality-expanded: same 2,965 rows as T64. When L unknown retain S signal without inventing a long label. 
- Fit-frozen b20 packed official: original seed65.6865, mask-only66.4850, quality-only67.2034; volume-only66.6565 versus quality+volume **68.8819** at 291,697 B. Held old objective78.70→81.87 and fresh88.06→89.69 combined vs volume-only. 
- Float clean quality+volume 291 KB76.0614 vs volume-only75.7390; 1.078 MB76.8689 vs76.5987. Quality-only float not consistently better. These are diagnostics, not a universal improvement claim. 
- No old weak labels; no promotion over T57. Public representative compact packages/source/aggregate; individual labels/teacher texts private.
