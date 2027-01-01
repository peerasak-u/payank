# T286–T287: competing constituents and context contrast

Own-source grouped OOF training diagnostic only; no new external quality evidence or OpenThai score.

T286: among 1,173/1,196 long raw-substring-OOV targets with exactly one unnecessary cut and correct endpoints, both pieces occur as separate gold tokens in the fold training complement for 460/489 cases; at least one piece occurs for 843/869 (71.9/72.7%). Neither piece is known for 330/327 cases. These counts support studying contextual ambiguity rather than attempting to hard-merge all long words.

T287: fixed matched-context pair ranking in QAT (1,578/1,580/1,615 unique pair keys across outer training complements), applied after each weighted nested-distilled epoch. Shared feature hashes cancel from the difference gradient. Empty-pair patched trainer is byte-identical to T278 at epochs 0/1/2/4. No inference-time weight table or code changes.

The hypothesis did not hold on repeated own-source OOF: long raw-OOV recall changed -0.534/-0.381 pp, and overall Word F1 -0.0515/+0.0509 pp. Reject and preserve T280. These tests do not establish how the approach would perform on independent natural language data. Experimental control checkpoints retained privately; no new full deployment model was trained.
