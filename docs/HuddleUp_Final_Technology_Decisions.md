# HuddleUp — Final Technology and Deployment Decisions

## Project direction

HuddleUp will be developed as a native mobile application for iOS and Android using a single React Native codebase. The project will not use a PWA-first approach and will not use Hostinger MySQL as the application database.

The final architecture is:

- **Mobile app:** React Native + Expo + TypeScript
- **Mobile builds and releases:** Expo EAS
- **Backend platform:** Supabase
- **Database:** Supabase PostgreSQL
- **Authentication:** Supabase Auth
- **Photos and files:** Supabase private Storage
- **Realtime updates:** Supabase Realtime
- **Server-side workflows:** Supabase Edge Functions
- **AI and Ask HuddleUp:** Server-side LLM calls through Supabase Edge Functions
- **Admin portal:** Hosted on Hostinger and connected securely to Supabase
- **Source control and CI/CD:** GitHub + GitHub Actions
- **Local backend development:** Supabase CLI running through Docker
- **Production Docker:** Not required

Expo and Supabase accounts have already been created and should be used for this project.

---

## How the system will work

```text
React Native mobile app
        |
        | HTTPS / Supabase client
        v
Supabase Cloud
- PostgreSQL database
- Authentication
- Private file storage
- Realtime updates
- Edge Functions
- AI integration

Admin portal on Hostinger
        |
        | HTTPS / protected Supabase APIs
        v
Same Supabase backend

GitHub
        |
        +--> GitHub Actions
        |      - lint
        |      - type checks
        |      - tests
        |      - migration and RLS tests
        |
        +--> Expo EAS
        |      - iOS builds
        |      - Android builds
        |      - TestFlight / Play testing
        |      - production submissions
        |
        +--> Supabase deployment
               - database migrations
               - Edge Functions
```

The mobile app and the Hostinger admin portal must use the same Supabase backend and the same PostgreSQL database. Hostinger will not contain a second application database.

---

## Environment strategy

### Local development

Use:

- Cursor IDE
- Git
- Node.js and pnpm
- Expo development build
- Supabase CLI
- Docker Desktop
- Local Supabase services
- Local PostgreSQL test data

Docker is used only on the developer machine to run the local Supabase environment and security tests.

### Staging

Use:

- Expo staging or preview build
- Separate Supabase staging project
- Staging admin portal configuration
- Staging-only authentication, storage, database, and AI credentials

### Production

Use:

- iOS app distributed through Apple App Store
- Android app distributed through Google Play
- Expo EAS for production builds and submissions
- Separate Supabase production project
- Hostinger-hosted production admin portal
- Production-only credentials and secrets

Development, staging, and production data must remain isolated.

---

## Security requirements

- Every Family Circle record must include `circle_id`.
- Supabase Row Level Security must be enabled on every exposed table.
- Family membership, role, and visibility must be enforced at the database level.
- The mobile app and admin portal must never contain Supabase service-role keys.
- LLM API keys must exist only in Supabase Edge Function secrets.
- Photos and documents must use private storage buckets and signed access URLs.
- AI retrieval must filter records by user permissions before sending content to the LLM.
- Removed members must lose access immediately.
- Database migrations, RLS policies, and storage policies require automated tests.
- Do not claim blanket end-to-end encryption for content processed by cloud AI.

---

## Admin portal decision

The admin portal will be hosted on Hostinger.

It may be implemented using Next.js or another suitable web framework, but it must:

- connect to Supabase rather than Hostinger MySQL,
- use protected Supabase APIs and Edge Functions,
- avoid exposing administrative credentials in browser code,
- support member, subscription, support, audit, export, and deletion workflows,
- use role-based access and audit logging.

Hostinger is used only to host the web interface, marketing pages, privacy policy, help pages, and admin portal.

---

## CI/CD decision

GitHub Actions will be the central CI/CD controller.

[https://github.com/rajmat2025/huddleup.git](https://github.com/rajmat2025/huddleup.git)

For pull requests, run:

- dependency installation,
- formatting,
- linting,
- TypeScript checks,
- unit tests,
- Supabase migration tests,
- RLS and authorization tests,
- Edge Function tests,
- mobile build validation,
- admin portal build validation.

For staging and production deployments:

- deploy Supabase migrations,
- deploy Supabase Edge Functions,
- build or update the Expo application,
- submit approved mobile releases through EAS,
- deploy the admin portal to Hostinger.

Production deployments should require manual approval.

---

## Instructions to Cursor

Treat the decisions in this document as final unless explicitly changed by the project owner.

Do not redesign the project around:

- Hostinger MySQL,
- Firebase,
- a PWA-first approach,
- self-hosted Supabase,
- production Docker,
- microservices,
- direct mobile-to-database connections outside Supabase security controls.

Proceed with a secure TypeScript modular-monolith architecture using React Native, Expo, Supabase, GitHub Actions, and a Hostinger-hosted admin portal.
