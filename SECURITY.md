# Security

Please report a vulnerability in private, through **Security → Report a vulnerability** on the repository page, and not in a
public issue. Say what an attacker could do and how to reproduce it.

Khidki holds no accounts and no personal data, and runs no server. The parts that deserve the closest look are:

- text from job feeds, which is untrusted and shown on pages. It is always escaped, and each page carries a content security
  policy that lets only its own scripts run,
- links from job feeds, which visitors follow. Only `http` and `https` addresses are accepted,
- the address of a page, which the search, the removal page and the "not found" page read,
- the workflows in `.github/workflows`, which can publish the site.
