import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { readPrivateFile } from "./secure-production-backup.mjs";
const require = createRequire(import.meta.url),
  policy = require("../production/src/verification-policy.cjs");
const origin =
  "https://make-enterprise-workbench-phlppgdfry.kippieg.chatgpt.site";
if (!process.argv.includes("--apply"))
  console.log(
    JSON.stringify(
      {
        mode: "plan",
        ...policy,
        note: "Only an authenticated, explicit --apply authorizes the reviewed cap. Existing spending is never reset; no model call or purchase.",
      },
      null,
      2,
    ),
  );
else {
  let key = "";
  try {
    key = readPrivateFile(
      fileURLToPath(
        new URL("../exports/production-operator-key.txt", import.meta.url),
      ),
      512,
    )
      .toString("utf8")
      .trim();
    const call = async (path, body) => {
      const r = await fetch(origin + path, {
        method: body ? "POST" : "GET",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: {
          Authorization: "Bearer " + key,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      const data = await r.json();
      if (!r.ok)
        throw Error("Budget API " + r.status + ": " + data.error?.code);
      return data;
    };
    const before = await call("/api/budget"),
      after = await call("/api/budget/authorize", {
        approvedLimitCredits: policy.approvedLimitCredits,
      });
    if (
      after.allocatedCredits < before.allocatedCredits ||
      after.approvedLimitCredits !== policy.approvedLimitCredits
    )
      throw Error("Approval did not preserve the reviewed budget state");
    const receipt = {
      checkedAt: new Date().toISOString(),
      before,
      after,
      modelCalls: 0,
      purchases: 0,
    };
    fs.writeFileSync(
      new URL("../exports/budget-authorization.json", import.meta.url),
      JSON.stringify(receipt, null, 2) + "\n",
      { mode: 0o600 },
    );
    console.log(JSON.stringify(receipt, null, 2));
  } catch (e) {
    console.error(
      String(e.message)
        .split(key || "\0")
        .join("[redacted]"),
    );
    process.exitCode = 1;
  }
}
