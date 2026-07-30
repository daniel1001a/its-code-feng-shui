# Security Policy

## Core Privacy Commitment

Code Feng-Shui operates with a fundamental privacy guarantee: **all code analysis and parsing occurs entirely in the browser**. Your source code is never uploaded to our servers or any external service. This is a core architectural principle, not a feature that may change.

The application uses WebAssembly-based tree-sitter parsers to perform all AST analysis locally in your browser. The only network communication is for the optional linguistic enhancement step (translating numeric scores to natural language), which can be disabled entirely.

## Supported Versions

The project is currently in active development. There are no stable releases yet. We recommend always using the latest development version from the `main` branch.

## Reporting Security Issues

If you discover a security vulnerability, please report it through one of these channels:

1. **GitHub Security Advisories**: Use the "Report a vulnerability" feature in this repository's Security tab
2. **GitHub Issues**: Open a private security advisory if the above is not available
3. Do not open public issues for security vulnerabilities

Please provide:
- A description of the vulnerability
- Steps to reproduce (if applicable)
- Potential impact
- Suggested fix (if you have one)

We will acknowledge your report within 7 days and provide a timeline for addressing the issue.

## Security Best Practices

When using Code Feng-Shui:

- Run the application from a trusted source (the official Cloudflare Pages deployment or your own trusted deployment)
- Review any self-hosted deployments for integrity before use
- Be aware that browser security depends on the integrity of your local system and network

## Dependencies

We maintain awareness of security advisories for all dependencies and update promptly when security patches are released. You can see dependency versions in:
- `package.json` (for npm packages)
- `package-lock.json` (for dependency lock information)

## Questions?

If you have questions about our security practices, please open an issue or contact the maintainers through GitHub.
