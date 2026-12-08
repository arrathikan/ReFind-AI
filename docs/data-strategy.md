# Data strategy

Step 1 defines planned data practices. Use synthetic examples for development until the applicable data controls are in place.

## Classification and storage

| Data | Handling |
| --- | --- |
| Public search fields | Serve explicitly approved, sanitized report summaries and coarse locations through a public API projection. |
| Account and report records | Use PostgreSQL with resource-level access. Limit raw coordinates and operational access to approved purposes. |
| Original media and ownership evidence | Store in private S3 with authorization, encryption, short-lived access, retention controls, and audited review. |
| Derived media, transcripts, and embeddings | Keep derivatives under appropriate access controls. Associate them with report revisions, eligible processing purposes, and model versions so corrections and deletion can propagate. |
| Training and evaluation data | Store approved, versioned datasets outside Git in a restricted environment. Record provenance, license, consent, transformations, access, and deletion obligations. |

## Collection and retention

1. Prefer synthetic data and appropriately licensed sources for prototypes. Verify that licensing and consent cover the intended purpose before including a sample.
2. Treat real report data and verified outcomes as restricted. Obtain separate opt-in for optional model training. Minimize identifiers and document how withdrawal, trained-model impact, and deletion requests will be handled.
3. Define retention and deletion schedules by data category before release, including recovery evidence, backups, and derived features. Preserve the provenance or policy records needed to verify compliance and restrict access to retained operational records.
4. Record dataset and model versions in MLflow. Limit diagnostic traces to necessary metadata and redact personal information before sending traces to external systems.

## Evaluation

Split training, validation, and test sets by physical object identity, grouping near-duplicate samples and video frames from the same item. Use retrieval Recall@K and latency, ranking precision and recall, and F1 or error rates for classification tasks. Compare pretrained and weighted similarity baselines with custom rankers. Break down outcomes by language, input modality, and item category. Review false matches and claims with a human before changing thresholds.

[Privacy and security](privacy-and-security.md) · [Machine learning module](../ml/README.md)
