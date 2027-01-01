# T289: balanced dynamic span-hardness OOF

**Gate passed on reused own-source grouped OOF**. Same T288 smooth-max auxiliary estimator, but take exactly as many valid gold spans as T288: 50% long >=7, remaining 50% evenly across lengths 1–2, 3–4, 5–6, fixed train-only no-replacement independent bucket shuffles. All valid endpoint and interior trusted labels, exact feature replay and held group exclusion. Identical runtime and b20 3-bit QAT weight representation.

8445 strict rows / 7513 groups / 3933 raw-OOV long targets. OOV recall +1.780/+4.500 pp (mean 95% paired cluster bootstrap +2.413…+3.849 pp), strict Word F1 +0.041/+0.221 pp (mean CI +0.025…+0.237 pp). Both seeds positive; fixed gate passed. Packed fold size 72,340–73,667 bytes including unchanged runtime and learned abbreviation model. Empty-span control exact T278 bytes at epochs 0/1/2/4. Full candidate transfer frozen in T292; do not claim official or independent performance or promote Pages from these reused folds.
