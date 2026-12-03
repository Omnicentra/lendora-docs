# Lendora developer documentation

Public documentation candidate for Lendora's isolated sandbox API. This repository contains no deployment access credentials. The published contract is generated from the authoritative product repository; do not edit `openapi.json` manually.

`release.json` identifies the reviewed product commit and hashes every generated public file. CI validates MDX syntax, navigation, links, JSON request examples, OpenAPI schemas and release hashes. Run `npm ci --ignore-scripts` and `npm run validate`.

Mintlify's GitHub integration publishes the default branch. Documentation changes are prepared as pull requests; review before merging. The website is https://lendora.mintlify.site/. Provider completion and public playground ingress remain gated until their acceptance criteria pass.
