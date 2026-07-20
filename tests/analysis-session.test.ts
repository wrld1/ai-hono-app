import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import type { Content } from "@google/generative-ai";
import { config } from "../src/config.js";
import {
  clearSessions,
  createSession,
  getSession,
  sessionCount,
  updateSession,
} from "../src/modules/food-analyze/analysis-session.store.js";
import type { AnalysisResult } from "../src/modules/food-analyze/food-analyze.enrichment.js";

const result = { prompt_version: "test" } as AnalysisResult;

const contents: Content[] = [
  { role: "user", parts: [{ text: "prompt" }] },
];

function makeSession() {
  return createSession({ contents, userInfo: {}, dailyNorm: null, result });
}

describe("analysis session store", () => {
  beforeEach(() => clearSessions());

  it("видає сесію за id", () => {
    const session = makeSession();
    assert.equal(getSession(session.id)?.id, session.id);
  });

  it("невідомий id повертає null, а не кидає", () => {
    assert.equal(getSession("no-such-id"), null);
  });

  it("зберігає зміни після виправлення", () => {
    const session = makeSession();
    session.corrections.push("300 грам");
    updateSession(session);

    assert.deepEqual(getSession(session.id)?.corrections, ["300 грам"]);
  });

  it("протермінована сесія недоступна і прибирається з пам'яті", () => {
    const session = makeSession();
    session.createdAt = Date.now() - config.ANALYSIS_SESSION_TTL_MS - 1;
    updateSession(session);

    assert.equal(getSession(session.id), null);
    assert.equal(sessionCount(), 0);
  });

  it("тримає розмір у межах ліміту, витісняючи найстаріші", () => {
    const first = makeSession();

    for (let i = 0; i < config.ANALYSIS_SESSION_MAX_ENTRIES; i++) {
      makeSession();
    }

    assert.ok(sessionCount() <= config.ANALYSIS_SESSION_MAX_ENTRIES);
    assert.equal(getSession(first.id), null, "найстаріша сесія витіснена");
  });
});
