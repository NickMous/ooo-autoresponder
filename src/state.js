import fs from "node:fs/promises";
import path from "node:path";

const defaultState = () => ({ lastReplyAtBySender: {} });

export const loadState = async (stateFile) => {
  try {
    const raw = await fs.readFile(stateFile, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed.lastReplyAtBySender || typeof parsed.lastReplyAtBySender !== "object") {
      return defaultState();
    }
    return parsed;
  } catch (error) {
    if (error.code === "ENOENT") return defaultState();
    throw error;
  }
};

export const saveState = async (stateFile, state) => {
  await fs.mkdir(path.dirname(stateFile), { recursive: true });
  await fs.writeFile(stateFile, `${JSON.stringify(state, null, 2)}\n`, "utf8");
};

export const shouldReplyToSender = (state, sender, now, cooldownHours) => {
  const previous = state.lastReplyAtBySender[sender];
  if (!previous) return true;
  const previousDate = new Date(previous);
  if (Number.isNaN(previousDate.getTime())) return true;
  const elapsedMs = now.getTime() - previousDate.getTime();
  return elapsedMs >= cooldownHours * 60 * 60 * 1000;
};

export const updateSenderReplyTime = (state, sender, now) => {
  state.lastReplyAtBySender[sender] = now.toISOString();
};
