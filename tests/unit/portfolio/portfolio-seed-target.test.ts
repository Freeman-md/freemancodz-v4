import assert from "node:assert/strict";
import test from "node:test";
import { verifyPortfolioTarget } from "@/infrastructure/config/portfolio-database";

test("a seed verifies the configured environment and effective endpoint before opening a database session", () => {
  const connection = "postgresql://local@127.0.0.1:5432/m24";

  const configuration = {
    DATABASE_URL: connection,
    PORTFOLIO_SEED_ENVIRONMENT: "development",
    PORTFOLIO_SEED_DATABASE: "127.0.0.1:5432/m24",
    PORTFOLIO_SEED_USER: "local",
  };

  assert.deepEqual(verifyPortfolioTarget("development", configuration, {}), {
    connection,
    label: "development",
  });
  const portless = { ...configuration, DATABASE_URL: connection.replace(":5432", "") };

  assert.throws(
    () => verifyPortfolioTarget("development", portless, { PGPORT: "6543" }),
    /Include the database port explicitly/,
  );
  assert.throws(
    () =>
      verifyPortfolioTarget("development", configuration, {
        DATABASE_URL: portless.DATABASE_URL,
        PGPORT: "6543",
      }),
    /Include the database port explicitly/,
  );
  assert.throws(
    () => verifyPortfolioTarget("production", configuration, {}),
    /expected production/,
  );
  assert.throws(
    () =>
      verifyPortfolioTarget("development", configuration, { DATABASE_URL: connection + "-other" }),
    /Inherited/,
  );
  assert.throws(
    () =>
      verifyPortfolioTarget("development", configuration, {
        DATABASE_URL: connection.replace("local@", "different@"),
      }),
    /Inherited/,
  );
  assert.throws(
    () => verifyPortfolioTarget("development", { ...configuration, DATABASE_URL: undefined }, {}),
    /Missing/,
  );
  assert.throws(
    () =>
      verifyPortfolioTarget(
        "development",
        { ...configuration, DATABASE_URL: connection + "?host=wrong.example" },
        {},
      ),
    /ambiguous/,
  );
  assert.throws(
    () => verifyPortfolioTarget("development", configuration, { PGOPTIONS: "-c role=other" }),
    /expected development/,
  );
});

test("a Preview seed requires its own environment, database and username", () => {
  const connection = "postgresql://preview_fixture@127.0.0.1:6543/preview_fixture";

  const configuration = {
    DATABASE_URL: connection,
    PORTFOLIO_SEED_ENVIRONMENT: "preview",
    PORTFOLIO_SEED_DATABASE: "127.0.0.1:6543/preview_fixture",
    PORTFOLIO_SEED_USER: "preview_fixture",
  };

  assert.deepEqual(verifyPortfolioTarget("preview", configuration, {}), {
    connection,
    label: "preview",
  });
  for (const conflict of [
    { PORTFOLIO_SEED_ENVIRONMENT: "development" },
    { PORTFOLIO_SEED_ENVIRONMENT: "production" },
    { PORTFOLIO_SEED_DATABASE: "127.0.0.1:5432/local_fixture" },
    { PORTFOLIO_SEED_USER: "local_fixture" },
  ]) {
    assert.throws(
      () => verifyPortfolioTarget("preview", { ...configuration, ...conflict }, {}),
      new RegExp(`expected preview.*Check ${Object.keys(conflict)[0]}\\.`),
    );
  }

  assert.throws(
    () =>
      verifyPortfolioTarget("preview", configuration, {
        DATABASE_URL: "postgresql://local_fixture@127.0.0.1:5432/local_fixture",
      }),
    /Inherited DATABASE_URL points to a different portfolio target/,
  );
});

test("the seed target refuses URLs that PostgreSQL drivers could interpret differently", () => {
  const configuration = {
    PORTFOLIO_SEED_ENVIRONMENT: "development",
    PORTFOLIO_SEED_DATABASE: "127.0.0.1:5432/m24-review",
    PORTFOLIO_SEED_USER: "fixture",
  };

  const canonical = "postgresql://fixture:fake%20password@127.0.0.1:5432/m24-review";

  assert.equal(
    verifyPortfolioTarget("development", { ...configuration, DATABASE_URL: canonical }, {})
      .connection,
    canonical,
  );

  for (const url of [
    "postgresql://fixture:fake password@127.0.0.1:5432/m24%2Dreview",
    "postgresql://fixture:fake%ZZ@127.0.0.1:5432/m24%2Dreview",
    "postgresql://fixture@127%2E0.0.1:5432/m24-review",
    "postgresql://fixture@127.0.0.1,other.example:5432/m24-review",
    canonical.replace("m24-review", "m24%2Dreview"),
  ]) {
    assert.throws(
      () => verifyPortfolioTarget("development", { ...configuration, DATABASE_URL: url }, {}),
      /Missing or ambiguous portfolio DATABASE_URL/,
    );
    assert.throws(
      () =>
        verifyPortfolioTarget(
          "development",
          { ...configuration, DATABASE_URL: canonical },
          { DATABASE_URL: url },
        ),
      /Missing or ambiguous portfolio DATABASE_URL/,
    );
  }
});
