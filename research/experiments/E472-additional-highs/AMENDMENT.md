# E472 · Low-flag agreement check

2027-01-02. At `d87a687c7afb5f37d3a071b04be4f84db8bc0f7b` the first main
pass stopped before writing results. The E471 comparison detected
that the report interpreted favorable movement as agreement for
low as well as high flags. Reverse the right and wrong direction
for the two low summaries, including each-game checks. Preserve
absolute third-game counts, all predictions, weights, data and
the decision criteria. Add synthetic tests in both directions
and replay from fresh exports. Original setup under
`research/runs/E472/bf2b1280fb4b488cbe7625b4b85e2947`.
