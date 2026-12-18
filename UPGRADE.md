# Bubble Map 1.2 — in-place upgrade

Use the same existing GitHub repository and Supabase database. Do not create a new database or delete existing maps.

1. Back up your current repository or create a Git branch.
2. Extract the archive and replace the source files in the root of the existing repository, including hidden `.github/` and `scripts/`. Keep your existing `.env.local` for local development.
3. Follow [DEPLOY_GITHUB_PAGES.md](DEPLOY_GITHUB_PAGES.md) to configure the two public Supabase values as GitHub repository variables and enable GitHub Actions as the Pages source.
4. Run the workflow once on the default branch, then set your real deployed address in Supabase Auth's Site URL and Redirect URLs.
5. Open the live site and check the sharing flow in a private browser window.

After this one-time configuration, each push to the default branch automatically publishes a successful new build. Map edits themselves are saved to Supabase without requiring a source deployment.

No SQL schema change is required. The initial SQL is included unchanged for fresh installations. Existing map IDs and active share records are preserved; links copied from an old hostname need to be recopied at the new public address if the old host is no longer live.

## Changes in v1.2

- GitHub Actions workflow with default-branch automatic deployment, a manual recovery/first-run trigger, least-privilege jobs and official pinned actions.
- Automatic, repository-path-aware canonical sharing URL detected from Pages.
- Tests for project-site, root-site and custom-domain URL configuration.
- Continued v1.1 clipboard fallbacks, atomic share-link replacement, read-only visitor mode, explicit errors and responsive share dialog.

The app still uses Supabase for persistence; the static website alone is not a database and cannot make private local addresses globally reachable. The built frontend has only public project configuration, not privileged credentials. The included SQL permits public photo copies under random URLs, and revocation cannot erase previously downloaded content. Production deployment needs to be verified in your own GitHub and Supabase accounts.
