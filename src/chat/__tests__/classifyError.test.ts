import { describe, expect, it } from "vitest";
import { classifyError } from "../agent";
import { MODEL_OPTIONS } from "../../components/chat/KeySettings";

const i18n = { t: (key: string) => key } as unknown as Parameters<typeof classifyError>[1];

describe("classifyError", () => {
  it("模型不存在或停用時，說是模型問題", () => {
    expect(classifyError({ statusCode: 404, message: "Not Found" }, i18n)).toBe("chat.error.model");
    expect(classifyError({ statusCode: 400, message: "The model `gpt-5` no longer accepts requests" }, i18n)).toBe("chat.error.model");
  });

  it("金鑰、網路與其他錯誤維持原本的分類", () => {
    expect(classifyError({ statusCode: 401, message: "invalid api key" }, i18n)).toBe("chat.error.auth");
    expect(classifyError({ name: "TypeError", message: "Failed to fetch" }, i18n)).toBe("chat.error.network");
    expect(classifyError({ statusCode: 500, message: "server error" }, i18n)).toBe("chat.error.generic");
  });
});

describe("MODEL_OPTIONS", () => {
  it("不含已停用的型號", () => {
    const ids = Object.values(MODEL_OPTIONS).flat().map((m) => m.id);
    for (const retired of ["gpt-5", "gpt-5-mini", "gemini-2.5-flash", "gemini-2.5-pro"]) expect(ids).not.toContain(retired);
  });
});
