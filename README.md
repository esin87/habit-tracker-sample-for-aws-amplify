# Paper Habits (with a backend)

> **This is a demo project.** It's intended as a learning resource and companion to an AWS Amplify tutorial. It is not intended for production use.

This sample works with AWS Amplify.

A weekly habit planner on AWS Amplify. Habits and ticks live in a Postgres database, and sign-in is built in, so your planner follows you to any device. Row-level security keeps each person's habits private.

This is stage 2 of a sample for AWS Amplify. Stage 1 is the [`browser-only-step-1`](https://github.com/esin87/habit-tracker-sample-for-aws-amplify/tree/browser-only-step-1) branch, where the app saves to your browser's `localStorage`.

## Run it

You need Node.js 24 or later, the latest AWS CLI v2 (2.44.2 or later), and Docker or Finch running.

```bash
npm install
aws amplifygen3 local run
```

`local run` starts the backend and the dev server, and prints the address to open.

## Email verification

New accounts have to verify their email address before they can sign in. `amplify.jsonc` turns this on with `requireEmailVerification`. When you run the app locally, the verification email lands in Mailpit, at the address `local run` prints. Deployed backends send it from a shared Amplify address.

## Deploy it

```bash
aws amplifygen3 deploy                  # preview
aws amplifygen3 deploy --env production
```

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file.
