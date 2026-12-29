# Security

Please report a vulnerability in private, through **Security → Report a vulnerability** on the repository page, and not in a
public issue. Say what an attacker could do and how to reproduce it.

Khidki holds no accounts and no personal data. The parts that deserve the closest look are:

- text from job feeds, which is untrusted and shown on pages,
- links from job feeds, which visitors follow,
- search terms, which reach SQLite's full-text engine.
