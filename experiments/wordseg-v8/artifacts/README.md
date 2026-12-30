# V8 audited clean checkpoint

Exact standalone runtime 649007 raw bytes, archive SHA-256 078da012d9ffc3048a8948a145ae57d9848af718e7983f176261a4b0c9dab045. Only runtime files, no test text, predictions, raw corpora or rejected weights. Dev selection and zero exact overlap verified; official score pending. Original V8 synthetic labeled text generator is in this experiment, prior source attribution and clean corpus lineage in V6-clean and V5-clean.

## Official evaluation
All seven exact standalone JS sets completed, zero normalized train/dev overlaps. Word F1 **77.16%** (unrounded 77.15591188805206), Boundary F1 88.56%, raw 649,007 bytes. This independently dev-selected original synthetic data intervention does not meet >80%; no tuning based on the test score. Aggregate result and replay evidence only.
