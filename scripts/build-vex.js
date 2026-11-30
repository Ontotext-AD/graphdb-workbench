// Writes the VEX of the Workbench build next to dist/sbom.cdx.json, from the OpenVEX documents in
// VEX_SOURCES:
//
// - dist/vex.openvex.json: the merged OpenVEX, for Grype and Trivy (--vex).
// - dist/vex.cdx.json: the same statements as CycloneDX 1.6 VEX, for Dependency-Track.
// - dist/.retireignore.json: retire.js, which does not read VEX.
// - dist/suppression.xml: OWASP Dependency-Check, which does not read VEX.
//
// A statement keeps only the products that dist/sbom.cdx.json lists. The scanner files get only the
// fixed and not_affected statements.
//
// Fails the build when a statement of the Workbench names a purl that the SBOM does not list, a
// source has no statement for a product in the SBOM, a statement has an unknown status, or a
// not_affected statement has no justification or impact statement.

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const CDX = require('@cyclonedx/cyclonedx-library');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SBOM = path.join(DIST, 'sbom.cdx.json');
const OUTPUT = {
  openVex: path.join(DIST, 'vex.openvex.json'),
  cycloneDxVex: path.join(DIST, 'vex.cdx.json'),
  retireIgnore: path.join(DIST, '.retireignore.json'),
  dependencyCheckSuppressions: path.join(DIST, 'suppression.xml')
};

const VEX_SOURCES = [
  // The Workbench's own statements.
  { file: 'sbom/workbench.openvex.json', ownStatements: true },
  // The statements of the AngularJS fork, shipped in the @ontotext/angular package.
  { file: 'packages/legacy-workbench/node_modules/angular/vex/ontotext-angular-1.3.x.openvex.json', ownStatements: false }
];

const AUTHOR = 'Ontotext';
const STATUSES = ['not_affected', 'affected', 'fixed', 'under_investigation'];
const SUPPRESSED_STATUSES = ['fixed', 'not_affected'];

// OpenVEX justification -> CycloneDX analysis justification.
const CYCLONEDX_JUSTIFICATIONS = {
  component_not_present: 'code_not_present',
  vulnerable_code_not_present: 'code_not_present',
  vulnerable_code_not_in_execute_path: 'code_not_reachable',
  vulnerable_code_cannot_be_controlled_by_adversary: 'requires_environment',
  inline_mitigations_already_exist: 'protected_by_mitigating_control'
};

// npm package -> the library name retire.js reports for it. Others are reported under the npm name.
const RETIRE_COMPONENTS = {
  '@ontotext/angular': 'angularjs',
  '@ontotext/angular-sanitize': 'angularjs'
};

function readJson(file) {
  return JSON.parse(fs.readFileSync(path.resolve(ROOT, file), 'utf8'));
}

function productIds(statement) {
  return (statement.products || []).map((product) => product['@id']);
}

/**
 * Splits a purl into the package name and version, e.g. pkg:npm/%40ontotext/angular@1.3.23-onto
 * into @ontotext/angular and 1.3.23-onto.
 */
function parsePurl(purl) {
  const match = /^pkg:[^/]+\/(.+)@([^?#]+)/.exec(purl);
  return match ? { name: decodeURIComponent(match[1]), version: decodeURIComponent(match[2]) } : undefined;
}

function vulnerabilityIds(statement) {
  return [statement.vulnerability.name, ...(statement.vulnerability.aliases || [])];
}

function cve(statement) {
  return vulnerabilityIds(statement).find((id) => id.startsWith('CVE-'));
}

function ghsa(statement) {
  return vulnerabilityIds(statement).find((id) => id.startsWith('GHSA-'));
}

/**
 * Why a finding is suppressed, e.g. "CVE-2019-10768 not_affected (vulnerable_code_not_present): ...".
 */
function reason(statement) {
  const status = statement.justification ? `${statement.status} (${statement.justification})` : statement.status;
  const details = [statement.impact_statement, statement.status_notes].filter(Boolean).join(' ');
  return `${statement.vulnerability.name} ${status}${details ? `: ${details}` : ''}`;
}

function checkStatement(statement, file) {
  const problems = [];
  const name = `${file}: ${statement.vulnerability && statement.vulnerability.name}`;
  if (!statement.vulnerability || !statement.vulnerability.name) {
    problems.push(`${file}: a statement has no vulnerability name`);
  }
  if (!STATUSES.includes(statement.status)) {
    problems.push(`${name} has the unknown status ${statement.status}`);
  }
  if (statement.status === 'not_affected' && !statement.justification && !statement.impact_statement) {
    problems.push(`${name} is not_affected without a justification or impact_statement`);
  }
  if (statement.justification && !CYCLONEDX_JUSTIFICATIONS[statement.justification]) {
    problems.push(`${name} has the unknown justification ${statement.justification}`);
  }
  if (!productIds(statement).length) {
    problems.push(`${name} has no products`);
  }
  return problems;
}

/**
 * Takes the statements of one source that apply to the products in the SBOM. Each statement keeps
 * the source's timestamp unless it has its own.
 */
function statementsFor(source, sbomPurls) {
  const document = readJson(source.file);
  const problems = [];
  const statements = [];
  for (const statement of document.statements) {
    problems.push(...checkStatement(statement, source.file));
    const unknown = productIds(statement).filter((id) => !sbomPurls.has(id));
    if (source.ownStatements) {
      unknown.forEach((id) => problems.push(`${source.file}: ${statement.vulnerability.name} names ${id}, which the SBOM does not list`));
    }
    const products = (statement.products || []).filter((product) => sbomPurls.has(product['@id']));
    if (products.length) {
      statements.push({ ...statement, timestamp: statement.timestamp || document.timestamp, products });
    }
  }
  if (!source.ownStatements && document.statements.length && !statements.length) {
    problems.push(`${source.file} has no statement for a product that the SBOM lists; update the package or the VEX`);
  }
  return { statements, problems };
}

function buildOpenVex(statements) {
  return {
    '@context': 'https://openvex.dev/ns/v0.2.0',
    '@id': `urn:uuid:${crypto.randomUUID()}`,
    author: AUTHOR,
    role: 'Workbench maintainer',
    timestamp: new Date().toISOString(),
    version: 1,
    tooling: 'graphdb-workbench scripts/build-vex.js',
    statements
  };
}

function cycloneDxSource(id) {
  if (id.startsWith('CVE-')) {
    return { name: 'NVD', url: `https://nvd.nist.gov/vuln/detail/${id}` };
  }
  if (id.startsWith('GHSA-')) {
    return { name: 'GitHub', url: `https://github.com/advisories/${id}` };
  }
  return undefined;
}

function withSource(entry, id) {
  const source = cycloneDxSource(id);
  return source ? { ...entry, source } : entry;
}

function cycloneDxAnalysis(statement) {
  const analysis = { state: statement.status === 'fixed' ? 'resolved' : 'not_affected' };
  if (statement.justification) {
    analysis.justification = CYCLONEDX_JUSTIFICATIONS[statement.justification];
  }
  const detail = [statement.impact_statement, statement.status_notes].filter(Boolean).join(' ');
  if (detail) {
    analysis.detail = detail;
  }
  return analysis;
}

/**
 * Builds a CycloneDX VEX with the components the statements name, copied from the SBOM, so that the
 * refs in "affects" resolve inside the document.
 */
function buildCycloneDxVex(statements, sbom) {
  const affected = new Set(statements.flatMap(productIds));
  const vulnerabilities = statements.map((statement) => {
    const id = statement.vulnerability.name;
    const vulnerability = withSource({ id }, id);
    const aliases = statement.vulnerability.aliases || [];
    if (aliases.length) {
      vulnerability.references = aliases.map((alias) => withSource({ id: alias }, alias))
        .filter((reference) => reference.source);
      if (!vulnerability.references.length) {
        delete vulnerability.references;
      }
    }
    if (statement.vulnerability.description) {
      vulnerability.description = statement.vulnerability.description;
    }
    vulnerability.analysis = cycloneDxAnalysis(statement);
    vulnerability.affects = productIds(statement).map((ref) => ({ ref }));
    return vulnerability;
  });
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    serialNumber: `urn:uuid:${crypto.randomUUID()}`,
    version: 1,
    metadata: {
      timestamp: new Date().toISOString(),
      authors: [{ name: AUTHOR }],
      component: sbom.metadata.component
    },
    components: sbom.components.filter((component) => affected.has(component['bom-ref'])),
    vulnerabilities
  };
}

/**
 * One entry per vulnerability and product: retire.js removes a finding only when every identifier
 * of the entry matches it.
 */
function buildRetireIgnore(statements) {
  return statements.flatMap((statement) => {
    const identifiers = cve(statement) ? { CVE: cve(statement) } : ghsa(statement) ? { githubID: ghsa(statement) } : undefined;
    if (!identifiers) {
      return [];
    }
    return productIds(statement).map(parsePurl).filter(Boolean).map((product) => ({
      component: RETIRE_COMPONENTS[product.name] || product.name,
      version: product.version,
      identifiers,
      justification: reason(statement)
    }));
  });
}

function escapeXml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildDependencyCheckSuppressions(statements) {
  const entries = statements.flatMap((statement) => {
    const id = cve(statement)
      ? `<cve>${escapeXml(cve(statement))}</cve>`
      : `<vulnerabilityName>${escapeXml(statement.vulnerability.name)}</vulnerabilityName>`;
    const notes = reason(statement);
    return productIds(statement).map((purl) => [
      '  <suppress>',
      `    <notes>${escapeXml(notes)}</notes>`,
      `    <packageUrl>${escapeXml(purl)}</packageUrl>`,
      `    ${id}`,
      '  </suppress>'
    ].join('\n'));
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<suppressions xmlns="https://jeremylong.github.io/DependencyCheck/dependency-suppression.1.3.xsd">',
    ...entries,
    '</suppressions>',
    ''
  ].join('\n');
}

async function validateCycloneDx(vex) {
  const validator = new CDX.Validation.JsonStrictValidator(CDX.Spec.Version.v1dot6);
  const errors = await validator.validate(JSON.stringify(vex));
  return errors ? [`${path.relative(ROOT, OUTPUT.cycloneDxVex)} is not valid CycloneDX 1.6: ${JSON.stringify(errors, null, 2)}`] : [];
}

async function main() {
  const sbom = JSON.parse(fs.readFileSync(SBOM, 'utf8'));
  const sbomPurls = new Set(sbom.components.map((component) => component.purl).filter(Boolean));

  const results = VEX_SOURCES.map((source) => statementsFor(source, sbomPurls));
  const statements = results.flatMap((result) => result.statements);
  const suppressed = statements.filter((statement) => SUPPRESSED_STATUSES.includes(statement.status));
  const cycloneDxVex = buildCycloneDxVex(suppressed, sbom);

  const problems = [...results.flatMap((result) => result.problems), ...await validateCycloneDx(cycloneDxVex)];
  if (problems.length) {
    console.error(`[ERROR] VEX:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }

  fs.writeFileSync(OUTPUT.openVex, JSON.stringify(buildOpenVex(statements), null, 2));
  fs.writeFileSync(OUTPUT.cycloneDxVex, JSON.stringify(cycloneDxVex, null, 2));
  fs.writeFileSync(OUTPUT.retireIgnore, JSON.stringify(buildRetireIgnore(suppressed), null, 2));
  fs.writeFileSync(OUTPUT.dependencyCheckSuppressions, buildDependencyCheckSuppressions(suppressed));
  console.info(`${path.relative(ROOT, OUTPUT.openVex)}: ${statements.length} statements, ${suppressed.length} fixed or not_affected`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
