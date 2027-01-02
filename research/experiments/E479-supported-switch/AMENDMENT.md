# E479 · Correct the paired support breakdown

2027-01-02. At `00cd8803cc7616471a3b31f0dc6c12fe280925ab`, run
`b2b399f2bfe1481bb8f1793d64adc1ba`, both exports matched, but
the coverage breakdown had no flagged pair members in any category
despite nonzero totals. The local predicate multiplied by a function
instead of its result on the current game. This produced nonfinite
values counted as false. Reject both reports and keep the original
records under that ignored run.

Apply the predicate to each game. Check sums against independent
totals and test nonzero flags in both directions. Recreate the prior
aggregate hash after zeroing only these fields, checking all other
metrics, routing, samples and gates remain unchanged. Replay both
archives from the corrected freeze. No policy or threshold change.
