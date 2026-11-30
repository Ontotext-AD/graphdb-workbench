# SBOM sources

`vendored-libraries.cdx.json` lists the third-party libraries copied into
`packages/legacy-workbench/src/js/lib/`, which no lockfile records. `scripts/build-sbom.js` merges it into
`dist/sbom.cdx.json`.

For each library:

- `version` and `purl` are of the upstream release the copy is based on, so scanners match its known vulnerabilities.
- `pedigree.notes` says how the copy differs from that release.
- `evidence.occurrences` points to the copied file.

Update the entry when a copied library is changed, replaced or removed.

`workbench.openvex.json` holds the Workbench's own OpenVEX statements. `scripts/build-vex.js` merges it with the
AngularJS fork's statements into the VEX next to the SBOM (see `docs/reference/bundling.md#vex`).

Add a statement when a High or Critical finding is not fixed:

- `products`: the purl from `dist/sbom.cdx.json`, version included.
- `status`: `not_affected` with a `justification` and `impact_statement` saying why the Workbench is not affected, or
  `fixed` with `status_notes` saying where it was fixed.
- Remove the statement when the dependency is updated or removed: the build fails on a purl that the SBOM no longer
  lists.
