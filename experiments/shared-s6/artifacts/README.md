# S6 dual-context candidate

Fresh same-seed distilled syllable-rate model with position-relative fivegram + independent raw char trigram. Best independent epoch8, full dev 90.84301306718676%. Frozen raw1,325,652 bytes, archive SHA256 `3c2ae7d00b35327ae45260f4003287e7b9b5c909ba3ec0ced3af8ef3240b0c53`. Postfreeze exact normalized overlap audit all seven zero; standalone JS lossless inference 40,073 rows. Macro Word F1 79.10938787131207%, boundary F1 89.67114364710464%; lower than S4 at 79.3702, not promoted. No official per-set error or labels used for training/selection.
